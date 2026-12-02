import { forwardRef, useEffect, useImperativeHandle, useState } from "react";
import { Contact, CriteriaCahier } from "../lib/data";
import { useI18n } from "../lib/i18n";
import { Criteria, Field, FIELDS, SECTIONS } from "../lib/matching";
import { useStore } from "../lib/store";
import { Alert, Button, CheckboxField, SelectField, TextAreaField, TextField } from "../ui";

export type CriteriaHandle = { save: () => void };

/** Cahiers du compte ; sans cahier enregistré, le formulaire historique devient « Cahier principal ». */
function cahiersOf(contact: Contact): CriteriaCahier[] {
  return contact.cahiers && contact.cahiers.length ? contact.cahiers : [{ id: "principal", name: "Cahier principal", values: contact.criteria ?? {} }];
}

/** Formulaire de recherche client : plusieurs cahiers des charges, enregistrés ensemble sur le compte. */
export const CriteriaForm = forwardRef<CriteriaHandle, { contact: Contact; onDirtyChange?: (dirty: boolean) => void; onSaved?: () => void }>(
  function CriteriaForm({ contact, onDirtyChange, onSaved }, ref) {
    const { update, toast, log } = useStore();
    const { t } = useI18n();
    const [list, setList] = useState<CriteriaCahier[]>(() => cahiersOf(contact));
    const [activeId, setActiveId] = useState<string>(() => cahiersOf(contact)[0].id);
    const active = list.find((x) => x.id === activeId) ?? list[0];
    const [c, setC] = useState<Criteria>(active.values);
    const [name, setName] = useState(active.name);
    const [newName, setNewName] = useState("");
    const [creating, setCreating] = useState(false);
    const [pendingId, setPendingId] = useState<string | null>(null);
    const set = (key: string, value: string) => setC((prev) => ({ ...prev, [key]: value }));

    // Le cahier actif avec ses modifications en cours.
    const withCurrent = (src: CriteriaCahier[]) => src.map((x) => (x.id === activeId ? { ...x, name: name.trim() || x.name, values: c } : x));
    const dirty = JSON.stringify(withCurrent(list)) !== JSON.stringify(cahiersOf(contact));
    useEffect(() => {
      onDirtyChange?.(dirty);
    }, [dirty, onDirtyChange]);

    const persist = (next: CriteriaCahier[]) => {
      setList(next);
      update((d) => ({ ...d, contacts: d.contacts.map((x) => (x.id === contact.id ? { ...x, cahiers: next, criteria: next[0].values } : x)) }));
    };
    const switchTo = (id: string, src: CriteriaCahier[]) => {
      const target = src.find((x) => x.id === id);
      if (!target) return;
      setActiveId(target.id);
      setC(target.values);
      setName(target.name);
      setPendingId(null);
    };
    const save = (then?: string) => {
      const next = withCurrent(list);
      persist(next);
      log("Modification", `Cahier des charges « ${name.trim() || active.name} » mis à jour par le client`);
      toast(t("crit.saved"));
      if (then) switchTo(then, next);
      onSaved?.();
    };
    useImperativeHandle(ref, () => ({ save: () => save() }));

    const pick = (id: string) => {
      if (id === activeId) return;
      if (dirty) return setPendingId(id);
      switchTo(id, list);
    };
    const createCahier = () => {
      const n = newName.trim();
      if (!n) return;
      const cah: CriteriaCahier = { id: `cah-${Date.now()}`, name: n, values: {} };
      persist([...withCurrent(list), cah]);
      setActiveId(cah.id);
      setC({});
      setName(n);
      setNewName("");
      setCreating(false);
      log("Modification", `Cahier des charges « ${n} » créé par le client`);
      toast(t("crit.cahier.created", { name: n }));
    };
    const removeCahier = () => {
      if (list.length <= 1) return;
      const removed = active.name;
      const next = withCurrent(list).filter((x) => x.id !== activeId);
      persist(next);
      switchTo(next[0].id, next);
      log("Modification", `Cahier des charges « ${removed} » supprimé par le client`);
      toast(t("crit.cahier.removed", { name: removed }));
    };

    const input = (f: Field) => {
      const label = t(`crit.l.${f.key}`);
      const value = c[f.key] ?? "";
      switch (f.kind) {
        case "check":
          return <CheckboxField key={f.key} name={f.key} label={label} checked={value === "Oui"} onChange={(v) => set(f.key, v ? "Oui" : "")} />;
        case "yesno":
          return (
            <SelectField key={f.key} label={label} name={f.key} value={value} onChange={(e) => set(f.key, e.target.value)}
              options={[{ value: "", label: t("crit.none") }, { value: "Oui", label: t("prop.yes") }, { value: "Non", label: t("prop.no") }]} />
          );
        case "choice":
          return (
            <SelectField key={f.key} label={label} name={f.key} value={value} onChange={(e) => set(f.key, e.target.value)}
              options={[{ value: "", label: t("crit.none") }, ...(f.options ?? []).map((o) => ({ value: o, label: t(`crit.o.${o}`) }))]} />
          );
        case "textarea":
          return <TextAreaField key={f.key} label={label} name={f.key} rows={4} value={value} onChange={(e) => set(f.key, e.target.value)} />;
        case "date":
          return <TextField key={f.key} label={label} name={f.key} type="date" value={value} onChange={(e) => set(f.key, e.target.value)} />;
        case "number":
          return <TextField key={f.key} label={label} name={f.key} inputMode="decimal" value={value} onChange={(e) => set(f.key, e.target.value)} />;
        default:
          return <TextField key={f.key} label={label} name={f.key} value={value} onChange={(e) => set(f.key, e.target.value)} />;
      }
    };

    return (
      <form className="stack" onSubmit={(e) => { e.preventDefault(); save(); }}>
        <p className="muted">{t("crit.cahier.help")}</p>
        <div className="cahier-bar" role="group" aria-label={t("crit.cahier.bar")}>
          {list.map((x) => (
            <Button key={x.id} type="button" variant={x.id === activeId ? "primary" : "secondary"} aria-pressed={x.id === activeId} onClick={() => pick(x.id)}>
              {x.name}
            </Button>
          ))}
          {!creating && (
            <Button type="button" variant="secondary" icon="plus" onClick={() => setCreating(true)}>{t("crit.cahier.new")}</Button>
          )}
        </div>
        {pendingId && (
          <Alert tone="wait">
            <p>{t("crit.unsaved.switch", { name: active.name })}</p>
            <div className="button-row">
              <Button type="button" icon="check" onClick={() => save(pendingId)}>{t("crit.unsaved.switchSave")}</Button>
              <Button type="button" variant="secondary" onClick={() => setPendingId(null)}>{t("crit.unsaved.stay")}</Button>
            </div>
          </Alert>
        )}
        {creating && (
          <div className="inline-form spaced-action">
            <TextField label={t("crit.cahier.newLabel")} name="cahier-new" value={newName} placeholder={t("crit.cahier.newPlaceholder")} onChange={(e) => setNewName(e.target.value)} />
            <Button type="button" icon="check" onClick={createCahier}>{t("crit.cahier.create")}</Button>
            <Button type="button" variant="secondary" onClick={() => { setCreating(false); setNewName(""); }}>{t("crit.cahier.cancel")}</Button>
          </div>
        )}
        <div className="form-grid">
          <TextField label={t("crit.cahier.name")} name="cahier-name" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <p className="muted">{t("crit.cahier.editing", { name: name.trim() || active.name })}</p>
        {list.length > 1 && (
          <Button type="button" variant="secondary" icon="trash" onClick={removeCahier}>{t("crit.cahier.remove")}</Button>
        )}
        <p className="muted">{t("crit.intro")} {t("crit.profile")}</p>
        {SECTIONS.map((s) => {
          const fields = FIELDS.filter((f) => f.section === s);
          return (
            <fieldset key={s} className="panel criteria-section">
              <legend className="criteria-legend">{t(`crit.s.${s}`)}</legend>
              <div className="form-grid">
                {fields.map((f) => (
                  <div key={f.key} className={f.kind === "textarea" || f.kind === "check" ? "span-2" : undefined}>
                    {input(f)}
                  </div>
                ))}
              </div>
            </fieldset>
          );
        })}
        <Button type="submit" icon="check">{t("crit.save")}</Button>
      </form>
    );
  }
);

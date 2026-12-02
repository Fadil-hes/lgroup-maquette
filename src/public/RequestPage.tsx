import { FormEvent, useRef, useState } from "react";
import { Contact, localizeProperty, Req, shortTitle, Spec } from "../lib/data";
import { useI18n } from "../lib/i18n";
import { fmtLong } from "../lib/format";
import { useStore } from "../lib/store";
import { Alert, Breadcrumb, Button, ButtonLink, CheckboxField, Icon, Link, SelectField, TextAreaField, TextField, usePageTitle } from "../ui";
import { NotFound } from "./Pages";

type Form = { lastName: string; firstName: string; company: string; phone: string; email: string } & Spec & { consent: boolean; newsletter: boolean };
const EMPTY: Form = { lastName: "", firstName: "", company: "", phone: "", email: "", area: "", budget: "", moveIn: "", height: "", dock: "", trucks: "", message: "", consent: false, newsletter: false };
const LABELS: Record<string, string> = { lastName: "req.l_last", firstName: "req.l_first", company: "req.l_company", phone: "req.l_phone", email: "req.l_email", consent: "req.l_consent" };

function validate(f: Form, t: (k: string) => string) {
  const e: Partial<Record<keyof Form, string>> = {};
  if (!f.lastName.trim()) e.lastName = t("req.e_last");
  if (!f.firstName.trim()) e.firstName = t("req.e_first");
  if (!f.company.trim()) e.company = t("req.e_company");
  if (f.phone.trim() && !/^[+\d][\d\s().-]{8,}$/.test(f.phone.trim())) e.phone = t("req.e_phone");
  if (!f.email.trim()) e.email = t("req.e_email_empty");
  else if (!/^\S+@\S+\.\S+$/.test(f.email.trim())) e.email = t("req.e_email");
  if (!f.area.trim()) e.area = t("req.e_area");
  if (!f.height.trim()) e.height = t("req.e_height");
  if (!f.dock) e.dock = t("req.e_dock");
  if (!f.trucks) e.trucks = t("req.e_trucks");
  if (!f.budget.trim()) e.budget = t("req.e_budget");
  if (!f.moveIn) e.moveIn = t("req.e_move_in");
  if (!f.message.trim()) e.message = t("req.e_message");
  if (!f.consent) e.consent = t("req.e_consent");
  return e;
}

export default function RequestPage({ refId }: { refId: string }) {
  const { db, update, session } = useStore();
  const { t, locale } = useI18n();
  const raw = db.properties.find((x) => x.ref === refId && x.status === "Publiée" && x.situation === "Disponible");
  const p = raw && localizeProperty(raw, locale);
  const [form, setForm] = useState<Form>(() => {
    const acc = db.clientAccounts.find((a) => a.contactId === session.clientId);
    const c = acc ? db.contacts.find((x) => x.id === acc.contactId) : undefined;
    return c ? { ...EMPTY, lastName: c.lastName, firstName: c.firstName, company: c.company, phone: c.phone, email: c.email } : EMPTY;
  });
  const [touched, setTouched] = useState<Partial<Record<keyof Form, boolean>>>({});
  const [submitted, setSubmitted] = useState(false);
  const [done, setDone] = useState<{ id: string; firstName: string; at: string } | null>(null);
  const summaryRef = useRef<HTMLDivElement>(null);
  usePageTitle(done ? t("req.sent") : t("req.title"));
  if (!p) return <NotFound text={t("prop.not_found")} />;
  const account = db.clientAccounts.find((a) => a.contactId === session.clientId);
  const contact = account ? db.contacts.find((c) => c.id === account.contactId) : undefined;
  const retour = encodeURIComponent(`/demande/${p.ref}`);
  if (!contact)
    return (
      <div className="container page narrow">
        <Breadcrumb items={[{ label: t("prop.home"), to: "/" }, { label: shortTitle(p, t), to: `/bien/${p.ref}` }, { label: t("req.title") }]} />
        <h1>{t("req.title")}</h1>
        <Alert tone="info" title={t("req.login_required")}>
          {t("req.login_text")}
        </Alert>
        <div className="button-row">
          <ButtonLink to={`/client/connexion?retour=${retour}`} icon="user">{t("req.login")}</ButtonLink>
          <ButtonLink to={`/client/inscription?retour=${retour}`} variant="secondary">{t("req.create")}</ButtonLink>
        </div>
      </div>
    );

  const errors = validate(form, t);
  const show = (k: keyof Form) => (submitted || touched[k] ? errors[k] : undefined);
  const set = <K extends keyof Form>(k: K, v: Form[K]) => {
    setForm((f) => ({ ...f, [k]: v }));
    setTouched((t) => ({ ...t, [k]: true }));
  };
  const blur = (k: keyof Form) => () => setTouched((t) => ({ ...t, [k]: true }));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (Object.keys(errors).length) {
      window.setTimeout(() => summaryRef.current?.focus(), 0);
      return;
    }
    const now = new Date().toISOString();
    const max = Math.max(...db.requests.map((r) => Number(r.id.split("-")[2]) || 0));
    const id = `DEM-2027-${String(max + 1).padStart(3, "0")}`;
    const email = form.email.trim().toLowerCase();
    update((d) => {
      const existing = d.contacts.find((c) => c.email.toLowerCase() === email);
      const contactId = existing?.id ?? `c-${Date.now()}`;
      const entry = { at: now, text: `Demande ${id} reçue pour le bien ${p.ref} (site web)` };
      const contacts: Contact[] = existing
        ? d.contacts.map((c) => (c.id === contactId ? { ...c, phone: form.phone, company: form.company, lastInteraction: now, history: [...c.history, entry] } : c))
        : [
            ...d.contacts,
            { id: contactId, firstName: form.firstName.trim(), lastName: form.lastName.trim(), company: form.company.trim(), roles: ["Prospect"], email, phone: form.phone.trim(), address: "", lastInteraction: now, history: [{ at: now, text: "Fiche contact créée depuis le formulaire de demande" }, entry], docs: [] },
          ];
      const req: Req = {
        id, contactId, propertyRef: p.ref, receivedAt: now, status: "En cours", archived: false,
        spec: { area: form.area, budget: form.budget, moveIn: form.moveIn, height: form.height, dock: form.dock, trucks: form.trucks, message: form.message },
        history: [{ at: now, text: "Demande reçue depuis le site web" }],
      };
      return {
        ...d,
        contacts,
        requests: [req, ...d.requests],
        subscribers: form.newsletter ? [{ email, name: `${form.firstName} ${form.lastName}`, consentAt: now, consent: true }, ...d.subscribers] : d.subscribers,
      };
    });
    setDone({ id, firstName: form.firstName.trim(), at: now });
    window.scrollTo({ top: 0 });
  };

  if (done)
    return (
      <div className="container page narrow">
        <div className="confirm-card">
          <span className="confirm-icon"><Icon name="checkCircle" size={40} /></span>
          <h1>{t("req.thanks", { name: done.firstName })}</h1>
          <p className="lead">{t("req.thanks_text")}</p>
          <dl className="confirm-meta">
            <div><dt>{t("req.number")}</dt><dd>{done.id}</dd></div>
            <div><dt>{t("req.property")}</dt><dd>{shortTitle(p, t)} – {p.ref}</dd></div>
            <div><dt>{t("req.sent_on")}</dt><dd>{fmtLong(done.at, locale)}</dd></div>
          </dl>
          <div className="button-row center">
            <ButtonLink to={`/bien/${p.ref}`} variant="secondary" icon="back">{t("req.back_property")}</ButtonLink>
            <ButtonLink to="/">{t("req.other")}</ButtonLink>
          </div>
        </div>
      </div>
    );

  const errorList = Object.entries(errors) as [keyof Form, string][];
  return (
    <div className="container page narrow">
      <Breadcrumb items={[{ label: t("prop.home"), to: "/" }, { label: shortTitle(p, t), to: `/bien/${p.ref}` }, { label: t("req.title") }]} />
      <h1>{t("req.title")}</h1>
      <p className="lead">{t("req.intro")}</p>

      <div className="selected-box">
        <img src={p.photos[0]?.src} alt={p.photos[0]?.alt} />
        <p>
          <strong>{t("req.selected")}</strong> {shortTitle(p, t)} – {p.ref}
        </p>
      </div>

      {submitted && errorList.length > 0 && (
        <div className="error-summary" ref={summaryRef} tabIndex={-1} role="alert">
          <p className="alert-title">
            <Icon name="alert" /> {t(errorList.length > 1 ? "req.errors_many" : "req.errors_one", { n: String(errorList.length) })}
          </p>
          <ul>
            {errorList.map(([k, msg]) => (
              <li key={k}>
                <strong>{t(LABELS[k])}</strong> : {msg}
              </li>
            ))}
          </ul>
        </div>
      )}

      <form onSubmit={submit} noValidate className="stack-lg">
        <p className="form-legend"><span className="req-star" aria-hidden="true">*</span> {t("req.legend")}</p>
        <fieldset className="form-section">
          <legend>{t("req.account_title")}</legend>
          <p className="muted">{t("req.account_text")} <Link to="/client">{t("req.profile")}</Link>.</p>
          <dl className="confirm-meta">
            <div><dt>{t("req.l_last")}</dt><dd>{form.lastName}</dd></div>
            <div><dt>{t("req.l_first")}</dt><dd>{form.firstName}</dd></div>
            <div><dt>{t("req.l_company")}</dt><dd>{form.company}</dd></div>
            <div><dt>{t("req.l_email")}</dt><dd>{form.email}</dd></div>
            {contact.phone && <div><dt>{t("req.l_phone")}</dt><dd>{form.phone}</dd></div>}
          </dl>
          {!contact.phone && (
            <div className="form-grid">
              <TextField label={t("req.l_phone")} name="phone" type="tel" autoComplete="tel" value={form.phone} onChange={(e) => set("phone", e.target.value)} onBlur={blur("phone")} error={show("phone")} />
            </div>
          )}
        </fieldset>
        <fieldset className="form-section">
          <legend>{t("req.spec_title")}</legend>
          <div className="form-grid">
            <TextField label={t("req.area")} name="area" required inputMode="numeric" value={form.area} onChange={(e) => set("area", e.target.value)} onBlur={blur("area")} error={show("area")} />
            <TextField label={t("req.budget")} name="budget" required inputMode="numeric" value={form.budget} onChange={(e) => set("budget", e.target.value)} onBlur={blur("budget")} error={show("budget")} />
            <TextField label={t("req.move_in")} name="moveIn" type="date" required value={form.moveIn} onChange={(e) => set("moveIn", e.target.value)} onBlur={blur("moveIn")} error={show("moveIn")} />
            <TextField label={t("req.min_height")} name="height" required inputMode="decimal" value={form.height} onChange={(e) => set("height", e.target.value)} onBlur={blur("height")} error={show("height")} />
            <SelectField label={t("req.dock_need")} name="dock" required value={form.dock} onChange={(e) => set("dock", e.target.value as Form["dock"])} onBlur={blur("dock")} error={show("dock")} options={[{ value: "", label: "Choisir" }, { value: "Oui", label: t("prop.yes") }, { value: "Non", label: t("prop.no") }]} />
            <SelectField label={t("req.trucks_need")} name="trucks" required value={form.trucks} onChange={(e) => set("trucks", e.target.value as Form["trucks"])} onBlur={blur("trucks")} error={show("trucks")} options={[{ value: "", label: "Choisir" }, { value: "Oui", label: t("prop.yes") }, { value: "Non", label: t("prop.no") }]} />
            <TextAreaField label={t("req.message")} name="message" required className="span-2" value={form.message} onChange={(e) => set("message", e.target.value)} onBlur={blur("message")} error={show("message")} />
          </div>
        </fieldset>
        <div className="form-section">
          <CheckboxField
            name="consent"
            required
            checked={form.consent}
            onChange={(v) => set("consent", v)}
            error={show("consent")}
            label={
              <>
                {t("req.consent")}{" "}
                <Link to="/confidentialite" target="_blank">
                  {t("req.privacy_link")}
                  <span className="sr-only"> (s'ouvre dans un nouvel onglet)</span>
                </Link>
              </>
            }
          />
          <CheckboxField name="newsletter" checked={form.newsletter} onChange={(v) => set("newsletter", v)} label={t("req.newsletter")} />
        </div>
        <div className="button-row">
          <ButtonLink to={`/bien/${p.ref}`} variant="secondary" icon="back">
            {t("req.back")}
          </ButtonLink>
          <Button type="submit" iconRight="send">
            {t("req.send")}
          </Button>
        </div>
      </form>
    </div>
  );
}

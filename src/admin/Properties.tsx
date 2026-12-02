import { DragEvent, useEffect, useMemo, useRef, useState } from "react";
import { CANTONS, Contact, ContactRole, fullTitle, PHOTO_LIBRARY, Property, PROPERTY_TYPES, PropertyType, PublicationStatus, SITUATIONS, Situation, TYPE_LABEL } from "../lib/data";
import { fmtDate } from "../lib/format";
import { navigate } from "../lib/router";
import { useStore } from "../lib/store";
import { Alert, Badge, Breadcrumb, Button, ButtonLink, CheckboxField, EmptyState, Icon, Link, Modal, SelectField, Skeleton, TextAreaField, TextField, useLoading, usePageTitle } from "../ui";
import { Gallery, SummaryList } from "../public/PropertyPage";
import { openBrochure } from "../lib/brochure";
import { NotFound } from "../public/Pages";
import { AdminHeader, contactName } from "./shared";

const STATUSES: PublicationStatus[] = ["Publiée", "Brouillon", "Dépubliée", "Archivée"];

/* Situation d'un bien : pastille neutre avec icône (coche, cadenas, boîte), comme sur le site publié. */
function SituationBadge({ situation }: { situation: Situation }) {
  const icon = situation === "Disponible" ? "checkCircle" : situation === "Loué" ? "lock" : "archive";
  return (
    <span className="badge badge-neutral">
      <Icon name={icon} size={17} />
      {situation}
    </span>
  );
}

export function PropertiesList() {
  const { db, update, toast, log } = useStore();
  usePageTitle("Biens et annonces – Back-office");
  const [status, setStatus] = useState<string>("");
  const [q, setQ] = useState("");
  const [confirm, setConfirm] = useState<{ p: Property; action: "unpublish" | "archive" } | null>(null);
  const loading = useLoading(400);
  const rows = db.properties
    .filter((p) => !status || p.status === status)
    .filter((p) => `${p.ref} ${fullTitle(p)}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => b.ref.localeCompare(a.ref));

  const setPropStatus = (p: Property, s: PublicationStatus, message: string) => {
    update((d) => ({ ...d, properties: d.properties.map((x) => (x.ref === p.ref ? { ...x, status: s } : x)) }));
    log("Modification", `${p.ref} : statut « ${s} »`);
    toast(message, s === "Publiée" ? { action: { label: "Voir sur le site", onClick: () => navigate(`/bien/${p.ref}`) } } : undefined);
  };
  const duplicate = (p: Property) => {
    const max = Math.max(...db.properties.map((x) => Number(x.ref.split("-")[2])));
    const ref = `LG-2027-${String(max + 1).padStart(3, "0")}`;
    // La copie ne reprend pas les liens avec les clients : ils se redéfinissent dans la fiche.
    update((d) => ({ ...d, properties: [...d.properties, { ...p, ref, status: "Brouillon", createdAt: new Date().toISOString(), label: `${p.label} (copie)`, ownerId: undefined, tenantId: undefined, buyerId: undefined, situation: "Disponible", situationHistory: [{ at: new Date().toISOString(), situation: "Disponible" }] }] }));
    log("Modification", `Annonce ${p.ref} dupliquée en ${ref}`);
    toast(`Annonce dupliquée : ${ref} créée en brouillon.`, { action: { label: "Modifier la copie", onClick: () => navigate(`/admin/biens/${ref}/modifier`) } });
  };

  return (
    <>
      <AdminHeader
        title="Biens et annonces"
        intro={`${db.properties.filter((p) => p.status === "Publiée").length} annonces publiées sur ${db.properties.length} biens.`}
        actions={<ButtonLink to="/admin/biens/nouveau" icon="plus">Nouvelle annonce</ButtonLink>}
      />
      <div className="toolbar">
        <div className="filter-group" role="group" aria-label="Filtrer par statut">
          <button type="button" className="chip" aria-pressed={!status} onClick={() => setStatus("")}>Tous ({db.properties.length})</button>
          {STATUSES.map((s) => (
            <button key={s} type="button" className="chip" aria-pressed={status === s} onClick={() => setStatus(s)}>
              {s} ({db.properties.filter((p) => p.status === s).length})
            </button>
          ))}
        </div>
        <div className="toolbar-fields">
          <TextField className="search-wide" label="Rechercher" name="prop-search" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Référence, titre, localité" />
        </div>
      </div>
      {loading ? (
        <Skeleton rows={5} variant="row" />
      ) : rows.length === 0 ? (
        <EmptyState title="Aucun bien ne correspond" text="Modifiez le filtre ou créez une nouvelle annonce." icon="building">
          <ButtonLink to="/admin/biens/nouveau" icon="plus">Nouvelle annonce</ButtonLink>
        </EmptyState>
      ) : (
        <div className="table-wrap">
          <table className="table table-cards">
            <caption className="sr-only">Liste des biens ({rows.length})</caption>
            <thead>
              <tr>
                <th scope="col">Vignette</th>
                <th scope="col">Référence</th>
                <th scope="col">Titre</th>
                <th scope="col">Type</th>
                <th scope="col">Transaction</th>
                <th scope="col">Statut</th>
                <th scope="col">Situation</th>
                <th scope="col">Demandes</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.ref}>
                  <td>{p.photos[0] ? <img className="thumb-sm" src={p.photos[0].src} alt={p.photos[0].alt} /> : <span className="muted">Aucune</span>}</td>
                  <td className="nowrap">{p.ref}</td>
                  <td><Link to={`/admin/biens/${p.ref}/modifier`}>{fullTitle(p)}</Link></td>
                  <td>{p.type}</td>
                  <td>{p.transaction}</td>
                  <td><Badge status={p.status} /></td>
                  <td><SituationBadge situation={p.situation} /></td>
                  <td>{db.requests.filter((r) => r.propertyRef === p.ref).length}</td>
                  <td>
                    <div className="row-actions">
                      <ButtonLink to={`/admin/biens/${p.ref}/modifier`} variant="secondary" icon="edit" aria-label={`Modifier ${p.ref}`}>Modifier</ButtonLink>
                      {p.status === "Publiée" ? (
                        <Button variant="secondary" icon="eyeOff" onClick={() => setConfirm({ p, action: "unpublish" })} aria-label={`Dépublier ${p.ref}`}>Dépublier</Button>
                      ) : (
                        <Button icon="eye" onClick={() => setPropStatus(p, "Publiée", `L'annonce ${p.ref} est publiée sur le site public.`)} aria-label={`Publier ${p.ref}`}>Publier</Button>
                      )}
                      <Button variant="secondary" icon="copy" onClick={() => duplicate(p)} aria-label={`Dupliquer ${p.ref}`}>Dupliquer</Button>
                      {p.status !== "Archivée" && (
                        <Button variant="danger" icon="archive" onClick={() => setConfirm({ p, action: "archive" })} aria-label={`Archiver ${p.ref}`}>Archiver</Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {confirm && (
        <Modal
          title={confirm.action === "unpublish" ? "Dépublier l'annonce ?" : "Archiver l'annonce ?"}
          tone="danger"
          onClose={() => setConfirm(null)}
          actions={
            <>
              <Button variant="secondary" onClick={() => setConfirm(null)}>Annuler</Button>
              <Button
                variant="danger"
                onClick={() => {
                  if (confirm.action === "unpublish") setPropStatus(confirm.p, "Dépubliée", `L'annonce ${confirm.p.ref} est dépubliée : elle n'apparaît plus sur le site.`);
                  else setPropStatus(confirm.p, "Archivée", `L'annonce ${confirm.p.ref} est archivée.`);
                  setConfirm(null);
                }}
              >
                {confirm.action === "unpublish" ? "Confirmer la dépublication" : "Confirmer l'archivage"}
              </Button>
            </>
          }
        >
          <p>
            <strong>{fullTitle(confirm.p)}</strong> ({confirm.p.ref}) {confirm.action === "unpublish" ? "disparaîtra des résultats du site public. Vous pourrez la republier à tout moment." : "sera retirée du site et de la liste active. Vous pourrez la republier plus tard."}
          </p>
        </Modal>
      )}
    </>
  );
}

const STEPS = ["Informations", "Caractéristiques", "Photos, plans et documents", "Aperçu"];

/** Total des surfaces par usage (m²). */
function metreTotal(list: { usage: string; m2: number }[] = []): number {
  return list.reduce((sum, u) => sum + (Number(u.m2) || 0), 0);
}

const MAX_PLAN_BYTES = 4 * 1024 * 1024;

/** Recherche d'un client (par nom, société ou e-mail) pour le lier au bien selon son rôle. */
function ClientSearchField({ label, name, role, contacts, value, onChange }: { label: string; name: string; role: ContactRole; contacts: Contact[]; value?: string; onChange: (id: string | undefined) => void }) {
  const [q, setQ] = useState("");
  const selected = contacts.find((c) => c.id === value);
  const term = q.trim().toLowerCase();
  const matches = term
    ? contacts.filter((c) => c.roles.includes(role) && `${contactName(c)} ${c.company} ${c.email}`.toLowerCase().includes(term)).slice(0, 6)
    : [];
  return (
    <div className="stack span-2">
      <TextField label={label} name={`${name}-search`} type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nom, société ou e-mail" autoComplete="off" />
      {selected ? (
        <div className="inline-form spaced-action">
          <span>Client lié : <strong>{contactName(selected)}</strong></span>
          <Button variant="secondary" icon="trash" onClick={() => onChange(undefined)}>Retirer</Button>
        </div>
      ) : (
        <p className="muted">Aucun client lié.</p>
      )}
      {term && matches.length > 0 && (
        <ul className="row-list">
          {matches.map((c) => (
            <li key={c.id} className="row-item">
              <span>{contactName(c)} · {c.company}</span>
              <Button variant="secondary" onClick={() => { onChange(c.id); setQ(""); }}>Choisir</Button>
            </li>
          ))}
        </ul>
      )}
      {term && matches.length === 0 && <p className="muted">Aucun client de ce rôle ne correspond.</p>}
    </div>
  );
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => resolve(reader.result as string);
    reader.readAsDataURL(file);
  });
}

function resizeImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        const scale = Math.min(1, 1200 / img.width);
        const canvas = document.createElement("canvas");
        canvas.width = img.width * scale;
        canvas.height = img.height * scale;
        canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.78));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

/** Brouillon en cours d'édition, gardé dans le navigateur pour ne pas tout perdre en quittant la page. */
function loadDraft(key: string): { draft: Property; step: number } | null {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as { draft: Property; step: number }) : null;
  } catch {
    return null;
  }
}

export function PropertyEditor({ refId }: { refId?: string }) {
  const { db, update, toast, log } = useStore();
  const existing = refId ? db.properties.find((p) => p.ref === refId) : undefined;
  const newRef = useMemo(() => `LG-2027-${String(Math.max(...db.properties.map((x) => Number(x.ref.split("-")[2]))) + 1).padStart(3, "0")}`, [db.properties]);
  const draftKey = `lgroup-brouillon-annonce-${refId ?? "nouvelle"}`;
  const [draft, setDraft] = useState<Property>(
    () =>
      loadDraft(draftKey)?.draft ?? existing ?? {
        ref: newRef, type: "Dépôt", transaction: "Location", label: "", area: 0, price: null, priceUnit: "m2an", charges: "", address: "", locality: "", canton: "GE",
        lat: 46.2044, lng: 6.1432, availableFrom: null, height: 0, floorLoad: 0, docks: 0, trucks: false, parking: 0, equipment: "", description: "", photos: [], docs: [],
        status: "Brouillon", createdAt: new Date().toISOString(), situation: "Disponible",
      },
  );
  const [step, setStep] = useState(() => loadDraft(draftKey)?.step ?? 0);
  useEffect(() => {
    try {
      window.localStorage.setItem(draftKey, JSON.stringify({ draft, step }));
    } catch {
      // Stockage plein ou désactivé : l'édition continue, le brouillon n'est simplement pas gardé.
    }
  }, [draft, step, draftKey]);
  const savedRef = useRef(false);
  const docInput = useRef<HTMLInputElement>(null);
  const latest = useRef({ draft, step, existing, draftKey });
  latest.current = { draft, step, existing, draftKey };
  useEffect(() => {
    // En quittant une nouvelle annonce non enregistrée, elle est gardée comme brouillon dans la liste.
    return () => {
      const { draft: d, step: s, existing: ex, draftKey: key } = latest.current;
      if (savedRef.current || (ex && ex.status !== "Brouillon") || !d.label.trim()) return;
      const brouillon: Property = { ...d, status: "Brouillon", situationHistory: d.situationHistory ?? [], priceUnit: d.transaction === "Vente" ? "total" : "m2an" };
      update((db) => ({ ...db, properties: db.properties.some((p) => p.ref === brouillon.ref) ? db.properties.map((p) => (p.ref === brouillon.ref ? brouillon : p)) : [...db.properties, brouillon] }));
      try {
        window.localStorage.setItem(`lgroup-brouillon-annonce-${d.ref}`, JSON.stringify({ draft: d, step: s }));
        window.localStorage.removeItem(key);
      } catch {
        // Stockage indisponible : le brouillon reste dans la liste, sans l'étape en cours.
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [tried, setTried] = useState<boolean[]>([false, false, false, false]);
  const [dragOver, setDragOver] = useState(false);
  const [libraryPick, setLibraryPick] = useState<string>("warehouse");
  const [docInternal, setDocInternal] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const planInput = useRef<HTMLInputElement>(null);
  const annexInput = useRef<HTMLInputElement>(null);
  const stepHeading = useRef<HTMLHeadingElement>(null);
  usePageTitle(existing ? `Modifier ${existing.ref}` : "Nouvelle annonce");
  if (refId && !existing) return <NotFound text="Ce bien n'existe pas." />;

  const set = <K extends keyof Property>(k: K, v: Property[K]) => setDraft((d) => ({ ...d, [k]: v }));
  const stepErrors = (i: number): Record<string, string> => {
    const e: Record<string, string> = {};
    if (i === 0) {
      if (!draft.label.trim()) e.label = "Indiquez le titre de l'annonce, par exemple « Dépôt logistique ».";
      if (!draft.address.trim()) e.address = "Indiquez l'adresse du bien.";
      if (!draft.locality.trim()) e.locality = "Indiquez la localité.";
      if (!draft.area || draft.area <= 0) e.area = "Indiquez une surface supérieure à 0 m².";
    }
    if (i === 2) {
      if (draft.photos.length === 0) e.photos = "Ajoutez au moins une photo.";
      draft.photos.forEach((p, k) => {
        if (!p.alt.trim()) e[`alt-${k}`] = "Le texte alternatif est obligatoire : décrivez ce que montre la photo.";
      });
    }
    return e;
  };
  const errs = stepErrors(step);
  const show = (k: string) => (tried[step] ? errs[k] : undefined);
  const goTo = (i: number) => {
    setStep(i);
    window.setTimeout(() => stepHeading.current?.focus(), 0);
  };
  const next = () => {
    setTried((t) => t.map((v, i) => (i === step ? true : v)));
    if (Object.keys(errs).length) return;
    goTo(step + 1);
  };
  const save = (status: PublicationStatus) => {
    if (status === "Publiée") {
      const bad = [0, 2].find((i) => Object.keys(stepErrors(i)).length);
      if (bad !== undefined) {
        setTried((t) => t.map((v, i) => (i === bad ? true : v)));
        goTo(bad);
        toast(`Impossible de publier : complétez l'étape « ${STEPS[bad]} ».`, { tone: "error" });
        return;
      }
    } else if (!draft.label.trim()) {
      setTried((t) => t.map((v, i) => (i === 0 ? true : v)));
      goTo(0);
      toast("Indiquez au moins un titre pour enregistrer le brouillon.", { tone: "error" });
      return;
    }
    // Historique des situations : une entrée à chaque changement de situation (sert aux statistiques d'occupation).
    const now = new Date().toISOString();
    const history = existing !== undefined && existing.situation === draft.situation ? existing.situationHistory ?? [] : [...(existing?.situationHistory ?? []), { at: now, situation: draft.situation }];
    const final = { ...draft, status, situationHistory: history, priceUnit: draft.transaction === "Vente" ? ("total" as const) : ("m2an" as const) };
    savedRef.current = true;
    try {
      window.localStorage.removeItem(draftKey);
    } catch {
      // Rien à nettoyer si le stockage n'est pas disponible.
    }
    update((d) => ({ ...d, properties: existing ? d.properties.map((p) => (p.ref === final.ref ? final : p)) : [...d.properties, final] }));
    log("Modification", `${existing ? "Modification" : "Création"} de l'annonce ${final.ref} (${status})`);
    toast(status === "Publiée" ? `L'annonce ${final.ref} est publiée : elle est visible sur le site public.` : `L'annonce ${final.ref} est enregistrée comme brouillon.`, status === "Publiée" ? { action: { label: "Voir sur le site", onClick: () => navigate(`/bien/${final.ref}`) } } : undefined);
    navigate("/admin/biens");
  };
  const addFiles = async (files: FileList | null) => {
    if (!files) return;
    const images = Array.from(files).filter((f) => f.type.startsWith("image/"));
    if (!images.length) return toast("Seules les images (JPG, PNG, WebP) peuvent être ajoutées comme photos.", { tone: "error" });
    const added = await Promise.all(images.map(async (f) => ({ src: await resizeImage(f), alt: "" })));
    setDraft((d) => ({ ...d, photos: [...d.photos, ...added] }));
    toast(`${added.length} photo(s) ajoutée(s). Renseignez le texte alternatif de chacune.`, { tone: "info" });
  };
  const move = (i: number, dir: -1 | 1) => {
    const photos = [...draft.photos];
    const j = i + dir;
    if (j < 0 || j >= photos.length) return;
    [photos[i], photos[j]] = [photos[j], photos[i]];
    set("photos", photos);
  };
  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    addFiles(e.dataTransfer.files);
  };

  return (
    <>
      <Breadcrumb items={[{ label: "Tableau de bord", to: "/admin" }, { label: "Biens et annonces", to: "/admin/biens" }, { label: existing ? `Modifier ${existing.ref}` : "Nouvelle annonce" }]} />
      <AdminHeader eyebrow={`Référence ${draft.ref}`} title={existing ? `Modifier l'annonce ${existing.ref}` : "Nouvelle annonce"} intro={existing ? <Badge status={existing.status} /> : undefined} />
      <nav aria-label="Étapes de l'annonce">
        <ol className="stepper">
          {STEPS.map((s, i) => (
            <li key={s} className={i === step ? "step-current" : i < step ? "step-done" : ""} aria-current={i === step ? "step" : undefined}>
              <button type="button" onClick={() => (i <= step ? goTo(i) : next())}>
                <span className="step-num">{i < step ? <Icon name="check" size={16} /> : i + 1}</span>
                <span>{s}</span>
              </button>
            </li>
          ))}
        </ol>
      </nav>
      <section className="panel" aria-labelledby="step-h">
        <p className="step-progress">Étape {step + 1} sur 4</p>
        <h2 id="step-h" ref={stepHeading} tabIndex={-1}>{STEPS[step]}</h2>

        {step === 0 && (
          <div className="form-grid">
            <SelectField label="Transaction" name="e-tx" required value={draft.transaction} onChange={(e) => set("transaction", e.target.value as Property["transaction"])} options={["Location", "Vente"]} />
            <SelectField label="Type de bien" name="e-type" required value={draft.type} onChange={(e) => set("type", e.target.value as PropertyType)} options={PROPERTY_TYPES.map((t) => ({ value: t, label: TYPE_LABEL[t] }))} />
            <TextField label="Titre de l'annonce" name="e-label" required className="span-2 hint-below" value={draft.label} onChange={(e) => set("label", e.target.value)} error={show("label")} hint="Le titre complet est composé automatiquement : « Titre de X m² à Localité »." />
            <TextField label="Adresse" name="e-address" required value={draft.address} onChange={(e) => set("address", e.target.value)} error={show("address")} autoComplete="street-address" />
            <TextField label="Localité" name="e-locality" required value={draft.locality} onChange={(e) => set("locality", e.target.value)} error={show("locality")} />
            <SelectField label="Canton" name="e-canton" value={draft.canton} onChange={(e) => set("canton", e.target.value)} options={CANTONS.map(([code]) => code)} />
            <TextField label="Surface (m²)" name="e-area" required inputMode="numeric" value={draft.area || ""} onChange={(e) => set("area", Number(e.target.value.replace(/\D/g, "")))} error={show("area")} />
            <TextField className="hint-below" label={draft.transaction === "Vente" ? "Prix de vente (CHF)" : "Loyer (CHF/m²/an)"} name="e-price" inputMode="numeric" value={draft.price ?? ""} onChange={(e) => set("price", e.target.value ? Number(e.target.value.replace(/\D/g, "")) : null)} hint="Laissez vide pour afficher « Prix à définir »." />
            <TextField label="Charges" name="e-charges" value={draft.charges} onChange={(e) => set("charges", e.target.value)} placeholder="Ex. 25 CHF/m²/an" />
            <TextField className="hint-below" label="Disponible à partir du" name="e-avail" type="date" value={draft.availableFrom ?? ""} onChange={(e) => set("availableFrom", e.target.value || null)} hint="Laissez vide si disponible immédiatement." />
            <SelectField label="Situation (visible par le client lié)" name="e-situation" value={draft.situation} onChange={(e) => set("situation", e.target.value as Situation)} options={SITUATIONS} />
            <div className="span-2">
              <p className="muted">Un client ne voit que les biens liés à ses rôles : propriétaire (bien confié), locataire (bien loué) ou acquéreur (bien acheté). Il voit alors la situation du bien.</p>
              <h3>Historique des situations</h3>
              {(draft.situationHistory ?? []).length ? (
                <ul className="row-list">
                  {[...(draft.situationHistory ?? [])].reverse().map((h, k) => (
                    <li key={k} className="row-item">
                      <p className="row-title">{h.situation}</p>
                      <p className="muted">le {fmtDate(h.at)}</p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="muted">Aucun changement enregistré.</p>
              )}
            </div>
            <ClientSearchField label="Client propriétaire" name="e-owner" role="Propriétaire" contacts={db.contacts} value={draft.ownerId} onChange={(id) => set("ownerId", id)} />
            <ClientSearchField label="Client locataire" name="e-tenant" role="Locataire" contacts={db.contacts} value={draft.tenantId} onChange={(id) => set("tenantId", id)} />
            <ClientSearchField label="Client acquéreur" name="e-buyer" role="Acquéreur" contacts={db.contacts} value={draft.buyerId} onChange={(id) => set("buyerId", id)} />
            {draft.ownerId || draft.tenantId || draft.buyerId ? (
              <fieldset className="form-section span-2">
                <legend>Documents à afficher au client</legend>
                <p className="muted">Ces documents apparaissent dans l'espace client des clients liés à ce bien, sauf s'ils sont marqués comme internes.</p>
                <div className="inline-form">
                  <input
                    ref={docInput}
                    type="file"
                    accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png,.webp"
                    multiple
                    className="sr-only"
                    onChange={async (e) => {
                      const files = Array.from(e.target.files ?? []);
                      e.target.value = "";
                      const tooBig = files.filter((f) => f.size > MAX_PLAN_BYTES);
                      if (tooBig.length) toast(`Fichier trop lourd (4 Mo maximum) : ${tooBig.map((f) => f.name).join(", ")}`, { tone: "error" });
                      const added = await Promise.all(files.filter((f) => f.size <= MAX_PLAN_BYTES).map(async (f, i) => ({ id: `doc-${Date.now()}-${i}`, name: f.name, internal: docInternal, src: await readFileAsDataUrl(f) })));
                      if (added.length) setDraft((d) => ({ ...d, docs: [...d.docs, ...added] }));
                    }}
                  />
                  <Button variant="secondary" icon="upload" onClick={() => docInput.current?.click()}>
                    Choisir un document
                  </Button>
                  <CheckboxField name="doc-internal" checked={docInternal} onChange={setDocInternal} label="Document interne (jamais visible par le client)" />
                </div>
                {draft.docs.length > 0 && (
                  <ul className="row-list">
                    {draft.docs.map((d) => (
                      <li key={d.id} className="row-item">
                        <p className="row-title"><Icon name="file" /> {d.name}</p>
                        <span className={`badge ${d.internal ? "badge-wait" : "badge-neutral"}`}><Icon name={d.internal ? "lock" : "eye"} size={17} />{d.internal ? "Interne" : "Visible client"}</span>
                        <Button variant="danger" icon="trash" onClick={() => set("docs", draft.docs.filter((x) => x.id !== d.id))} aria-label={`Retirer ${d.name}`}>Retirer</Button>
                      </li>
                    ))}
                  </ul>
                )}
              </fieldset>
            ) : (
              <p className="muted span-2">Liez un client ci-dessus pour ajouter des documents à lui afficher.</p>
            )}
          </div>
        )}

        {step === 1 && (
          <div className="form-grid">
            <TextField label="Hauteur sous plafond (m)" name="e-height" inputMode="decimal" value={draft.height || ""} onChange={(e) => set("height", Number(e.target.value.replace(",", ".")) || 0)} />
            <TextField label="Charge au sol (kg/m²)" name="e-load" inputMode="numeric" value={draft.floorLoad || ""} onChange={(e) => set("floorLoad", Number(e.target.value.replace(/\D/g, "")))} />
            <TextField label="Nombre de quais de chargement" name="e-docks" inputMode="numeric" value={draft.docks || ""} onChange={(e) => set("docks", Number(e.target.value.replace(/\D/g, "")))} />
            <TextField label="Places de parc" name="e-parking" inputMode="numeric" value={draft.parking || ""} onChange={(e) => set("parking", Number(e.target.value.replace(/\D/g, "")))} />
            <div className="span-2">
              <CheckboxField name="e-trucks" checked={draft.trucks} onChange={(v) => set("trucks", v)} label="Accès poids lourds" />
            </div>
            <TextField label="Types de camions acceptés" name="e-truck-types" className="span-2" value={draft.truckTypes ?? ""} onChange={(e) => set("truckTypes", e.target.value)} placeholder="Ex. semi-remorque, porteur" />
            <TextField label="Équipements" name="e-equipment" className="span-2" value={draft.equipment} onChange={(e) => set("equipment", e.target.value)} placeholder="Ex. porte sectionnelle, sprinklers, bureau" />
            <TextAreaField label="Description" name="e-desc" className="span-2" rows={7} value={draft.description} onChange={(e) => set("description", e.target.value)} hint="Séparez les paragraphes par une ligne vide." />
          </div>
        )}

        {step === 2 && (
          <div className="stack-lg">
            <div
              className={`dropzone ${dragOver ? "dropzone-over" : ""} ${show("photos") ? "dropzone-error" : ""}`}
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={onDrop}
            >
              <Icon name="upload" size={32} />
              <p className="dropzone-title">Glissez-déposez vos photos et plans ici</p>
              <p>JPG, PNG ou WebP. Les images sont redimensionnées automatiquement.</p>
              <input ref={fileInput} id="file-input" type="file" accept="image/*" multiple className="sr-only" onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
              <Button variant="secondary" icon="image" onClick={() => fileInput.current?.click()}>Choisir des fichiers</Button>
            </div>
            {show("photos") && <p className="field-error"><Icon name="alert" size={18} />{show("photos")}</p>}
            <div className="inline-form">
              <SelectField label="Ou ajouter une photo de la photothèque L-GROUP" name="e-lib" value={libraryPick} onChange={(e) => setLibraryPick(e.target.value)} options={Object.entries(PHOTO_LIBRARY).map(([k, v]) => ({ value: k, label: v.alt }))} />
              <Button variant="secondary" icon="plus" onClick={() => set("photos", [...draft.photos, { src: PHOTO_LIBRARY[libraryPick as keyof typeof PHOTO_LIBRARY].src, alt: "" }])}>Ajouter</Button>
            </div>
            <SelectField
              label="Plans (facultatif)"
              name="e-plans"
              value={draft.plansMode ?? "none"}
              onChange={(e) => set("plansMode", e.target.value as Property["plansMode"])}
              options={[
                { value: "none", label: "Aucun plan" },
                { value: "images", label: "Plans intégrés aux photos de l'annonce" },
                { value: "site", label: "Plans téléchargeables sur le site (PDF)" },
                { value: "demande", label: "Plans disponibles sur demande" },
              ]}
            />
            {draft.plansMode === "site" && (
              <div className="stack">
                <input
                  ref={planInput}
                  type="file"
                  accept="application/pdf"
                  multiple
                  className="sr-only"
                  onChange={async (e) => {
                    const files = Array.from(e.target.files ?? []);
                    e.target.value = "";
                    const tooBig = files.filter((f) => f.size > MAX_PLAN_BYTES);
                    if (tooBig.length) toast(`Fichier trop lourd (4 Mo maximum) : ${tooBig.map((f) => f.name).join(", ")}`, { tone: "error" });
                    const added = await Promise.all(files.filter((f) => f.size <= MAX_PLAN_BYTES).map(async (f) => ({ name: f.name, src: await readFileAsDataUrl(f) })));
                    if (added.length) set("plansFiles", [...(draft.plansFiles ?? []), ...added]);
                  }}
                />
                <Button variant="secondary" icon="plus" onClick={() => planInput.current?.click()}>Ajouter des plans (PDF)</Button>
                {(draft.plansFiles ?? []).map((f, i) => (
                  <div key={i} className="inline-form spaced-action">
                    <span>{f.name}</span>
                    <Button variant="secondary" icon="trash" onClick={() => set("plansFiles", (draft.plansFiles ?? []).filter((_, k) => k !== i))}>Retirer</Button>
                  </div>
                ))}
              </div>
            )}
            <div className="stack">
              <p className="eyebrow">Annexes de la plaquette (non publiées sur le site)</p>
              <p className="muted">Ajoutez ici des images visibles seulement dans la plaquette PDF, par exemple des captures de comparatifs. Les fichiers DWG ne sont pas acceptés.</p>
              <input
                ref={annexInput}
                type="file"
                accept="image/*"
                multiple
                className="sr-only"
                onChange={async (e) => {
                  const files = Array.from(e.target.files ?? []);
                  e.target.value = "";
                  const added = await Promise.all(files.map(async (f) => ({ src: await resizeImage(f), caption: "" })));
                  set("annexes", [...(draft.annexes ?? []), ...added]);
                }}
              />
              <Button variant="secondary" icon="image" onClick={() => annexInput.current?.click()}>Ajouter des annexes</Button>
              {(draft.annexes ?? []).map((a, i) => (
                <div key={i} className="inline-form spaced-action">
                  <img src={a.src} alt="" width={96} />
                  <TextField label="Légende" name={`annex-${i}`} value={a.caption} onChange={(e) => set("annexes", (draft.annexes ?? []).map((x, k) => (k === i ? { ...x, caption: e.target.value } : x)))} />
                  <Button variant="secondary" icon="trash" onClick={() => set("annexes", (draft.annexes ?? []).filter((_, k) => k !== i))}>Retirer</Button>
                </div>
              ))}
            </div>
            <div className="stack">
              <p className="eyebrow">Répartition des surfaces par usage</p>
              <p className="muted">Indiquez la surface utilisable pour chaque usage, par exemple le stockage ou les bureaux. Visible dans la plaquette PDF et dans le back-office, pas sur le site.</p>
              {(draft.planMetre ?? []).map((u, i) => (
                <div key={i} className="inline-form spaced-action">
                  <TextField label="Usage" name={`metre-usage-${i}`} value={u.usage} onChange={(e) => set("planMetre", (draft.planMetre ?? []).map((x, k) => (k === i ? { ...x, usage: e.target.value } : x)))} />
                  <TextField label="Surface (m²)" name={`metre-m2-${i}`} inputMode="decimal" value={String(u.m2 || "")} onChange={(e) => set("planMetre", (draft.planMetre ?? []).map((x, k) => (k === i ? { ...x, m2: Number(e.target.value.replace(",", ".")) || 0 } : x)))} />
                  <Button variant="secondary" icon="trash" onClick={() => set("planMetre", (draft.planMetre ?? []).filter((_, k) => k !== i))}>Retirer</Button>
                </div>
              ))}
              <Button variant="secondary" icon="plus" onClick={() => set("planMetre", [...(draft.planMetre ?? []), { usage: "", m2: 0 }])}>Ajouter un usage</Button>
              {(draft.planMetre ?? []).length > 0 && (
                <p className="muted">
                  Total : {metreTotal(draft.planMetre)} m²
                  {draft.area && metreTotal(draft.planMetre) !== draft.area ? ` · la surface du bien est de ${draft.area} m²` : " · correspond à la surface du bien"}
                </p>
              )}
            </div>
            {draft.photos.length > 0 && (
              <ol className="photo-list" aria-label="Photos de l'annonce, dans l'ordre d'affichage">
                {draft.photos.map((ph, i) => (
                  <li key={i} className="photo-item">
                    <img src={ph.src} alt={ph.alt || `Photo ${i + 1} (texte alternatif à compléter)`} />
                    <div className="photo-fields">
                      <p className="photo-pos">Photo {i + 1} sur {draft.photos.length}{i === 0 && " – photo principale"}</p>
                      <TextField label="Texte alternatif" name={`alt-${i}`} required value={ph.alt} onChange={(e) => set("photos", draft.photos.map((x, k) => (k === i ? { ...x, alt: e.target.value } : x)))} error={show(`alt-${i}`)} placeholder="Ex. Quai de chargement couvert avec niveleur" />
                      <div className="row-actions">
                        <Button variant="secondary" icon="arrowUp" disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Monter la photo ${i + 1}`}>Monter</Button>
                        <Button variant="secondary" icon="arrowDown" disabled={i === draft.photos.length - 1} onClick={() => move(i, 1)} aria-label={`Descendre la photo ${i + 1}`}>Descendre</Button>
                        <Button variant="danger" icon="trash" onClick={() => set("photos", draft.photos.filter((_, k) => k !== i))} aria-label={`Retirer la photo ${i + 1}`}>Retirer</Button>
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </div>
        )}

        {step === 3 && (
          <div className="preview">
            <Alert tone="info">Aperçu de la fiche telle qu&apos;elle apparaîtra sur le site public.</Alert>
            <div className="preview-frame">
              {draft.photos.length ? <Gallery p={draft} /> : <p className="muted">Aucune photo</p>}
              <p className="eyebrow">{TYPE_LABEL[draft.type]} · {draft.transaction} · Réf. {draft.ref}</p>
              <p className="preview-title">{fullTitle(draft)}</p>
              <p><Icon name="pin" size={18} /> {draft.address}, {draft.locality} ({draft.canton})</p>
              <div className="summary-card"><SummaryList p={draft} /></div>
              {draft.description.split("\n\n").map((t, i) => <p key={i}>{t}</p>)}
            </div>
            <Button variant="secondary" icon="file" onClick={() => (openBrochure(draft) ? toast(`La plaquette du bien ${draft.ref} s'ouvre : enregistrez-la en PDF`) : toast("Autorisez les fenêtres surgissantes pour ce site"))}>Générer la plaquette PDF</Button>
          </div>
        )}

        <div className="wizard-actions">
          <div className="button-row">
            {step > 0 ? <Button variant="secondary" icon="chevronLeft" onClick={() => goTo(step - 1)}>Étape précédente</Button> : <ButtonLink to="/admin/biens" variant="secondary" icon="back">Retour à la liste</ButtonLink>}
          </div>
          <div className="button-row">
            <Button variant="secondary" icon="edit" onClick={() => save("Brouillon")}>Enregistrer comme brouillon</Button>
            {step < 3 ? <Button iconRight="chevronRight" onClick={next}>Étape suivante</Button> : <Button icon="eye" onClick={() => save("Publiée")}>Publier</Button>}
          </div>
        </div>
      </section>
    </>
  );
}

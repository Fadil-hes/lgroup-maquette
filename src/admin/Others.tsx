import { useState } from "react";
import { ADMIN_PASSWORD, Admin, ContentKey, Lang, localizedText, PageKey, pageOverride, PHOTO_LIBRARY, SiteContent } from "../lib/data";
import { tFr } from "../lib/i18n";
import { RULES } from "../client/Client";
import { downloadCsv, downloadExcel, fmtDate, fmtLong, fmtTime, isoDay, num } from "../lib/format";
import { navigate, Route } from "../lib/router";
import { useStore } from "../lib/store";
import { Alert, Badge, Button, EmptyState, Icon, Modal, SelectField, Switch, TabPanel, Tabs, TextAreaField, TextField, usePageTitle } from "../ui";
import { AdminHeader, calendarFromQuery, CalendarPanel, contactName, EventModal, PlanFollowupModal } from "./shared";
import { CalendarEvent, ContactRole, Property } from "../lib/data";

export function Followups({ route }: { route: Route }) {
  const { db } = useStore();
  usePageTitle("Relances – Back-office");
  const [planning, setPlanning] = useState(false);
  const [open, setOpen] = useState<CalendarEvent | null>(null);
  const today = isoDay(new Date());
  const upcoming = db.events.filter((e) => e.date >= today).sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));
  return (
    <>
      <AdminHeader title="Relances" intro="Relances et visites planifiées. Les rappels sont envoyés par e-mail entre 8 h et 17 h." actions={<Button icon="plus" onClick={() => setPlanning(true)}>Planifier une relance</Button>} />
      <CalendarPanel basePath="/admin/relances" {...calendarFromQuery(route.query)} />
      <section className="panel" aria-labelledby="up-h">
        <h2 id="up-h">À venir</h2>
        {upcoming.length === 0 ? (
          <EmptyState title="Aucune relance à venir" icon="bell" />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th scope="col">Date</th><th scope="col">Type</th><th scope="col">Contact</th><th scope="col">Bien</th><th scope="col">Note</th><th scope="col">Statut</th><th scope="col">Détail</th></tr></thead>
              <tbody>
                {upcoming.map((e) => {
                  const c = db.contacts.find((x) => x.id === e.contactId);
                  return (
                    <tr key={e.id}>
                      <td className="nowrap">{fmtDate(e.date)} à {e.time}</td>
                      <td>{e.kind}</td>
                      <td>{contactName(c)}</td>
                      <td>{e.propertyRef ?? "—"}</td>
                      <td>{e.note}</td>
                      <td><Badge status={e.done ? "Effectuée" : "À venir"} /></td>
                      <td><Button variant="secondary" onClick={() => setOpen(e)}>Ouvrir</Button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
      {planning && <PlanFollowupModal onClose={() => setPlanning(false)} />}
      {open && <EventModal ev={open} onClose={() => setOpen(null)} />}
    </>
  );
}

type CmsKey = ContentKey;
type CmsFields = { title: string; text: string; image: string; alt: string };

const CMS_PAGES: { id: CmsKey; label: string; to: string; kind: "core" | "service" | "legal" }[] = [
  { id: "home", label: "Accueil", to: "/", kind: "core" },
  { id: "agency", label: "L'agence", to: "/agence", kind: "core" },
  { id: "contact", label: "Contact", to: "/contact", kind: "core" },
  { id: "exterieurs", label: "Location d'espaces", to: "/exterieurs", kind: "service" },
  { id: "logistique", label: "Transports & logistique", to: "/logistique", kind: "service" },
  { id: "stockage", label: "Stockage & stationnements", to: "/stockage", kind: "service" },
  { id: "confidentialite", label: "Politique de confidentialité", to: "/confidentialite", kind: "legal" },
  { id: "conditions", label: "Conditions d'utilisation", to: "/conditions", kind: "legal" },
  { id: "conditions-client", label: "Conditions de l'espace client", to: "/conditions-client", kind: "legal" },
  { id: "mentions-legales", label: "Mentions légales", to: "/mentions-legales", kind: "legal" },
];

/** Textes d'origine (français) affichés quand le champ est laissé vide. */
const CMS_DEFAULTS: Partial<Record<PageKey, { title: string; text: string; image: string }>> = {
  exterieurs: { title: tFr("ext.title"), text: tFr("ext.lead"), image: PHOTO_LIBRARY.yard.src },
  logistique: { title: tFr("log.title"), text: tFr("log.lead"), image: PHOTO_LIBRARY.truck.src },
  stockage: { title: tFr("sto.title"), text: tFr("sto.lead"), image: PHOTO_LIBRARY.warehouse.src },
  confidentialite: { title: tFr("pages.privacy.title"), text: "", image: "" },
  conditions: { title: tFr("pages.terms.title"), text: "", image: "" },
  "conditions-client": { title: "Conditions d'utilisation de l'espace client", text: "", image: "" },
  "mentions-legales": { title: tFr("pages.legal.title"), text: "", image: "" },
};

function readCms(c: SiteContent, id: CmsKey, lang: Lang): CmsFields {
  const tr = localizedText(c, id, lang);
  if (id === "home") return { title: tr.title, text: tr.text, image: c.home.image, alt: c.home.alt };
  if (id === "agency") return { title: tr.title, text: tr.text, image: c.agency.image, alt: c.agency.alt };
  if (id === "contact") return { title: tr.title, text: tr.text, image: "", alt: "" };
  return { title: tr.title, text: tr.text, image: pageOverride(c, id).image, alt: "" };
}

function writeCms(c: SiteContent, id: CmsKey, lang: Lang, f: CmsFields): SiteContent {
  let next = c;
  if (lang === "fr") {
    if (id === "home") next = { ...next, home: { title: f.title, text: f.text, image: f.image, alt: f.alt } };
    else if (id === "agency") next = { ...next, agency: { title: f.title, text: f.text, image: f.image, alt: f.alt } };
    else if (id === "contact") next = { ...next, contact: { title: f.title, text: f.text } };
    else next = { ...next, pages: { ...next.pages, [id]: { title: f.title, text: f.text, image: f.image } } };
    return next;
  }
  // Traduction : titre et texte par langue ; l'image et le texte alternatif restent communs.
  const langMap = { ...next.translations?.[lang], [id]: { title: f.title, text: f.text } };
  next = { ...next, translations: { ...next.translations, [lang]: langMap } };
  if (id === "home") next = { ...next, home: { ...next.home, image: f.image, alt: f.alt } };
  else if (id === "agency") next = { ...next, agency: { ...next.agency, image: f.image, alt: f.alt } };
  else if (id !== "contact") next = { ...next, pages: { ...next.pages, [id]: { ...pageOverride(next, id), image: f.image } } };
  return next;
}

export function ContentEditor() {
  const { db, update, toast, log } = useStore();
  usePageTitle("Contenus du site – Back-office");
  const [page, setPage] = useState<CmsKey>("home");
  const lang: Lang = "fr";
  const [draft, setDraft] = useState<SiteContent>(db.content);
  const [tried, setTried] = useState(false);
  const meta = CMS_PAGES.find((p) => p.id === page) ?? CMS_PAGES[0];
  const def = page in CMS_DEFAULTS ? CMS_DEFAULTS[page as PageKey] : undefined;
  const f = readCms(draft, page, lang);
  const isFr = lang === "fr";
  const dirty = JSON.stringify(draft) !== JSON.stringify(db.content);
  const errors: Record<string, string> = {};
  if (isFr && meta.kind === "core" && !f.title.trim()) errors.title = "Le titre ne peut pas être vide.";
  if ((page === "home" || page === "agency") && !f.alt.trim()) errors.alt = "Le texte alternatif de l'image est obligatoire.";
  const setField = (k: keyof CmsFields, v: string) => setDraft((d) => writeCms(d, page, lang, { ...readCms(d, page, lang), [k]: v }));
  const publish = () => {
    setTried(true);
    if (Object.keys(errors).length) return;
    update((d) => ({ ...d, content: draft }));
    log("Modification", `Contenus publiés (${meta.label})`);
    toast("Modifications publiées : elles sont visibles sur le site public.", { action: { label: "Voir la page", onClick: () => navigate(meta.to) } });
  };
  const hasImage = page === "home" || page === "agency" || meta.kind === "service";
  const shownImage = f.image || def?.image || "";
  const fallbackHint = isFr
    ? (def ? `Laissé vide, le titre affiché est « ${def.title} ».` : undefined)
    : meta.kind === "core"
      ? "Laissé vide, le texte français est affiché dans cette langue."
      : "Laissé vide, le texte par défaut de cette langue est affiché.";
  return (
    <>
      <AdminHeader title="Contenus du site" intro="Modifiez les textes et images des pages publiques, sans code." />
      <section className="panel">
        <div className="cms-grid">
          <div className="stack">
            <SelectField label="Page à modifier" name="cms-page" value={page} onChange={(e) => { setPage(e.target.value as CmsKey); setTried(false); }} options={CMS_PAGES.map((p) => ({ value: p.id, label: p.label }))} />
            <TextField label={meta.kind === "legal" ? "Titre de la page" : "Titre principal (H1)"} name="cms-title" required={isFr && meta.kind === "core"} value={f.title} onChange={(e) => setField("title", e.target.value)} error={tried ? errors.title : undefined} />
            {fallbackHint && <p className="muted">{fallbackHint}</p>}
            <TextAreaField label="Texte" name="cms-text" rows={7} value={f.text} onChange={(e) => setField("text", e.target.value)} hint={meta.kind === "legal" ? "Si rempli, ce texte remplace le contenu d'origine de la page. Séparez les paragraphes par une ligne vide." : "Séparez les paragraphes par une ligne vide."} />
            {isFr && def && meta.kind === "service" && <p className="muted">Laissé vide, le texte d'introduction est « {def.text} ».</p>}
            {hasImage && (
              <SelectField label="Image" name="cms-image" value={shownImage} onChange={(e) => setField("image", e.target.value)} options={Object.values(PHOTO_LIBRARY).map((p) => ({ value: p.src, label: p.alt }))} />
            )}
            {(page === "home" || page === "agency") && (
              <TextField label="Texte alternatif de l'image (commun à toutes les langues)" name="cms-alt" required value={f.alt} onChange={(e) => setField("alt", e.target.value)} error={tried ? errors.alt : undefined} />
            )}
            {dirty && <Alert tone="wait">Modifications non publiées.</Alert>}
            <div className="button-row">
              <Button variant="secondary" disabled={!dirty} onClick={() => setDraft(db.content)}>Annuler les modifications</Button>
              <Button icon="upload" onClick={publish}>Publier les modifications</Button>
            </div>
          </div>
          <div className="cms-preview" aria-label="Aperçu">
            <p className="eyebrow">Aperçu</p>
            {hasImage && shownImage && <img src={shownImage} alt={f.alt || ""} />}
            <p className="preview-title">{f.title || (isFr ? def?.title : "") || "—"}</p>
            {f.text.trim() ? f.text.split("\n\n").map((t, i) => <p key={i}>{t}</p>) : <p className="muted">Texte d'origine du site.</p>}
          </div>
        </div>
      </section>
    </>
  );
}

export function Newsletter() {
  const { db, toast, log } = useStore();
  usePageTitle("Newsletter – Back-office");
  const [tab, setTab] = useState("abonnes");
  const [q, setQ] = useState("");
  const [profile, setProfile] = useState<"" | ContactRole>("");
  const [pageNum, setPageNum] = useState(0);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [tried, setTried] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const consented = db.subscribers.filter((s) => s.consent);
  // Profil d'un abonné : rôles de la fiche contact portant la même adresse e-mail.
  const rolesOf = (email: string): ContactRole[] => db.contacts.find((c) => c.email.toLowerCase() === email.toLowerCase())?.roles ?? [];
  const list = db.subscribers.filter((s) => `${s.name} ${s.email}`.toLowerCase().includes(q.toLowerCase()) && (profile === "" || rolesOf(s.email).includes(profile)));
  const pages = Math.max(1, Math.ceil(list.length / 20));
  const shown = list.slice(pageNum * 20, pageNum * 20 + 20);
  const exportList = () => {
    downloadCsv("abonnes-newsletter-mailchimp", ["Email Address", "Nom", "Date du consentement"], consented.map((s) => [s.email, s.name, fmtLong(s.consentAt)]));
    log("Consultation", `Export des abonnés newsletter (${consented.length})`);
    toast(`Fichier CSV téléchargé : ${consented.length} abonnés ayant accepté de recevoir la newsletter.`);
  };
  return (
    <>
      <AdminHeader title="Newsletter" intro={<>Abonnés ayant donné leur consentement : <strong>{num(consented.length)}</strong></>} actions={<Button variant="secondary" icon="download" onClick={exportList}>Exporter les abonnés (CSV)</Button>} />
      <section className="panel">
        <Tabs label="Newsletter" idPrefix="nl" active={tab} onChange={setTab} tabs={[{ id: "abonnes", label: "Abonnés" }, { id: "envoi", label: "Envoyer via Infomaniak" }]} />
        <TabPanel id={tab} idPrefix="nl">
          {tab === "abonnes" ? (
            <>
              <div className="toolbar toolbar-fields">
                <TextField label="Rechercher un abonné" name="nl-search" type="search" value={q} onChange={(e) => { setQ(e.target.value); setPageNum(0); }} />
                <SelectField label="Profil" name="nl-profile" value={profile} onChange={(e) => { setProfile(e.target.value as "" | ContactRole); setPageNum(0); }} options={[{ value: "", label: "Tous les profils" }, ...(["Prospect", "Locataire", "Acquéreur", "Propriétaire"] as ContactRole[]).map((r) => ({ value: r, label: r }))]} />
              </div>
              <p className="muted">Un abonné a un profil si son adresse e-mail correspond à une fiche contact.</p>
              {shown.length === 0 ? (
                <EmptyState title="Aucun abonné trouvé" icon="mail" />
              ) : (
                <div className="table-wrap">
                  <table className="table">
                    <caption className="sr-only">Abonnés, page {pageNum + 1} sur {pages}</caption>
                    <thead><tr><th scope="col">Nom</th><th scope="col">E-mail</th><th scope="col">Consentement</th><th scope="col">Date du consentement</th></tr></thead>
                    <tbody>
                      {shown.map((s) => (
                        <tr key={s.email}>
                          <td>{s.name}</td>
                          <td>{s.email}</td>
                          <td>{s.consent ? <Badge status="Traitée" label="Accepté" /> : <Badge status="Refusée" label="Retiré (non exporté)" />}</td>
                          <td>{fmtLong(s.consentAt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <div className="pagination">
                <Button variant="secondary" icon="chevronLeft" disabled={pageNum === 0} onClick={() => setPageNum(pageNum - 1)}>Page précédente</Button>
                <p aria-live="polite">Page {pageNum + 1} sur {pages}</p>
                <Button variant="secondary" iconRight="chevronRight" disabled={pageNum >= pages - 1} onClick={() => setPageNum(pageNum + 1)}>Page suivante</Button>
              </div>
            </>
          ) : (
            <div className="cms-grid">
              <div className="stack">
                <TextField label="Objet" name="nl-subject" required value={subject} onChange={(e) => setSubject(e.target.value)} error={tried && !subject.trim() ? "Indiquez l'objet de la newsletter." : undefined} />
                <TextAreaField label="Contenu" name="nl-body" required rows={9} value={body} onChange={(e) => setBody(e.target.value)} error={tried && !body.trim() ? "Rédigez le contenu de la newsletter." : undefined} />
                <Button icon="send" onClick={() => { setTried(true); if (subject.trim() && body.trim()) setConfirm(true); }}>
                  Envoyer à {num(consented.length)} abonnés
                </Button>
              </div>
              <div className="cms-preview mail-preview" aria-label="Aperçu de l'e-mail">
                <p className="eyebrow">Aperçu</p>
                <p><strong>De :</strong> L-GROUP &lt;newsletter@l-group.ch&gt;</p>
                <p><strong>Objet :</strong> {subject || "(objet)"}</p>
                <hr />
                {(body || "(contenu)").split("\n").map((l, i) => <p key={i}>{l}</p>)}
                <hr />
                <p className="muted">Vous recevez cet e-mail car vous êtes inscrit à la newsletter. Se désinscrire.</p>
              </div>
            </div>
          )}
        </TabPanel>
      </section>
      {confirm && (
        <Modal
          title="Confirmer l'envoi"
          onClose={() => setConfirm(false)}
          actions={<><Button variant="secondary" onClick={() => setConfirm(false)}>Annuler</Button><Button icon="send" onClick={() => { log("Modification", `Newsletter « ${subject} » envoyée via Infomaniak`); toast(`Newsletter « ${subject} » envoyée à ${consented.length} abonnés via Infomaniak.`); setConfirm(false); setSubject(""); setBody(""); setTried(false); }}>Confirmer l&apos;envoi</Button></>}
        >
          <p>La newsletter « <strong>{subject}</strong> » sera envoyée via Infomaniak à <strong>{num(consented.length)}</strong> abonnés ayant donné leur consentement. Cette action est irréversible.</p>
        </Modal>
      )}
    </>
  );
}

/** Taux d'occupation à une date : part des surfaces (hors « Disponible ») d'après l'historique des situations. */
function occupancyAt(list: Property[], at: Date): number | null {
  const rows = list.flatMap((p) => {
    const hist = (p.situationHistory ?? []).filter((h) => new Date(h.at) <= at).sort((a, b) => a.at.localeCompare(b.at));
    return hist.length ? [{ area: p.area, s: hist[hist.length - 1].situation }] : [];
  });
  const total = rows.reduce((sum, r) => sum + r.area, 0);
  const taken = rows.filter((r) => r.s !== "Disponible").reduce((sum, r) => sum + r.area, 0);
  return total ? Math.round((taken / total) * 100) : null;
}

export function Stats() {
  const { db } = useStore();
  usePageTitle("Statistiques – Back-office");
  const now = new Date();
  const active = db.properties.filter((p) => p.status !== "Archivée");
  const occupation = occupancyAt(active, now) ?? 0;
  const months = Array.from({ length: 12 }, (_, i) => {
    const end = new Date(now.getFullYear(), now.getMonth() - (11 - i) + 1, 0, 23, 59, 59);
    return { label: end.toLocaleDateString("fr-CH", { month: "short" }).replace(".", ""), value: occupancyAt(active, end) ?? 0 };
  });
  const statuses = (["En cours", "Traitée", "Refusée"] as const).map((label) => ({ label, value: db.requests.filter((r) => r.status === label).length }));
  const total = db.requests.length;
  const pct = (v: number) => (total ? Math.round((v / total) * 100) : 0);
  const listing = db.properties
    .filter((p) => p.status === "Publiée")
    .map((p) => ({ label: `${p.ref} – ${p.label}`, value: db.requests.filter((r) => r.propertyRef === p.ref).length }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 5);
  const maxL = Math.max(1, ...listing.map((r) => r.value));
  return (
    <>
      <AdminHeader title="Statistiques" intro="Vue d'ensemble de l'activité de l'agence." />
      <ul className="kpis">
        <li className="kpi">
          <span className="kpi-label">Taux d'occupation</span>
          <span className="kpi-value">{occupation} %</span>
          <span className="kpi-sub">des surfaces gérées, louées ou vendues</span>
        </li>
        <li className="kpi">
          <span className="kpi-label">Demandes en cours</span>
          <span className="kpi-value">{statuses[0].value}</span>
          <span className="kpi-sub">sur {total} demandes au total</span>
        </li>
        <li className="kpi">
          <span className="kpi-label">Offres conclues</span>
          <span className="kpi-value">{db.offersClosed}</span>
          <span className="kpi-sub">ce trimestre</span>
        </li>
      </ul>
      <div className="stats-grid">
        <section className="panel" aria-labelledby="st-status">
          <h2 id="st-status">Demandes par statut</h2>
          <div className="stack-bar" role="img" aria-label={statuses.map((s) => `${s.label} : ${s.value}`).join(", ")}>
            {statuses.map((s, i) => (
              <span key={s.label} className={`stat-${i}`} style={{ width: `${pct(s.value)}%` }} />
            ))}
          </div>
          <ul className="legend" aria-hidden="true">
            {statuses.map((s, i) => (
              <li key={s.label}>
                <span>
                  <span className={`swatch stat-${i}`} />
                  {s.label}
                </span>
                <strong>{s.value} ({pct(s.value)} %)</strong>
              </li>
            ))}
          </ul>
        </section>
        <section className="panel" aria-labelledby="st-trend">
          <h2 id="st-trend">Occupation, 12 derniers mois</h2>
          <ol className="columns" aria-hidden="true">
            {months.map((m, i) => (
              <li key={i}>
                <span className="col-value">{m.value} %</span>
                <span className="col" style={{ height: `${Math.max(2, m.value)}%` }} />
                <span className="col-label">{m.label}</span>
              </li>
            ))}
          </ol>
        </section>
        <section className="panel stats-wide" aria-labelledby="st-listing">
          <h2 id="st-listing">Demandes par annonce (5 premières)</h2>
          {listing.length === 0 ? (
            <p className="muted">Aucune annonce publiée.</p>
          ) : (
            <ul className="bars bars-compact" aria-hidden="true">
              {listing.map((e) => (
                <li key={e.label}>
                  <span className="bar-label">{e.label}</span>
                  <span className="bar-track">
                    <span className="bar bar-solid" style={{ width: `${Math.max(2, (e.value / maxL) * 100)}%` }} />
                  </span>
                  <span className="bar-value">{e.value} {e.value > 1 ? "demandes" : "demande"}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
      <details className="data-details">
        <summary>Voir les données détaillées</summary>
        <table className="table table-compact">
          <caption>Données des statistiques</caption>
          <thead>
            <tr><th scope="col">Indicateur</th><th scope="col">Valeur</th></tr>
          </thead>
          <tbody>
            <tr><td>Taux d'occupation actuel</td><td>{occupation} %</td></tr>
            {statuses.map((s) => (
              <tr key={s.label}><td>Demandes {s.label.toLowerCase()}</td><td>{s.value}</td></tr>
            ))}
            {months.map((m, i) => (
              <tr key={i}><td>Occupation {m.label}</td><td>{m.value} %</td></tr>
            ))}
            {listing.map((e) => (
              <tr key={e.label}><td>Demandes : {e.label}</td><td>{e.value}</td></tr>
            ))}
          </tbody>
        </table>
      </details>
    </>
  );
}

export function Accounts() {
  const { db, update, toast, log, currentAdmin } = useStore();
  usePageTitle("Comptes et droits – Back-office");
  const [form, setForm] = useState({ name: "", email: "", role: "Administrateur", password: "", confirm: "" });
  const [tried, setTried] = useState(false);
  if (!currentAdmin?.owner)
    return (
      <>
        <AdminHeader title="Comptes et droits" />
        <Alert tone="wait" title="Accès réservé">Cette section est réservée à Tatiana Larsson, responsable de l&apos;agence.</Alert>
      </>
    );
  const errors: Record<string, string> = {};
  if (!form.name.trim()) errors.name = "Indiquez le nom complet.";
  if (!/^\S+@\S+\.\S+$/.test(form.email)) errors.email = "Saisissez une adresse e-mail valide.";
  else if (db.admins.some((a) => a.email.toLowerCase() === form.email.toLowerCase())) errors.email = "Un compte existe déjà avec cette adresse.";
  if (form.password.length < 10) errors.password = "Utilisez au moins 10 caractères.";
  if (form.confirm !== form.password) errors.confirm = "Les deux mots de passe doivent être identiques.";
  const create = () => {
    setTried(true);
    if (Object.keys(errors).length) return;
    const a: Admin = { id: `adm-${Date.now()}`, name: form.name.trim(), email: form.email.trim(), role: form.role, admin: form.role === "Administrateur", password: form.password };
    update((d) => ({ ...d, admins: [...d.admins, a] }));
    log("Modification", `Compte créé pour ${a.name} (${a.role})`);
    toast(`Compte créé pour ${a.name}. Une invitation a été envoyée à ${a.email}.`);
    setForm({ name: "", email: "", role: "Administrateur", password: "", confirm: "" });
    setTried(false);
  };
  return (
    <>
      <AdminHeader title="Comptes et droits" intro={`${db.admins.length} comptes – nombre de comptes illimité.`} />
      <section className="panel" aria-labelledby="acc-h">
        <h2 id="acc-h">Comptes</h2>
        <ul className="row-list">
          {db.admins.map((a) => (
            <li key={a.id} className="row-item account-row">
              <div>
                <p className="row-title">{a.name}{a.owner && " (responsable)"}</p>
                <p className="muted">{a.email} · {a.role}</p>
              </div>
              <Switch
                label="Droits d'administrateur"
                checked={a.admin}
                disabled={a.owner}
                description={a.owner ? "Le compte responsable conserve toujours ses droits." : undefined}
                onChange={(v) => {
                  update((d) => ({ ...d, admins: d.admins.map((x) => (x.id === a.id ? { ...x, admin: v } : x)) }));
                  log("Modification", `Droits d'administrateur ${v ? "accordés à" : "retirés à"} ${a.name}`);
                  toast(`Droits d'administrateur ${v ? "accordés à" : "retirés à"} ${a.name}.`);
                }}
              />
            </li>
          ))}
        </ul>
      </section>
      <section className="panel" aria-labelledby="new-acc-h">
        <h2 id="new-acc-h">Créer un compte administrateur</h2>
        <form className="form-grid" noValidate onSubmit={(e) => { e.preventDefault(); create(); }}>
          <TextField label="Nom complet" name="acc-name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} error={tried ? errors.name : undefined} />
          <TextField label="E-mail" name="acc-email" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} error={tried ? errors.email : undefined} />
          <SelectField label="Rôle" name="acc-role" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} options={["Administrateur", "Collaborateur"]} />
          <TextField className="hint-below" label="Mot de passe" name="acc-password" type="password" required autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} error={tried ? errors.password : undefined} hint="Au moins 10 caractères." />
          <TextField label="Confirmer le mot de passe" name="acc-confirm" type="password" required autoComplete="new-password" value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} error={tried ? errors.confirm : undefined} />
          <div className="span-2"><Button type="submit" icon="plus">Créer le compte</Button></div>
        </form>
      </section>
    </>
  );
}

export function Logs() {
  const { db, toast } = useStore();
  usePageTitle("Journal des accès – Back-office");
  const [user, setUser] = useState("");
  const [date, setDate] = useState("");
  const rows = db.logs.filter((l) => (!user || l.user === user) && (!date || isoDay(new Date(l.at)) === date)).slice(0, 150);
  return (
    <>
      <AdminHeader
        title="Journal des accès"
        intro="Historique horodaté des connexions, consultations et modifications."
        actions={<Button variant="secondary" icon="download" onClick={() => { downloadExcel("journal-des-acces", ["Date", "Heure", "Utilisateur", "Action", "Détail"], rows.map((l) => [fmtDate(l.at), fmtTime(l.at), l.user, l.action, l.detail])); toast("Journal exporté au format Excel."); }}>Exporter</Button>}
      />
      <div className="toolbar toolbar-fields">
        <SelectField label="Utilisateur" name="log-user" value={user} onChange={(e) => setUser(e.target.value)} options={[{ value: "", label: "Tous les utilisateurs" }, ...db.admins.map((a) => ({ value: a.name, label: a.name }))]} />
        <TextField label="Date" name="log-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        {(user || date) && <div className="align-end"><Button variant="secondary" onClick={() => { setUser(""); setDate(""); }}>Effacer les filtres</Button></div>}
      </div>
      {rows.length === 0 ? (
        <EmptyState title="Aucune entrée pour ces filtres" icon="list" />
      ) : (
        <div className="table-wrap">
          <table className="table">
            <caption className="sr-only">Journal des accès</caption>
            <thead><tr><th scope="col">Date</th><th scope="col">Heure</th><th scope="col">Utilisateur</th><th scope="col">Action</th><th scope="col">Détail</th></tr></thead>
            <tbody>
              {rows.map((l, i) => (
                <tr key={i}>
                  <td>{fmtDate(l.at)}</td>
                  <td>{fmtTime(l.at)}</td>
                  <td>{l.user}</td>
                  <td>{l.action}</td>
                  <td>{l.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

export function Settings() {
  const { toast, reset, log } = useStore();
  usePageTitle("Paramètres – Back-office");
  const [confirm, setConfirm] = useState(false);
  const [hours, setHours] = useState({ start: "08:00", end: "17:00" });
  return (
    <>
      <AdminHeader title="Paramètres" />
      <section className="panel" aria-labelledby="set-h">
        <h2 id="set-h">Agence et rappels</h2>
        <form className="form-grid" onSubmit={(e) => { e.preventDefault(); log("Modification", "Paramètres de l'agence mis à jour"); toast("Paramètres enregistrés."); }}>
          <TextField label="Raison sociale" name="s-name" defaultValue="L-GROUP Sàrl" />
          <TextField label="E-mail de contact" name="s-email" type="email" defaultValue="contact@l-group.ch" />
          <TextField label="Téléphone" name="s-phone" defaultValue="022 782 68 71" />
          <TextField label="Adresse" name="s-address" defaultValue="Route du Grand-St-Bernard 21, 1921 Martigny-Croix" />
          <TextField label="Envoi des rappels à partir de" name="s-start" type="time" value={hours.start} onChange={(e) => setHours({ ...hours, start: e.target.value })} />
          <TextField label="Envoi des rappels jusqu'à" name="s-end" type="time" value={hours.end} onChange={(e) => setHours({ ...hours, end: e.target.value })} />
          <div className="span-2"><Button type="submit">Enregistrer les paramètres</Button></div>
        </form>
      </section>
      <section className="panel" aria-labelledby="sec-h">
        <h2 id="sec-h">Sécurité</h2>
        <Alert tone="ok" title="Double authentification obligatoire">Tous les comptes du back-office se connectent avec un code à 6 chiffres.</Alert>
      </section>
      <section className="panel" aria-labelledby="demo-h">
        <h2 id="demo-h">Données de démonstration</h2>
        <p>Remet toutes les données (biens, demandes, contacts, contenus) dans leur état initial.</p>
        <Button variant="danger" icon="trash" onClick={() => setConfirm(true)}>Réinitialiser la démonstration</Button>
      </section>
      {confirm && (
        <Modal title="Réinitialiser la démonstration ?" tone="danger" onClose={() => setConfirm(false)} actions={<><Button variant="secondary" onClick={() => setConfirm(false)}>Annuler</Button><Button variant="danger" onClick={() => { reset(); setConfirm(false); toast("Les données de démonstration ont été réinitialisées."); navigate("/admin"); }}>Réinitialiser</Button></>}>
          <p>Toutes les modifications effectuées seront perdues.</p>
        </Modal>
      )}
    </>
  );
}

export function Profile() {
  const { currentAdmin, update, toast } = useStore();
  usePageTitle("Mon profil – Back-office");
  const [firstName, setFirstName] = useState(() => currentAdmin?.name.split(" ")[0] ?? "");
  const [lastName, setLastName] = useState(() => currentAdmin?.name.split(" ").slice(1).join(" ") ?? "");
  const [pw, setPw] = useState({ current: "", next: "", confirm: "" });
  const [tried, setTried] = useState(false);
  if (!currentAdmin) return null;
  const pwErrors: Partial<Record<"current" | "next" | "confirm", string>> = {};
  if (pw.current !== (currentAdmin.password ?? ADMIN_PASSWORD)) pwErrors.current = "Le mot de passe actuel est incorrect.";
  if (!RULES.every((r) => r.test(pw.next))) pwErrors.next = "Le nouveau mot de passe ne respecte pas toutes les règles.";
  if (pw.confirm !== pw.next || !pw.confirm) pwErrors.confirm = "Les deux mots de passe doivent être identiques.";
  return (
    <>
      <AdminHeader title="Mon profil" intro={`${currentAdmin.role} · ${currentAdmin.email}`} />
      <section className="panel" aria-labelledby="pr-h">
        <h2 id="pr-h">Informations</h2>
        <form
          className="form-grid"
          onSubmit={(e) => {
            e.preventDefault();
            update((d) => ({ ...d, admins: d.admins.map((a) => (a.id === currentAdmin.id ? { ...a, name: `${firstName.trim()} ${lastName.trim()}` } : a)) }));
            toast("Profil mis à jour.");
          }}
        >
          <TextField label="Prénom" name="pr-first" required autoComplete="given-name" value={firstName} onChange={(e) => setFirstName(e.target.value)} />
          <TextField label="Nom" name="pr-last" required autoComplete="family-name" value={lastName} onChange={(e) => setLastName(e.target.value)} />
          <TextField className="hint-below span-2" label="E-mail" name="pr-email" value={currentAdmin.email} readOnly hint="Contactez la responsable de l'agence pour modifier l'e-mail." />
          <div className="span-2"><Button type="submit">Enregistrer</Button></div>
        </form>
      </section>
      <section className="panel" aria-labelledby="pw-h">
        <h2 id="pw-h">Changer le mot de passe</h2>
        <form
          className="form-grid"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            setTried(true);
            if (Object.keys(pwErrors).length) return;
            update((d) => ({ ...d, admins: d.admins.map((a) => (a.id === currentAdmin.id ? { ...a, password: pw.next } : a)) }));
            setPw({ current: "", next: "", confirm: "" });
            setTried(false);
            toast("Mot de passe modifié.");
          }}
        >
          <TextField className="span-2" label="Mot de passe actuel" name="pw-current" type="password" autoComplete="current-password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} error={tried ? pwErrors.current : undefined} />
          <TextField className="hint-below" label="Nouveau mot de passe" name="pw-next" type="password" autoComplete="new-password" hint="Au moins 10 caractères, avec une majuscule, une minuscule, un chiffre et un caractère spécial." value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} error={tried ? pwErrors.next : undefined} />
          <TextField label="Confirmer le nouveau mot de passe" name="pw-confirm" type="password" autoComplete="new-password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} error={tried ? pwErrors.confirm : undefined} />
          <div className="span-2"><Button type="submit" icon="lock">Modifier le mot de passe</Button></div>
        </form>
      </section>
      <p className="muted"><Icon name="shield" size={18} /> Double authentification active sur ce compte. Dernière connexion : {fmtLong(new Date())}.</p>
    </>
  );
}

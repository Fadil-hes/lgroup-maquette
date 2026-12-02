import { useEffect, useState } from "react";
import { CONTACT_ROLES, Contact, ContactRole, fullTitle } from "../lib/data";
import { downloadCsv, fmtDate, fmtLong } from "../lib/format";
import { navigate } from "../lib/router";
import { useStore } from "../lib/store";
import { Alert, Badge, Breadcrumb, Button, ButtonLink, EmptyState, Icon, Link, Modal, SelectField, Skeleton, TabPanel, Tabs, TextField, useLoading, usePageTitle } from "../ui";
import { NotFound } from "../public/Pages";
import { ContactMatches, CriteriaSummary } from "./ContactCriteria";
import { CriteriaForm } from "../client/Criteria";
import { AdminHeader, contactName, PlanFollowupModal } from "./shared";

const THREE_YEARS = 3 * 365 * 24 * 3600 * 1000;
export const isInactive = (c: Contact) => Date.now() - new Date(c.lastInteraction).getTime() > THREE_YEARS;
const ROLE_FILTERS: { id: string; label: string; role?: ContactRole }[] = [
  { id: "", label: "Tous" },
  { id: "Prospect", label: "Prospects", role: "Prospect" },
  { id: "Locataire", label: "Locataires", role: "Locataire" },
  { id: "Propriétaire", label: "Propriétaires", role: "Propriétaire" },
  { id: "Acquéreur", label: "Acquéreurs", role: "Acquéreur" },
];

/** Cases à cocher pour attribuer plusieurs rôles à un même contact. */
function RoleChecks({ roles, onChange }: { roles: ContactRole[]; onChange: (roles: ContactRole[]) => void }) {
  const toggle = (r: ContactRole) => onChange(roles.includes(r) ? roles.filter((x) => x !== r) : [...roles, r]);
  return (
    <fieldset className="inline-checks">
      <legend>Catégories (plusieurs choix possibles)</legend>
      {CONTACT_ROLES.map((r) => (
        <label key={r}>
          <input type="checkbox" checked={roles.includes(r)} onChange={() => toggle(r)} /> {r}
        </label>
      ))}
    </fieldset>
  );
}

export function Contacts() {
  const { db, update, toast, log } = useStore();
  usePageTitle("Contacts (CRM) – Back-office");
  const [role, setRole] = useState("");
  const [q, setQ] = useState("");
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ firstName: "", lastName: "", company: "", email: "", phone: "", roles: ["Prospect"] as ContactRole[] });
  const [tried, setTried] = useState(false);
  const loading = useLoading(400);
  const rows = db.contacts
    .filter((c) => !role || c.roles.includes(role as ContactRole))
    .filter((c) => `${contactName(c)} ${c.company} ${c.email}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => a.lastName.localeCompare(b.lastName));
  const errors: Record<string, string> = {};
  if (!form.firstName.trim()) errors.firstName = "Indiquez le prénom.";
  if (!form.lastName.trim()) errors.lastName = "Indiquez le nom.";
  if (!/^\S+@\S+\.\S+$/.test(form.email)) errors.email = "Saisissez une adresse e-mail valide.";
  if (!form.roles.length) errors.roles = "Choisissez au moins une catégorie.";
  const create = () => {
    setTried(true);
    if (Object.keys(errors).length) return;
    const id = `c-${Date.now()}`;
    const now = new Date().toISOString();
    update((d) => ({ ...d, contacts: [...d.contacts, { id, ...form, address: "", lastInteraction: now, history: [{ at: now, text: "Fiche contact créée manuellement" }], docs: [] }] }));
    log("Modification", `Contact ${form.firstName} ${form.lastName} créé`);
    toast(`Le contact ${form.firstName} ${form.lastName} a été créé.`, { action: { label: "Ouvrir la fiche", onClick: () => navigate(`/admin/contacts/${id}`) } });
    setCreating(false);
    setTried(false);
    setForm({ firstName: "", lastName: "", company: "", email: "", phone: "", roles: ["Prospect"] });
  };
  return (
    <>
      <AdminHeader title="Contacts (CRM)" intro={`${db.contacts.length} contacts`} actions={<Button icon="plus" onClick={() => setCreating(true)}>Nouveau contact</Button>} />
      <div className="toolbar">
        <div className="filter-group" role="group" aria-label="Filtrer par catégorie">
          {ROLE_FILTERS.map((f) => (
            <button key={f.id} type="button" className="chip" aria-pressed={role === f.id} onClick={() => setRole(f.id)}>
              {f.label} ({db.contacts.filter((c) => !f.role || c.roles.includes(f.role)).length})
            </button>
          ))}
        </div>
        <div className="toolbar-fields">
          <TextField className="search-wide" label="Rechercher" name="ct-search" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nom, société, e-mail" />
        </div>
      </div>
      {loading ? (
        <Skeleton rows={6} variant="row" />
      ) : rows.length === 0 ? (
        <EmptyState title="Aucun contact ne correspond" text="Modifiez le filtre ou la recherche." icon="users" />
      ) : (
        <div className="table-wrap">
          <table className="table">
            <caption className="sr-only">Liste des contacts ({rows.length})</caption>
            <thead>
              <tr>
                <th scope="col">Nom</th>
                <th scope="col">Société</th>
                <th scope="col">Catégorie</th>
                <th scope="col">E-mail</th>
                <th scope="col">Dernière interaction</th>
                <th scope="col"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.id}>
                  <td><Link to={`/admin/contacts/${c.id}`}>{contactName(c)}</Link></td>
                  <td>{c.company}</td>
                  <td>{c.roles.join(", ")}</td>
                  <td><a href={`mailto:${c.email}`}>{c.email}</a></td>
                  <td>{fmtDate(c.lastInteraction)} {isInactive(c) && <Badge status="Inactif" label="Inactif depuis 3 ans" />}</td>
                  <td><ButtonLink to={`/admin/contacts/${c.id}`} variant="secondary" icon="eye" aria-label={`Voir la fiche de ${contactName(c)}`}><span className="sr-only">Voir</span></ButtonLink></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {creating && (
        <Modal title="Nouveau contact" onClose={() => setCreating(false)} actions={<><Button variant="secondary" onClick={() => setCreating(false)}>Annuler</Button><Button onClick={create}>Créer le contact</Button></>}>
          <div className="form-grid">
            <TextField label="Prénom" name="nc-first" required value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} error={tried ? errors.firstName : undefined} />
            <TextField label="Nom" name="nc-last" required value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} error={tried ? errors.lastName : undefined} />
            <TextField label="Société" name="nc-company" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} />
            <div className="span-2">
              <RoleChecks roles={form.roles} onChange={(roles) => setForm({ ...form, roles })} />
              {tried && errors.roles && <Alert tone="wait">{errors.roles}</Alert>}
            </div>
            <TextField label="E-mail" name="nc-email" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} error={tried ? errors.email : undefined} />
            <TextField label="Téléphone" name="nc-phone" type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </div>
        </Modal>
      )}
    </>
  );
}

export function ContactDetail({ id }: { id: string }) {
  const { db, update, toast, log } = useStore();
  const c = db.contacts.find((x) => x.id === id);
  usePageTitle(c ? `${contactName(c)} – Contact` : "Contact introuvable");
  const [tab, setTab] = useState("demandes");
  const [editing, setEditing] = useState(false);
  const [editingCriteria, setEditingCriteria] = useState(false);
  const [form, setForm] = useState(c);
  const [deleting, setDeleting] = useState(false);
  const [closing, setClosing] = useState(false);
  const [planning, setPlanning] = useState(false);
  useEffect(() => {
    if (c) log("Consultation", `Consultation de la fiche contact ${contactName(c)}`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  if (!c || !form) return <NotFound text="Ce contact n'existe pas ou ses données ont été supprimées." />;
  const requests = db.requests.filter((r) => r.contactId === c.id);
  const events = db.events.filter((e) => e.contactId === c.id).sort((a, b) => `${b.date}${b.time}`.localeCompare(`${a.date}${a.time}`));
  const history = [...c.history].sort((a, b) => b.at.localeCompare(a.at));
  const inactive = isInactive(c);

  const exportData = () => {
    downloadCsv(
      `donnees-${c.firstName}-${c.lastName}`.toLowerCase(),
      ["Rubrique", "Date", "Détail"],
      [
        ["Identité", "", contactName(c)],
        ["Société", "", c.company],
        ["Catégorie", "", c.roles.join(", ")],
        ["E-mail", "", c.email],
        ["Téléphone", "", c.phone],
        ["Identifiant Immomig", "", c.immomigId ?? ""],
        ["Date d'inscription", c.registeredAt ? fmtLong(c.registeredAt) : "", ""],
        ["Dernière modification", c.updatedAt ? fmtLong(c.updatedAt) : "", ""],
        ...requests.map((r) => ["Demande", fmtLong(r.receivedAt), `${r.id} – ${r.propertyRef} – ${r.status}`]),
        ...history.map((h) => ["Historique", fmtLong(h.at), h.text]),
        ...events.map((e) => ["Relance / visite", `${fmtDate(e.date)} ${e.time}`, `${e.kind} – ${e.note}`]),
        ...c.docs.map((d) => ["Document", "", `${d.name}${d.internal ? " (interne)" : ""}`]),
      ],
    );
    log("Consultation", `Extraction des données personnelles de ${contactName(c)} (CSV)`);
    toast("Fichier CSV téléchargé");
  };
  const saveEdit = () => {
    if (!form.roles.length) {
      toast("Choisissez au moins une catégorie.");
      return;
    }
    const now = new Date().toISOString();
    update((d) => ({ ...d, contacts: d.contacts.map((x) => (x.id === c.id ? { ...form, updatedAt: now, history: [...x.history, { at: now, text: "Données personnelles rectifiées" }] } : x)) }));
    log("Modification", `Rectification des données de ${contactName(form)}`);
    toast("Les données du contact ont été rectifiées.");
    setEditing(false);
  };
  const legal = c.roles.some((r) => r !== "Prospect");
  const account = db.clientAccounts.find((a) => a.contactId === c.id);
  const closeAccount = () => {
    const now = new Date().toISOString();
    update((d) => ({
      ...d,
      clientAccounts: d.clientAccounts.map((a) => (a.contactId === c.id ? { ...a, closed: true } : a)),
      contacts: d.contacts.map((x) => (x.id === c.id ? { ...x, history: [...x.history, { at: now, text: "Compte client clôturé" }] } : x)),
    }));
    log("Modification", `Clôture du compte client de ${contactName(c)}`);
    toast("Le compte client a été clôturé. Le client ne peut plus se connecter ; ses données restent conservées.");
    setClosing(false);
  };
  const remove = () => {
    update((d) => ({
      ...d,
      contacts: d.contacts.map((x) => (x.id === c.id ? { ...x, firstName: "Contact", lastName: "anonymisé", company: "", email: "", phone: "", address: "", history: [] } : x)),
      events: d.events.filter((e) => e.contactId !== c.id),
      subscribers: d.subscribers.filter((s) => s.email.toLowerCase() !== c.email.toLowerCase()),
      clientAccounts: d.clientAccounts.filter((a) => a.contactId !== c.id),
    }));
    log("Modification", `Anonymisation du contact ${c.id} (nom et coordonnées supprimés, demandes conservées)`);
    toast(`Le nom et les coordonnées de ce contact ont été supprimés. Ses demandes sont conservées de façon anonymisée.${legal ? " Les documents soumis à une obligation légale sont conservés jusqu'à la fin de celle-ci." : ""}`);
    navigate("/admin/contacts");
  };

  return (
    <>
      <Breadcrumb items={[{ label: "Tableau de bord", to: "/admin" }, { label: "Contacts (CRM)", to: "/admin/contacts" }, { label: contactName(c) }]} />
      {inactive && c.lastName !== "anonymisé" && (
        <Alert tone="wait" title="Contact inactif">
          Ce contact n&apos;a eu aucune interaction depuis 3 ans. Après un avertissement resté sans réponse, son nom et ses coordonnées sont supprimés et ses demandes anonymisées.{" "}
          <button type="button" className="link-button" onClick={() => setDeleting(true)}>Anonymiser ce contact</button>
        </Alert>
      )}
      <AdminHeader
        eyebrow={c.roles.join(" · ")}
        title={contactName(c)}
        intro={c.company}
        actions={<Button icon="calendar" onClick={() => setPlanning(true)}>Planifier une relance</Button>}
      />
      <div className="detail-cols">
        <section className="panel" aria-labelledby="coord-h">
          <h2 id="coord-h">Coordonnées</h2>
          {editing ? (
            <form className="stack" onSubmit={(e) => { e.preventDefault(); saveEdit(); }}>
              <div className="form-grid">
                <TextField label="Prénom" name="ed-first" value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} />
                <TextField label="Nom" name="ed-last" value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} />
                <TextField label="Société" name="ed-company" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} />
                <div className="span-2"><RoleChecks roles={form.roles} onChange={(roles) => setForm({ ...form, roles })} /></div>
                <TextField label="E-mail" name="ed-email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                <TextField label="Téléphone" name="ed-phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </div>
              <div className="button-row">
                <Button variant="secondary" onClick={() => { setForm(c); setEditing(false); }}>Annuler</Button>
                <Button type="submit">Enregistrer la rectification</Button>
              </div>
            </form>
          ) : (
            <dl className="detail-list">
              <div><dt>E-mail</dt><dd><a href={`mailto:${c.email}`}>{c.email}</a></dd></div>
              <div><dt>Téléphone</dt><dd>{c.phone ? <a href={`tel:${c.phone}`}>{c.phone}</a> : "—"}</dd></div>
              <div><dt>Société</dt><dd>{c.company || "—"}</dd></div>
              <div><dt>Dernière interaction</dt><dd>{fmtLong(c.lastInteraction)}</dd></div>
              <div><dt>Identifiant Immomig</dt><dd>{c.immomigId || "—"}</dd></div>
              <div><dt>Date d'inscription</dt><dd>{c.registeredAt ? fmtLong(c.registeredAt) : "—"}</dd></div>
              <div><dt>Dernière modification</dt><dd>{c.updatedAt ? fmtLong(c.updatedAt) : "—"}</dd></div>
            </dl>
          )}
          {!editing && (
            <div className="button-row spaced">
              <Button variant="secondary" icon="edit" onClick={() => setEditing(true)}>Modifier les coordonnées</Button>
            </div>
          )}
        </section>
        <section className="panel" aria-labelledby="gdpr-h">
          <h2 id="gdpr-h">Données personnelles (LPD/RGPD)</h2>
          <p>Droits d&apos;accès, de rectification et d&apos;effacement de la personne concernée.</p>
          <div className="stack">
            {account && (
              <p>Compte client : {account.closed ? <span className="badge badge-neutral">Clôturé</span> : <span className="badge badge-ok">Actif</span>}</p>
            )}
            {account && !account.closed && (
              <Button variant="secondary" icon="lock" onClick={() => setClosing(true)}>Clôturer le compte client</Button>
            )}
            <Button variant="secondary" icon="download" onClick={exportData}>Extraire toutes ses données (CSV)</Button>
            <Button variant="danger" icon="trash" onClick={() => setDeleting(true)}>Supprimer les données</Button>
          </div>
        </section>
      </div>
      <section className="panel">
        <Tabs
          label="Informations du contact"
          idPrefix="ct"
          active={tab}
          onChange={setTab}
          tabs={[
            { id: "demandes", label: "Demandes", count: requests.length },
            { id: "historique", label: "Historique", count: history.length },
            { id: "documents", label: "Documents", count: c.docs.length },
            { id: "relances", label: "Relances", count: events.length },
            { id: "cahier", label: "Cahier des charges" },
            { id: "matching", label: "Biens correspondants" },
          ]}
        />
        <TabPanel id={tab} idPrefix="ct">
          {tab === "demandes" &&
            (requests.length ? (
              <ul className="row-list">
                {requests.map((r) => {
                  const p = db.properties.find((x) => x.ref === r.propertyRef);
                  return (
                    <li key={r.id} className="row-item">
                      <div>
                        <Link to={`/admin/demandes/${r.id}`}>{r.id} – {p ? fullTitle(p) : r.propertyRef}</Link>
                        <p className="muted">{fmtLong(r.receivedAt)}</p>
                      </div>
                      <span className="badge-group"><Badge status={r.status} />{r.archived && <Badge status="Archivée" />}</span>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <EmptyState title="Aucune demande" icon="inbox" />
            ))}
          {tab === "cahier" &&
            (editingCriteria ? (
              <div className="stack">
                <CriteriaForm contact={c} onSaved={() => { log("Modification", `Cahier des charges de ${contactName(c)} modifié`); setEditingCriteria(false); }} />
                <p><Button variant="secondary" onClick={() => setEditingCriteria(false)}>Annuler</Button></p>
              </div>
            ) : (
              <div className="stack">
                <p><Button variant="secondary" icon="edit" onClick={() => setEditingCriteria(true)}>Modifier le cahier des charges</Button></p>
                <div className="stack">
                  <div className="stack">
                    <h2>Cahier principal</h2>
                    <CriteriaSummary contact={c} />
                  </div>
                </div>
              </div>
            ))}
          {tab === "matching" && <ContactMatches contact={c} />}
          {tab === "historique" && (
            <ol className="timeline">
              {history.map((h, i) => (
                <li key={i}>
                  <span className="timeline-date">{fmtLong(h.at)}</span>
                  <span>{h.text}</span>
                </li>
              ))}
            </ol>
          )}
          {tab === "documents" &&
            (c.docs.length ? (
              <ul className="row-list">
                {c.docs.map((d) => (
                  <li key={d.id} className="row-item">
                    <p className="row-title"><Icon name="file" /> {d.name}</p>
                    <span className={`badge ${d.internal ? "badge-wait" : "badge-neutral"}`}><Icon name={d.internal ? "lock" : "eye"} size={17} />{d.internal ? "Interne – jamais visible par le client" : "Visible dans l'espace client"}</span>
                    <Button variant="secondary" icon="download" onClick={() => toast(`Le document « ${d.name} » est téléchargé.`)} aria-label={`Télécharger ${d.name}`}>Télécharger</Button>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState title="Aucun document" icon="file" />
            ))}
          {tab === "relances" && (
            <>
              <div className="spaced-action"><Button icon="calendar" onClick={() => setPlanning(true)}>Planifier une relance</Button></div>
              {events.length ? (
                <ul className="row-list spaced">
                  {events.map((e) => (
                    <li key={e.id} className="row-item">
                      <div>
                        <p className="row-title">{e.kind} – {fmtDate(e.date)} à {e.time}</p>
                        <p className="muted">{e.note}</p>
                      </div>
                      <Badge status={e.done ? "Effectuée" : "À venir"} />
                      <Link to={`/admin?semaine=${e.date}`}>Voir dans le calendrier</Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState title="Aucune relance planifiée" icon="bell" />
              )}
            </>
          )}
        </TabPanel>
      </section>
      <p><Link to="/admin/contacts"><Icon name="back" size={18} /> Retour à la liste des contacts</Link></p>
      {planning && <PlanFollowupModal contactId={c.id} onClose={() => setPlanning(false)} />}
      {closing && (
        <Modal
          title="Clôturer le compte client ?"
          tone="danger"
          onClose={() => setClosing(false)}
          actions={<><Button variant="secondary" onClick={() => setClosing(false)}>Annuler</Button><Button variant="danger" icon="lock" onClick={closeAccount}>Clôturer le compte</Button></>}
        >
          <p><strong>{contactName(c)}</strong> ne pourra plus se connecter à son espace client. Ses données, demandes et historique sont conservés. Pour supprimer ses données, utilisez l'action « Anonymiser » séparément.</p>
        </Modal>
      )}
      {deleting && (
        <Modal
          title="Anonymiser ce contact ?"
          tone="danger"
          onClose={() => setDeleting(false)}
          actions={<><Button variant="secondary" onClick={() => setDeleting(false)}>Annuler</Button><Button variant="danger" icon="trash" onClick={remove}>Anonymiser définitivement</Button></>}
        >
          <p>Le nom et les coordonnées de <strong>{contactName(c)}</strong> seront supprimés, ainsi que son historique et ses relances. Ses demandes sont conservées de façon anonymisée. Cette action est irréversible.</p>
          <Alert tone="wait" title="Obligations légales">
            Les données soumises à une obligation légale (bail, vente) sont conservées jusqu&apos;à la fin de cette obligation, puis supprimées automatiquement.
          </Alert>
        </Modal>
      )}
    </>
  );
}

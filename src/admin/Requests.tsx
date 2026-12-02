import { useEffect, useMemo, useState } from "react";
import { fullTitle, Property, Req, TYPE_LABEL } from "../lib/data";
import { fmtLong } from "../lib/format";
import { navigate, Route } from "../lib/router";
import { useStore } from "../lib/store";
import { Badge, Breadcrumb, Button, EmptyState, Icon, Link, SelectField, Skeleton, TextField, useLoading, usePageTitle } from "../ui";
import { NotFound } from "../public/Pages";
import { AdminHeader, contactName, useRequestActions } from "./shared";

const FILTERS = [
  { id: "toutes", label: "Toutes" },
  { id: "en-cours", label: "En cours" },
  { id: "traitees", label: "Traitées" },
  { id: "refusees", label: "Refusées" },
];
const match = (r: Req, f: string) => (f === "en-cours" ? r.status === "En cours" : f === "traitees" ? r.status === "Traitée" : f === "refusees" ? r.status === "Refusée" : true);

function ReqStatus({ r }: { r: Req }) {
  return (
    <span className="badge-group">
      <Badge status={r.status} />
      {r.archived && <Badge status="Archivée" />}
    </span>
  );
}

export function RequestsList({ route }: { route: Route }) {
  const { db } = useStore();
  usePageTitle("Demandes – Back-office");
  const filter = route.query.get("statut") ?? "toutes";
  const [q, setQ] = useState("");
  const [sort, setSort] = useState("desc");
  const loading = useLoading(400);
  const { treat, startRefuse, modals } = useRequestActions();
  const rows = useMemo(
    () =>
      db.requests
        .filter((r) => match(r, filter))
        .filter((r) => {
          const c = db.contacts.find((x) => x.id === r.contactId);
          return `${r.id} ${contactName(c)} ${c?.company} ${r.propertyRef}`.toLowerCase().includes(q.toLowerCase());
        })
        .sort((a, b) => (sort === "desc" ? b.receivedAt.localeCompare(a.receivedAt) : a.receivedAt.localeCompare(b.receivedAt))),
    [db, filter, q, sort],
  );
  const pending = db.requests.filter((r) => r.status === "En cours").length;
  return (
    <>
      <AdminHeader title="Demandes" intro={<>Demandes à traiter : <strong>{pending}</strong></>} />
      <div className="toolbar">
        <div className="filter-group" role="group" aria-label="Filtrer par statut">
          {FILTERS.map((f) => (
            <button key={f.id} type="button" aria-pressed={filter === f.id} className="chip" onClick={() => navigate(f.id === "toutes" ? "/admin/demandes" : `/admin/demandes?statut=${f.id}`, true)}>
              {f.label} ({db.requests.filter((r) => match(r, f.id)).length})
            </button>
          ))}
        </div>
        <div className="toolbar-fields">
          <TextField label="Rechercher" name="req-search" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nom, société, référence" />
          <SelectField label="Trier par date" name="req-sort" value={sort} onChange={(e) => setSort(e.target.value)} options={[{ value: "desc", label: "Plus récentes d'abord" }, { value: "asc", label: "Plus anciennes d'abord" }]} />
        </div>
      </div>
      {loading ? (
        <Skeleton rows={5} variant="row" />
      ) : rows.length === 0 ? (
        <EmptyState title="Aucune demande ne correspond" text="Modifiez le filtre ou la recherche." icon="inbox">
          <Button variant="secondary" onClick={() => { setQ(""); navigate("/admin/demandes", true); }}>Afficher toutes les demandes</Button>
        </EmptyState>
      ) : (
        <div className="table-wrap">
          <table className="table table-cards">
            <caption className="sr-only">Liste des demandes ({rows.length})</caption>
            <thead>
              <tr>
                <th scope="col">Reçue le</th>
                <th scope="col">Contact</th>
                <th scope="col">Société</th>
                <th scope="col">Bien concerné</th>
                <th scope="col">Statut</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const c = db.contacts.find((x) => x.id === r.contactId);
                const p = db.properties.find((x) => x.ref === r.propertyRef);
                return (
                  <tr key={r.id}>
                    <td className="nowrap">{fmtLong(r.receivedAt)}</td>
                    <td><Link to={`/admin/demandes/${r.id}`}>{contactName(c)}</Link><br /><span className="muted nowrap">{r.id}</span></td>
                    <td>{c?.company}</td>
                    <td>{p ? `${p.ref} – ${p.label} ${p.locality}` : r.propertyRef}</td>
                    <td><ReqStatus r={r} /></td>
                    <td>
                      <div className="row-actions row-actions-inline">
                        <Link to={`/admin/demandes/${r.id}`} className="btn btn-secondary" aria-label={`Voir la demande ${r.id}`}>
                          <Icon name="eye" size={18} /><span className="sr-only">Voir</span>
                        </Link>
                        {r.status === "En cours" && (
                          <>
                            <Button icon="check" onClick={() => treat(r)} aria-label={`Traiter la demande de ${contactName(c)}`}>Traiter</Button>
                            <Button variant="danger" icon="xCircle" onClick={() => startRefuse(r)} aria-label={`Refuser la demande de ${contactName(c)}`}>Refuser</Button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {modals}
    </>
  );
}

export function matchScore(r: Req, p: Property, requested?: Property) {
  let s = 0;
  const storage = ["Dépôt", "Stockage", "Logistique"];
  if (requested) {
    if (p.type === requested.type) s += 35;
    else if (storage.includes(p.type) && storage.includes(requested.type)) s += 22;
    if (p.transaction === requested.transaction) s += 15;
  }
  const area = Number(r.spec.area) || requested?.area || p.area;
  s += 25 * Math.max(0, 1 - Math.abs(p.area - area) / area);
  if (r.spec.dock !== "Oui" || p.docks > 0) s += 10;
  if (r.spec.trucks !== "Oui" || p.trucks) s += 10;
  const h = Number(r.spec.height);
  if (!h || p.height >= h) s += 5;
  return Math.round(Math.min(98, s));
}

export function RequestDetail({ id }: { id: string }) {
  const { db, update, toast, log } = useStore();
  const r = db.requests.find((x) => x.id === id);
  usePageTitle(r ? `Demande ${r.id}` : "Demande introuvable");
  const { treat, startRefuse, planFollowup, modals } = useRequestActions();
  const [showAllMatches, setShowAllMatches] = useState(false);
  const [matchQ, setMatchQ] = useState("");
  useEffect(() => {
    if (r) log("Consultation", `Consultation de la demande ${r.id}`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  if (!r) return <NotFound text="Cette demande n'existe pas." />;
  const c = db.contacts.find((x) => x.id === r.contactId);
  const p = db.properties.find((x) => x.ref === r.propertyRef);
  const matches = db.properties
    .filter((x) => x.status === "Publiée" && x.situation === "Disponible" && x.ref !== r.propertyRef)
    .map((x) => ({ p: x, score: matchScore(r, x, p) }))
    .sort((a, b) => b.score - a.score);
  const visibleMatches = showAllMatches ? matches : matches.slice(0, 3);
  const term = matchQ.trim().toLowerCase();
  const searchResults = term
    ? db.properties.filter((x) => x.ref !== r.propertyRef && x.status === "Publiée" && x.situation === "Disponible" && [x.ref, fullTitle(x), x.locality, x.canton, TYPE_LABEL[x.type], x.transaction, x.status].join(" ").toLowerCase().includes(term))
    : [];
  const matchCard = (x: Property, score?: number) => (
    <li key={x.ref} className="match-card">
      <img src={x.photos[0]?.src} alt={x.photos[0]?.alt} />
      <div>
        {score !== undefined && <p className="match-score">Correspondance : {score} %</p>}
        <h3>{fullTitle(x)}</h3>
        <p className="muted">{TYPE_LABEL[x.type]} · {x.transaction} · {x.ref} · {x.status}</p>
        <Button variant="secondary" icon="send" onClick={() => propose(x)}>Proposer ce bien au client</Button>
      </div>
    </li>
  );
  const propose = (x: Property) => {
    const at = new Date().toISOString();
    const text = `Bien ${x.ref} proposé au client par e-mail`;
    update((d) => ({
      ...d,
      requests: d.requests.map((y) => (y.id === r.id ? { ...y, history: [...y.history, { at, text }] } : y)),
      contacts: d.contacts.map((y) => (y.id === r.contactId ? { ...y, lastInteraction: at, history: [...y.history, { at, text }] } : y)),
    }));
    log("Modification", `${text} (${contactName(c)})`);
    toast(`Le bien ${x.ref} a été proposé à ${contactName(c)} par e-mail.`);
  };
  const spec: [string, string][] = [
    ["Surface souhaitée", r.spec.area ? `${r.spec.area} m²` : "Non précisé"],
    ["Budget", r.spec.budget ? `${r.spec.budget.replace(/\B(?=(\d{3})+(?!\d))/g, "'")} CHF` : "Non précisé"],
    ["Date d'emménagement", r.spec.moveIn ? r.spec.moveIn.split("-").reverse().join(".") : "Non précisé"],
    ["Hauteur minimale", r.spec.height ? `${r.spec.height} m` : "Non précisé"],
    ["Quai nécessaire", r.spec.dock || "Non précisé"],
    ["Accès poids lourds", r.spec.trucks || "Non précisé"],
  ];
  return (
    <>
      <Breadcrumb items={[{ label: "Tableau de bord", to: "/admin" }, { label: "Demandes", to: "/admin/demandes" }, { label: r.id }]} />
      <AdminHeader
        eyebrow={`Reçue le ${fmtLong(r.receivedAt)}`}
        title={`Demande ${r.id} – ${contactName(c)}`}
        intro={<ReqStatus r={r} />}
        actions={
          <>
            {r.status === "En cours" && <Button icon="check" onClick={() => treat(r)}>Traiter</Button>}
            {r.status === "En cours" && <Button variant="danger" icon="xCircle" onClick={() => startRefuse(r)}>Refuser</Button>}
            <Button variant="secondary" icon="calendar" onClick={() => planFollowup(r)}>Planifier une relance</Button>
          </>
        }
      />
      <div className="detail-cols">
        <section className="panel" aria-labelledby="coord-h">
          <h2 id="coord-h">Coordonnées</h2>
          <dl className="detail-list">
            <div><dt>Nom</dt><dd>{c ? <Link to={`/admin/contacts/${c.id}`}>{contactName(c)}</Link> : "—"}</dd></div>
            <div><dt>Société</dt><dd>{c?.company}</dd></div>
            <div><dt>E-mail</dt><dd>{c && <a href={`mailto:${c.email}`}>{c.email}</a>}</dd></div>
            <div><dt>Téléphone</dt><dd>{c && <a href={`tel:${c.phone}`}>{c.phone}</a>}</dd></div>
            <div><dt>Bien concerné</dt><dd>{p ? <Link to={`/admin/biens/${p.ref}/modifier`}>{fullTitle(p)} ({p.ref})</Link> : r.propertyRef}</dd></div>
            {r.refusalReason && r.status === "Refusée" && <div><dt>Motif du refus</dt><dd>{r.refusalReason}</dd></div>}
          </dl>
        </section>
        <section className="panel" aria-labelledby="spec-h">
          <h2 id="spec-h">Cahier des charges technique</h2>
          <dl className="detail-list">
            {spec.map(([k, v]) => (
              <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
            ))}
          </dl>
          {r.spec.message && (
            <>
              <h3>Message</h3>
              <p className="quote">{r.spec.message}</p>
            </>
          )}
        </section>
      </div>
      <section className="panel" aria-labelledby="match-h">
        <div className="match-head">
          <h2 id="match-h">Surfaces correspondantes (matching)</h2>
          <TextField className="match-search" label="Rechercher un bien" name="match-search" type="search" value={matchQ} onChange={(e) => setMatchQ(e.target.value)} placeholder="Référence, titre, localité, canton…" />
        </div>
        {term ? (
          <>
            <p className="muted">{searchResults.length} bien{searchResults.length > 1 ? "s" : ""} trouvé{searchResults.length > 1 ? "s" : ""} parmi tous les biens.</p>
            <ul className="match-grid">{searchResults.map((x) => matchCard(x))}</ul>
          </>
        ) : (
          <>
            <ul className="match-grid">{visibleMatches.map(({ p: x, score }) => matchCard(x, score))}</ul>
            {matches.length > 3 && (
              <div className="button-row spaced">
                <Button variant="secondary" icon="chevronDown" onClick={() => setShowAllMatches((v) => !v)} aria-expanded={showAllMatches}>
                  {showAllMatches ? "Afficher moins de biens" : `Afficher les ${matches.length} biens correspondants`}
                </Button>
              </div>
            )}
          </>
        )}
      </section>
      <section className="panel" aria-labelledby="hist-h">
        <h2 id="hist-h">Historique</h2>
        <ol className="timeline">
          {[...r.history].reverse().map((h, i) => (
            <li key={i}>
              <span className="timeline-date">{fmtLong(h.at)}</span>
              <span>{h.text}</span>
            </li>
          ))}
        </ol>
      </section>
      <p><Link to="/admin/demandes"><Icon name="back" size={18} /> Retour à la liste des demandes</Link></p>
      {modals}
    </>
  );
}

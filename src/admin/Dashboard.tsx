import { useMemo, useState } from "react";
import { fullTitle } from "../lib/data";
import { fmtLong, isoDay, num } from "../lib/format";
import { navigate, Route } from "../lib/router";
import { useStore } from "../lib/store";
import { Badge, Button, EmptyState, Icon, Link, usePageTitle } from "../ui";
import { AdminHeader, calendarFromQuery, CalendarPanel, contactName, eventLabel, EventModal } from "./shared";
import { CalendarEvent } from "../lib/data";

export default function Dashboard({ route }: { route: Route }) {
  const { db, currentAdmin } = useStore();
  usePageTitle("Tableau de bord – Back-office");
  const cal = calendarFromQuery(route.query);
  const [q, setQ] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [scope, setScope] = useState({ biens: true, contacts: true, demandes: true });
  const [openEv, setOpenEv] = useState<CalendarEvent | null>(null);
  const pending = db.requests.filter((r) => r.status === "En cours").length;
  const subscribers = db.subscribers.filter((s) => s.consent).length;
  const today = isoDay(new Date());
  const todayEvents = db.events.filter((e) => e.date === today && e.kind === "Relance").sort((a, b) => a.time.localeCompare(b.time));
  const latest = db.requests.filter((r) => r.status === "En cours").sort((a, b) => b.receivedAt.localeCompare(a.receivedAt)).slice(0, 8);

  const results = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (term.length < 2) return [];
    const out: { to: string; label: string; kind: string }[] = [];
    if (scope.biens) db.properties.filter((p) => `${p.ref} ${fullTitle(p)} ${p.address}`.toLowerCase().includes(term)).forEach((p) => out.push({ to: `/admin/biens/${p.ref}/modifier`, label: `${p.ref} – ${fullTitle(p)}`, kind: "Bien" }));
    if (scope.contacts) db.contacts.filter((c) => `${contactName(c)} ${c.company} ${c.email}`.toLowerCase().includes(term)).forEach((c) => out.push({ to: `/admin/contacts/${c.id}`, label: `${contactName(c)} – ${c.company}`, kind: "Contact" }));
    if (scope.demandes)
      db.requests
        .filter((r) => `${r.id} ${contactName(db.contacts.find((c) => c.id === r.contactId))} ${r.propertyRef}`.toLowerCase().includes(term))
        .forEach((r) => out.push({ to: `/admin/demandes/${r.id}`, label: `${r.id} – ${contactName(db.contacts.find((c) => c.id === r.contactId))} (${r.status})`, kind: "Demande" }));
    return out.slice(0, 10);
  }, [q, scope, db]);

  return (
    <>
      <AdminHeader title="Tableau de bord" intro={`Bonjour ${currentAdmin?.name.split(" ")[0]}, voici l'activité de l'agence.`} />
      <ul className="tiles">
        <li>
          <Link to="/admin/demandes?statut=en-cours" className="tile">
            <Icon name="inbox" size={28} />
            <span className="tile-label">Demandes à traiter : <strong>{pending}</strong></span>
            <span className="tile-link">Voir les demandes</span>
          </Link>
        </li>
        <li>
          <Link to="/admin/statistiques" className="tile">
            <Icon name="checkCircle" size={28} />
            <span className="tile-label">Offres conclues : <strong>{db.offersClosed}</strong></span>
            <span className="tile-link">Voir les statistiques</span>
          </Link>
        </li>
        <li>
          <Link to="/admin/newsletter" className="tile">
            <Icon name="news" size={28} />
            <span className="tile-label">Abonnés newsletter : <strong>{num(subscribers)}</strong></span>
            <span className="tile-link">Gérer la newsletter</span>
          </Link>
        </li>
      </ul>

      <section className="panel" aria-labelledby="search-h">
        <h2 id="search-h" className="sr-only">Recherche</h2>
        <form className="search-bar" role="search" onSubmit={(e) => { e.preventDefault(); if (results[0]) navigate(results[0].to); }}>
          <label htmlFor="global-search">Recherche (biens, contacts, demandes)</label>
          <div className="search-row">
            <input id="global-search" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ex. Meyrin, Dubois, DEM-2027-041" aria-controls="search-results" />
            <Button variant="secondary" icon="filter" aria-expanded={showFilters} aria-controls="search-filters" onClick={() => setShowFilters(!showFilters)}>
              Filtrer
            </Button>
          </div>
          {showFilters && (
            <fieldset id="search-filters" className="inline-checks">
              <legend>Rechercher dans</legend>
              {(["biens", "contacts", "demandes"] as const).map((k) => (
                <label key={k}>
                  <input type="checkbox" checked={scope[k]} onChange={(e) => setScope({ ...scope, [k]: e.target.checked })} /> {k[0].toUpperCase() + k.slice(1)}
                </label>
              ))}
            </fieldset>
          )}
        </form>
        <div id="search-results" aria-live="polite">
          {q.trim().length >= 2 &&
            (results.length ? (
              <ul className="search-results">
                {results.map((r) => (
                  <li key={r.to}>
                    <span className="kind-tag">{r.kind}</span> <Link to={r.to}>{r.label}</Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="muted spaced">Aucun résultat pour « {q} ».</p>
            ))}
        </div>
      </section>

      <div className="dash-grid">
        <CalendarPanel basePath="/admin" view={cal.view} anchor={cal.anchor} />
        <aside className="panel today" aria-labelledby="today-h">
          <h2 id="today-h">Aujourd&apos;hui</h2>
          <h3>Relances du jour</h3>
          {todayEvents.length === 0 ? (
            <EmptyState title="Rien de prévu aujourd'hui" icon="calendar" />
          ) : (
            <ul className="plain-list">
              {todayEvents.map((ev) => (
                <li key={ev.id}>
                  <button type="button" className={`pill pill-${ev.kind === "Visite" ? "visit" : "follow"}`} onClick={() => setOpenEv(ev)}>
                    <Icon name={ev.kind === "Visite" ? "eye" : "bell"} size={16} /> <span>{eventLabel(ev, db.contacts, db.properties)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <h3>Demandes clients en cours</h3>
          <ul className="plain-list">
            {latest.map((r) => (
              <li key={r.id} className="latest">
                <Link to={`/admin/demandes/${r.id}`}>{contactName(db.contacts.find((c) => c.id === r.contactId))}</Link>
                <span className="muted">{fmtLong(r.receivedAt)}</span>
                <Badge status={r.status} />
              </li>
            ))}
          </ul>
        </aside>
      </div>
      {openEv && <EventModal ev={openEv} onClose={() => setOpenEv(null)} />}
    </>
  );
}

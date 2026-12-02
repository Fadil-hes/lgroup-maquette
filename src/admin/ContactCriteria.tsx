import { Contact, fullTitle, Property } from "../lib/data";
import { tFr } from "../lib/i18n";
import { Criteria, FIELDS, hasCriteria, matchProperty, SECTIONS } from "../lib/matching";
import { useStore } from "../lib/store";
import { EmptyState, Icon, Link } from "../ui";

/** Réponses du client au formulaire de recherche, par rubrique (texte français fixe). */
export function CriteriaSummary({ contact }: { contact: Contact }) {
  const c: Criteria = contact.criteria ?? {};
  if (!hasCriteria(c)) return <EmptyState title="Aucun cahier des charges" text="Le client n'a pas encore rempli son formulaire de recherche." icon="file" />;
  const value = (key: string, v: string) => {
    if (key === "transaction") return tFr(`crit.o.${v}`);
    if (v === "Oui" || v === "Non") return v;
    return v;
  };
  return (
    <div className="stack">
      {SECTIONS.map((s) => {
        const rows = FIELDS.filter((f) => f.section === s && c[f.key] && c[f.key] !== "Non" || (f.section === s && f.kind === "yesno" && c[f.key] === "Non"));
        if (rows.length === 0) return null;
        return (
          <section key={s} className="panel">
            <h3>{tFr(`crit.s.${s}`)}</h3>
            <dl className="detail-list">
              {rows.map((f) => (
                <div key={f.key}>
                  <dt>{tFr(`crit.l.${f.key}`)}</dt>
                  <dd>{f.kind === "check" ? "Oui" : value(f.key, c[f.key])}</dd>
                </div>
              ))}
            </dl>
          </section>
        );
      })}
    </div>
  );
}

/** Biens publiés classés selon le cahier des charges du client. Visible uniquement dans le back-office. */
export function ContactMatches({ contact }: { contact: Contact }) {
  const { db } = useStore();
  const c: Criteria = contact.criteria ?? {};
  if (!hasCriteria(c)) return <EmptyState title="Aucun cahier des charges" text="Les biens correspondants apparaîtront dès que le client aura rempli son formulaire de recherche." icon="search" />;
  const rows = db.properties
    .filter((p: Property) => p.status === "Publiée")
    .map((p) => ({ p, m: matchProperty(c, p) }))
    .sort((a, b) => Number(b.m.fits) - Number(a.m.fits) || (b.m.score ?? -1) - (a.m.score ?? -1));
  if (rows.length === 0) return <EmptyState title="Aucun bien publié" icon="search" />;
  return (
    <ul className="row-list">
      {rows.map(({ p, m }) => {
        const unmet = m.checks.filter((k) => k.status === "ko").map((k) => tFr(`crit.l.${k.key}`));
        const unverified = m.checks.filter((k) => k.status === "na").map((k) => tFr(`crit.l.${k.key}`));
        return (
          <li key={p.ref} className="row-item">
            <div>
              <p className="row-title"><Link to={`/admin/biens/${p.ref}/modifier`}>{fullTitle(p)}</Link></p>
              <p className="muted">{p.ref}</p>
              <p className={m.fits ? "match-ok" : "match-partial"}>
                <Icon name={m.fits ? "checkCircle" : "alert"} size={17} /> {m.fits ? "Correspond au cahier des charges" : "Correspond partiellement"}
                {m.score !== null && <> · {m.score} % des critères vérifiés remplis</>}
              </p>
              {unmet.length > 0 && <p className="muted">Ne correspond pas : {unmet.join(", ")}</p>}
              {unverified.length > 0 && <p className="muted">Non vérifiable sur la fiche : {unverified.join(", ")}</p>}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

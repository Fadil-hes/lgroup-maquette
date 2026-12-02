import { libraryImage, localizedText, PageKey, pageOverride, PHOTO_LIBRARY } from "../lib/data";
import { useI18n } from "../lib/i18n";
import { useStore } from "../lib/store";
import { Breadcrumb, ButtonLink, usePageTitle } from "../ui";

type Card = { title: string; text: string; items?: string[] };
type Section = { id: string; title: string; intro?: string; image?: { src: string; alt: string }; cards?: Card[]; table?: [string, string][]; split?: boolean; cols5?: boolean };
type ServiceProps = {
  pageTitle: string;
  eyebrow: string;
  lead: string;
  cta: string;
  image: { src: string; alt: string };
  sections: Section[];
};
type T = (key: string) => string;

/** Construit les cartes à partir des clés `${prefix}.c{i}.t|x` (et `.i{j}` pour les listes à puces). */
function cards(t: T, prefix: string, count: number, items = 0): Card[] {
  return Array.from({ length: count }, (_, i) => ({
    title: t(`${prefix}.c${i}.t`),
    text: t(`${prefix}.c${i}.x`),
    items: items ? Array.from({ length: items }, (_, j) => t(`${prefix}.c${i}.i${j}`)) : undefined,
  }));
}

function usePageOverride(key: PageKey) {
  const { db } = useStore();
  const { locale } = useI18n();
  return { ...localizedText(db.content, key, locale), image: pageOverride(db.content, key).image };
}

function ServicePage({ pageTitle, eyebrow, lead, cta, image, sections }: ServiceProps) {
  const { t } = useI18n();
  usePageTitle(pageTitle);
  return (
    <>
      <section className="hero service-hero">
        <img className="hero-img" src={image.src} alt={image.alt} />
        <div className="hero-veil" />
        <div className="container hero-content">
          <Breadcrumb items={[{ label: t("svc.home"), to: "/" }, { label: pageTitle }]} />
          <p className="eyebrow eyebrow-on-dark">{eyebrow}</p>
          <h1>{pageTitle}</h1>
          <p className="hero-text">{lead}</p>
          <div className="button-row">
            <ButtonLink to="/contact" iconRight="arrow">{cta}</ButtonLink>
          </div>
        </div>
      </section>
      {sections.map((s, i) => {
        const banner = s.image && <img className="service-banner" src={s.image.src} alt={s.image.alt} loading="lazy" />;
        const body = (
          <>
            {s.cards && (
              <div className={`service-grid${s.cols5 ? " service-grid-5" : ""}`}>
                {s.cards.map((c) => (
                  <article key={c.title} className="service-card">
                    <h3>{c.title}</h3>
                    <p>{c.text}</p>
                    {c.items && (
                      <ul className="check-list">
                        {c.items.map((it) => (
                          <li key={it}>{it}</li>
                        ))}
                      </ul>
                    )}
                  </article>
                ))}
              </div>
            )}
            {s.table && (
              <dl className="service-table">
                {s.table.map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
            )}
          </>
        );
        const cls = `service-section ${s.split ? "service-split " : ""}${i % 2 === 1 ? "service-section-alt" : ""}`;
        return (
          <section key={s.id} className={cls} aria-labelledby={s.id}>
            {s.split ? (
              <div className="container split-grid">
                <div className="split-head">
                  <h2 id={s.id}>{s.title}</h2>
                  {s.intro && <p className="lead">{s.intro}</p>}
                </div>
                <div className="split-body">{body}</div>
              </div>
            ) : (
              <div className="container">
                {banner}
                <h2 id={s.id}>{s.title}</h2>
                {s.intro && <p className="lead">{s.intro}</p>}
                {body}
              </div>
            )}
          </section>
        );
      })}
      <section className="container service-cta">
        <h2>{t("svc.cta.title")}</h2>
        <p className="lead">{t("svc.cta.text")}</p>
        <div className="button-row">
          <ButtonLink to="/recherche?t=Location" iconRight="arrow">{t("svc.cta.avail")}</ButtonLink>
          <ButtonLink to="/contact" variant="secondary">{t("svc.cta.contact")}</ButtonLink>
        </div>
      </section>
    </>
  );
}

export function ExterieursPage() {
  const { t } = useI18n();
  const ov = usePageOverride("exterieurs");
  return (
    <ServicePage
      pageTitle={ov.title || t("ext.title")}
      eyebrow={t("ext.eyebrow")}
      lead={ov.text || t("ext.lead")}
      cta={t("ext.cta")}
      image={libraryImage(ov.image, PHOTO_LIBRARY.yard)}
      sections={[
        { id: "terrains", split: true, title: t("ext.terr.title"), intro: t("ext.terr.intro"), cards: cards(t, "ext.terr", 4) },
        { id: "depots", split: true, title: t("ext.dep.title"), intro: t("ext.dep.intro"), cards: cards(t, "ext.dep", 4) },
        { id: "evenements", split: true, title: t("ext.evt.title"), intro: t("ext.evt.intro"), cards: cards(t, "ext.evt", 4) },
        {
          id: "edo",
          image: PHOTO_LIBRARY.door,
          title: t("ext.edo.title"),
          intro: t("ext.edo.intro"),
          cards: cards(t, "ext.edo", 3),
          table: [0, 1, 2, 3, 4].map((n): [string, string] => [t(`ext.edo.k${n}`), t(`ext.edo.v${n}`)]),
        },
        { id: "clients", image: PHOTO_LIBRARY.hall, title: t("ext.cli.title"), intro: t("ext.cli.intro"), cards: cards(t, "ext.cli", 6) },
      ]}
    />
  );
}

export function LogistiquePage() {
  const { t } = useI18n();
  const ov = usePageOverride("logistique");
  return (
    <ServicePage
      pageTitle={ov.title || t("log.title")}
      eyebrow={t("log.eyebrow")}
      lead={ov.text || t("log.lead")}
      cta={t("log.cta")}
      image={libraryImage(ov.image, PHOTO_LIBRARY.truck)}
      sections={[
        { id: "services", image: PHOTO_LIBRARY.truck, title: t("log.serv.title"), cards: cards(t, "log.serv", 3, 5) },
        { id: "expertise", cols5: true, image: PHOTO_LIBRARY.trucks, title: t("log.exp.title"), intro: t("log.exp.intro"), cards: cards(t, "log.exp", 5) },
      ]}
    />
  );
}

export function StockagePage() {
  const { t } = useI18n();
  const ov = usePageOverride("stockage");
  return (
    <ServicePage
      pageTitle={ov.title || t("sto.title")}
      eyebrow={t("sto.eyebrow")}
      lead={ov.text || t("sto.lead")}
      cta={t("sto.cta")}
      image={libraryImage(ov.image, PHOTO_LIBRARY.warehouse)}
      sections={[
        { id: "securite", image: PHOTO_LIBRARY.warehouse, title: t("sto.secu.title"), intro: t("sto.secu.intro"), cards: cards(t, "sto.secu", 4) },
        { id: "offres", image: PHOTO_LIBRARY.hall, title: t("sto.offr.title"), cards: cards(t, "sto.offr", 2, 4) },
        { id: "etapes", image: PHOTO_LIBRARY.door, title: t("sto.etap.title"), intro: t("sto.etap.intro"), cards: cards(t, "sto.etap", 4) },
        { id: "profils", image: PHOTO_LIBRARY.building, title: t("sto.prof.title"), intro: t("sto.prof.intro"), cards: cards(t, "sto.prof", 6) },
      ]}
    />
  );
}

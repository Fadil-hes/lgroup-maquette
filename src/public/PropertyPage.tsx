import { ReactNode, useState } from "react";
import OsmMap from "../components/OsmMap";
import { brandUrl, openBrochure } from "../lib/brochure";
import { fullTitle, localizeProperty, priceLabel, Property, shortTitle } from "../lib/data";
import { useI18n } from "../lib/i18n";
import { convertLabel, useCurrency } from "../lib/currency";
import { num } from "../lib/format";
import { Criteria, KIND_TYPES, matchProperty } from "../lib/matching";
import { useStore } from "../lib/store";
import { Breadcrumb, Button, ButtonLink, Icon, TabPanel, Tabs, usePageTitle } from "../ui";
import { AvailabilityBadge, PropertyCard } from "./Home";
import { NotFound } from "./Pages";

export function FloorPlan({ p }: { p: Pick<Property, "area" | "type" | "docks" | "label"> }) {
  const { t } = useI18n();
  const outdoor = p.type === "Extérieur";
  const office = p.type === "Bureaux" || p.type === "Arcade";
  return (
    <figure className="floor-plan">
      <svg viewBox="0 0 600 380" role="img" aria-labelledby="plan-title plan-desc">
        <title id="plan-title">{t("prop.plan_title", { label: p.label })}</title>
        <desc id="plan-desc">{t("prop.plan_desc", { area: String(p.area), docks: p.docks ? t("prop.plan_docks", { n: String(p.docks) }) : "" })}</desc>
        <rect x="20" y="20" width="560" height="320" fill="#F4F4F5" stroke="#111827" strokeWidth="4" strokeDasharray={outdoor ? "12 8" : undefined} />
        {office ? (
          <>
            <line x1="400" y1="20" x2="400" y2="340" stroke="#111827" strokeWidth="3" />
            <line x1="400" y1="180" x2="580" y2="180" stroke="#111827" strokeWidth="3" />
            <text x="210" y="185" textAnchor="middle" fontSize="22" fill="#111827">{t("prop.plan_open")}</text>
            <text x="490" y="105" textAnchor="middle" fontSize="18" fill="#111827">{t("prop.plan_meeting")}</text>
            <text x="490" y="265" textAnchor="middle" fontSize="18" fill="#111827">{t("prop.plan_kitchen")}</text>
          </>
        ) : (
          <>
            {!outdoor && <rect x="440" y="40" width="120" height="90" fill="#FFFFFF" stroke="#111827" strokeWidth="3" />}
            {!outdoor && <text x="500" y="92" textAnchor="middle" fontSize="18" fill="#111827">{t("prop.plan_office")}</text>}
            <text x="250" y="190" textAnchor="middle" fontSize="24" fill="#111827">{outdoor ? t("prop.plan_outdoor") : t("prop.plan_hall")}</text>
            {Array.from({ length: p.docks }, (_, i) => (
              <g key={i}>
                <rect x={60 + i * 110} y="326" width="80" height="28" fill="#EA580C" />
                <text x={100 + i * 110} y="376" textAnchor="middle" fontSize="16" fill="#111827">{t("prop.plan_dock", { n: String(i + 1) })}</text>
              </g>
            ))}
          </>
        )}
        <text x="300" y="14" textAnchor="middle" fontSize="16" fill="#111827">{num(p.area)} m²</text>
      </svg>
      <figcaption>{t("prop.plan_caption")}</figcaption>
    </figure>
  );
}

/** Photo avec le filigrane L-GROUP répété en transparence. */
export function Watermarked({ children }: { children: ReactNode }) {
  return (
    <span className="wm">
      {children}
      <span className="wm-tiles" style={{ backgroundImage: `url("${brandUrl("watermark-tile.svg")}")` }} aria-hidden="true" />
    </span>
  );
}

export function Gallery({ p }: { p: Property }) {
  const { t } = useI18n();
  const [tab, setTab] = useState("photos");
  const [index, setIndex] = useState(0);
  const total = p.photos.length;
  const photo = p.photos[index];
  return (
    <div className="gallery">
      <Tabs label={t("prop.media_label")} idPrefix="media" tabs={[{ id: "photos", label: t("prop.tab_photos", { n: String(total) }) }, { id: "plan", label: t("prop.tab_plan") }]} active={tab} onChange={setTab} />
      {tab === "photos" ? (
        <TabPanel id="photos" idPrefix="media">
          <div className="gallery-main">
            {photo ? <Watermarked><img src={photo.src} alt={photo.alt} /></Watermarked> : <div className="gallery-empty">{t("prop.no_photo")}</div>}
          </div>
          <div className="gallery-controls">
            <Button variant="secondary" icon="chevronLeft" onClick={() => setIndex((index - 1 + total) % total)} disabled={total < 2}>
              {t("prop.prev")}
            </Button>
            <p aria-live="polite" className="gallery-counter">
              {t("prop.photo_counter", { i: String(index + 1), n: String(total) })}
            </p>
            <Button variant="secondary" iconRight="chevronRight" onClick={() => setIndex((index + 1) % total)} disabled={total < 2}>
              {t("prop.next")}
            </Button>
          </div>
          <ul className="thumbs" aria-label={t("prop.thumbs")}>
            {p.photos.map((ph, i) => (
              <li key={i}>
                <button type="button" aria-label={t("prop.show_photo", { i: String(i + 1), alt: ph.alt })} aria-current={i === index ? "true" : undefined} className={i === index ? "thumb-active" : ""} onClick={() => setIndex(i)}>
                  <img src={ph.src} alt="" />
                </button>
              </li>
            ))}
          </ul>
        </TabPanel>
      ) : (
        <TabPanel id="plan" idPrefix="media">
          <FloorPlan p={p} />
        </TabPanel>
      )}
    </div>
  );
}

export function SummaryList({ p }: { p: Property }) {
  const currency = useCurrency();
  const { t } = useI18n();
  const rows: [string, string][] = [
    [t("prop.ref"), p.ref],
    [t("prop.area"), `${num(p.area)} m²`],
    [t("prop.price"), priceLabel(p, currency, t)],
    [t("prop.charges"), convertLabel(p.charges, currency)],
    [t("prop.height"), p.height ? `${p.height} m` : t("prop.na")],
    [t("prop.floor_load"), `${num(p.floorLoad)} kg/m²`],
    [t("prop.docks"), p.docks ? String(p.docks) : t("prop.none")],
    [t("prop.trucks"), p.trucks ? t("prop.yes") : t("prop.no")],
    [t("prop.parking"), String(p.parking)],
  ];
  if (p.truckTypes) rows.push([t("prop.truck_types"), p.truckTypes]);
  return (
    <dl className="summary-list">
      {rows.map(([k, v]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
      <div>
        <dt>{t("prop.availability")}</dt>
        <dd>
          <AvailabilityBadge p={p} compact />
        </dd>
      </div>
    </dl>
  );
}

export default function PropertyPage({ refId }: { refId: string }) {
  const { db, toast } = useStore();
  const { t, locale } = useI18n();
  const raw = db.properties.find((x) => x.ref === refId && x.status === "Publiée" && x.situation === "Disponible");
  const p = raw && localizeProperty(raw, locale);
  usePageTitle(p ? fullTitle(p, t) : t("prop.not_found_title"));
  if (!p) return <NotFound text={t("prop.not_found")} />;
  // Biens similaires : même transaction, surface proche (±30 %) et même catégorie, classés par correspondance.
  const kind = Object.keys(KIND_TYPES).find((k) => KIND_TYPES[k].includes(p.type));
  const crit: Criteria = {
    transaction: p.transaction === "Vente" ? "Achat" : "Location",
    areaMin: String(Math.floor(p.area * 0.7)),
    areaMax: String(Math.ceil(p.area * 1.3)),
    ...(kind ? { [kind]: "Oui" } : {}),
  };
  const similar = db.properties
    .filter((x) => x.ref !== p.ref && x.status === "Publiée" && x.situation === "Disponible")
    .map((x) => ({ x, m: matchProperty(crit, x) }))
    .filter((e) => e.m.fits)
    .sort((a, b) => (b.m.score ?? -1) - (a.m.score ?? -1))
    .slice(0, 3)
    .map((e) => e.x);
  const txPath = p.transaction === "Vente" ? "/recherche?t=Vente" : "/recherche?t=Location";
  return (
    <div className="container page">
      <Breadcrumb items={[{ label: t("prop.home"), to: "/" }, { label: t("tx." + p.transaction), to: txPath }, { label: shortTitle(p, t) }]} />
      <div className="detail-layout">
        <div className="detail-main">
          <Gallery p={p} />
          <header className="detail-header">
            <p className="eyebrow">
              {t("prop.eyebrow", { type: t("type.long." + p.type), tx: t("tx." + p.transaction), ref: p.ref })}
            </p>
            <h1>{fullTitle(p, t)}</h1>
            <p className="detail-address">
              <Icon name="pin" /> {p.address}, {p.locality} ({p.canton})
            </p>
          </header>
          <section aria-labelledby="desc-title" className="detail-section">
            <h2 id="desc-title">{t("prop.description")}</h2>
            {p.description.split("\n\n").map((para, i) => (
              <p key={i}>{para}</p>
            ))}
          </section>
          <section aria-labelledby="loc-title" className="detail-section">
            <h2 id="loc-title">{t("prop.location")}</h2>
            <p>
              {p.address}, {p.locality} ({p.canton}). {t("prop.approx")}
            </p>
            <OsmMap className="osm-small" label={t("prop.map_label", { ref: p.ref })} points={[{ id: p.ref, lat: p.lat, lng: p.lng, label: fullTitle(p, t) }]} fixedZoom={14} />
          </section>
        </div>
        <aside className="detail-aside" aria-labelledby="summary-title">
          <div className="summary-card">
            <h2 id="summary-title">{t("prop.summary")}</h2>
            <SummaryList p={p} />
            <div className="summary-actions">
              <ButtonLink to={`/demande/${p.ref}`} iconRight="arrow">
                {t("prop.request")}
              </ButtonLink>
              <Button variant="secondary" icon="download" onClick={() => (openBrochure(p) ? toast(t("prop.download_toast", { ref: p.ref })) : toast(t("prop.popup_blocked")))}>
                {t("prop.download")}
              </Button>
            </div>
            {p.plansMode === "demande" && (
              <div className="plans-on-request">
                <p><Icon name="file" size={18} /> {t("prop.plans_on_request")}</p>
                <ButtonLink to={`/demande/${p.ref}`} variant="secondary">{t("prop.plans_request_cta")}</ButtonLink>
              </div>
            )}
            {p.plansMode === "site" && (p.plansFiles ?? []).length > 0 && (
              <div className="plans-on-request">
                <p><Icon name="file" size={18} /> {t("prop.plans_site")}</p>
                {(p.plansFiles ?? []).map((f) => (
                  <a key={f.name} className="btn btn-secondary" href={f.src} download={f.name}>
                    <Icon name="download" size={18} /> {f.name}
                  </a>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>
      {similar.length > 0 && (
        <section aria-labelledby="similar-title" className="similar">
          <h2 id="similar-title">{t("prop.similar")}</h2>
          <ul className="similar-grid">
            {similar.map((s) => (
              <li key={s.ref}>
                <PropertyCard p={s} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

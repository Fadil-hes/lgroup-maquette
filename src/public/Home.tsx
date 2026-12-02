import { FormEvent, ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { setSlideshowPaused, useSlideshowPaused } from "../lib/slideshow";
import OsmMap from "../components/OsmMap";
import { CANTONS, fullTitle, isAvailableNow, localizedText, localizeProperty, PHOTO_LIBRARY, priceLabel, Property, PROPERTY_TYPES } from "../lib/data";
import { useI18n } from "../lib/i18n";
import { fromChf, group, toChf, useCurrency } from "../lib/currency";
import { fmtDate, num } from "../lib/format";
import { navigate, Route } from "../lib/router";
import { useStore } from "../lib/store";
import { Badge, Button, ButtonLink, EmptyState, ErrorState, Icon, Link, SelectField, Skeleton, TextField, useLoading, usePageTitle } from "../ui";

export function AvailabilityBadge({ p, compact = false }: { p: Pick<Property, "availableFrom">; compact?: boolean }) {
  const { t } = useI18n();
  if (isAvailableNow(p)) return <Badge status="Disponible" label={compact ? t("avail.now_short") : t("avail.now")} />;
  return <Badge status="À venir" label={t(compact ? "avail.from_short" : "avail.from", { date: fmtDate(p.availableFrom!) })} />;
}

export function PropertyCard({ p, number, active, onActivate, headingLevel = 3 }: { p: Property; number?: number; active?: boolean; onActivate?: () => void; headingLevel?: 2 | 3 }) {
  const H = headingLevel === 2 ? "h2" : "h3";
  const currency = useCurrency();
  const { t, locale } = useI18n();
  const lp = localizeProperty(p, locale);
  return (
    <article id={`card-${p.ref}`} className={`property-card ${active ? "property-card-active" : ""}`} onMouseEnter={onActivate} onFocus={onActivate}>
      <div className="property-card-media">
        <img src={lp.photos[0]?.src} alt={lp.photos[0]?.alt ?? ""} loading="lazy" />
        {number !== undefined && (
          <span className="card-number" aria-label={t("card.number_aria", { n: String(number) })}>
            {number}
          </span>
        )}
      </div>
      <div className="property-card-body">
        <p className="card-type">
          {t("type.long." + p.type)} · {t("tx." + p.transaction)}
        </p>
        <H className="card-title">
          <Link to={`/bien/${p.ref}`}>{fullTitle(lp, t)}</Link>
        </H>
        <ul className="card-facts">
          <li><Icon name="area" size={18} /> {num(p.area)} m²</li>
          <li><Icon name="pin" size={18} /> {p.locality} ({p.canton})</li>
        </ul>
        <p className="card-price">{priceLabel(lp, currency, t)}</p>
        <AvailabilityBadge p={p} />
        <div className="card-actions">
          <ButtonLink to={`/bien/${p.ref}`} variant="secondary" iconRight="arrow" aria-label={t("card.view_aria", { title: fullTitle(lp, t) })}>
            {t("card.view")}
          </ButtonLink>
          {active && <span className="card-selected">{t("card.selected")}</span>}
        </div>
      </div>
    </article>
  );
}

/** Texte affiché sous un curseur à deux poignées, sur le modèle du site L-Group : « De X à Y », « De X et plus », « Jusqu'à Y ». */
/** Ramène une valeur saisie dans les bornes, sans croiser l'autre limite. Vide ou hors bornes → libre (""). */
function clampLimit(value: string, min: number, max: number, other: string, side: "min" | "max"): string {
  if (value.trim() === "" || Number.isNaN(Number(value))) return "";
  let n = Number(value);
  n = Math.min(max, Math.max(min, n));
  if (side === "min") {
    if (n <= min) return "";
    if (other !== "") n = Math.min(n, Number(other));
  } else {
    if (n >= max) return "";
    if (other !== "") n = Math.max(n, Number(other));
  }
  return String(n);
}

function rangeText(low: number | null, high: number | null, fmt: (v: number) => string, t: (key: string, vars?: Record<string, string>) => string): string {
  if (low === null && high === null) return t("search.no_limit");
  if (high === null) return t("search.range_from", { min: fmt(low as number) });
  if (low === null) return t("search.range_upto", { max: fmt(high) });
  return t("search.range_between", { min: fmt(low), max: fmt(high) });
}

/** Curseur à deux poignées (minimum et maximum) sur une même piste. */
function DualRange({ label, min, max, step, low, high, text, onLow, onHigh, children }: { label: string; min: number; max: number; step: number; low: number; high: number; text: string; onLow: (v: number) => void; onHigh: (v: number) => void; children?: ReactNode }) {
  const pct = (v: number) => ((v - min) / (max - min || 1)) * 100;
  return (
    <div className="range-field">
      <div className="range-head"><span>{label}</span><output>{text}</output></div>
      <div className="dual">
        <div className="dual-track" />
        <div className="dual-fill" style={{ left: `${pct(low)}%`, right: `${100 - pct(high)}%` }} />
        <input type="range" aria-label={`${label} : minimum`} min={min} max={max} step={step} value={low} onChange={(e) => onLow(Number(e.target.value))} />
        <input type="range" aria-label={`${label} : maximum`} min={min} max={max} step={step} value={high} onChange={(e) => onHigh(Number(e.target.value))} />
      </div>
      {children}
    </div>
  );
}

type Filters = { type: string; minArea: string; maxArea: string; minPrice: string; maxPrice: string; canton: string; availability: string; minHeight: string; maxHeight: string; dock: boolean; trucks: boolean };
const EMPTY: Filters = { type: "", minArea: "", maxArea: "", minPrice: "", maxPrice: "", canton: "", availability: "", minHeight: "", maxHeight: "", dock: false, trucks: false };

/** Photos du diaporama d'accueil : celles de la bibliothèque, défilées en fondu avec un léger zoom. */
const HERO_SLIDES = [PHOTO_LIBRARY.warehouse, PHOTO_LIBRARY.trucks, PHOTO_LIBRARY.office, PHOTO_LIBRARY.yard, PHOTO_LIBRARY.hall, PHOTO_LIBRARY.meeting];
const SLIDE_MS = 6000;

function HeroSlides({ slides }: { slides: { src: string; alt: string }[] }) {
  const [index, setIndex] = useState(0);
  const paused = useSlideshowPaused();
  const count = slides.length;
  useEffect(() => {
    if (paused || count < 2) return;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % count), SLIDE_MS);
    return () => window.clearInterval(id);
  }, [paused, count]);
  return (
    <>
      {slides.map((s, i) => (
        <img
          key={s.src}
          className={`hero-img ${i === index ? "is-active" : ""}`}
          src={s.src}
          alt={i === index ? s.alt : ""}
          aria-hidden={i !== index}
        />
      ))}
    </>
  );
}

export default function Home({ route }: { route: Route }) {
  const { db } = useStore();
  const content = db.content.home;
  const { t, locale } = useI18n();
  usePageTitle(t("home.title"));
  const c = route.query.get("c");
  const [transaction, setTransaction] = useState<"Location" | "Vente">(route.query.get("t") === "Vente" ? "Vente" : "Location");
  const initial: Filters = { ...EMPTY, type: c === "exterieur" ? "Extérieur" : c === "stockage" ? "stockage" : c === "bureaux" ? "bureaux" : "" };
  const [filters, setFilters] = useState<Filters>(initial);
  const [more, setMore] = useState(false);
  const [sort, setSort] = useState("recent");
  const [active, setActive] = useState<string | null>(null);
  const [mode, setMode] = useState<"list" | "map">("list");
  const currency = useCurrency();
  const loading = useLoading(500);
  const resultsRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    // Arrivée depuis le menu (Location, Vente, Extérieurs…) : afficher directement la recherche.
    if (route.path !== "/recherche") return;
    const t = window.setTimeout(() => document.querySelector(".search-section")?.scrollIntoView({ block: "start" }), 80);
    return () => window.clearTimeout(t);
  }, [route.path]);
  const set = <K extends keyof Filters>(k: K, v: Filters[K]) => setFilters((f) => ({ ...f, [k]: v }));

  /** Bornes des curseurs, calculées à partir des biens publiés pour la transaction en cours. */
  const bounds = useMemo(() => {
    const live = db.properties.filter((p) => p.status === "Publiée" && p.situation === "Disponible" && p.transaction === transaction);
    const prices = live.map((p) => p.price).filter((v): v is number => v !== null).map((v) => fromChf(v, currency));
    const priceMax = Math.max(1, Math.ceil(Math.max(0, ...prices)));
    const heights = live.map((p) => p.height).filter((h) => h > 0);
    return {
      priceMin: 0,
      priceMax,
      priceStep: Math.max(1, Math.round(priceMax / 100)),
      heightMin: 0,
      heightMax: Math.max(1, Math.ceil(Math.max(0, ...heights))),
      areaMin: 0,
      areaMax: Math.max(10, Math.ceil(Math.max(0, ...live.map((p) => p.area)) / 10) * 10),
      areaStep: 10,
    };
  }, [db.properties, transaction, currency]);

  const rangeError = filters.minArea && filters.maxArea && Number(filters.minArea) > Number(filters.maxArea);
  const results = useMemo(() => {
    const list = db.properties.filter((p) => {
      if (p.status !== "Publiée" || p.situation !== "Disponible" || p.transaction !== transaction) return false;
      if (filters.type === "stockage" && !["Dépôt", "Stockage", "Logistique"].includes(p.type)) return false;
      if (filters.type === "bureaux" && !["Bureaux", "Arcade"].includes(p.type)) return false;
      if (filters.type && filters.type !== "stockage" && filters.type !== "bureaux" && p.type !== filters.type) return false;
      if (filters.minArea && p.area < Number(filters.minArea)) return false;
      if (filters.maxArea && p.area > Number(filters.maxArea)) return false;
      if (filters.minPrice && (p.price === null || p.price < toChf(Number(filters.minPrice), currency))) return false;
      if (filters.maxPrice && (p.price === null || p.price > toChf(Number(filters.maxPrice), currency))) return false;
      if (filters.canton && p.canton !== filters.canton) return false;
      if (filters.availability === "now" && !isAvailableNow(p)) return false;
      if (filters.minHeight && p.height < Number(filters.minHeight)) return false;
      if (filters.maxHeight && p.height > Number(filters.maxHeight)) return false;
      if (filters.dock && p.docks < 1) return false;
      if (filters.trucks && !p.trucks) return false;
      return true;
    });
    const price = (p: Property) => p.price ?? Number.MAX_SAFE_INTEGER;
    return list.sort((a, b) =>
      sort === "price-asc" ? price(a) - price(b) : sort === "price-desc" ? (b.price ?? 0) - (a.price ?? 0) : sort === "area-desc" ? b.area - a.area : sort === "area-asc" ? a.area - b.area : b.createdAt.localeCompare(a.createdAt),
    );
  }, [db.properties, transaction, filters, sort, currency]);

  const reset = () => {
    setFilters(EMPTY);
    setTransaction("Location");
    setSort("recent");
    setMore(false);
    setActive(null);
  };
  const isDefault = transaction === "Location" && sort === "recent" && JSON.stringify(filters) === JSON.stringify(EMPTY);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    resultsRef.current?.focus();
    resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const selectFromMap = (id: string) => {
    setActive(id);
    if (mode === "list" || window.matchMedia("(min-width: 960px)").matches) {
      document.getElementById(`card-${id}`)?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  };
  const activeProperty = results.find((p) => p.ref === active);
  const activeLocal = activeProperty ? localizeProperty(activeProperty, locale) : undefined;
  const priceUnit = transaction === "Location" ? `${currency}${t("price.m2an")}` : currency;

  return (
    <>
      <section className="hero">
        <HeroSlides slides={HERO_SLIDES} />
        <div className="hero-veil" />
        <div className="container hero-content">
          <p className="eyebrow eyebrow-on-dark">{t("home.eyebrow")}</p>
          <h1>{localizedText(db.content, "home", locale).title || (locale === "fr" ? content.title : t("home.hero_title"))}</h1>
          <p className="hero-keywords">{t("home.keywords")}</p>
        </div>
      </section>

      <section className="container search-section" aria-labelledby="search-title">
        <form className="search-card" onSubmit={submit} role="search" aria-labelledby="search-title">
          <h2 id="search-title" className="sr-only">
            {t("search.heading")}
          </h2>
          <div className="tx-tabs" role="radiogroup" aria-label={t("search.tx_group")}>
            {(["Location", "Vente"] as const).map((tx) => (
              <button key={tx} type="button" role="radio" aria-checked={transaction === tx} className={`tx-tab ${transaction === tx ? "tx-tab-active" : ""}`} onClick={() => { navigate(`/recherche?t=${tx}`); window.scrollTo({ top: 0 }); window.setTimeout(() => window.scrollTo({ top: 0 }), 120); }}>
                {t("tx." + tx)}
              </button>
            ))}
          </div>
          <div className="search-grid">
            <SelectField
              label={t("search.type")}
              name="type"
              value={filters.type}
              onChange={(e) => set("type", e.target.value)}
              options={[{ value: "", label: t("search.all_types") }, ...PROPERTY_TYPES.map((pt) => ({ value: pt, label: t("type.short." + pt) }))]}
            />
            <SelectField label={t("search.canton")} name="canton" value={filters.canton} onChange={(e) => set("canton", e.target.value)} options={[{ value: "", label: t("search.all_cantons") }, ...CANTONS.map(([code]) => ({ value: code, label: `${t("canton." + code)} (${code})` }))]} />
            <DualRange label={t("search.area_range")} min={bounds.areaMin} max={bounds.areaMax} step={bounds.areaStep}
              low={filters.minArea === "" ? bounds.areaMin : Number(filters.minArea)}
              high={filters.maxArea === "" ? bounds.areaMax : Number(filters.maxArea)}
              text={rangeText(filters.minArea === "" ? null : Number(filters.minArea), filters.maxArea === "" ? null : Number(filters.maxArea), (v) => `${group(v)} m²`, t)}
              onLow={(v) => set("minArea", v <= bounds.areaMin ? "" : String(Math.min(v, filters.maxArea === "" ? bounds.areaMax : Number(filters.maxArea))))}
              onHigh={(v) => set("maxArea", v >= bounds.areaMax ? "" : String(Math.max(v, filters.minArea === "" ? bounds.areaMin : Number(filters.minArea))))}>
              <div className="range-inputs">
                <TextField label="Surface minimum (m²)" name="min-area" type="number" inputMode="numeric" min={bounds.areaMin} max={bounds.areaMax} value={filters.minArea}
                  onChange={(e) => set("minArea", e.target.value)}
                  onBlur={() => set("minArea", clampLimit(filters.minArea, bounds.areaMin, bounds.areaMax, filters.maxArea, "min"))} />
                <TextField label="Surface maximum (m²)" name="max-area" type="number" inputMode="numeric" min={bounds.areaMin} max={bounds.areaMax} value={filters.maxArea}
                  onChange={(e) => set("maxArea", e.target.value)}
                  onBlur={() => set("maxArea", clampLimit(filters.maxArea, bounds.areaMin, bounds.areaMax, filters.minArea, "max"))} />
              </div>
            </DualRange>
            <DualRange label={t("search.price_range", { unit: priceUnit })} min={bounds.priceMin} max={bounds.priceMax} step={bounds.priceStep}
                low={filters.minPrice === "" ? bounds.priceMin : Number(filters.minPrice)}
                high={filters.maxPrice === "" ? bounds.priceMax : Number(filters.maxPrice)}
                text={rangeText(filters.minPrice === "" ? null : Number(filters.minPrice), filters.maxPrice === "" ? null : Number(filters.maxPrice), (v) => group(v), t)}
                onLow={(v) => set("minPrice", v <= bounds.priceMin ? "" : String(Math.min(v, filters.maxPrice === "" ? bounds.priceMax : Number(filters.maxPrice))))}
                onHigh={(v) => set("maxPrice", v >= bounds.priceMax ? "" : String(Math.max(v, filters.minPrice === "" ? bounds.priceMin : Number(filters.minPrice))))}>
                <div className="range-inputs">
                  <TextField label={`Prix minimum (${priceUnit})`} name="min-price" type="number" inputMode="numeric" min={bounds.priceMin} max={bounds.priceMax} value={filters.minPrice}
                    onChange={(e) => set("minPrice", e.target.value)}
                    onBlur={() => set("minPrice", clampLimit(filters.minPrice, bounds.priceMin, bounds.priceMax, filters.maxPrice, "min"))} />
                  <TextField label={`Prix maximum (${priceUnit})`} name="max-price" type="number" inputMode="numeric" min={bounds.priceMin} max={bounds.priceMax} value={filters.maxPrice}
                    onChange={(e) => set("maxPrice", e.target.value)}
                    onBlur={() => set("maxPrice", clampLimit(filters.maxPrice, bounds.priceMin, bounds.priceMax, filters.minPrice, "max"))} />
                </div>
              </DualRange>
          </div>
          <div className="search-links">
            <button type="button" className="link-button more-toggle" aria-expanded={more} aria-controls="more-filters" onClick={() => setMore(!more)}>
              <Icon name="filter" size={18} /> {more ? t("search.less") : t("search.more")}
            </button>
            <div className="search-buttons">
              <Button variant="secondary" icon="close" onClick={reset} disabled={isDefault} className="search-btn">
                {t("search.reset")}
              </Button>
              <Button type="submit" icon="search" className="search-btn">
                {t("search.submit")}
              </Button>
            </div>
          </div>
          {more && (
            <div id="more-filters" className="more-grid">
              <DualRange label={t("search.height_range")} min={bounds.heightMin} max={bounds.heightMax} step={0.5}
                low={filters.minHeight === "" ? bounds.heightMin : Number(filters.minHeight)}
                high={filters.maxHeight === "" ? bounds.heightMax : Number(filters.maxHeight)}
                text={rangeText(filters.minHeight === "" ? null : Number(filters.minHeight), filters.maxHeight === "" ? null : Number(filters.maxHeight), (v) => `${v} m`, t)}
                onLow={(v) => set("minHeight", v <= bounds.heightMin ? "" : String(Math.min(v, filters.maxHeight === "" ? bounds.heightMax : Number(filters.maxHeight))))}
                onHigh={(v) => set("maxHeight", v >= bounds.heightMax ? "" : String(Math.max(v, filters.minHeight === "" ? bounds.heightMin : Number(filters.minHeight))))}>
                <div className="range-inputs">
                  <TextField label="Hauteur minimale (m)" name="min-height" type="number" inputMode="decimal" step="any" min={bounds.heightMin} max={bounds.heightMax} value={filters.minHeight}
                    onChange={(e) => set("minHeight", e.target.value)}
                    onBlur={() => set("minHeight", clampLimit(filters.minHeight, bounds.heightMin, bounds.heightMax, filters.maxHeight, "min"))} />
                  <TextField label="Hauteur maximale (m)" name="max-height" type="number" inputMode="decimal" step="any" min={bounds.heightMin} max={bounds.heightMax} value={filters.maxHeight}
                    onChange={(e) => set("maxHeight", e.target.value)}
                    onBlur={() => set("maxHeight", clampLimit(filters.maxHeight, bounds.heightMin, bounds.heightMax, filters.minHeight, "max"))} />
                </div>
              </DualRange>
              <fieldset className="inline-checks">
                <legend>{t("search.equipment")}</legend>
                <label><input type="checkbox" checked={filters.dock} onChange={(e) => set("dock", e.target.checked)} /> {t("search.dock")}</label>
                <label><input type="checkbox" checked={filters.trucks} onChange={(e) => set("trucks", e.target.checked)} /> {t("search.trucks")}</label>
              </fieldset>
            </div>
          )}
        </form>
      </section>

      <section className="container results-section" aria-labelledby="results-title">
        <div className="results-head">
          <h2 id="results-title" ref={resultsRef} tabIndex={-1} aria-live="polite">
            {results.length > 1 ? t("results.many", { n: String(results.length) }) : t("results.one", { n: String(results.length) })}
          </h2>
          <div className="results-tools">
            <SelectField
              label={t("sort.label")}
              name="sort"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              options={[
                { value: "recent", label: t("sort.recent") },
                { value: "price-asc", label: t("sort.price_asc") },
                { value: "price-desc", label: t("sort.price_desc") },
                { value: "area-desc", label: t("sort.area_desc") },
                { value: "area-asc", label: t("sort.area_asc") },
              ]}
            />
          </div>
        </div>
        <div className="view-toggle" role="group" aria-label={t("view.group")}>
          <button type="button" aria-pressed={mode === "list"} onClick={() => setMode("list")}>
            <Icon name="list" /> {t("view.list")}
          </button>
          <button type="button" aria-pressed={mode === "map"} onClick={() => setMode("map")}>
            <Icon name="map" /> {t("view.map")}
          </button>
        </div>

        {rangeError ? (
          <ErrorState title={t("error.incoherent")} text={t("error.incoherent_text")} onRetry={() => setFilters((f) => ({ ...f, minArea: "", maxArea: "" }))} />
        ) : loading ? (
          <Skeleton rows={3} />
        ) : results.length === 0 ? (
          <EmptyState title={t("empty.title")} text={t("empty.text")}>
            <Button variant="secondary" onClick={reset}>
              {t("search.reset")}
            </Button>
          </EmptyState>
        ) : (
          <div className={`results-layout mode-${mode}`}>
            <ol className="results-list" aria-label={t("view.list_aria")}>
              {results.map((p, i) => (
                <li key={p.ref}>
                  <PropertyCard p={p} number={i + 1} active={active === p.ref} onActivate={() => setActive(p.ref)} />
                </li>
              ))}
            </ol>
            <div className="results-map">
              {activeProperty && activeLocal && (
                <div className="map-preview" aria-live="polite">
                  <img src={activeLocal.photos[0]?.src} alt={activeLocal.photos[0]?.alt} />
                  <div>
                    <p className="map-preview-title">{fullTitle(activeLocal, t)}</p>
                    <p>{priceLabel(activeLocal, currency, t)}</p>
                    <Link to={`/bien/${activeProperty.ref}`}>{t("card.view")}</Link>
                  </div>
                </div>
              )}
              <OsmMap
                label={t("view.map_label")}
                points={results.map((p, i) => ({ id: p.ref, lat: p.lat, lng: p.lng, label: fullTitle(localizeProperty(p, locale), t), number: i + 1 }))}
                activeId={active}
                onSelect={selectFromMap}
              />
            </div>
          </div>
        )}
      </section>

      <section className="band" aria-labelledby="domains-title">
        <div className="container">
          <h2 id="domains-title">{t("domains.title")}</h2>
          <ul className="domain-grid">
            {[
              { to: "/recherche?t=Location&c=bureaux", icon: "building" as const, title: t("domains.office_t"), text: t("domains.office_x") },
              { to: "/stockage", icon: "truck" as const, title: t("domains.storage_t"), text: t("domains.storage_x") },
              { to: "/exterieurs", icon: "map" as const, title: t("domains.outdoor_t"), text: t("domains.outdoor_x") },
              { to: "/recherche?t=Vente", icon: "key" as const, title: t("domains.sale_t"), text: t("domains.sale_x") },
            ].map((d) => (
              <li key={d.title} className="domain-card">
                <span className="domain-icon"><Icon name={d.icon} size={26} /></span>
                <h3><Link to={d.to}>{d.title}</Link></h3>
                <p>{d.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="cta-dark" aria-labelledby="cta-title">
        <div className="container cta-grid">
          <div>
            <p className="eyebrow eyebrow-on-dark">{t("cta.eyebrow")}</p>
            <h2 id="cta-title">{t("cta.title")}</h2>
          </div>
          <div>
            <p>{t("cta.text")}</p>
            <ButtonLink to="/contact" variant="inverse" iconRight="arrow">
              {t("cta.button")}
            </ButtonLink>
          </div>
        </div>
      </section>
    </>
  );
}

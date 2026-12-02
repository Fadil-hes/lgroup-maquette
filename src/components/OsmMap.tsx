import { PointerEvent, useEffect, useMemo, useRef, useState } from "react";
import { useI18n } from "../lib/i18n";
import { Icon } from "../ui";

export type MapPoint = { id: string; lat: number; lng: number; label: string; number?: number };

const TILE = 256;
/**
 * Fond de carte réel pour la maquette (Esri World Street Map, sans clé).
 * Aperçu : tuiles Esri. En production : remplacer par un fournisseur de tuiles OpenStreetMap (MapTiler, Stadia…) avec clé.
 */
const tileUrl = (z: number, x: number, y: number) => `https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/${z}/${y}/${x}`;

function project(lat: number, lng: number, z: number) {
  const scale = TILE * 2 ** z;
  const sin = Math.sin((lat * Math.PI) / 180);
  return { x: ((lng + 180) / 360) * scale, y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * scale };
}

/**
 * Carte avec tuiles réelles (données OpenStreetMap), déplaçable au glisser et zoomable.
 * Pas de géolocalisation du visiteur. Si les tuiles sont bloquées, un fond dessiné prend le relais.
 */
export default function OsmMap({
  points,
  activeId,
  onSelect,
  label,
  fixedZoom,
  className = "",
}: {
  points: MapPoint[];
  activeId?: string | null;
  onSelect?: (id: string) => void;
  label: string;
  fixedZoom?: number;
  className?: string;
}) {
  const { t } = useI18n();
  const wrap = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 600, h: 500 });
  const [zoomDelta, setZoomDelta] = useState(0);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [tileErrors, setTileErrors] = useState(0);
  const drag = useRef<{ x: number; y: number; px: number; py: number; moved: boolean } | null>(null);

  useEffect(() => {
    const node = wrap.current;
    if (!node) return;
    const ro = new ResizeObserver(([entry]) => setSize({ w: entry.contentRect.width, h: entry.contentRect.height }));
    ro.observe(node);
    return () => ro.disconnect();
  }, []);
  const key = points.map((p) => p.id).join(",");
  useEffect(() => {
    setZoomDelta(0);
    setPan({ x: 0, y: 0 });
  }, [key]);

  const view = useMemo(() => {
    const pts = points.length ? points : [{ id: "ge", lat: 46.2044, lng: 6.1432, label: "Genève" }];
    let z = fixedZoom ?? 15;
    if (fixedZoom === undefined) {
      for (z = 15; z > 6; z--) {
        const ps = pts.map((p) => project(p.lat, p.lng, z));
        const w = Math.max(...ps.map((p) => p.x)) - Math.min(...ps.map((p) => p.x));
        const h = Math.max(...ps.map((p) => p.y)) - Math.min(...ps.map((p) => p.y));
        if (w < size.w - 90 && h < size.h - 90) break;
      }
    }
    z = Math.min(18, Math.max(6, z + zoomDelta));
    const ps = pts.map((p) => project(p.lat, p.lng, z));
    const cx = (Math.max(...ps.map((p) => p.x)) + Math.min(...ps.map((p) => p.x))) / 2;
    const cy = (Math.max(...ps.map((p) => p.y)) + Math.min(...ps.map((p) => p.y))) / 2;
    const left = cx - size.w / 2 - pan.x;
    const top = cy - size.h / 2 - pan.y;
    const max = 2 ** z;
    const tiles: { x: number; y: number; k: string }[] = [];
    for (let x = Math.floor(left / TILE); x <= Math.floor((left + size.w) / TILE); x++)
      for (let y = Math.floor(top / TILE); y <= Math.floor((top + size.h) / TILE); y++) if (y >= 0 && y < max) tiles.push({ x, y, k: `${z}/${x}/${y}` });
    return { z, left, top, tiles, max };
  }, [points, size, fixedZoom, zoomDelta, pan]);

  const zoom = (d: 1 | -1) => {
    // garde le même centre visuel en zoomant
    setPan((p) => (d === 1 ? { x: p.x * 2, y: p.y * 2 } : { x: p.x / 2, y: p.y / 2 }));
    setZoomDelta((z) => z + d);
  };
  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("button, a")) return;
    drag.current = { x: e.clientX, y: e.clientY, px: pan.x, py: pan.y, moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    d.moved = true;
    setPan({ x: d.px + e.clientX - d.x, y: d.py + e.clientY - d.y });
  };
  const onUp = () => {
    drag.current = null;
  };
  const failed = tileErrors > 3;
  const moved = pan.x !== 0 || pan.y !== 0 || zoomDelta !== 0;

  return (
    <div className={`osm ${className}`} ref={wrap} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
      {!failed ? (
        <div className="osm-tiles" aria-hidden="true">
          {view.tiles.map((t) => (
            <img
              key={t.k}
              alt=""
              draggable={false}
              onError={() => setTileErrors((n) => n + 1)}
              src={tileUrl(view.z, ((t.x % view.max) + view.max) % view.max, t.y)}
              style={{ left: t.x * TILE - view.left, top: t.y * TILE - view.top }}
            />
          ))}
        </div>
      ) : (
        <div className="osm-offline" aria-hidden="true">
          <p>{t("map.offline")}</p>
        </div>
      )}
      <div role="group" aria-label={label} className="osm-markers">
        {points.map((p, i) => {
          const pos = project(p.lat, p.lng, view.z);
          const active = activeId === p.id;
          return (
            <button
              key={p.id}
              type="button"
              className={`osm-marker ${active ? "osm-marker-active" : ""}`}
              style={{ left: pos.x - view.left, top: pos.y - view.top }}
              aria-label={`${p.number ?? i + 1}. ${p.label}`}
              aria-pressed={onSelect ? active : undefined}
              onClick={() => onSelect?.(p.id)}
              tabIndex={onSelect ? 0 : -1}
            >
              {p.number ?? (points.length === 1 ? <Icon name="pin" size={20} /> : i + 1)}
            </button>
          );
        })}
      </div>
      <div className="osm-zoom">
        <button type="button" onClick={() => zoom(1)} aria-label="Zoomer sur la carte">+</button>
        <button type="button" onClick={() => zoom(-1)} aria-label="Dézoomer la carte">−</button>
        {moved && (
          <button type="button" className="osm-reset" onClick={() => { setPan({ x: 0, y: 0 }); setZoomDelta(0); }} aria-label="Recentrer la carte sur les résultats">
            <Icon name="home" size={20} />
          </button>
        )}
      </div>
      <p className="osm-prod-note">{t("map.prod")}</p>
      <p className="osm-credit">
        {t("map.credit")}{" "}
        <a href="https://www.esri.com/" target="_blank" rel="noreferrer">
          Esri
        </a>{" "}
        {t("map.contributors")}
      </p>
    </div>
  );
}

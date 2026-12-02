import { fullTitle, Property, PropertyType, TYPE_LABEL } from "./data";

/** Plaquette PDF d'un bien, au format « local commercial Meyrin ».
 *  Ouvre une page imprimable : l'utilisateur enregistre en PDF depuis la boîte d'impression. */

/** Adresse d'un fichier du dossier brand (respecte la base du site). */
export function brandUrl(file: string): string {
  const env = (import.meta as unknown as { env?: { BASE_URL?: string } }).env;
  return `${window.location.origin}${env?.BASE_URL ?? "/"}brand/${file}`;
}

const AGENCY_LINE = "L-GROUP Sàrl &nbsp;-&nbsp; Route du Grand-St-Bernard 21 - 1921 Martigny-Croix<br>022 782 68 71 - contact@l-group.ch";
const TYPE_FR: Record<PropertyType, string> = TYPE_LABEL;

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const apos = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, "'");

function dateFr(s: string | null): string {
  if (!s) return "À convenir";
  const [y, m, d] = s.split("-");
  return `${d}.${m}.${y}`;
}

function priceFr(p: Property): string {
  if (p.price === null) return "Prix sur demande";
  if (p.transaction === "Vente") return `CHF ${apos(p.price)}`;
  return `CHF ${p.price}/m²/an`;
}

const CSS = `
@page { size: A4; margin: 0; }
* { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
* { box-sizing: border-box; }
body { margin: 0; font-family: Arial, Helvetica, sans-serif; color: #111; }
.page { width: 210mm; height: 297mm; position: relative; overflow: hidden; page-break-after: always; padding: 0 16mm; }
.page:last-child { page-break-after: auto; }
.logo { display: block; width: 62mm; margin: 14mm auto 0; }
.logo.small { width: 50mm; margin-top: 10mm; }
h1 { font-size: 15pt; text-align: center; font-weight: 700; margin: 6mm 0 0; text-transform: uppercase; line-height: 1.25; }
h1.small { font-size: 13pt; text-transform: none; }
h2 { font-size: 10pt; font-weight: 700; margin: 0 0 3mm; text-transform: uppercase; }
.sub { font-size: 12pt; text-align: center; margin-top: 4mm; }
.sub b { font-weight: 700; }
.cover-photo { display: block; width: 180mm; height: 118mm; object-fit: cover; }
.cover-ref { font-size: 13pt; text-align: center; margin-top: 16mm; }
.cover-price { font-size: 13pt; font-weight: 700; text-align: center; margin-top: 10mm; }
.foot { position: absolute; left: 16mm; right: 16mm; bottom: 10mm; font-size: 7pt; color: #666; border-top: 0.3mm solid #2a7ab8; padding-top: 2mm; display: flex; justify-content: space-between; }
.foot.cover { border-top: none; justify-content: center; text-align: center; }
.two { display: flex; gap: 8mm; margin-top: 6mm; }
.two .left { width: 112mm; font-size: 9.5pt; line-height: 1.45; }
.two .right { width: 60mm; font-size: 9.5pt; }
.two .left p { margin: 0 0 3.5mm; }
.two .left ul { margin: 0; padding: 0; list-style: none; }
.two .left li { margin-bottom: 0.6mm; }
.two .left li:before { content: "- "; }
.right .row { margin-bottom: 2.4mm; }
.photo-main { display: block; width: 180mm; height: 92mm; object-fit: cover; }
.wm { position: relative; width: 180mm; margin: 6mm auto 0; overflow: hidden; }
.grid { display: grid; grid-template-columns: 1fr 1fr; gap: 5mm; width: 178mm; margin: 8mm auto 0; }
.grid .wm { width: 100%; margin: 0; }
.grid img { display: block; width: 100%; height: 58mm; object-fit: cover; }
.grid .wm-tiles { background-size: 42mm auto; }
.wm-tiles { position: absolute; inset: -60%; background-repeat: repeat; background-size: 58mm auto; background-position: center; transform: rotate(-28deg); opacity: 0.15; filter: drop-shadow(0 0 1px rgba(0,0,0,0.5)); }
.big-photo { display: block; width: 178mm; height: 124mm; object-fit: cover; }
.table { width: 100%; table-layout: fixed; font-size: 9.5pt; border-collapse: collapse; margin-top: 3mm; }
.table td { padding: 2.2mm 0; vertical-align: top; }
.table td.k { width: 26%; }
.table td.v { width: 24%; font-weight: 700; }
.bul { font-size: 9.5pt; line-height: 1.6; list-style: none; padding: 0; margin: 0; columns: 2; }
.bul li:before { content: "- "; }
.foot-right { text-align: right; }
.metre { width: 178mm; margin: 8mm auto 0; border-collapse: collapse; font-size: 11pt; }
.metre th, .metre td { text-align: left; padding: 3mm 2mm; border-bottom: 0.3mm solid #111827; }
.metre td:last-child, .metre th:last-child { text-align: right; }
@media print { .noprint { display: none; } }
`;

function footer(n: number, total: number): string {
  return `<div class="foot"><div>${AGENCY_LINE}</div><div class="foot-right">Document non contractuel : 25.10.2026 &nbsp;&nbsp; ${n}/${total}</div></div>`;
}

function wm(photoHtml: string, wmSrc: string): string {
  return `<div class="wm">${photoHtml}<div class="wm-tiles" style="background-image:url('${wmSrc}')"></div></div>`;
}

function buildHtml(p: Property, logo: string, wmSrc: string): string {
  const title = `${p.label} à ${p.locality}`.toUpperCase();
  const photo = p.photos[0]?.src ?? "";
  const paras = p.description.split("\n\n").filter(Boolean);
  const feats = p.equipment.split(",").map((x) => x.trim()).filter(Boolean);
  const avail = dateFr(p.availableFrom);
  const where = `${esc(p.locality)} (${esc(p.canton)})`;
  const ref = esc(p.ref);
  const price = esc(priceFr(p));
  const eq = feats.map((f) => `<li>${esc(f)}</li>`).join("");
  const metre = p.planMetre ?? [];
  const total = 4 + (metre.length ? 1 : 0);

  const page1 = `<div class="page">
<img class="logo" src="${logo}" alt="L-GROUP">
<h1>${esc(title)}</h1>
${wm(`<img class="cover-photo" src="${photo}" alt="">`, wmSrc)}
<div class="cover-ref">${where} &nbsp;|&nbsp; Référence : ${ref}</div>
<div class="cover-price">${price}</div>
<div class="foot cover"><div>${AGENCY_LINE}</div></div>
</div>`;

  const page2 = `<div class="page">
<img class="logo small" src="${logo}" alt="L-GROUP">
<h1 class="small">${esc(title)}</h1>
<div class="sub">${where} &nbsp;|&nbsp; <b>${price}</b></div>
${wm(`<img class="photo-main" src="${photo}" alt="">`, wmSrc)}
<div class="two">
<div class="left">
${paras.map((x) => `<p>${esc(x)}</p>`).join("\n")}
<ul>${eq}</ul>
</div>
<div class="right">
<h2>Caractéristiques</h2>
<div class="row">Référence: <b>${ref}</b></div>
<div class="row">Type: <b>${esc(TYPE_FR[p.type])}</b></div>
<div class="row">Disponibilité: <b>${esc(avail)}</b></div>
<div class="row">Surface utile: <b>${apos(p.area)} m²</b></div>
</div>
</div>
${footer(2, total)}
</div>`;

  const page3 = `<div class="page">
<img class="logo small" src="${logo}" alt="L-GROUP">
<h1 class="small">Caractéristiques</h1>
<div class="sub">${where} &nbsp;|&nbsp; <b>${price}</b></div>
<h2 style="margin-top:10mm">Caractéristiques</h2>
<table class="table">
<tr><td class="k">Disponibilité</td><td class="v">${esc(avail)}</td><td class="k">Surface utile</td><td class="v">${apos(p.area)} m²</td></tr>
<tr><td class="k">Type</td><td class="v">${esc(TYPE_FR[p.type])}</td><td class="k">Hauteur de plafond</td><td class="v">${p.height ? `${p.height} m` : "–"}</td></tr>
<tr><td class="k">Référence</td><td class="v">${ref}</td><td class="k">Charge au sol</td><td class="v">${apos(p.floorLoad)} kg/m²</td></tr>
<tr><td class="k">Quais de chargement</td><td class="v">${p.docks}</td><td class="k">Accès poids lourds</td><td class="v">${p.trucks ? "Oui" : "Non"}</td></tr>
<tr><td class="k">Places de parc</td><td class="v">${p.parking}</td><td class="k">Charges</td><td class="v">${esc(p.charges)}</td></tr>
</table>
<h2 style="margin-top:12mm">Équipements</h2>
<ul class="bul">${eq}</ul>
${footer(3, total)}
</div>`;

  const page4 = `<div class="page">
<img class="logo small" src="${logo}" alt="L-GROUP">
<h1 class="small">Photo(s)</h1>
<div class="grid">${p.photos.map((ph) => wm(`<img src="${esc(ph.src)}" alt="${esc(ph.alt)}">`, wmSrc)).join("")}</div>
${footer(4, total)}
</div>`;

  const page5 = metre.length ? `<div class="page">
<img class="logo small" src="${logo}" alt="L-GROUP">
<h1 class="small">Répartition des surfaces par usage</h1>
<table class="metre"><thead><tr><th>Usage</th><th>Surface</th></tr></thead><tbody>${metre.map((u) => `<tr><td>${esc(u.usage)}</td><td>${Number(u.m2) || 0} m²</td></tr>`).join("")}</tbody><tfoot><tr><th>Total</th><th>${metre.reduce((s, u) => s + (Number(u.m2) || 0), 0)} m²</th></tr></tfoot></table>
${footer(5, total)}
</div>` : "";

  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>${esc(fullTitle(p))}</title><style>${CSS}</style></head><body>${page1}${page2}${page3}${page4}${page5}<script>window.addEventListener("load",function(){setTimeout(function(){window.print();},300);});</script></body></html>`;
}

/** Ouvre la plaquette du bien dans un nouvel onglet, prête à être enregistrée en PDF. Retourne false si la fenêtre est bloquée. */
export function openBrochure(p: Property): boolean {
  const win = window.open("", "_blank");
  if (!win) return false;
  const env = (import.meta as unknown as { env?: { BASE_URL?: string } }).env;
  const base = `${window.location.origin}${env?.BASE_URL ?? "/"}`;
  const logo = `${base}brand/logo-lgroup.png`;
  const wmSrc = brandUrl("watermark-tile.svg");
  const html = buildHtml(p, logo, wmSrc);
  win.document.open();
  win.document.write(html);
  win.document.close();
  return true;
}

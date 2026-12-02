import { Property, PropertyType } from "./data";

/**
 * Formulaire de recherche client (PDF « Formulaire de recherche - client LG »).
 * Toutes les réponses sont stockées dans `Contact.criteria` sous forme de texte ("" = non renseigné).
 */
export type Criteria = Record<string, string>;
export type Section =
  | "move" | "type" | "loc" | "surface" | "budget" | "specific" | "tech" | "production"
  | "office" | "needs" | "humidity" | "danger" | "docks" | "parking" | "canteen" | "staff" | "message";
export type FieldKind = "text" | "number" | "date" | "yesno" | "check" | "choice" | "textarea";
export type Field = { key: string; section: Section; kind: FieldKind; options?: string[] };

export const SECTIONS: Section[] = [
  "move", "type", "loc", "surface", "budget", "specific", "tech", "production",
  "office", "needs", "humidity", "danger", "docks", "parking", "canteen", "staff", "message",
];

export const FIELDS: Field[] = [
  { key: "moveIn", section: "move", kind: "date" },
  { key: "transaction", section: "type", kind: "choice", options: ["Location", "Achat"] },
  { key: "kind.stock", section: "type", kind: "check" },
  { key: "kind.prod", section: "type", kind: "check" },
  { key: "kind.commerce", section: "type", kind: "check" },
  { key: "kind.showroom", section: "type", kind: "check" },
  { key: "kind.offices", section: "type", kind: "check" },
  { key: "kind.land", section: "type", kind: "check" },
  { key: "city", section: "loc", kind: "text" },
  { key: "zone", section: "loc", kind: "text" },
  { key: "npa", section: "loc", kind: "text" },
  { key: "radius", section: "loc", kind: "number" },
  { key: "areaMin", section: "surface", kind: "number" },
  { key: "areaMax", section: "surface", kind: "number" },
  { key: "budgetBuy", section: "budget", kind: "number" },
  { key: "budgetRent", section: "budget", kind: "number" },
  { key: "noise", section: "specific", kind: "yesno" },
  { key: "noiseDb", section: "specific", kind: "number" },
  { key: "deliveriesIn", section: "specific", kind: "number" },
  { key: "deliveriesOut", section: "specific", kind: "number" },
  { key: "trucksCount", section: "specific", kind: "number" },
  { key: "truckType", section: "specific", kind: "text" },
  { key: "tech.gas", section: "tech", kind: "check" },
  { key: "tech.air", section: "tech", kind: "check" },
  { key: "tech.vent", section: "tech", kind: "check" },
  { key: "tech.temp", section: "tech", kind: "text" },
  { key: "tech.fibre", section: "tech", kind: "check" },
  { key: "tech.tamp", section: "tech", kind: "check" },
  { key: "tech.poin", section: "tech", kind: "check" },
  { key: "tech.bois", section: "tech", kind: "check" },
  { key: "prod.light", section: "production", kind: "text" },
  { key: "prod.pulsion", section: "production", kind: "check" },
  { key: "prod.emag", section: "production", kind: "check" },
  { key: "prod.xray", section: "production", kind: "check" },
  { key: "office.area", section: "office", kind: "number" },
  { key: "office.mezz", section: "office", kind: "text" },
  { key: "need.height", section: "needs", kind: "number" },
  { key: "need.load", section: "needs", kind: "number" },
  { key: "need.door", section: "needs", kind: "text" },
  { key: "need.ground", section: "needs", kind: "yesno" },
  { key: "need.bigMachines", section: "needs", kind: "text" },
  { key: "need.freight", section: "needs", kind: "yesno" },
  { key: "need.freightLoad", section: "needs", kind: "text" },
  { key: "hum.on", section: "humidity", kind: "yesno" },
  { key: "hum.rate", section: "humidity", kind: "text" },
  { key: "danger.on", section: "danger", kind: "yesno" },
  { key: "danger.class", section: "danger", kind: "text" },
  { key: "dock.count", section: "docks", kind: "number" },
  { key: "dock.hyd", section: "docks", kind: "check" },
  { key: "dock.nohyd", section: "docks", kind: "check" },
  { key: "dock.semi", section: "docks", kind: "number" },
  { key: "dock.solo", section: "docks", kind: "number" },
  { key: "park.ext", section: "parking", kind: "number" },
  { key: "park.sous", section: "parking", kind: "number" },
  { key: "park.total", section: "parking", kind: "number" },
  { key: "park.int", section: "parking", kind: "number" },
  { key: "park.truck", section: "parking", kind: "number" },
  { key: "canteen", section: "canteen", kind: "yesno" },
  { key: "staff.women", section: "staff", kind: "number" },
  { key: "staff.men", section: "staff", kind: "number" },
  { key: "staff.total", section: "staff", kind: "number" },
  { key: "message", section: "message", kind: "textarea" },
];

/** Types de bien du site correspondant à chaque type de local du formulaire (à valider avec L-GROUP). */
export const KIND_TYPES: Record<string, PropertyType[]> = {
  "kind.stock": ["Stockage", "Dépôt", "Logistique"],
  "kind.prod": ["Dépôt", "Logistique"],
  "kind.commerce": ["Arcade"],
  "kind.showroom": ["Arcade"],
  "kind.offices": ["Bureaux"],
  "kind.land": ["Extérieur"],
};

/** Mots-clés recherchés dans la description d'équipements de la fiche bien (sans accents). */
const EQUIP_WORDS: Record<string, string[]> = {
  "tech.gas": ["gaz"],
  "tech.air": ["air comprime"],
  "tech.vent": ["ventilation"],
  "tech.fibre": ["fibre"],
  "tech.tamp": ["tamponnage"],
  "tech.poin": ["poinconnage"],
  "tech.bois": ["bois vibrant", "bois"],
  "prod.pulsion": ["pulsion"],
};

export type CheckStatus = "ok" | "ko" | "na";
export type Check = { key: string; status: CheckStatus };
export type MatchResult = { checks: Check[]; ok: number; ko: number; na: number; score: number | null; fits: boolean };

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const num = (v: string | undefined) => (v && v.trim() !== "" && !Number.isNaN(Number(v)) ? Number(v) : null);
const isSet = (v: string | undefined) => !!v && v.trim() !== "";

/** Champs exigés pour qu'un bien soit proposé. Vide pour l'instant : à définir avec L-GROUP. */
export const REQUIRED_KEYS: string[] = [];

export function hasCriteria(c: Criteria | undefined): boolean {
  return !!c && Object.values(c).some((v) => isSet(v) && v !== "Non");
}

/** Compare le cahier des charges à un bien : chaque critère est ok, ko (non rempli) ou na (non vérifiable sur la fiche). */
export function matchProperty(c: Criteria, p: Property): MatchResult {
  const checks: Check[] = [];
  const push = (key: string, status: CheckStatus) => checks.push({ key, status });
  const bool = (ok: boolean) => (ok ? "ok" : "ko") as CheckStatus;

  if (isSet(c.transaction)) push("transaction", bool(p.transaction === c.transaction));

  const kinds = Object.keys(KIND_TYPES).filter((k) => c[k] === "Oui");
  if (kinds.length) push("kinds", bool(kinds.some((k) => KIND_TYPES[k].includes(p.type))));

  if (isSet(c.city)) push("city", bool(norm(p.locality).includes(norm(c.city.trim()))));

  const min = num(c.areaMin);
  const max = num(c.areaMax);
  if (min !== null) push("areaMin", bool(p.area >= min));
  if (max !== null) push("areaMax", bool(p.area <= max));

  const annual = p.price === null ? null : p.priceUnit === "m2an" ? p.price * p.area : p.price;
  if (annual !== null) {
    if (c.transaction === "Achat" && num(c.budgetBuy) !== null) push("budgetBuy", bool(annual <= (num(c.budgetBuy) as number)));
    if (c.transaction === "Location" && num(c.budgetRent) !== null) push("budgetRent", bool(annual / 12 <= (num(c.budgetRent) as number)));
  }

  if (isSet(c.moveIn)) push("moveIn", p.availableFrom === null ? "na" : bool(p.availableFrom <= c.moveIn));

  const need = (key: string, value: number | null, ok: (v: number) => boolean) => {
    if (value !== null) push(key, bool(ok(value)));
  };
  need("need.height", num(c["need.height"]), (v) => p.height >= v);
  need("need.load", num(c["need.load"]), (v) => p.floorLoad >= v);
  need("dock.count", num(c["dock.count"]), (v) => p.docks >= v);
  need("park.total", num(c["park.total"]), (v) => p.parking >= v);

  const trucks = num(c.trucksCount);
  if (trucks !== null && trucks > 0) push("trucks", bool(p.trucks));
  if (isSet(c.truckType)) push("truckType", p.truckTypes ? bool(norm(p.truckTypes).includes(norm(c.truckType.trim()))) : "na");

  for (const [key, words] of Object.entries(EQUIP_WORDS)) {
    if (c[key] !== "Oui") continue;
    const text = norm(p.equipment);
    push(key, bool(words.some((w) => text.includes(w))));
  }

  // Critères du formulaire sans équivalent dans la fiche bien : signalés, sans compter comme refusés.
  for (const f of FIELDS) {
    if (f.kind === "textarea" || f.key.startsWith("kind.") || f.key.startsWith("tech.") && EQUIP_WORDS[f.key]) continue;
    const covered = checks.some((k) => k.key === f.key || (f.key === "trucksCount" && k.key === "trucks"));
    if (isSet(c[f.key]) && c[f.key] !== "Non" && !covered) push(f.key, "na");
  }

  return finish(checks);
}

function finish(checks: Check[]): MatchResult {
  const ok = checks.filter((c) => c.status === "ok").length;
  const ko = checks.filter((c) => c.status === "ko").length;
  const na = checks.filter((c) => c.status === "na").length;
  const evaluated = ok + ko;
  const required = REQUIRED_KEYS.every((k) => checks.some((c) => c.key === k && c.status === "ok"));
  return {
    checks,
    ok,
    ko,
    na,
    score: evaluated ? Math.round((ok / evaluated) * 100) : null,
    fits: ko === 0 && ok > 0 && required,
  };
}

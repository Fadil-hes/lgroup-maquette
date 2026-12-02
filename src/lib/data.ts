import { seedI18n } from "./i18n-props";
import { addDays, isoDay, startOfWeek } from "./format";
import { Currency, fromChf, group } from "./currency";

export type Transaction = "Location" | "Vente";
export type PropertyType = "Bureaux" | "Dépôt" | "Stockage" | "Logistique" | "Extérieur" | "Arcade";
export const PROPERTY_TYPES: PropertyType[] = ["Bureaux", "Dépôt", "Stockage", "Logistique", "Extérieur", "Arcade"];
export type PublicationStatus = "Publiée" | "Brouillon" | "Dépubliée" | "Archivée";
export type Photo = { src: string; alt: string };
/** Document lié à un bien ou à un contact. `src` : fichier choisi sur l'ordinateur (data URL), téléchargeable par le client. */
export type Doc = { id: string; name: string; internal: boolean; src?: string };

export type Property = {
  ref: string;
  type: PropertyType;
  transaction: Transaction;
  label: string;
  area: number;
  price: number | null;
  priceUnit: "m2an" | "total";
  charges: string;
  address: string;
  locality: string;
  canton: string;
  lat: number;
  lng: number;
  availableFrom: string | null;
  height: number;
  floorLoad: number;
  docks: number;
  trucks: boolean;
  /** Types de camions acceptés (texte libre), pour le critère « Type de camions ». */
  truckTypes?: string;
  parking: number;
  equipment: string;
  description: string;
  i18n?: Partial<Record<"en" | "de", import("./i18n-props").PropI18n>>;
  photos: Photo[];
  docs: Doc[];
  /** Répartition des surfaces par usage (plaquette PDF uniquement, pas affichée sur le site). */
  planMetre?: { usage: string; m2: number }[];
  /** Plans : aucun, intégrés aux photos, PDF téléchargeables sur le site, ou sur demande. */
  plansMode?: "none" | "images" | "site" | "demande";
  /** PDF téléchargeables (data URL), seulement si plansMode = site. */
  plansFiles?: { name: string; src: string }[];
  /** Annexes de la plaquette PDF uniquement (images data URL), jamais publiées sur le site. */
  annexes?: { src: string; caption: string }[];
  status: PublicationStatus;
  createdAt: string;
  /** Client propriétaire (rôle « Propriétaire »), voir clientProperties. */
  ownerId?: string;
  /** Client locataire (rôle « Locataire »). */
  tenantId?: string;
  /** Client acquéreur (rôle « Acquéreur »). */
  buyerId?: string;
  /** Situation affichée au client qui a confié ou loue ce bien. */
  situation: Situation;
  /** Historique des changements de situation (date ISO et situation), pour les statistiques d'occupation. */
  situationHistory?: { at: string; situation: Situation }[];
};

export type Situation = "Disponible" | "Loué" | "Vendu";
export const SITUATIONS: Situation[] = ["Disponible", "Loué", "Vendu"];

export type ContactRole = "Prospect" | "Locataire" | "Propriétaire" | "Acquéreur";
export const CONTACT_ROLES: ContactRole[] = ["Prospect", "Locataire", "Propriétaire", "Acquéreur"];
export type HistoryEntry = { at: string; text: string };
export type Contact = {
  id: string;
  firstName: string;
  lastName: string;
  company: string;
  roles: ContactRole[];
  email: string;
  phone: string;
  address: string;
  lastInteraction: string;
  history: HistoryEntry[];
  docs: Doc[];
  /** Formulaire de recherche client (réponses en texte, voir lib/matching.ts). */
  criteria?: Record<string, string>;
  immomigId?: string;
  registeredAt?: string;
  updatedAt?: string;
  /** Cahiers des charges du client (plusieurs par compte). criteria = valeurs du premier cahier. */
  cahiers?: CriteriaCahier[];
};

export type CriteriaCahier = { id: string; name: string; values: Record<string, string> };

export type RequestStatus = "En cours" | "Traitée" | "Refusée";
export type Spec = {
  area: string;
  budget: string;
  moveIn: string;
  height: string;
  dock: "Oui" | "Non" | "";
  trucks: "Oui" | "Non" | "";
  message: string;
};
export type Req = {
  id: string;
  contactId: string;
  propertyRef: string;
  receivedAt: string;
  status: RequestStatus;
  archived: boolean;
  refusalReason?: string;
  spec: Spec;
  history: HistoryEntry[];
};

export type CalendarEvent = {
  id: string;
  date: string;
  time: string;
  kind: "Visite" | "Relance";
  contactId: string;
  propertyRef?: string;
  note: string;
  done?: boolean;
};

export type Subscriber = { email: string; name: string; consentAt: string; consent: boolean };
export type Admin = { id: string; name: string; email: string; role: string; admin: boolean; owner?: boolean; password?: string };
export type LogEntry = { at: string; user: string; action: "Connexion" | "Consultation" | "Modification" | "Déconnexion"; detail: string };
/** confirmed absent ou true = adresse confirmée ; false = inscription en attente de confirmation. */
export type ClientAccount = { email: string; password: string; contactId: string; confirmed?: boolean; closed?: boolean };
/** Pages publiques dont le contenu est modifiable depuis le back-office. */
export type PageKey = "exterieurs" | "logistique" | "stockage" | "confidentialite" | "conditions" | "conditions-client" | "mentions-legales";
/** Surcharge d'une page : une chaîne vide garde le texte d'origine du site. */
export type PageOverride = { title: string; text: string; image: string };

/** Clés des contenus éditables : accueil, agence, contact et pages publiques. */
export type ContentKey = "home" | "agency" | "contact" | PageKey;
export type PageText = { title: string; text: string };
export type Lang = "fr" | "en" | "de";

export type SiteContent = {
  home: { title: string; text: string; image: string; alt: string };
  agency: { title: string; text: string; image: string; alt: string };
  contact: { title: string; text: string };
  pages?: Partial<Record<PageKey, PageOverride>>;
  /** Textes saisis en anglais et en allemand. Vide = texte par défaut de la langue. */
  translations?: Partial<Record<"en" | "de", Partial<Record<ContentKey, PageText>>>>;
};

const NO_OVERRIDE: PageOverride = { title: "", text: "", image: "" };
export function pageOverride(c: SiteContent | undefined, key: PageKey): PageOverride {
  return c?.pages?.[key] ?? NO_OVERRIDE;
}
/** Titre et texte saisis pour une langue. En français : le texte de base ; ailleurs : la traduction saisie (vide si absente). */
export function localizedText(c: SiteContent | undefined, key: ContentKey, lang: Lang): PageText {
  if (!c) return { title: "", text: "" };
  if (lang !== "fr") return c.translations?.[lang]?.[key] ?? { title: "", text: "" };
  if (key === "home" || key === "agency" || key === "contact") return { title: c[key].title, text: c[key].text };
  const ov = pageOverride(c, key);
  return { title: ov.title, text: ov.text };
}
/** Texte affiché pour les pages d'accueil, agence et contact : la traduction saisie, sinon le texte français. */
export function shownText(c: SiteContent | undefined, key: "home" | "agency" | "contact", lang: Lang): PageText {
  const tr = localizedText(c, key, lang);
  const base = localizedText(c, key, "fr");
  return { title: tr.title || base.title, text: tr.text || base.text };
}
/** Photo de la bibliothèque correspondant à une source enregistrée (texte alternatif inclus). */
export function libraryImage(src: string, fallback: { src: string; alt: string }): { src: string; alt: string } {
  return Object.values(PHOTO_LIBRARY).find((p) => p.src === src) ?? fallback;
}

const u = (id: string) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1400&q=80`;
/** Les 26 cantons suisses : code et nom, classés par nom. */
export const CANTONS: [string, string][] = [
  ["AR", "Appenzell Rhodes-Extérieures"],
  ["AI", "Appenzell Rhodes-Intérieures"],
  ["AG", "Argovie"],
  ["BL", "Bâle-Campagne"],
  ["BS", "Bâle-Ville"],
  ["BE", "Berne"],
  ["FR", "Fribourg"],
  ["GE", "Genève"],
  ["GL", "Glaris"],
  ["GR", "Grisons"],
  ["JU", "Jura"],
  ["LU", "Lucerne"],
  ["NE", "Neuchâtel"],
  ["NW", "Nidwald"],
  ["OW", "Obwald"],
  ["SG", "Saint-Gall"],
  ["SH", "Schaffhouse"],
  ["SZ", "Schwyz"],
  ["SO", "Soleure"],
  ["TI", "Tessin"],
  ["TG", "Thurgovie"],
  ["UR", "Uri"],
  ["VS", "Valais"],
  ["VD", "Vaud"],
  ["ZG", "Zoug"],
  ["ZH", "Zurich"],
];

export const PHOTO_LIBRARY = {
  warehouse: { src: u("photo-1694885169342-909981fb408a"), alt: "vue intérieure de la halle, vaste et dégagée" },
  hall: { src: u("photo-1694885171249-b17cbaf9beb5"), alt: "intérieur de la halle avec sol béton" },
  door: { src: u("photo-1766793110924-98e05b48eadc"), alt: "façade avec grande porte sectionnelle" },
  truck: { src: u("photo-1571989928541-674d0cf46c4a"), alt: "camion devant le quai de chargement" },
  trucks: { src: u("photo-1720811559371-7b0ebd219127"), alt: "aire de manœuvre pour poids lourds" },
  building: { src: u("photo-1557761469-f29c6e201784"), alt: "façade du bâtiment" },
  yard: { src: u("photo-1504376830547-506dedfe1fe9"), alt: "surface extérieure goudronnée et clôturée" },
  office: { src: u("photo-1718220216044-006f43e3a9b1"), alt: "plateau de bureaux en open space" },
  office2: { src: u("photo-1577412647305-991150c7d163"), alt: "postes de travail lumineux avec cloisons vitrées" },
  meeting: { src: u("photo-1600508772927-723e3ba305c5"), alt: "salle de réunion équipée" },
  lounge: { src: u("photo-1579487785973-74d2ca7abdd5"), alt: "espace d'accueil et de détente" },
};
type PhotoKey = keyof typeof PHOTO_LIBRARY;
const PHOTO_SETS: Record<PropertyType, PhotoKey[]> = {
  Dépôt: ["warehouse", "door", "truck", "hall", "trucks", "building"],
  Stockage: ["hall", "warehouse", "door", "truck", "building"],
  Logistique: ["warehouse", "trucks", "truck", "hall", "door", "building"],
  Extérieur: ["yard", "trucks", "truck", "door", "building"],
  Bureaux: ["office", "office2", "meeting", "lounge", "building"],
  Arcade: ["building", "lounge", "office2", "meeting"],
};

export const TYPE_LABEL: Record<PropertyType, string> = {
  Bureaux: "Bureaux",
  Dépôt: "Dépôt",
  Stockage: "Surface de stockage",
  Logistique: "Halle logistique",
  Extérieur: "Surface extérieure",
  Arcade: "Arcade commerciale",
};

const NOW = new Date();
const ago = (days: number, h: number, m: number) => {
  const d = addDays(NOW, -days);
  d.setHours(h, m, 0, 0);
  return d.toISOString();
};

type Seed = [string, PropertyType, Transaction, string, number, number | null, "m2an" | "total", string, string, string, string, number, number, string | null, number, number, number, boolean, number, string];
const SEEDS: Seed[] = [
  ["LG-2027-014", "Dépôt", "Location", "Dépôt logistique", 850, 165, "m2an", "28 CHF/m²/an", "Chemin du Riantbosson 12", "Meyrin", "GE", 46.2346, 6.0731, "2027-03-01", 7, 3000, 2, true, 6, "Quai niveleur, porte sectionnelle 4 × 4.5 m, éclairage LED, bureau de 40 m²"],
  ["LG-2027-015", "Bureaux", "Location", "Bureaux open space", 320, 420, "m2an", "45 CHF/m²/an", "Boulevard Carl-Vogt 52", "Genève Plainpalais", "GE", 46.1975, 6.1405, null, 2.8, 300, 0, false, 12, "Open space, 3 salles de réunion, cuisine équipée, fibre optique"],
  ["LG-2027-016", "Stockage", "Location", "Surface de stockage", 200, 120, "m2an", "18 CHF/m²/an", "Route du Bois-des-Frères 40", "Vernier", "GE", 46.2144, 6.0849, null, 5, 1500, 1, true, 2, "Accès poids lourds, porte sectionnelle, alarme"],
  ["LG-2027-017", "Extérieur", "Location", "Surface extérieure clôturée", 1500, 45, "m2an", "6 CHF/m²/an", "Route du Mandement 210", "Satigny", "GE", 46.2147, 6.0333, null, 0, 5000, 0, true, 20, "Terrain clôturé, goudronné, portail motorisé, éclairage"],
  ["LG-2027-018", "Logistique", "Vente", "Halle industrielle", 1200, 3900000, "total", "Aucune (vente)", "Chemin du Pré-Fleuri 8", "Plan-les-Ouates", "GE", 46.1676, 6.1166, "2027-01-15", 9, 4000, 3, true, 15, "Pont roulant 5 t, 3 quais, bureaux en mezzanine"],
  ["LG-2027-019", "Bureaux", "Location", "Bureaux rénovés", 150, 380, "m2an", "40 CHF/m²/an", "Rue Jacques-Dalphin 14", "Carouge", "GE", 46.183, 6.1393, "2027-01-01", 2.7, 300, 0, false, 4, "Entièrement rénovés, climatisation, réception partagée"],
  ["LG-2027-020", "Logistique", "Location", "Entrepôt", 2400, 110, "m2an", "15 CHF/m²/an", "Rue du Levant 150", "Martigny", "VS", 46.1027, 7.0841, null, 10, 5000, 4, true, 25, "4 quais, sprinklers, cour de manœuvre de 1'000 m²"],
  ["LG-2027-021", "Arcade", "Location", "Arcade commerciale", 90, null, "m2an", "À définir", "Route de Chancy 59", "Lancy", "GE", 46.1903, 6.1226, null, 3.2, 400, 0, false, 1, "Vitrine sur rue, arrière-boutique, sanitaires"],
  ["LG-2027-022", "Dépôt", "Location", "Dépôt sécurisé", 560, 145, "m2an", "22 CHF/m²/an", "Route de l'Etraz 18", "Nyon", "VD", 46.3889, 6.2276, "2027-04-01", 6, 2000, 1, true, 5, "Vidéosurveillance, contrôle d'accès, quai"],
  ["LG-2027-023", "Bureaux", "Vente", "Plateau administratif", 410, 1750000, "total", "Aucune (vente)", "Avenue de Sévelin 20", "Lausanne", "VD", 46.5225, 6.6157, null, 3, 400, 0, false, 8, "Plateau divisible, faux-plancher, proche gare"],
  ["LG-2027-024", "Logistique", "Location", "Halle artisanale", 980, 98, "m2an", "14 CHF/m²/an", "Z.I. Les Plantys 5", "Collombey", "VS", 46.2722, 6.9378, null, 8, 3000, 2, true, 10, "2 portes sectionnelles, atelier chauffé, vestiaires"],
  ["LG-2027-025", "Extérieur", "Vente", "Terrain industriel", 2100, 2200000, "total", "Aucune (vente)", "Chemin de Saule 30", "Bernex", "GE", 46.1772, 6.0754, null, 0, 6000, 0, true, 0, "Zone industrielle, raccordements en limite de parcelle"],
  ["LG-2027-026", "Bureaux", "Location", "Bureaux de standing", 240, 450, "m2an", "48 CHF/m²/an", "Rue du Lac 8", "Genève Eaux-Vives", "GE", 46.2038, 6.1588, "2027-05-01", 2.9, 300, 0, false, 6, "Vue lac, terrasse, standing"],
  ["LG-2027-012", "Stockage", "Location", "Box de stockage", 120, 135, "m2an", "15 CHF/m²/an", "Rue de Veyrot 4", "Meyrin", "GE", 46.2289, 6.0602, null, 4, 1000, 0, true, 1, "Box fermé, accès 24 h / 24"],
];

function describe(s: Seed): string {
  const [, type, tx, label, area, , , , , locality, , , , , height, load, docks, trucks, parking, eq] = s;
  const intro =
    type === "Bureaux" || type === "Arcade"
      ? `Situés à ${locality}, ces ${label.toLowerCase()} de ${area} m² offrent un cadre de travail lumineux et fonctionnel, idéal pour une entreprise de services ou une équipe en croissance.`
      : `Ce bien de ${area} m² à ${locality} est idéal pour une activité de logistique, de distribution, de stockage ou d'artisanat.`;
  const tech = type === "Extérieur" ? `La charge admissible est de ${load} kg/m²` : `La hauteur sous plafond atteint ${height} m pour une charge au sol de ${load} kg/m²`;
  return `${intro}\n\n${tech}${docks ? `, avec ${docks} quai${docks > 1 ? "s" : ""} de chargement` : ""}${trucks ? " et un accès direct pour les poids lourds" : ""}. ${parking ? `${parking} places de parc sont disponibles.` : ""}\n\nÉquipements : ${eq}.\n\n${tx === "Vente" ? "Bien proposé à la vente, idéal pour un investisseur ou un utilisateur propriétaire." : "Bail commercial de 5 ans renouvelable, conditions à discuter avec l'agence."}`;
}

/** Locataire de démonstration de chaque bien loué. */
const TENANT_SEED: Record<string, string> = {
  "LG-2027-014": "c-olivier",
  "LG-2027-019": "c-sophie",
  "LG-2027-020": "c-lucas",
  "LG-2027-026": "c-pierre",
};

/** Acquéreurs de démonstration (biens vendus). */
const BUYER_SEED: Record<string, string> = {
  "LG-2027-023": "c-julie",
};

/** Types de camions acceptés, par bien de démonstration. */
const TRUCK_TYPES_SEED: Record<string, string> = {
  "LG-2027-014": "Semi-remorque, porteur",
  "LG-2027-016": "Porteur, camionnette",
  "LG-2027-018": "Semi-remorque, porteur",
  "LG-2027-020": "Semi-remorque, porteur, camion-citerne",
  "LG-2027-022": "Porteur",
  "LG-2027-024": "Porteur, camionnette",
};

export const SEED_PROPERTIES: Property[] = SEEDS.map((s, i) => {
  const [ref, type, transaction, label, area, price, priceUnit, charges, address, locality, canton, lat, lng, availableFrom, height, floorLoad, docks, trucks, parking, equipment] = s;
  const set = PHOTO_SETS[type];
  const count = Math.min(set.length, 4 + (i % 3));
  const libs = Array.from({ length: count }, (_, k) => PHOTO_LIBRARY[set[(k + i) % set.length]]);
  const photos = libs.map((p) => ({ src: p.src, alt: `${label} à ${locality} – ${p.alt}` }));
  const status: PublicationStatus = ref === "LG-2027-026" ? "Brouillon" : ref === "LG-2027-012" ? "Dépubliée" : "Publiée";
  return {
    ref, type, transaction, label, area, price, priceUnit, charges, address, locality, canton, lat, lng, availableFrom, height, floorLoad, docks, trucks, parking, equipment,
    description: describe(s),
    truckTypes: TRUCK_TYPES_SEED[ref],
    i18n: seedI18n(s, libs.map((p) => p.alt), locality),
    photos,
    docs: [
      { id: `${ref}-p`, name: `Plaquette commerciale ${ref}.pdf`, internal: false },
      ...(ref === "LG-2027-014" ? [{ id: `${ref}-loi`, name: "LOI finale – LogiPlus SA.pdf", internal: true }] : []),
    ],
    status,
    createdAt: ago(40 - i * 2, 9, 0),
    ownerId: ["LG-2027-014", "LG-2027-016", "LG-2027-022"].includes(ref) ? "c-pierre" : undefined,
    tenantId: TENANT_SEED[ref],
    buyerId: BUYER_SEED[ref],
    situation: BUYER_SEED[ref] ? "Vendu" : TENANT_SEED[ref] ? "Loué" : "Disponible",
    situationHistory: [{ at: ago(40 - i * 2, 9, 0), situation: BUYER_SEED[ref] ? "Vendu" : TENANT_SEED[ref] ? "Loué" : "Disponible" }],
  };
});

/** Biens qu'un client peut voir (PV item 27) : seulement ceux liés à ses rôles. Propriétaire : bien confié ; Locataire : bien loué ; Acquéreur : bien acheté. */
export function clientProperties(properties: Property[], contact: Contact): Property[] {
  return properties.filter(
    (p) =>
      (contact.roles.includes("Propriétaire") && p.ownerId === contact.id) ||
      (contact.roles.includes("Locataire") && p.tenantId === contact.id) ||
      (contact.roles.includes("Acquéreur") && p.buyerId === contact.id),
  );
}

/** Libellé du lien entre le client et le bien (affiché au client). */
export function clientRoleOn(p: Property, contact: Contact): string {
  if (p.ownerId === contact.id) return "Propriétaire";
  if (p.tenantId === contact.id) return "Locataire";
  return "Acquéreur";
}

/** Cahiers des charges de démonstration (formulaire de recherche client), pour la vue « Biens correspondants ». */
const DEMO_CRITERIA: Record<string, Record<string, string>> = {
  "c-marc": {
    transaction: "Location", "kind.stock": "Oui", "kind.prod": "Oui", city: "Genève",
    areaMin: "800", areaMax: "1500", budgetRent: "15000", moveIn: "2027-03-01",
    "need.height": "6", "need.load": "2500", "dock.count": "2", trucksCount: "3", truckType: "Porteur", "park.truck": "2",
  },
  "c-julie": {
    transaction: "Achat", "kind.offices": "Oui", city: "Lausanne",
    areaMin: "300", areaMax: "500", budgetBuy: "2000000", "office.area": "300", moveIn: "2027-05-01",
  },
  "c-lucas": {
    transaction: "Location", "kind.stock": "Oui", city: "Martigny", areaMin: "2000",
    "need.height": "8", "dock.count": "3", trucksCount: "4", truckType: "Semi-remorque", "park.truck": "4", moveIn: "2027-01-15",
  },
};

type ContactSeed = [string, string, string, string, ContactRole, string, string, number];
const CONTACT_SEEDS: ContactSeed[] = [
  ["c-marc", "Marc", "Dubois", "LogiPlus SA", "Prospect", "marc.dubois@logiplus.ch", "079 555 24 18", 9],
  ["c-sophie", "Sophie", "Martin", "Fiduciaire Martin Sàrl", "Locataire", "sophie.martin@fiduciaire-martin.ch", "022 340 12 50", 3],
  ["c-pierre", "Pierre", "Rochat", "Rochat Immobilier SA", "Propriétaire", "pierre.rochat@rochat-immo.ch", "079 412 88 03", 4],
  ["c-julie", "Julie", "Blanc", "Acora SA", "Prospect", "j.blanc@acora.ch", "078 220 45 61", 0],
  ["c-claire", "Claire", "Rey", "Atelier CR", "Prospect", "claire@atelier-cr.ch", "076 330 18 92", 1],
  ["c-emma", "Emma", "Richard", "Studio ER", "Prospect", "emma@studio-er.ch", "079 880 14 22", 2],
  ["c-alain", "Alain", "Perret", "Perret SA", "Prospect", "a.perret@perret-sa.ch", "021 650 33 10", 3],
  ["c-nadia", "Nadia", "Benali", "NB Distribution Sàrl", "Prospect", "nadia@nb-distribution.ch", "078 901 77 45", 4],
  ["c-lucas", "Lucas", "Meyer", "Meyer Transports", "Locataire", "lucas@meyer-transports.ch", "027 722 40 18", 5],
  ["c-nicolas", "Nicolas", "Favre", "Favre & Fils", "Prospect", "nicolas@favre-fils.ch", "079 234 56 12", 6],
  ["c-isabelle", "Isabelle", "Morel", "Morel Events", "Prospect", "isabelle@morel-events.ch", "076 512 33 80", 7],
  ["c-david", "David", "Keller", "Keller Bau AG", "Prospect", "d.keller@kellerbau.ch", "079 640 21 09", 8],
  ["c-sarah", "Sarah", "Lopez", "Lopez Food Sàrl", "Locataire", "sarah@lopez-food.ch", "024 471 18 22", 10],
  ["c-olivier", "Olivier", "Girard", "Girard Logistique SA", "Locataire", "o.girard@girard-log.ch", "022 785 40 60", 12],
  ["c-chloe", "Chloé", "Bonvin", "Bonvin Vins", "Prospect", "chloe@bonvin-vins.ch", "027 455 12 70", 14],
  ["c-anne", "Anne", "Vuilleumier", "Vuilleumier Invest SA", "Propriétaire", "anne@vuilleumier-invest.ch", "021 312 44 90", 20],
  ["c-karim", "Karim", "Haddad", "HK Import Sàrl", "Locataire", "karim@hk-import.ch", "022 301 77 10", 30],
  ["c-gerard", "Gérard", "Python", "Python Transports", "Prospect", "g.python@bluewin.ch", "079 101 20 30", 1130],
];

type ReqSeed = [string, string, string, number, number, number, RequestStatus, boolean?];
const REQ_SEEDS: ReqSeed[] = [
  ["DEM-2027-041", "c-julie", "LG-2027-015", 0, 8, 17, "En cours"],
  ["DEM-2027-040", "c-claire", "LG-2027-017", 1, 14, 31, "En cours"],
  ["DEM-2027-039", "c-emma", "LG-2027-019", 2, 15, 22, "En cours"],
  ["DEM-2027-038", "c-alain", "LG-2027-022", 3, 10, 12, "En cours"],
  ["DEM-2027-037", "c-nadia", "LG-2027-020", 4, 9, 5, "En cours"],
  ["DEM-2027-036", "c-lucas", "LG-2027-020", 5, 11, 5, "Traitée"],
  ["DEM-2027-035", "c-nicolas", "LG-2027-016", 6, 8, 55, "Refusée"],
  ["DEM-2027-034", "c-isabelle", "LG-2027-021", 7, 13, 12, "Traitée"],
  ["DEM-2027-033", "c-david", "LG-2027-018", 8, 17, 2, "Refusée", true],
  ["DEM-2027-032", "c-marc", "LG-2027-016", 9, 16, 40, "Traitée"],
  ["DEM-2027-031", "c-sarah", "LG-2027-024", 10, 7, 58, "Traitée"],
  ["DEM-2027-030", "c-olivier", "LG-2027-014", 12, 11, 47, "Traitée"],
  ["DEM-2027-029", "c-chloe", "LG-2027-025", 14, 15, 15, "Refusée"],
  ["DEM-2027-028", "c-sophie", "LG-2027-019", 25, 9, 42, "Traitée"],
  ["DEM-2027-027", "c-sophie", "LG-2027-023", 60, 10, 30, "Refusée"],
];

const SPECS: Spec[] = [
  { area: "300", budget: "140000", moveIn: "", height: "", dock: "Non", trucks: "Non", message: "Nous recherchons des bureaux pour 15 collaborateurs." },
  { area: "1200", budget: "70000", moveIn: "", height: "", dock: "Non", trucks: "Oui", message: "Stockage de matériaux de chantier." },
  { area: "150", budget: "60000", moveIn: "", height: "", dock: "Non", trucks: "Non", message: "Studio de design, 6 postes." },
  { area: "500", budget: "80000", moveIn: "", height: "5", dock: "Oui", trucks: "Oui", message: "Dépôt pour distribution régionale." },
  { area: "2000", budget: "250000", moveIn: "", height: "8", dock: "Oui", trucks: "Oui", message: "Plateforme logistique Valais." },
];

/** Rôles multiples de certains contacts de démonstration (comme sur le site publié). */
const CONTACT_ROLE_OVERRIDES: Record<string, ContactRole[]> = {
  "c-julie": ["Prospect", "Acquéreur"],
  "c-pierre": ["Propriétaire", "Locataire"],
};

export function buildSeed() {
  const contacts: Contact[] = CONTACT_SEEDS.map(([id, firstName, lastName, company, role, email, phone, days], index) => ({
    id, firstName, lastName, company, roles: CONTACT_ROLE_OVERRIDES[id] ?? [role], email, phone,
    address: role === "Prospect" ? "" : "Genève",
    lastInteraction: ago(days, 10, 0),
    immomigId: `IMM-${1040 + index}`,
    registeredAt: ago(days + 30, 9, 0),
    updatedAt: ago(days, 10, 0),
    history: [{ at: ago(days + 30, 9, 0), text: "Fiche contact créée" }],
    docs:
      id === "c-sophie"
        ? [
            { id: "d1", name: "Bail commercial – Carouge.pdf", internal: false },
            { id: "d2", name: "État des lieux d'entrée.pdf", internal: false },
            { id: "d3", name: "Facture loyer – mois en cours.pdf", internal: false },
            { id: "d4", name: "LOI finale – Fiduciaire Martin.pdf", internal: true },
          ]
        : id === "c-pierre"
          ? [
              { id: "d5", name: "Mandat de commercialisation.pdf", internal: false },
              { id: "d6", name: "Rapport de commercialisation trimestriel.pdf", internal: false },
              { id: "d7", name: "LOI finale – LogiPlus SA.pdf", internal: true },
            ]
          : [],
    criteria: DEMO_CRITERIA[id],
  }));
  const requests: Req[] = REQ_SEEDS.map(([id, contactId, propertyRef, d, h, m, status, archived], i) => {
    const receivedAt = ago(d, h, m);
    const history: HistoryEntry[] = [{ at: receivedAt, text: "Demande reçue depuis le site web" }];
    if (status === "Traitée") history.push({ at: ago(Math.max(d - 1, 0), 16, 0), text: "Demande traitée par Tatiana Larsson" });
    if (status === "Refusée") history.push({ at: ago(Math.max(d - 1, 0), 16, 30), text: "Demande refusée : bien non adapté au besoin" });
    return { id, contactId, propertyRef, receivedAt, status, archived: !!archived, refusalReason: status === "Refusée" ? "Bien non adapté au besoin" : undefined, spec: SPECS[i % SPECS.length], history };
  });
  requests.forEach((r) => {
    const c = contacts.find((x) => x.id === r.contactId);
    c?.history.push({ at: r.receivedAt, text: `Demande ${r.id} reçue pour le bien ${r.propertyRef}` });
  });

  const week = startOfWeek(NOW);
  const ev = (day: number, time: string, kind: CalendarEvent["kind"], contactId: string, propertyRef: string | undefined, note: string, id: string): CalendarEvent => ({
    id, date: isoDay(addDays(week, day)), time, kind, contactId, propertyRef, note,
  });
  const events: CalendarEvent[] = [
    ev(0, "14:30", "Relance", "c-sophie", "LG-2027-019", "Renouvellement du bail", "e1"),
    ev(1, "16:00", "Relance", "c-julie", "LG-2027-015", "Envoyer le plan des bureaux", "e3"),
    ev(4, "11:00", "Relance", "c-pierre", "LG-2027-022", "Point sur la commercialisation", "e6"),
    { id: "e7", date: isoDay(NOW), time: "11:30", kind: "Relance", contactId: "c-alain", propertyRef: "LG-2027-022", note: "Confirmer la date de visite" },
  ];

  const first = ["Laura", "Hugo", "Léa", "Noah", "Camille", "Louis", "Zoé", "Gabriel", "Manon", "Arthur", "Inès", "Jules", "Chloé", "Adam", "Lina", "Nathan"];
  const last = ["Müller", "Rochat", "Favre", "Bernard", "Perrin", "Gay", "Monnier", "Fontaine", "Roux", "Mercier", "Blanc", "Dupuis", "Jaquet", "Pittet", "Rey"];
  // Comme sur le site publié : les 12 premiers contacts figurent d'abord parmi les abonnés (consentement sur 3 sur 4).
  const contactSubscribers: Subscriber[] = contacts.slice(0, 12).map((c, t) => ({ email: c.email, name: `${c.firstName} ${c.lastName}`, consentAt: ago(10 + t, 9, 0), consent: t % 4 !== 3 }));
  const subscribers: Subscriber[] = [...contactSubscribers, ...Array.from({ length: 254 }, (_, i) => {
    const f = first[i % first.length];
    const l = last[(i * 7) % last.length];
    return {
      name: `${f} ${l}`,
      email: `${f}.${l}${i}`.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "") + "@exemple.ch",
      consentAt: ago(3 + i * 2, 8 + (i % 9), (i * 13) % 60),
      consent: i % 42 !== 41,
    };
  })];

  const admins: Admin[] = [
    { id: "tatiana", name: "Tatiana Larsson", email: "tat.l@l-group.ch", role: "Responsable de l'agence", admin: true, owner: true },
    { id: "thomas", name: "Thomas Larsson", email: "tho.l@l-group.ch", role: "Administrateur", admin: true },
    { id: "nina", name: "Nina Morel", email: "nina.m@l-group.ch", role: "Collaborateur", admin: true },
  ];
  const actions: [LogEntry["action"], string][] = [
    ["Connexion", "Connexion au back-office (double authentification)"],
    ["Consultation", "Consultation de la demande DEM-2027-039"],
    ["Modification", "Publication de l'annonce LG-2027-025"],
    ["Consultation", "Consultation de la fiche contact Pierre Rochat"],
    ["Modification", "Demande DEM-2027-036 traitée"],
    ["Déconnexion", "Déconnexion"],
  ];
  const logs: LogEntry[] = Array.from({ length: 24 }, (_, i) => ({
    at: ago(Math.floor(i / 3), 17 - (i % 3) * 3, (i * 11) % 60),
    user: i % 3 === 1 ? "Thomas Larsson" : "Tatiana Larsson",
    action: actions[i % actions.length][0],
    detail: actions[i % actions.length][1],
  }));

  const content: SiteContent = {
    home: {
      title: "Trouver la surface de vos ambitions",
      text: "Bureaux, dépôts, surfaces de stockage, logistique et surfaces extérieures à Genève et dans toute la Suisse romande.",
      image: PHOTO_LIBRARY.warehouse.src,
      alt: "Grand entrepôt logistique vide et lumineux",
    },
    agency: {
      title: "L'immobilier commercial, avec une vision terrain",
      text: "Fondée à Genève, L-GROUP Sàrl accompagne les entreprises, les propriétaires et les investisseurs dans la location et la vente de surfaces commerciales.\n\nNotre équipe connaît chaque zone industrielle et chaque quartier d'affaires de toute la Suisse romande. Nous vous conseillons avec transparence, de la définition de votre besoin jusqu'à la signature.",
      image: PHOTO_LIBRARY.meeting.src,
      alt: "Salle de réunion de l'agence L-GROUP",
    },
    contact: {
      title: "Parlons de votre prochain espace",
      text: "Notre équipe vous répond du lundi au vendredi, de 8 h à 17 h.",
    },
  };
  const clientAccounts: ClientAccount[] = [
    { email: "sophie.martin@fiduciaire-martin.ch", password: "Demo2027!", contactId: "c-sophie" },
    { email: "pierre.rochat@rochat-immo.ch", password: "Demo2027!", contactId: "c-pierre" },
    { email: "j.blanc@acora.ch", password: "Demo2027!", contactId: "c-julie" },
  ];
  return { properties: SEED_PROPERTIES, contacts, requests, events, subscribers, admins, logs, content, clientAccounts, offersClosed: 3 };
}
export type DB = ReturnType<typeof buildSeed>;

export const ADMIN_PASSWORD = "Lgroup2027!";
export const AGENCY = {
  address: "Route du Grand-St-Bernard 21",
  city: "1921 Martigny-Croix",
  phone: "022 782 68 71",
  phoneHref: "+41227826871",
  email: "contact@l-group.ch",
  lat: 46.0862,
  lng: 7.0573,
};

export type Translate = (key: string, vars?: Record<string, string>) => string;
export function priceLabel(p: Pick<Property, "price" | "priceUnit">, currency: Currency = "CHF", t?: Translate): string {
  if (p.price === null) return t ? t("price.tbd") : "Prix à définir";
  const n = group(fromChf(p.price, currency));
  const suffix = t ? t("price.m2an") : "/m²/an";
  return p.priceUnit === "m2an" ? `${n} ${currency}${suffix}` : `${n} ${currency}`;
}
export function fullTitle(p: Pick<Property, "label" | "area" | "locality">, t?: Translate): string {
  const area = String(p.area).replace(/\B(?=(\d{3})+(?!\d))/g, "'");
  if (t) return t("title.format", { label: p.label, area, locality: p.locality });
  return `${p.label} de ${area} m² à ${p.locality}`;
}
export function shortTitle(p: Pick<Property, "label" | "area" | "locality">, t?: Translate): string {
  const area = String(p.area).replace(/\B(?=(\d{3})+(?!\d))/g, "'");
  if (t) return t("title.short", { label: p.label, area, locality: p.locality });
  return `${p.label} ${area} m² – ${p.locality}`;
}
export function isAvailableNow(p: Pick<Property, "availableFrom">): boolean {
  return !p.availableFrom || new Date(p.availableFrom) <= new Date();
}

/** Renvoie le bien dans la langue demandée (les textes FR restent ceux saisis). */
export function localizeProperty(p: Property, locale: "fr" | "en" | "de"): Property {
  const i = locale === "fr" ? undefined : p.i18n?.[locale];
  if (!i) return p;
  return {
    ...p,
    label: i.label,
    description: i.description,
    equipment: i.equipment,
    charges: i.charges,
    photos: p.photos.map((ph, k) => ({ ...ph, alt: i.alts[k] ?? ph.alt })),
  };
}

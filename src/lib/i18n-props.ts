/** Versions anglaise et allemande des biens de démonstration (libellés, équipements, descriptions, photos). */
export type PropI18n = { label: string; description: string; equipment: string; charges: string; alts: string[] };

const LABEL: Record<string, [string, string]> = {
  "Arcade commerciale": ["Retail arcade", "Gewerbearkade"],
  "Box de stockage": ["Storage unit", "Lagerbox"],
  "Bureaux de standing": ["Premium offices", "Repräsentative Büros"],
  "Bureaux open space": ["Open-plan offices", "Grossraumbüros"],
  "Bureaux rénovés": ["Renovated offices", "Renovierte Büros"],
  "Dépôt logistique": ["Logistics warehouse", "Logistiklager"],
  "Dépôt sécurisé": ["Secure warehouse", "Gesichertes Lager"],
  "Entrepôt": ["Warehouse", "Lagerhalle"],
  "Halle artisanale": ["Craft workshop hall", "Gewerbehalle"],
  "Halle industrielle": ["Industrial hall", "Industriehalle"],
  "Plateau administratif": ["Office floor", "Büroetage"],
  "Surface de stockage": ["Storage space", "Lagerfläche"],
  "Surface extérieure clôturée": ["Fenced outdoor area", "Eingezäunte Aussenfläche"],
  "Terrain industriel": ["Industrial plot", "Industriegrundstück"],
};

const EQUIP: Record<string, [string, string]> = {
  "2 portes sectionnelles, atelier chauffé, vestiaires": ["2 sectional doors, heated workshop, changing rooms", "2 Sektionaltore, beheizte Werkstatt, Garderoben"],
  "4 quais, sprinklers, cour de manœuvre de 1'000 m²": ["4 docks, sprinklers, 1,000 m² manoeuvring yard", "4 Laderampen, Sprinkler, 1'000 m² Manövrierhof"],
  "Accès poids lourds, porte sectionnelle, alarme": ["Heavy goods access, sectional door, alarm", "Zufahrt für Lastwagen, Sektionaltor, Alarm"],
  "Box fermé, accès 24 h / 24": ["Closed unit, 24/7 access", "Geschlossene Box, Zugang 24 h / 24"],
  "Entièrement rénovés, climatisation, réception partagée": ["Fully renovated, air conditioning, shared reception", "Vollständig renoviert, Klimaanlage, gemeinsamer Empfang"],
  "Open space, 3 salles de réunion, cuisine équipée, fibre optique": ["Open space, 3 meeting rooms, equipped kitchen, fibre optic", "Open Space, 3 Sitzungszimmer, Küche, Glasfaser"],
  "Plateau divisible, faux-plancher, proche gare": ["Divisible floor, raised floor, close to the station", "Teilbare Etage, Doppelboden, nahe Bahnhof"],
  "Pont roulant 5 t, 3 quais, bureaux en mezzanine": ["5 t overhead crane, 3 docks, mezzanine offices", "5 t Brückenkran, 3 Laderampen, Büros im Zwischengeschoss"],
  "Quai niveleur, porte sectionnelle 4 × 4.5 m, éclairage LED, bureau de 40 m²": ["Dock leveller, 4 × 4.5 m sectional door, LED lighting, 40 m² office", "Ladebrücke, Sektionaltor 4 × 4.5 m, LED-Beleuchtung, 40 m² Büro"],
  "Terrain clôturé, goudronné, portail motorisé, éclairage": ["Fenced, paved plot, motorised gate, lighting", "Eingezäunt, asphaltiert, motorisiertes Tor, Beleuchtung"],
  "Vidéosurveillance, contrôle d'accès, quai": ["CCTV, access control, dock", "Videoüberwachung, Zutrittskontrolle, Laderampe"],
  "Vitrine sur rue, arrière-boutique, sanitaires": ["Street frontage, back room, washrooms", "Schaufenster zur Strasse, Hinterraum, Sanitäranlagen"],
  "Vue lac, terrasse, standing": ["Lake view, terrace, premium standing", "Seesicht, Terrasse, gehobener Standard"],
  "Zone industrielle, raccordements en limite de parcelle": ["Industrial zone, utility connections at the plot boundary", "Industriezone, Anschlüsse an der Grundstücksgrenze"],
};

const ALT: Record<string, [string, string]> = {
  "vue intérieure de la halle, vaste et dégagée": ["interior view of the hall, large and open", "Innenansicht der Halle, gross und offen"],
  "intérieur de la halle avec sol béton": ["hall interior with concrete floor", "HallenInnenraum mit Betonboden"],
  "façade avec grande porte sectionnelle": ["façade with large sectional door", "Fassade mit grossem Sektionaltor"],
  "camion devant le quai de chargement": ["lorry in front of the loading dock", "Lastwagen vor der Laderampe"],
  "aire de manœuvre pour poids lourds": ["heavy goods manoeuvring area", "Manövrierfläche für Lastwagen"],
  "façade du bâtiment": ["building façade", "Gebäudefassade"],
  "surface extérieure goudronnée et clôturée": ["paved and fenced outdoor area", "asphaltierte und eingezäunte Aussenfläche"],
  "plateau de bureaux en open space": ["open-plan office floor", "Grossraumbüro"],
  "postes de travail lumineux avec cloisons vitrées": ["bright workstations with glass partitions", "helle Arbeitsplätze mit Glastrennwänden"],
  "salle de réunion équipée": ["equipped meeting room", "ausgestattetes Sitzungszimmer"],
  "espace d'accueil et de détente": ["reception and lounge area", "Empfangs- und Loungebereich"],
};

const CHARGES: Record<string, [string, string]> = {
  "Aucune (vente)": ["None (sale)", "Keine (Verkauf)"],
  "À définir": ["To be defined", "Noch offen"],
};

type Seed = readonly unknown[];

function desc(s: Seed, lang: 0 | 1): string {
  const type = s[1] as string;
  const tx = s[2] as string;
  const label = s[3] as string;
  const area = s[4] as number;
  const locality = s[9] as string;
  const height = s[14] as number;
  const load = s[15] as number;
  const docks = s[16] as number;
  const trucks = s[17] as boolean;
  const parking = s[18] as number;
  const eq = s[19] as string;
  const en = lang === 0;
  const lab = LABEL[label]?.[lang] ?? label;
  const eqT = EQUIP[eq]?.[lang] ?? eq;
  const intro =
    type === "Bureaux" || type === "Arcade"
      ? en
        ? `Located in ${locality}, these ${lab.toLowerCase()} of ${area} m² offer a bright, functional working environment, ideal for a service company or a growing team.`
        : `In ${locality} gelegen, bieten diese ${lab} mit ${area} m² einen hellen, funktionalen Arbeitsraum, ideal für ein Dienstleistungsunternehmen oder ein wachsendes Team.`
      : en
        ? `This ${area} m² space in ${locality} is ideal for logistics, distribution, storage or craft activities.`
        : `Diese ${area} m²-Fläche in ${locality} eignet sich ideal für Logistik, Vertrieb, Lagerung oder Handwerk.`;
  const tech =
    type === "Extérieur"
      ? en
        ? `The permitted load is ${load} kg/m²`
        : `Die zulässige Last beträgt ${load} kg/m²`
      : en
        ? `The ceiling height reaches ${height} m with a floor load of ${load} kg/m²`
        : `Die Raumhöhe beträgt ${height} m bei einer Bodenlast von ${load} kg/m²`;
  const dockTxt = docks ? (en ? `, with ${docks} loading dock${docks > 1 ? "s" : ""}` : `, mit ${docks} Laderampe${docks > 1 ? "n" : ""}`) : "";
  const truckTxt = trucks ? (en ? " and direct access for heavy goods vehicles" : " und direktem Zugang für Lastwagen") : "";
  const parkTxt = parking ? (en ? `${parking} parking spaces are available.` : `${parking} Parkplätze sind verfügbar.`) : "";
  const eqLine = en ? `Facilities: ${eqT}.` : `Ausstattung: ${eqT}.`;
  const end =
    tx === "Vente"
      ? en
        ? "Property offered for sale, ideal for an investor or an owner-occupier."
        : "Die Immobilie wird zum Verkauf angeboten, ideal für Investoren oder Eigennutzer."
      : en
        ? "5-year commercial lease, renewable; terms to be discussed with the agency."
        : "Gewerblicher Mietvertrag über 5 Jahre, verlängerbar; Bedingungen mit der Agentur zu besprechen.";
  return `${intro}\n\n${tech}${dockTxt}${truckTxt}. ${parkTxt}\n\n${eqLine}\n\n${end}`;
}

/** Textes traduits d'un bien de démonstration, pour l'anglais (0) et l'allemand (1). */
export function seedI18n(s: Seed, libAlts: string[], locality: string): { en: PropI18n; de: PropI18n } {
  const build = (lang: 0 | 1): PropI18n => {
    const label = s[3] as string;
    const charges = s[7] as string;
    const eq = s[19] as string;
    return {
      label: LABEL[label]?.[lang] ?? label,
      description: desc(s, lang),
      equipment: EQUIP[eq]?.[lang] ?? eq,
      charges: CHARGES[charges]?.[lang] ?? charges.replace("/m²/an", lang === 0 ? "/m²/yr" : "/m²/Jahr"),
      alts: libAlts.map((alt) => `${LABEL[label]?.[lang] ?? label} ${lang === 0 ? "in" : "in"} ${locality} – ${ALT[alt]?.[lang] ?? alt}`),
    };
  };
  return { en: build(0), de: build(1) };
}

import { createContext, ReactNode, useContext, useEffect, useMemo } from "react";
import { HOME_FR } from "./i18n-home";
import { CANTON_FR } from "./i18n-cantons";
import { PROPERTY_FR } from "./i18n-property";
import { REQUEST_FR } from "./i18n-request";
import { SERVICE_FR } from "./i18n-service";
import { PAGES_FR } from "./i18n-pages";
import { CLIENT_FR } from "./i18n-client";
import { CRIT_FR } from "./i18n-criteria";

export type Locale = "fr" | "en" | "de";
const FR: Record<string, string> = {
  "nav.location": "Location",
  "nav.sale": "Vente",
  "nav.exterior": "Extérieurs",
  "nav.logistics": "Logistique",
  "nav.storage": "Stockage",
  "nav.about": "À propos de nous",
  "nav.contact": "Contact",
  "header.menu": "Menu",
  "header.close": "Fermer",
  "header.home": "L-GROUP – retour à l'accueil",
  "header.nav": "Navigation principale",
  "header.language": "Langue",
  "header.logout": "Déconnexion",
  "header.logged_out": "Vous êtes déconnecté.",
  "header.account": "Mon espace",
  "header.client": "Connexion",
  "footer.text": "Location et vente de surfaces commerciales à Genève et dans toute la Suisse romande.",
  "footer.contact": "Nous contacter",
  "footer.hours": "Lundi – vendredi, 8 h – 17 h",
  "footer.info": "Informations",
  "footer.privacy": "Politique de confidentialité",
  "footer.terms": "Conditions d'utilisation",
  "footer.client_terms": "Conditions de l'espace client",
  "footer.legal": "Mentions légales",
  "footer.manage_cookies": "Gérer les cookies",
  "footer.newsletter": "Newsletter des nouvelles surfaces",
  "footer.rights": "Tous droits réservés",
  "newsletter.email": "Votre e-mail",
  "newsletter.consent": "J'accepte de recevoir par e-mail la newsletter de L-Group. Elle peut être adaptée à mon profil et à mes cahiers des charges. Désinscription possible à tout moment. Politique de confidentialité. (obligatoire)",
  "newsletter.submit": "S'inscrire",
  "newsletter.err_email": "Saisissez une adresse e-mail valide, par exemple nom@entreprise.ch.",
  "newsletter.err_consent": "Cochez cette case pour vous inscrire à la newsletter.",
  "newsletter.toast": "Un e-mail de confirmation vous a été envoyé.",
  "newsletter.done": "Merci ! Un e-mail de confirmation a été envoyé à {email}. Cliquez sur le lien qu'il contient pour finaliser votre inscription.",
  "newsletter.unsubscribe": "Se désinscrire",
  "cookie.title": "Votre vie privée compte",
  "cookie.text": "Ce site utilise uniquement les cookies nécessaires à son fonctionnement.",
  "cookie.learn": "En savoir plus",
  "cookie.ok": "Compris",
  "cookie.accept_all": "Tout accepter",
  "cookie.refuse_all": "Tout refuser",
  "cookie.customise": "Personnaliser",
  "cookie.toast_accept": "Tous les cookies ont été acceptés.",
  "cookie.toast_refuse": "Seuls les cookies nécessaires sont utilisés.",
  "cookie.modal_title": "Personnaliser les cookies",
  "cookie.modal_text": "Choisissez les cookies que vous acceptez. Vous pouvez modifier ce choix à tout moment depuis le pied de page.",
  "cookie.necessary": "Nécessaires",
  "cookie.necessary_desc": "Toujours actifs : sécurité, mémorisation de vos choix.",
  "cookie.stats": "Statistiques",
  "cookie.stats_desc": "Mesure d'audience anonyme pour améliorer le site.",
  "cookie.third": "Services tiers",
  "cookie.third_desc": "Contenus externes intégrés (vidéos, cartes enrichies).",
  "cookie.cancel": "Annuler",
  "cookie.save": "Enregistrer mes choix",
  "cookie.toast_saved": "Vos préférences de cookies sont enregistrées.",
};


/* Le site n'est qu'en français : le navigateur propose la traduction. */
const ALL: Record<Locale, Record<string, string>> = {
  fr: { ...FR, ...HOME_FR, ...CANTON_FR, ...PROPERTY_FR, ...REQUEST_FR, ...SERVICE_FR, ...PAGES_FR, ...CLIENT_FR, ...CRIT_FR },
  en: {},
  de: {},
};

type Ctx = { locale: Locale; t: (key: string, vars?: Record<string, string>) => string };
const I18nContext = createContext<Ctx | null>(null);

export function LocaleProvider({ children }: { children: ReactNode }) {
  const locale: Locale = "fr";
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);
  const value = useMemo<Ctx>(
    () => ({
      locale,
      t: (key, vars) => {
        let s = ALL[locale][key] ?? key;
        if (vars) for (const [k, v] of Object.entries(vars)) s = s.replace(`{${k}}`, v);
        return s;
      },
    }),
    [locale],
  );
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

/** Texte français fixe, pour le back-office qui reste en français quelle que soit la langue choisie. */
export function tFr(key: string, vars?: Record<string, string>): string {
  let s = ALL.fr[key] ?? key;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replace(`{${k}}`, v);
  return s;
}

export function useI18n(): Ctx {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n doit être utilisé dans LocaleProvider");
  return ctx;
}

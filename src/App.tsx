import { useEffect, useRef } from "react";
import AdminApp from "./admin/AdminApp";
import { ClientConfirmation, ClientDashboard, ClientLogin, ClientRegister, ClientVerification } from "./client/Client";
import { navigate, useRoute } from "./lib/router";
import { StoreProvider, useStore } from "./lib/store";
import { LocaleProvider } from "./lib/i18n";
import Home from "./public/Home";
import { CookieBanner, CookieModal, PublicFooter, PublicHeader } from "./public/Layout";
import { Agency, ClientTerms, Contact, LegalNotice, NotFound, Privacy, Terms, Unsubscribe } from "./public/Pages";
import PropertyPage from "./public/PropertyPage";
import { ExterieursPage, LogistiquePage, StockagePage } from "./public/ServicePages";
import RequestPage from "./public/RequestPage";
import { applyAreaTheme, Toasts } from "./ui";

function SkipLink() {
  return (
    <a
      className="skip-link"
      href="#main"
      onClick={(e) => {
        e.preventDefault();
        const main = document.getElementById("main");
        main?.focus();
        main?.scrollIntoView();
      }}
    >
      Aller au contenu
    </a>
  );
}

function Redirect({ to }: { to: string }) {
  useEffect(() => navigate(to, true), [to]);
  return null;
}

/** Recopie l'en-tête de colonne sur chaque cellule (data-label) pour l'affichage en cartes sur mobile. */
function useTableLabels() {
  useEffect(() => {
    const label = () =>
      document.querySelectorAll<HTMLTableElement>("table.table").forEach((t) => {
        const heads = [...t.querySelectorAll("thead th")].map((th) => th.textContent?.trim() ?? "");
        t.querySelectorAll("tbody tr").forEach((tr) =>
          [...tr.children].forEach((td, i) => {
            if (heads[i] && td.getAttribute("data-label") !== heads[i]) td.setAttribute("data-label", heads[i]);
          }),
        );
      });
    label();
    const obs = new MutationObserver(label);
    obs.observe(document.body, { childList: true, subtree: true });
    return () => obs.disconnect();
  }, []);
}

function Shell() {
  const route = useRoute();
  const { session } = useStore();
  const first = useRef(true);
  useTableLabels();

  useEffect(() => {
    applyAreaTheme(route.parts[0] === "admin");
  }, [route.parts[0]]);

  useEffect(() => {
    document.documentElement.lang = "fr-CH";
  }, []);
  // À chaque changement de page : retour en haut et focus sur le titre H1 (lecteurs d'écran).
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    window.scrollTo(0, 0);
    const t = window.setTimeout(() => {
      const h1 = document.querySelector<HTMLElement>("main h1");
      if (h1) {
        h1.tabIndex = -1;
        h1.focus({ preventScroll: true });
      }
    }, 30);
    return () => window.clearTimeout(t);
  }, [route.path]);

  if (route.parts[0] === "admin")
    return (
      <>
        <SkipLink />
        <AdminApp route={route} />
        <Toasts />
      </>
    );

  const [a, b] = route.parts;
  let page;
  if (!a || a === "recherche") page = <Home key={route.search} route={route} />;
  else if (a === "bien" && b) page = <PropertyPage key={b} refId={b} />;
  else if (a === "demande" && b) page = <RequestPage key={b} refId={b} />;
  else if (a === "exterieurs") page = <ExterieursPage />;
  else if (a === "logistique") page = <LogistiquePage />;
  else if (a === "stockage") page = <StockagePage />;
  else if (a === "agence") page = <Agency />;
  else if (a === "contact") page = <Contact />;
  else if (a === "confidentialite") page = <Privacy route={route} />;
  else if (a === "conditions") page = <Terms />;
  else if (a === "conditions-client") page = <ClientTerms />;
  else if (a === "mentions-legales") page = <LegalNotice />;
  else if (a === "desinscription") page = <Unsubscribe route={route} />;
  else if (a === "client" && b === "connexion") {
    const retour = route.query.get("retour");
    page = session.adminId ? <Redirect to="/admin" /> : session.clientId ? <Redirect to={retour && retour.startsWith("/") && !retour.startsWith("//") ? retour : "/client"} /> : <ClientLogin />;
  }
  else if (a === "client" && b === "inscription") page = <ClientRegister />;
  else if (a === "client" && b === "confirmation") page = <ClientConfirmation />;
  else if (a === "client" && b === "verification") page = <ClientVerification />;
  else if (a === "client" && !b) page = <ClientDashboard />;
  else page = <NotFound />;

  return (
    <>
      <SkipLink />
      <PublicHeader />
      <main id="main" tabIndex={-1}>
        {page}
      </main>
      <PublicFooter />
      <CookieBanner />
      <CookieModal />
      <Toasts />
    </>
  );
}

export default function App() {
  return (
    <LocaleProvider>
      <StoreProvider>
        <Shell />
      </StoreProvider>
    </LocaleProvider>
  );
}

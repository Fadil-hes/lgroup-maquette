import { ClipboardEvent, FormEvent, KeyboardEvent, ReactNode, useEffect, useRef, useState } from "react";
import { ADMIN_PASSWORD } from "../lib/data";
import { navigate, Route } from "../lib/router";
import { useStore } from "../lib/store";
import { Alert, Button, Icon, IconName, Link, Logo, TextField, usePageTitle } from "../ui";
import Dashboard from "./Dashboard";
import { Contacts, ContactDetail } from "./Contacts";
import { PropertiesList, PropertyEditor } from "./Properties";
import { RequestDetail, RequestsList } from "./Requests";
import { Accounts, ContentEditor, Followups, Logs, Newsletter, Profile, Settings, Stats } from "./Others";
import { NotFound } from "../public/Pages";

function TwoFactor() {
  const { db, session, setSession, toast, log } = useStore();
  usePageTitle("Double authentification");
  const [digits, setDigits] = useState(["", "", "", "", "", ""]);
  const [error, setError] = useState<string | null>(null);
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const admin = db.admins.find((a) => a.id === session.pendingAdminId);
  useEffect(() => {
    if (!admin) navigate("/client/connexion", true);
    else refs.current[0]?.focus();
  }, [admin]);
  if (!admin) return null;
  const setAt = (i: number, v: string) => {
    const d = v.replace(/\D/g, "").slice(-1);
    const next = [...digits];
    next[i] = d;
    setDigits(next);
    if (d && i < 5) refs.current[i + 1]?.focus();
  };
  const onPaste = (e: ClipboardEvent<HTMLInputElement>) => {
    const text = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!text) return;
    e.preventDefault();
    const next = text.split("").concat(Array(6).fill("")).slice(0, 6);
    setDigits(next);
    refs.current[Math.min(text.length, 5)]?.focus();
  };
  const onKey = (e: KeyboardEvent<HTMLInputElement>, i: number) => {
    if (e.key === "Backspace" && !digits[i] && i > 0) refs.current[i - 1]?.focus();
    if (e.key === "ArrowLeft" && i > 0) refs.current[i - 1]?.focus();
    if (e.key === "ArrowRight" && i < 5) refs.current[i + 1]?.focus();
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const code = digits.join("");
    if (code.length < 6) {
      setError("Le code doit contenir 6 chiffres. Complétez toutes les cases.");
      return;
    }
    if (code !== "123456") {
      setError("Code incorrect. Vérifiez le code à 6 chiffres affiché dans votre application d'authentification, puis réessayez.");
      setDigits(["", "", "", "", "", ""]);
      refs.current[0]?.focus();
      return;
    }
    setSession({ adminId: admin.id, pendingAdminId: null });
    log("Connexion", "Connexion au back-office (double authentification)");
    toast(`Bienvenue ${admin.name.split(" ")[0]} !`);
    navigate("/admin");
  };
  return (
    <main id="main" className="auth-wrap auth-admin" tabIndex={-1}>
      <div className="auth-card">
        <Logo />
        <p className="eyebrow">Back-office · Étape 2 sur 2</p>
        <h1>Double authentification</h1>
        <p id="otp-help">Saisissez le code à 6 chiffres envoyé sur votre application d&apos;authentification.</p>
        {error && <Alert tone="err">{error}</Alert>}
        <form onSubmit={submit} className="stack" noValidate>
          <fieldset className="otp" aria-describedby="otp-help">
            <legend className="sr-only">Code à 6 chiffres</legend>
            {digits.map((d, i) => (
              <input
                key={i}
                ref={(n) => { refs.current[i] = n; }}
                value={d}
                inputMode="numeric"
                autoComplete={i === 0 ? "one-time-code" : "off"}
                maxLength={1}
                aria-label={`Chiffre ${i + 1} sur 6`}
                aria-invalid={error ? true : undefined}
                onChange={(e) => setAt(i, e.target.value)}
                onPaste={onPaste}
                onKeyDown={(e) => onKey(e, i)}
              />
            ))}
          </fieldset>
          <Button type="submit" icon="lock">Valider le code</Button>
          <button type="button" className="link-button align-start" onClick={() => toast("Un nouveau code a été envoyé sur votre application d'authentification.", { tone: "info" })}>
            Renvoyer le code
          </button>
        </form>
        <p className="demo-inline"><Icon name="info" size={18} /> Code de démonstration : 123456</p>
        <p className="spaced"><Link to="/client/connexion">Retour à l&apos;étape précédente</Link></p>
      </div>
    </main>
  );
}

const NAV: { to: string; label: string; icon: IconName }[] = [
  { to: "/admin", label: "Tableau de bord", icon: "home" },
  { to: "/admin/demandes", label: "Demandes", icon: "inbox" },
  { to: "/admin/biens", label: "Biens et annonces", icon: "building" },
  { to: "/admin/contacts", label: "Contacts (CRM)", icon: "users" },
  { to: "/admin/relances", label: "Relances", icon: "bell" },
  { to: "/admin/contenus", label: "Contenus du site", icon: "layout" },
  { to: "/admin/newsletter", label: "Newsletter", icon: "news" },
  { to: "/admin/statistiques", label: "Statistiques", icon: "chart" },
  { to: "/admin/comptes", label: "Comptes et droits", icon: "key" },
  { to: "/admin/journal", label: "Journal des accès", icon: "list" },
  { to: "/admin/parametres", label: "Paramètres", icon: "settings" },
];

const COLLAB_HIDDEN = ["/admin/comptes", "/admin/journal", "/admin/parametres"];

function UserMenu() {
  const { currentAdmin, setSession, log, toast } = useStore();
  const [open, setOpen] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    wrap.current?.querySelector<HTMLElement>("[role=menuitem]")?.focus();
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        btn.current?.focus();
      }
    };
    const onClick = (e: MouseEvent) => !wrap.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [open]);
  const logout = () => {
    log("Déconnexion", "Déconnexion du back-office");
    setSession({ adminId: null, pendingAdminId: null });
    toast("Vous êtes déconnecté du back-office.");
    navigate("/client/connexion");
  };
  const onMenuKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const items = Array.from(wrap.current?.querySelectorAll<HTMLElement>("[role=menuitem]") ?? []);
    const i = items.indexOf(document.activeElement as HTMLElement);
    if (e.key === "ArrowDown") { e.preventDefault(); items[(i + 1) % items.length]?.focus(); }
    if (e.key === "ArrowUp") { e.preventDefault(); items[(i - 1 + items.length) % items.length]?.focus(); }
  };
  return (
    <div className="user-menu" ref={wrap}>
      <button ref={btn} type="button" className="user-button" aria-label={`Menu du compte de ${currentAdmin?.name ?? "l'administrateur"}`} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}>
        <Icon name="user" /> <span>{currentAdmin?.name}</span> <Icon name="chevronDown" size={18} />
      </button>
      {open && (
        <div className="user-dropdown" role="menu" aria-label="Menu du compte" onKeyDown={onMenuKey}>
          <a role="menuitem" href="#/admin/profil" onClick={() => setOpen(false)}>
            <Icon name="user" /> Mon profil
          </a>
          <button role="menuitem" type="button" onClick={logout}>
            <Icon name="logout" /> Déconnexion
          </button>
        </div>
      )}
    </div>
  );
}

function Shell({ route, children }: { route: Route; children: ReactNode }) {
  const { db, currentAdmin } = useStore();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [route.path]);
  const pending = db.requests.filter((r) => r.status === "En cours").length;
  const isActive = (to: string) => (to === "/admin" ? route.path === "/admin" : route.path.startsWith(to));
  // Les collaborateurs ne voient pas la gestion des comptes, le journal ni les paramètres.
  const visibleNav = NAV.filter((n) => !(currentAdmin?.role === "Collaborateur" && COLLAB_HIDDEN.includes(n.to)));
  return (
    <div className="admin">
      <aside className={`sidebar ${open ? "sidebar-open" : ""}`} aria-label="Menu du back-office">
        <div className="sidebar-logo">
          <Link to="/admin" aria-label="Tableau de bord L-GROUP">
            <Logo inverse />
          </Link>
        </div>
        <nav aria-label="Navigation du back-office">
          <ul>
            {visibleNav.map((n) => (
              <li key={n.to}>
                <Link to={n.to} className={isActive(n.to) ? "side-active" : ""} aria-current={isActive(n.to) ? "page" : undefined}>
                  <Icon name={n.icon} />
                  <span>{n.label}</span>
                  {n.to === "/admin/demandes" && pending > 0 && (
                    <span className="side-badge">
                      {pending}
                      <span className="sr-only"> à traiter</span>
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <Link to="/" className="sidebar-site">
          <Icon name="eye" /> Voir le site public
        </Link>
      </aside>
      {open && <div className="sidebar-scrim" onClick={() => setOpen(false)} aria-hidden="true" />}
      <div className="admin-body">
        <header className="admin-top">
          <button type="button" className="burger burger-admin" aria-expanded={open} onClick={() => setOpen(!open)}>
            <Icon name={open ? "close" : "menu"} /> <span>Menu</span>
          </button>
          <span className="admin-top-title">Back-office L-GROUP</span>
          <UserMenu />
        </header>
        <main id="main" className="admin-main" tabIndex={-1}>
          {children}
        </main>
      </div>
    </div>
  );
}

function Redirect({ to }: { to: string }) {
  useEffect(() => navigate(to, true), [to]);
  return null;
}

export default function AdminApp({ route }: { route: Route }) {
  const { session } = useStore();
  const [, , section, id, action] = ["", ...route.parts];
  // Connexion unique : administration et clients passent par la même page.
  if (route.path === "/admin/connexion") return <Redirect to={session.adminId ? "/admin" : "/client/connexion"} />;
  if (route.path === "/admin/verification") return <TwoFactor />;
  if (!session.adminId) return <Redirect to="/client/connexion" />;
  let page: ReactNode;
  if (!section) page = <Dashboard route={route} />;
  else if (section === "demandes") page = id ? <RequestDetail id={id} /> : <RequestsList route={route} />;
  else if (section === "biens") page = id === "nouveau" ? <PropertyEditor /> : id && action === "modifier" ? <PropertyEditor refId={id} /> : <PropertiesList />;
  else if (section === "contacts") page = id ? <ContactDetail id={id} /> : <Contacts />;
  else if (section === "relances") page = <Followups route={route} />;
  else if (section === "contenus") page = <ContentEditor />;
  else if (section === "newsletter") page = <Newsletter />;
  else if (section === "statistiques") page = <Stats />;
  else if (section === "comptes") page = <Accounts />;
  else if (section === "journal") page = <Logs />;
  else if (section === "parametres") page = <Settings />;
  else if (section === "profil") page = <Profile />;
  else page = <NotFound />;
  return <Shell route={route}>{page}</Shell>;
}

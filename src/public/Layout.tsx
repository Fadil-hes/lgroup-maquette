import { FormEvent, ReactNode, useEffect, useState } from "react";
import { AGENCY } from "../lib/data";
import { navigate, useRoute } from "../lib/router";
import { useStore } from "../lib/store";
import { setSlideshowPaused, useSlideshowPaused } from "../lib/slideshow";
import { useI18n } from "../lib/i18n";
import { Button, ButtonLink, CheckboxField, Icon, Link, Logo, Modal, Switch, TextField } from "../ui";

const NAV = [
  { to: "/recherche?t=Location", label: "nav.location", match: (p: string, q: URLSearchParams) => p === "/recherche" && q.get("t") === "Location" && !q.get("c") },
  { to: "/recherche?t=Vente", label: "nav.sale", match: (p: string, q: URLSearchParams) => p === "/recherche" && q.get("t") === "Vente" },
  { to: "/exterieurs", label: "nav.exterior", match: (p: string) => p === "/exterieurs" },
  { to: "/logistique", label: "nav.logistics", match: (p: string) => p === "/logistique" },
  { to: "/stockage", label: "nav.storage", match: (p: string) => p === "/stockage" },
  { to: "/agence", label: "nav.about", match: (p: string) => p === "/agence" },
  { to: "/contact", label: "nav.contact", match: (p: string) => p === "/contact" },
];

export function PublicHeader() {
  const { t } = useI18n();
  const route = useRoute();
  const { session, setSession, toast } = useStore();
  const logout = () => {
    setSession({ clientId: null });
    toast(t("header.logged_out"));
    navigate("/client/connexion");
  };
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [route.path, route.search]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);
  return (
    <header className="site-header">
      <div className="site-header-inner">
        <Link to="/" className="logo-link" aria-label={t("header.home")}>
          <Logo />
        </Link>
        <button type="button" className="burger" aria-expanded={open} aria-controls="main-nav" onClick={() => setOpen(!open)}>
          <Icon name={open ? "close" : "menu"} size={24} />
          <span>{open ? t("header.close") : t("header.menu")}</span>
        </button>
        <nav id="main-nav" aria-label={t("header.nav")} className={`main-nav ${open ? "main-nav-open" : ""}`}>
          <ul>
            {NAV.map((n) => {
              const active = n.match(route.path, route.query);
              return (
                <li key={n.to}>
                  <Link to={n.to} className={active ? "nav-active" : ""} aria-current={active ? "page" : undefined}>
                    {t(n.label)}
                  </Link>
                </li>
              );
            })}
          </ul>
          {session.adminId && (
            <ButtonLink to="/admin" variant="secondary" icon="settings">
              Back-office
            </ButtonLink>
          )}
          {session.clientId ? (
            route.path.startsWith("/client") ? (
              <Button variant="secondary" icon="logout" onClick={logout}>
                {t("header.logout")}
              </Button>
            ) : (
              <ButtonLink to="/client" variant="secondary" icon="user">
                {t("header.account")}
              </ButtonLink>
            )
          ) : (
            !session.adminId && (
              <ButtonLink to="/client/connexion" variant="secondary" icon="user">
                {t("header.client")}
              </ButtonLink>
            )
          )}
        </nav>
      </div>
    </header>
  );
}

export function NewsletterForm({ inverse = false }: { inverse?: boolean }) {
  const { update, toast } = useStore();
  const { t } = useI18n();
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; consent?: string }>({});
  const [done, setDone] = useState<string | null>(null);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const next: typeof errors = {};
    if (!/^\S+@\S+\.\S+$/.test(email)) next.email = t("newsletter.err_email");
    if (!consent) next.consent = t("newsletter.err_consent");
    setErrors(next);
    if (Object.keys(next).length) return;
    update((d) => ({ ...d, subscribers: [{ email, name: email.split("@")[0], consentAt: new Date().toISOString(), consent: false }, ...d.subscribers.filter((s) => s.email !== email)] }));
    toast(t("newsletter.toast"));
    setDone(email);
  };
  if (done)
    return (
      <div className={`newsletter-done ${inverse ? "on-dark" : ""}`} role="status">
        <p>
          <Icon name="checkCircle" /> {t("newsletter.done", { email: done })}
        </p>
        <Link to={`/desinscription?email=${encodeURIComponent(done)}`}>{t("newsletter.unsubscribe")}</Link>
      </div>
    );
  return (
    <form onSubmit={submit} noValidate className={`newsletter-form ${inverse ? "on-dark" : ""}`}>
      <TextField label={t("newsletter.email")} name="newsletter-email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} error={errors.email} />
      <CheckboxField name="newsletter-consent" required checked={consent} onChange={setConsent} error={errors.consent} label={<>{t("newsletter.consent")}</>} />
      <Button type="submit" variant={inverse ? "inverse" : "primary"}>
        {t("newsletter.submit")}
      </Button>
    </form>
  );
}

export function PublicFooter() {
  const { setCookieModal } = useStore();
  const { t } = useI18n();
  const route = useRoute();
  const slidesPaused = useSlideshowPaused();
  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div>
          <Logo inverse />
          <p className="footer-text">{t("footer.text")}</p>
          {route.path === "/" && (
            <p className="footer-motion">
              <button type="button" className="link-button" aria-pressed={slidesPaused} onClick={() => setSlideshowPaused(!slidesPaused)}>
                {slidesPaused ? t("home.motion_on") : t("home.motion_off")}
              </button>
            </p>
          )}
        </div>
        <div>
          <h2 className="footer-title">{t("footer.contact")}</h2>
          <address>
            L-GROUP Sàrl
            <br />
            {AGENCY.address}
            <br />
            {AGENCY.city}
          </address>
          <p>
            <a href={`tel:${AGENCY.phoneHref}`}>{AGENCY.phone}</a>
          </p>
          <p>
            <a href={`mailto:${AGENCY.email}`}>{AGENCY.email}</a>
          </p>
          <p className="footer-text">{t("footer.hours")}</p>
        </div>
        <div>
          <h2 className="footer-title">{t("footer.info")}</h2>
          <ul className="footer-links">
            <li><Link to="/confidentialite">{t("footer.privacy")}</Link></li>
            <li><Link to="/confidentialite?section=cookies">Cookies</Link></li>
            <li><Link to="/conditions">{t("footer.terms")}</Link></li>
            <li><Link to="/conditions-client">{t("footer.client_terms")}</Link></li>
            <li><Link to="/mentions-legales">{t("footer.legal")}</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="footer-title">{t("footer.newsletter")}</h2>
          <NewsletterForm inverse />
        </div>
      </div>
      <div className="container footer-bottom">
        <p>© {new Date().getFullYear()} L-GROUP Sàrl – {t("footer.rights")}</p>
        <Link to="/client/connexion" className="footer-admin">
          {t("footer.login")}
        </Link>
      </div>
    </footer>
  );
}

export function CookieBanner() {
  const { cookieChosen, saveCookie } = useStore();
  const { t } = useI18n();
  if (cookieChosen) return null;
  return (
    <section className="cookie-banner" aria-label="Choix des cookies">
      <div className="container cookie-inner">
        <div>
          <p>
            {t("cookie.text")}{" "}
            <Link to="/confidentialite?section=cookies">{t("cookie.learn")}</Link>
          </p>
        </div>
        <div className="cookie-actions">
          <Button variant="secondary" onClick={() => saveCookie({ stats: false, thirdParty: false })}>
            {t("cookie.ok")}
          </Button>
        </div>
      </div>
    </section>
  );
}

export function CookieModal() {
  const { cookie, saveCookie, setCookieModal, toast, cookieModal } = useStore();
  const { t } = useI18n();
  const [stats, setStats] = useState(cookie?.stats ?? false);
  const [third, setThird] = useState(cookie?.thirdParty ?? false);
  useEffect(() => {
    if (cookieModal) {
      setStats(cookie?.stats ?? false);
      setThird(cookie?.thirdParty ?? false);
    }
  }, [cookieModal, cookie]);
  if (!cookieModal) return null;
  return (
    <Modal
      title={t("cookie.modal_title")}
      onClose={() => setCookieModal(false)}
      actions={
        <>
          <Button variant="secondary" onClick={() => setCookieModal(false)}>
            {t("cookie.cancel")}
          </Button>
          <Button onClick={() => { saveCookie({ stats, thirdParty: third }); toast(t("cookie.toast_saved")); }}>
            {t("cookie.save")}
          </Button>
        </>
      }
    >
      <p>{t("cookie.modal_text")}</p>
      <div className="switch-list">
        <Switch label={t("cookie.necessary")} description={t("cookie.necessary_desc")} checked onChange={() => undefined} disabled />
        <Switch label={t("cookie.stats")} description={t("cookie.stats_desc")} checked={stats} onChange={setStats} />
        <Switch label={t("cookie.third")} description={t("cookie.third_desc")} checked={third} onChange={setThird} />
      </div>
    </Modal>
  );
}

export function PageHero({ eyebrow, title, children }: { eyebrow: string; title: string; children?: ReactNode }) {
  return (
    <div className="page-hero">
      <div className="container">
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        {children}
      </div>
    </div>
  );
}

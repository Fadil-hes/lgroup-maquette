import { ClipboardEvent, FormEvent, KeyboardEvent, useEffect, useRef, useState } from "react";
import { ADMIN_PASSWORD, clientProperties, fullTitle, localizeProperty, Property, PublicationStatus, Contact } from "../lib/data";

/** Brouillon du formulaire d'inscription : conservé pendant la consultation des conditions ou de la confidentialité. Les mots de passe ne sont jamais conservés. */
const REGISTER_DRAFT_KEY = "lgroup-register-draft";
import { fmtLong } from "../lib/format";
import { useI18n } from "../lib/i18n";
import { navigate, useRoute } from "../lib/router";
import { useStore } from "../lib/store";
import { CriteriaForm, CriteriaHandle } from "./Criteria";
import { Alert, Badge, Button, ButtonLink, CheckboxField, EmptyState, Icon, Link, Logo, Modal, Switch, TabPanel, Tabs, TextField, usePageTitle } from "../ui";

/** Retour après connexion : uniquement vers une page du site (ex. une demande en attente). */
function afterLogin(retour: string | null) {
  return retour && retour.startsWith("/") && !retour.startsWith("//") ? retour : "/client";
}

/** Étape 2 de la connexion client : code à 6 chiffres. */
const verifyUrl = (after: string) => `/client/verification?retour=${encodeURIComponent(after)}`;
const DEMO_OTP = "123456";

export function ClientLogin() {
  const { db, setSession, toast } = useStore();
  const { t } = useI18n();
  const after = afterLogin(useRoute().query.get("retour"));
  usePageTitle(t("client.login.title"));
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(false);
  const [forgot, setForgot] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [unconfirmed, setUnconfirmed] = useState<string | null>(null);
  const [closed, setClosed] = useState(false);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    setUnconfirmed(null);
    setClosed(false);
    const acc = db.clientAccounts.find((a) => a.email.toLowerCase() === email.trim().toLowerCase() && a.password === password);
    if (!acc) {
      const admin = db.admins.find((a) => a.email.toLowerCase() === email.trim().toLowerCase() && a.admin);
      if (admin && password === (admin.password ?? ADMIN_PASSWORD)) {
        setSession({ clientId: null, pendingClientId: null, pendingAdminId: admin.id });
        toast(t("client.login.admin_ok"), { tone: "info" });
        return navigate("/admin/verification");
      }
      return setError(true);
    }
    if (acc.closed) return setClosed(true);
    if (acc.confirmed === false) return setUnconfirmed(acc.email);
    setSession({ clientId: null, pendingClientId: acc.contactId });
    navigate(verifyUrl(after));
  };
  return (
    <div className="auth-wrap">
      <div className="auth-card">
        <Logo />
        <h1>{t("client.login.title")}</h1>
        <p>{t("client.login.intro")}</p>
        {error && <Alert tone="err">{t("client.login.error")}</Alert>}
        {closed && <Alert tone="err">{t("client.login.closed")}</Alert>}
        {unconfirmed && (
          <Alert tone="info">
            {t("client.confirm.unconfirmed")}{" "}
            <Link to={`/client/confirmation?email=${encodeURIComponent(unconfirmed)}&retour=${encodeURIComponent(after)}`}>{t("client.confirm.go")}</Link>
          </Alert>
        )}
        <form onSubmit={submit} noValidate className="stack">
          <TextField label={t("client.f.email")} name="login-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={error || undefined} />
          <TextField label={t("client.f.password")} name="login-password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} aria-invalid={error || undefined} />
          <button type="button" className="link-button align-start" onClick={() => setForgot(true)}>
            {t("client.login.forgot")}
          </button>
          <Button type="submit">{t("client.login.submit")}</Button>
          <ButtonLink to="/client/inscription" variant="secondary">
            {t("client.login.create")}
          </ButtonLink>
        </form>
        <p className="spaced">
          <Link to="/conditions">{t("client.login.terms")}</Link>
        </p>
        <div className="demo-box">
          <p className="demo-title"><Icon name="info" size={18} /> {t("client.demo.title")}</p>
          <p>{t("client.demo.tenant")} sophie.martin@fiduciaire-martin.ch</p>
          <p>{t("client.demo.owner")} pierre.rochat@rochat-immo.ch</p>
          <p>{t("client.demo.buyer")} j.blanc@acora.ch</p>
          <p>{t("client.demo.pw")} Demo2027!</p>
          <p>{t("client.otp.demo_line")}</p>
          <div className="button-row">
            <Button variant="ghost" onClick={() => { setEmail("sophie.martin@fiduciaire-martin.ch"); setPassword("Demo2027!"); }}>{t("client.demo.fill_s")}</Button>
            <Button variant="ghost" onClick={() => { setEmail("pierre.rochat@rochat-immo.ch"); setPassword("Demo2027!"); }}>{t("client.demo.fill_p")}</Button>
            <Button variant="ghost" onClick={() => { setEmail("j.blanc@acora.ch"); setPassword("Demo2027!"); }}>{t("client.demo.fill_b")}</Button>
          </div>
          <p className="spaced">{t("client.demo.team")}</p>
          <p>tat.l@l-group.ch · tho.l@l-group.ch · nina.m@l-group.ch</p>
          <p>{t("client.demo.pw")} {ADMIN_PASSWORD} · {t("client.otp.demo")}</p>
          <div className="button-row">
            <Button variant="ghost" onClick={() => { setEmail("tat.l@l-group.ch"); setPassword(ADMIN_PASSWORD); }}>{t("client.demo.fill_tat")}</Button>
            <Button variant="ghost" onClick={() => { setEmail("tho.l@l-group.ch"); setPassword(ADMIN_PASSWORD); }}>{t("client.demo.fill_tho")}</Button>
            <Button variant="ghost" onClick={() => { setEmail("nina.m@l-group.ch"); setPassword(ADMIN_PASSWORD); }}>{t("client.demo.fill_nina")}</Button>
          </div>
        </div>
      </div>
      {forgot && (
        <Modal
          title={t("client.forgot.title")}
          onClose={() => setForgot(false)}
          actions={
            <>
              <Button variant="secondary" onClick={() => setForgot(false)}>{t("client.forgot.cancel")}</Button>
              <Button onClick={() => { setForgot(false); toast(t("client.forgot.ok")); }}>{t("client.forgot.send")}</Button>
            </>
          }
        >
          <p>{t("client.forgot.text")}</p>
          <TextField label={t("client.f.email")} name="forgot-email" type="email" value={forgotEmail} onChange={(e) => setForgotEmail(e.target.value)} />
        </Modal>
      )}
    </div>
  );
}

export function ClientVerification() {
  const { db, session, setSession, toast } = useStore();
  const { t } = useI18n();
  const after = afterLogin(useRoute().query.get("retour"));
  usePageTitle(t("client.otp.title"));
  const [digits, setDigits] = useState(["", "", "", "", "", ""]);
  const [error, setError] = useState<string | null>(null);
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const pending = db.contacts.find((c) => c.id === session.pendingClientId);
  useEffect(() => {
    if (!pending) navigate(session.clientId ? after : `/client/connexion?retour=${encodeURIComponent(after)}`, true);
    else refs.current[0]?.focus();
  }, [pending]);
  if (!pending) return null;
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
    setDigits(text.split("").concat(Array(6).fill("")).slice(0, 6));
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
    if (code.length < 6) return setError(t("client.otp.incomplete"));
    if (code !== DEMO_OTP) {
      setError(t("client.otp.wrong"));
      setDigits(["", "", "", "", "", ""]);
      refs.current[0]?.focus();
      return;
    }
    setSession({ clientId: pending.id, pendingClientId: null });
    toast(t("client.login.ok"));
    navigate(after);
  };
  return (
    <div className="auth-wrap">
      <div className="auth-card">
        <Logo />
        <p className="eyebrow">{t("client.otp.eyebrow")}</p>
        <h1>{t("client.otp.title")}</h1>
        <p id="otp-help">{t("client.otp.help")}</p>
        {error && <Alert tone="err">{error}</Alert>}
        <form onSubmit={submit} className="stack" noValidate>
          <fieldset className="otp" aria-describedby="otp-help">
            <legend className="sr-only">{t("client.otp.legend")}</legend>
            {digits.map((d, i) => (
              <input
                key={i}
                ref={(n) => { refs.current[i] = n; }}
                value={d}
                inputMode="numeric"
                autoComplete={i === 0 ? "one-time-code" : "off"}
                maxLength={1}
                aria-label={t("client.otp.digit", { n: String(i + 1) })}
                aria-invalid={error ? true : undefined}
                onChange={(e) => setAt(i, e.target.value)}
                onPaste={onPaste}
                onKeyDown={(e) => onKey(e, i)}
              />
            ))}
          </fieldset>
          <Button type="submit" icon="lock">{t("client.otp.submit")}</Button>
          <button type="button" className="link-button align-start" onClick={() => toast(t("client.otp.resent"), { tone: "info" })}>
            {t("client.otp.resend")}
          </button>
        </form>
        <p className="demo-inline"><Icon name="info" size={18} /> {t("client.otp.demo")}</p>
        <p className="spaced">
          <Link to={`/client/connexion?retour=${encodeURIComponent(after)}`} onClick={() => setSession({ pendingClientId: null })}>{t("client.otp.back")}</Link>
        </p>
      </div>
    </div>
  );
}

/** Règles du mot de passe : `label` est une clé de traduction. */
export const RULES = [
  { test: (p: string) => p.length >= 10, label: "client.rule.len" },
  { test: (p: string) => /[A-Z]/.test(p), label: "client.rule.upper" },
  { test: (p: string) => /[a-z]/.test(p), label: "client.rule.lower" },
  { test: (p: string) => /\d/.test(p), label: "client.rule.digit" },
  { test: (p: string) => /[^A-Za-z0-9]/.test(p), label: "client.rule.special" },
];

/** Page « Confirmez votre adresse e-mail » : le lien reçu par e-mail est simulé par un bouton (démonstration). */
export function ClientConfirmation() {
  const { db, update, toast } = useStore();
  const { t } = useI18n();
  const route = useRoute();
  const email = (route.query.get("email") ?? "").trim();
  const after = afterLogin(route.query.get("retour"));
  usePageTitle(t("client.confirm.title"));
  const loginUrl = `/client/connexion?retour=${encodeURIComponent(after)}`;
  const account = email ? db.clientAccounts.find((a) => a.email.toLowerCase() === email.toLowerCase()) : undefined;
  const confirm = () => {
    update((d) => ({ ...d, clientAccounts: d.clientAccounts.map((a) => (a.email.toLowerCase() === email.toLowerCase() ? { ...a, confirmed: true } : a)) }));
    toast(t("client.confirm.ok"));
    navigate(loginUrl);
  };
  return (
    <div className="auth-wrap">
      <div className="auth-card">
        <Logo />
        <h1>{t("client.confirm.title")}</h1>
        {!account ? (
          <p>{t("client.confirm.invalid")}</p>
        ) : account.confirmed === false ? (
          <>
            <p>{t("client.confirm.text", { email: account.email })}</p>
            <Button onClick={confirm}>{t("client.confirm.demo")}</Button>
          </>
        ) : (
          <>
            <p>{t("client.confirm.done")}</p>
            <ButtonLink to={loginUrl}>{t("client.confirm.login")}</ButtonLink>
          </>
        )}
      </div>
    </div>
  );
}

export function ClientRegister() {
  const { db, update, setSession, toast } = useStore();
  const { t } = useI18n();
  const after = afterLogin(useRoute().query.get("retour"));
  usePageTitle(t("client.reg.title"));
  const blank = { firstName: "", lastName: "", company: "", email: "", password: "", confirm: "", consent: false };
  const [f, setF] = useState<typeof blank>(() => {
    try {
      const saved = sessionStorage.getItem(REGISTER_DRAFT_KEY);
      return saved ? { ...blank, ...JSON.parse(saved), password: "", confirm: "" } : blank;
    } catch {
      return blank;
    }
  });
  useEffect(() => {
    try {
      sessionStorage.setItem(REGISTER_DRAFT_KEY, JSON.stringify({ ...f, password: "", confirm: "" }));
    } catch {
      /* stockage indisponible : le formulaire reste utilisable */
    }
  }, [f]);
  const [submitted, setSubmitted] = useState(false);
  const errors: Record<string, string> = {};
  if (!f.firstName.trim()) errors.firstName = t("client.reg.e_first");
  if (!f.lastName.trim()) errors.lastName = t("client.reg.e_last");
  if (!/^\S+@\S+\.\S+$/.test(f.email)) errors.email = t("client.reg.e_email");
  else if (db.clientAccounts.some((a) => a.email.toLowerCase() === f.email.toLowerCase())) errors.email = t("client.reg.e_exists");
  if (!RULES.every((r) => r.test(f.password))) errors.password = t("client.reg.e_pw");
  if (f.confirm !== f.password || !f.confirm) errors.confirm = t("client.reg.e_confirm");
  if (!f.consent) errors.consent = t("client.reg.e_consent");
  const submit = (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (Object.keys(errors).length) return;
    const id = `c-${Date.now()}`;
    const now = new Date().toISOString();
    update((d) => ({
      ...d,
      contacts: [...d.contacts, { id, firstName: f.firstName, lastName: f.lastName, company: f.company, roles: ["Prospect"], email: f.email, phone: "", address: "", lastInteraction: now, history: [{ at: now, text: "Compte client créé" }], docs: [] }],
      clientAccounts: [...d.clientAccounts, { email: f.email, password: f.password, contactId: id, confirmed: false }],
    }));
    sessionStorage.removeItem(REGISTER_DRAFT_KEY);
    navigate(`/client/confirmation?email=${encodeURIComponent(f.email)}&retour=${encodeURIComponent(after)}`);
  };
  const err = (k: string) => (submitted ? errors[k] : undefined);
  return (
    <div className="auth-wrap">
      <div className="auth-card auth-card-wide">
        <Logo />
        <h1>{t("client.reg.title")}</h1>
        <form onSubmit={submit} noValidate className="stack">
          <div className="form-grid">
            <TextField label={t("client.f.first")} name="r-first" required value={f.firstName} onChange={(e) => setF({ ...f, firstName: e.target.value })} error={err("firstName")} autoComplete="given-name" />
            <TextField label={t("client.f.last")} name="r-last" required value={f.lastName} onChange={(e) => setF({ ...f, lastName: e.target.value })} error={err("lastName")} autoComplete="family-name" />
          </div>
          <TextField label={t("client.f.company")} name="r-company" value={f.company} onChange={(e) => setF({ ...f, company: e.target.value })} autoComplete="organization" />
          <TextField label={t("client.f.email")} name="r-email" type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} error={err("email")} autoComplete="email" />
          <TextField label={t("client.f.password")} name="r-password" type="password" required value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} error={err("password")} autoComplete="new-password" aria-describedby="pw-rules" />
          <ul id="pw-rules" className="pw-rules" aria-live="polite" aria-label={t("client.rule.aria")}>
            {RULES.map((r) => {
              const ok = r.test(f.password);
              return (
                <li key={r.label} className={ok ? "rule-ok" : "rule-ko"}>
                  <Icon name={ok ? "checkCircle" : "xCircle"} size={18} /> {t(r.label)} : <strong>{ok ? t("client.rule.ok") : t("client.rule.ko")}</strong>
                </li>
              );
            })}
          </ul>
          <TextField label={t("client.f.confirm")} name="r-confirm" type="password" required value={f.confirm} onChange={(e) => setF({ ...f, confirm: e.target.value })} error={err("confirm")} autoComplete="new-password" />
          <CheckboxField
            name="r-consent"
            required
            checked={f.consent}
            onChange={(v) => setF({ ...f, consent: v })}
            error={err("consent")}
            label={<>{t("client.reg.consent_a")} <Link to="/conditions-client">{t("client.reg.terms_link")}</Link>{t("client.reg.consent_b")}</>}
          />
          <p>{t("client.reg.privacy_a")} <Link to="/confidentialite">{t("client.reg.privacy")}</Link>.</p>
          <div className="button-row">
            <ButtonLink to="/client/connexion" variant="secondary" icon="back">{t("client.reg.back")}</ButtonLink>
            <Button type="submit">{t("client.reg.submit")}</Button>
          </div>
        </form>
      </div>
    </div>
  );
}

const MARKETING: PublicationStatus[] = ["Publiée", "Brouillon", "Dépubliée", "Archivée"];

/** Rôles du client sur un bien : propriétaire, locataire ou acquéreur, selon ses rôles de contact. */
function rolesOn(p: Property, c: Contact): string[] {
  const r: string[] = [];
  if (p.ownerId === c.id && c.roles.includes("Propriétaire")) r.push("Propriétaire");
  if (p.tenantId === c.id && c.roles.includes("Locataire")) r.push("Locataire");
  if (p.buyerId === c.id && c.roles.includes("Acquéreur")) r.push("Acquéreur");
  return r;
}

export function ClientDashboard() {
  const { db, session, setSession, update, toast } = useStore();
  const { t, locale } = useI18n();
  const contact = db.contacts.find((c) => c.id === session.clientId);
  const hasProperties = contact ? clientProperties(db.properties, contact).length > 0 : false;
  const [tab, setTab] = useState(hasProperties ? "biens" : "demandes");
  const [criteriaDirty, setCriteriaDirty] = useState(false);
  const [pendingTab, setPendingTab] = useState<string | null>(null);
  const criteriaRef = useRef<CriteriaHandle>(null);
  const goTab = (id: string) => {
    if (tab === "criteria" && id !== "criteria" && criteriaDirty) return setPendingTab(id);
    setTab(id);
  };
  const biensLabel = contact?.roles.includes("Propriétaire") ? "Mes biens confiés" : "Mes biens";
  const [profile, setProfile] = useState(contact);
  const [pw, setPw] = useState({ current: "", next: "", confirm: "" });
  const sub = contact ? db.subscribers.find((s) => s.email.toLowerCase() === contact.email.toLowerCase()) : undefined;
  const subscribed = !!sub?.consent;
  const setNewsletter = (on: boolean) => {
    if (!contact) return;
    const at = new Date().toISOString();
    update((d) => ({
      ...d,
      subscribers: sub
        ? d.subscribers.map((s) => (s.email.toLowerCase() === contact.email.toLowerCase() ? { ...s, consent: on, consentAt: at } : s))
        : [...d.subscribers, { email: contact.email, name: `${contact.firstName} ${contact.lastName}`.trim(), consentAt: at, consent: on }],
    }));
    toast(on ? t("client.nl.on") : t("client.nl.off"));
  };
  const [pwTried, setPwTried] = useState(false);
  usePageTitle(t("client.dash.eyebrow"));
  useEffect(() => {
    if (!contact) navigate("/client/connexion", true);
  }, [contact]);
  const [roleFilter, setRoleFilter] = useState("");
  if (!contact || !profile) return null;
  const account = db.clientAccounts.find((a) => a.contactId === contact.id);
  const pwErrors: Partial<Record<"current" | "next" | "confirm", string>> = {};
  if (pw.current !== account?.password) pwErrors.current = t("client.f.e_current");
  if (!RULES.every((r) => r.test(pw.next))) pwErrors.next = t("client.f.e_next");
  if (pw.confirm !== pw.next || !pw.confirm) pwErrors.confirm = t("client.f.e_confirm");

  const requests = db.requests.filter((r) => r.contactId === contact.id);
  // Le client ne voit que les biens liés à ses rôles (location, achat ou confiage).
  const properties = clientProperties(db.properties, contact);
  const roleList = ["Propriétaire", "Locataire", "Acquéreur"].filter((r) => properties.some((p) => rolesOn(p, contact).includes(r)));
  const shown = roleFilter ? properties.filter((p) => rolesOn(p, contact).includes(roleFilter)) : properties;
  // Les documents internes (ex. LOI finale) ne sont jamais exposés au client.
  const docs = [...contact.docs, ...shown.flatMap((p) => p.docs)].filter((d) => !d.internal);
  const tabs = [
    ...(properties.length ? [{ id: "biens", label: biensLabel }] : []),
    { id: "demandes", label: t("client.dash.tab_req") },
    { id: "criteria", label: t("client.dash.tab_criteria") },
    { id: "documents", label: t("client.dash.tab_docs") },
    { id: "profil", label: t("client.dash.tab_profile") },
  ];
  return (
    <div className="container page">
      <div className="dash-head">
        <div>
          <p className="eyebrow">{t("client.dash.eyebrow")}</p>
          <h1>{t("client.dash.hello", { name: contact.firstName })}</h1>
          <p className="lead">{contact.company}</p>
        </div>
      </div>
      <Tabs label={t("client.dash.tabs")} tabs={tabs} active={tab} onChange={goTab} idPrefix="client" />
      {pendingTab && (
        <Alert tone="wait">
          <p>{t("crit.unsaved.leave")}</p>
          <div className="button-row">
            <Button icon="check" onClick={() => criteriaRef.current?.save()}>{t("crit.unsaved.leaveSave")}</Button>
            <Button variant="secondary" onClick={() => setPendingTab(null)}>{t("crit.unsaved.stay")}</Button>
          </div>
        </Alert>
      )}
      <TabPanel id={tab} idPrefix="client">
        {tab === "demandes" && (
          <section className="panel" aria-labelledby="t-dem">
            <h2 id="t-dem">{t("client.dash.tab_req")}</h2>
            {requests.length === 0 ? (
              <EmptyState title={t("client.dash.no_req")} text={t("client.dash.no_req_text")} icon="inbox">
                <ButtonLink to="/">{t("client.dash.see")}</ButtonLink>
              </EmptyState>
            ) : (
              <ul className="row-list">
                {requests.map((r) => {
                  const raw = db.properties.find((x) => x.ref === r.propertyRef);
                  const p = raw && localizeProperty(raw, locale);
                  return (
                    <li key={r.id} className="row-item">
                      <div>
                        <p className="row-title">{p ? fullTitle(p, t) : r.propertyRef}</p>
                        <p className="muted">{r.id} · {t("client.dash.sent_on")} {fmtLong(r.receivedAt, locale)}</p>
                      </div>
                      <Badge status={r.status} label={t(`status.${r.status}`)} />
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        )}
        {tab === "biens" && (
          <section aria-labelledby="t-biens">
            <h2 id="t-biens">{biensLabel}</h2>
            {roleList.length > 1 && (
              <div className="filter-group spaced-action" role="group" aria-label="Filtrer par rôle">
                <button type="button" className="chip" aria-pressed={!roleFilter} onClick={() => setRoleFilter("")}>Tous ({properties.length})</button>
                {roleList.map((r) => (
                  <button key={r} type="button" className="chip" aria-pressed={roleFilter === r} onClick={() => setRoleFilter(r)}>
                    {r} ({properties.filter((p) => rolesOn(p, contact).includes(r)).length})
                  </button>
                ))}
              </div>
            )}
            <div className="table-wrap">
              <table className="table">
                <caption className="sr-only">{t("client.dash.props_caption")}</caption>
                <thead><tr><th scope="col">{t("client.dash.th_prop")}</th><th scope="col">{t("client.dash.th_ref")}</th><th scope="col">Vous êtes</th><th scope="col">Situation</th></tr></thead>
                <tbody>
                  {shown.map((p) => {
                    const lp = localizeProperty(p, locale);
                    return (
                      <tr key={p.ref}>
                        <td>{fullTitle(lp, t)}</td>
                        <td>{p.ref}</td>
                        <td>{rolesOn(p, contact).join(" · ")}</td>
                        <td>{rolesOn(p, contact).includes("Propriétaire") ? p.situation : "—"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}
        {tab === "criteria" && (
          <section aria-labelledby="t-crit">
            <h2 id="t-crit">{t("client.dash.tab_criteria")}</h2>
            <CriteriaForm
              ref={criteriaRef}
              contact={contact}
              onDirtyChange={setCriteriaDirty}
              onSaved={() => {
                setCriteriaDirty(false);
                if (pendingTab) { setTab(pendingTab); setPendingTab(null); }
              }}
            />
          </section>
        )}
        {tab === "documents" && (
          <section className="panel" aria-labelledby="t-docs">
            <h2 id="t-docs">{t("client.dash.tab_docs")}</h2>
            {docs.length === 0 ? (
              <EmptyState title={t("client.dash.no_doc")} icon="file" />
            ) : (
              <ul className="row-list">
                {docs.map((d) => (
                  <li key={d.id} className="row-item">
                    <p className="row-title"><Icon name="file" /> {d.name}</p>
                    <Button variant="secondary" icon="download" onClick={() => {
                      if (d.src) {
                        const a = document.createElement("a");
                        a.href = d.src;
                        a.download = d.name;
                        a.click();
                      }
                      toast(t("client.dash.downloaded", { name: d.name }));
                    }} aria-label={t("client.dash.dl_aria", { name: d.name })}>
                      {t("client.dash.download")}
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
        {tab === "profil" && (
          <>
          <section className="panel" aria-labelledby="t-prof">
            <h2 id="t-prof">{t("client.dash.tab_profile")}</h2>
            <form
              className="stack"
              onSubmit={(e) => {
                e.preventDefault();
                update((d) => ({ ...d, contacts: d.contacts.map((c) => (c.id === contact.id ? { ...c, ...profile, criteria: c.criteria } : c)) }));
                toast(t("client.f.saved"));
              }}
            >
              <div className="form-grid">
                <TextField label={t("client.f.first")} name="p-first" value={profile.firstName} onChange={(e) => setProfile({ ...profile, firstName: e.target.value })} />
                <TextField label={t("client.f.last")} name="p-last" value={profile.lastName} onChange={(e) => setProfile({ ...profile, lastName: e.target.value })} />
                <TextField label={t("client.f.company")} name="p-company" value={profile.company} onChange={(e) => setProfile({ ...profile, company: e.target.value })} />
                <TextField label={t("client.f.phone")} name="p-phone" value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} />
                <TextField label={t("client.f.email")} name="p-email" type="email" className="span-2" value={profile.email} onChange={(e) => setProfile({ ...profile, email: e.target.value })} />
              </div>
              <Button type="submit">{t("client.f.save")}</Button>
            </form>
          </section>
          <section className="panel" aria-labelledby="t-nl">
            <h2 id="t-nl">{t("client.nl.title")}</h2>
            <Switch label={t("client.nl.label")} description={<>{t("client.nl.desc")} <Link to="/confidentialite">{t("client.nl.privacy")}</Link>.</>} checked={subscribed} onChange={setNewsletter} disabled={!contact?.email} />
            {!contact?.email && <p className="muted">{t("client.nl.nomail")}</p>}
          </section>
          <section className="panel" aria-labelledby="t-export">
            <h2 id="t-export">Mes données personnelles</h2>
            <p className="muted">Vous pouvez demander une copie de toutes les données que L-Group conserve sur vous. Elle vous sera remise dans un fichier CSV sous 30 jours.</p>
            <Button variant="secondary" icon="download" onClick={() => {
              update((d) => ({ ...d, contacts: d.contacts.map((c) => (c.id === contact.id ? { ...c, history: [...c.history, { at: new Date().toISOString(), text: "Demande d'export de ses données envoyée par le client (e-mail automatique à contact@l-group.ch)" }] } : c)) }));
              toast("Votre demande a été envoyée à L-Group. Vous recevrez vos données dans un fichier CSV sous 30 jours.");
            }}>
              Demander l'export de mes données
            </Button>
          </section>
          <section className="panel" aria-labelledby="t-pw">
            <h2 id="t-pw">{t("client.f.pw_title")}</h2>
            <form
              className="stack"
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                setPwTried(true);
                if (Object.keys(pwErrors).length) return;
                update((d) => ({ ...d, clientAccounts: d.clientAccounts.map((a) => (a.contactId === contact.id ? { ...a, password: pw.next } : a)) }));
                setPw({ current: "", next: "", confirm: "" });
                setPwTried(false);
                toast(t("client.f.pw_done"));
              }}
            >
              <div className="form-grid">
                <TextField label={t("client.f.current")} name="pw-current" type="password" autoComplete="current-password" className="span-2" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} error={pwTried ? pwErrors.current : undefined} />
                <TextField className="hint-below" label={t("client.f.new")} name="pw-new" type="password" autoComplete="new-password" hint={t("client.f.pw_hint")} value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} error={pwTried ? pwErrors.next : undefined} />
                <TextField label={t("client.f.new_confirm")} name="pw-new-confirm" type="password" autoComplete="new-password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} error={pwTried ? pwErrors.confirm : undefined} />
              </div>
              <Button type="submit" icon="lock">{t("client.f.pw_submit")}</Button>
            </form>
          </section>
          </>
        )}
      </TabPanel>
    </div>
  );
}

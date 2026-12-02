import { FormEvent, useEffect, useState } from "react";
import OsmMap from "../components/OsmMap";
import { AGENCY, localizedText, PageKey, shownText } from "../lib/data";
import { CLIENT_TERMS_SECTIONS, CLIENT_TERMS_VERSION, LEGAL_NOTICE_SECTIONS, LEGAL_UPDATED, LegalSection, PRIVACY_SECTIONS, TERMS_SECTIONS } from "../lib/legal";
import { useI18n } from "../lib/i18n";
import { Route } from "../lib/router";
import { useStore } from "../lib/store";
import { Alert, Breadcrumb, Button, ButtonLink, CheckboxField, Icon, Link, TextAreaField, TextField, usePageTitle } from "../ui";

export function NotFound({ text }: { text?: string }) {
  const { t } = useI18n();
  usePageTitle(t("pages.nf.title"));
  return (
    <div className="container page narrow center-text">
      <h1>{t("pages.nf.title")}</h1>
      <p className="lead">{text ?? t("pages.nf.text")}</p>
      <ButtonLink to="/" icon="home">
        {t("pages.nf.back")}
      </ButtonLink>
    </div>
  );
}

export function Agency() {
  const { db } = useStore();
  const { t, locale } = useI18n();
  const c = { ...db.content.agency, ...shownText(db.content, "agency", locale) };
  usePageTitle(t("pages.agency.crumb"));
  const values = [0, 1, 2].map((i) => [t(`pages.agency.v${i}.t`), t(`pages.agency.v${i}.d`)]);
  return (
    <div className="container page">
      <Breadcrumb items={[{ label: t("pages.home"), to: "/" }, { label: t("pages.agency.crumb") }]} />
      <div className="split">
        <div>
          <p className="eyebrow">{t("pages.agency.crumb")}</p>
          <h1>{c.title}</h1>
          {c.text.split("\n\n").map((p, i) => (
            <p key={i} className="lead">
              {p}
            </p>
          ))}
          <ButtonLink to="/contact" iconRight="arrow">
            {t("pages.agency.cta")}
          </ButtonLink>
        </div>
        <img className="split-img" src={c.image} alt={c.alt} />
      </div>
      <section className="section" aria-labelledby="values-title">
        <h2 id="values-title">{t("pages.agency.values")}</h2>
        <ul className="value-grid">
          {values.map(([title, desc], i) => (
            <li key={title} className="value-card">
              <span className="value-num">0{i + 1}</span>
              <h3>{title}</h3>
              <p>{desc}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

export function Contact() {
  const { db, toast } = useStore();
  const { t, locale } = useI18n();
  const c = { ...db.content.contact, ...shownText(db.content, "contact", locale) };
  usePageTitle(t("pages.contact.crumb"));
  const [f, setF] = useState({ name: "", email: "", phone: "", message: "" });
  const [submitted, setSubmitted] = useState(false);
  const [sent, setSent] = useState(false);
  const errors: Record<string, string> = {};
  if (!f.name.trim()) errors.name = t("pages.contact.e_name");
  if (!/^\S+@\S+\.\S+$/.test(f.email)) errors.email = t("pages.contact.e_email");
  if (f.message.trim().length < 10) errors.message = t("pages.contact.e_message");
  const submit = (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (Object.keys(errors).length) return;
    setSent(true);
    toast(t("pages.contact.toast"));
  };
  return (
    <div className="container page">
      <Breadcrumb items={[{ label: t("pages.home"), to: "/" }, { label: t("pages.contact.crumb") }]} />
      <div className="split split-top">
        <div>
          <p className="eyebrow">{t("pages.contact.crumb")}</p>
          <h1>{c.title}</h1>
          <p className="lead">{c.text}</p>
          <ul className="contact-list">
            <li><Icon name="pin" /> L-GROUP Sàrl, {AGENCY.address}, {AGENCY.city}</li>
            <li><Icon name="phone" /> <a href={`tel:${AGENCY.phoneHref}`}>{AGENCY.phone}</a></li>
            <li><Icon name="mail" /> <a href={`mailto:${AGENCY.email}`}>{AGENCY.email}</a></li>
            <li><Icon name="clock" /> {t("pages.contact.hours")}</li>
          </ul>
          <OsmMap className="osm-small" label={t("pages.contact.map")} points={[{ id: "agence", lat: AGENCY.lat, lng: AGENCY.lng, label: `L-GROUP Sàrl, ${AGENCY.address}, ${AGENCY.city}` }]} fixedZoom={15} />
        </div>
        <div className="panel">
          <h2>{t("pages.contact.form")}</h2>
          {sent ? (
            <Alert tone="ok" title={t("pages.contact.sent_title")}>
              {t("pages.contact.sent_text", { name: f.name.split(" ")[0] })}{" "}
              <button type="button" className="link-button" onClick={() => { setSent(false); setSubmitted(false); setF({ name: "", email: "", phone: "", message: "" }); }}>
                {t("pages.contact.another")}
              </button>
            </Alert>
          ) : (
            <form onSubmit={submit} noValidate className="stack">
              <TextField label={t("pages.contact.name")} name="c-name" required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} error={submitted ? errors.name : undefined} autoComplete="name" />
              <TextField label={t("pages.contact.email")} name="c-email" type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} error={submitted ? errors.email : undefined} autoComplete="email" />
              <TextField label={t("pages.contact.phone")} name="c-phone" type="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} autoComplete="tel" />
              <TextAreaField label={t("pages.contact.message")} name="c-message" required rows={5} value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} error={submitted ? errors.message : undefined} />
              <p>{t("pages.contact.notice_a")} <Link to="/confidentialite">{t("pages.contact.notice_link")}</Link>.</p>
              <Button type="submit" iconRight="send">{t("pages.contact.send")}</Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

function LegalPage({ pageKey, title, updated = [LEGAL_UPDATED], children }: { pageKey: PageKey; title: string; updated?: string[]; children: React.ReactNode }) {
  const { t } = useI18n();
  const { db } = useStore();
  const { locale } = useI18n();
  const ov = localizedText(db.content, pageKey, locale);
  const shown = ov.title || title;
  usePageTitle(shown);
  return (
    <div className="container page narrow legal">
      <Breadcrumb items={[{ label: t("pages.home"), to: "/" }, { label: shown }]} />
      <h1>{shown}</h1>
      {updated.map((u) => <p key={u} className="muted">{u}</p>)}
      {ov.text.trim() ? ov.text.split("\n\n").map((p, i) => <p key={i}>{p}</p>) : children}
    </div>
  );
}

function LegalSections({ sections }: { sections: LegalSection[] }) {
  return (
    <>
      {sections.map((s, i) => (
        <section key={i}>
          <h2 id={s.hid}>{s.h}</h2>
          <>
            {s.blocks.map((b, j) => {
              if ("p" in b && "lead" in b && s.blocks[j + 1] && "ul" in s.blocks[j + 1]) {
                const next = s.blocks[j + 1] as { ul: string[] };
                return <div key={j}><p className="legal-lead">{b.p}</p><ul>{next.ul.map((x, k) => <li key={k}>{x}</li>)}</ul></div>;
              }
              if ("ul" in b && j > 0 && "p" in s.blocks[j - 1] && "lead" in s.blocks[j - 1]) return null;
              if ("p" in b) return <div key={j}><p>{b.p}</p></div>;
              if ("ul" in b) return <div key={j}><ul>{b.ul.map((x, k) => <li key={k}>{x}</li>)}</ul></div>;
              return (
                <div key={j}>
                  <div className="table-wrap">
                    <table className={`table legal-table${b.cols3 ? " legal-table-3" : ""}`}>
                      <thead><tr>{b.table.head.map((h, k) => <th key={k} scope="col">{h}</th>)}</tr></thead>
                      <tbody>
                        {b.table.rows.map((r, k) => (
                          <tr key={k}>{r.map((c, m) => <td key={m} data-label={b.table.head[m]}>{c}</td>)}</tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })}
          </>
        </section>
      ))}
    </>
  );
}

export function Privacy({ route }: { route: Route }) {
  const { t } = useI18n();
  const section = route.query.get("section");
  useEffect(() => {
    if (section === "cookies") window.setTimeout(() => document.getElementById("cookies")?.scrollIntoView({ block: "start" }), 50);
  }, [section]);
  return (
    <LegalPage pageKey="confidentialite" title={t("pages.privacy.title")}>
      <LegalSections sections={PRIVACY_SECTIONS} />
    </LegalPage>
  );
}

export function Terms() {
  const { t } = useI18n();
  return (
    <LegalPage pageKey="conditions" title={t("pages.terms.title")}>
      <LegalSections sections={TERMS_SECTIONS} />
    </LegalPage>
  );
}

export function ClientTerms() {
  return (
    <LegalPage pageKey="conditions-client" title="Conditions d'utilisation de l'espace client" updated={[LEGAL_UPDATED, CLIENT_TERMS_VERSION]}>
      <LegalSections sections={CLIENT_TERMS_SECTIONS} />
    </LegalPage>
  );
}

export function LegalNotice() {
  const { t } = useI18n();
  return (
    <LegalPage pageKey="mentions-legales" title={t("pages.legal.title")}>
      <LegalSections sections={LEGAL_NOTICE_SECTIONS} />
    </LegalPage>
  );
}

export function Unsubscribe({ route }: { route: Route }) {
  const { update } = useStore();
  const { t } = useI18n();
  usePageTitle(t("pages.unsub.title"));
  const initial = route.query.get("email") ?? "";
  const [email, setEmail] = useState(initial);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string>();
  const unsubscribe = (value: string) => {
    update((d) => ({ ...d, subscribers: d.subscribers.filter((s) => s.email.toLowerCase() !== value.toLowerCase()) }));
    setDone(true);
  };
  useEffect(() => {
    if (initial) unsubscribe(initial);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div className="container page narrow">
      <Breadcrumb items={[{ label: t("pages.home"), to: "/" }, { label: t("pages.unsub.crumb") }]} />
      <h1>{t("pages.unsub.title")}</h1>
      {done ? (
        <Alert tone="ok" title={t("pages.unsub.ok_title")}>
          {t("pages.unsub.ok_text")}
        </Alert>
      ) : (
        <form
          className="stack"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            if (!/^\S+@\S+\.\S+$/.test(email)) return setError(t("pages.unsub.e"));
            unsubscribe(email);
          }}
        >
          <TextField label={t("pages.unsub.label")} name="unsub" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} error={error} />
          <Button type="submit">{t("pages.unsub.submit")}</Button>
        </form>
      )}
      <p className="spaced">
        <Link to="/">{t("pages.nf.back")}</Link>
      </p>
    </div>
  );
}

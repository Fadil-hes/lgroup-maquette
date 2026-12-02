import { ReactNode, useState } from "react";
import { CalendarEvent, Contact, fullTitle, Property, Req } from "../lib/data";
import { addDays, dayName, fmtDate, isoDay, nextWorkingDay, SHORT_DAYS, startOfWeek, toDate } from "../lib/format";
import { navigate } from "../lib/router";
import { useStore } from "../lib/store";
import { Alert, Button, CheckboxField, Icon, Link, Modal, SelectField, TextAreaField, TextField } from "../ui";

export function AdminHeader({ title, intro, actions, eyebrow }: { title: string; intro?: ReactNode; actions?: ReactNode; eyebrow?: string }) {
  return (
    <div className="admin-head">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
        {intro && <p className="admin-intro">{intro}</p>}
      </div>
      {actions && <div className="button-row">{actions}</div>}
    </div>
  );
}

export const contactName = (c?: Contact) => (c ? `${c.firstName} ${c.lastName}` : "Contact supprimé");
export const addHistory = (contacts: Contact[], id: string, text: string): Contact[] => {
  const at = new Date().toISOString();
  return contacts.map((c) => (c.id === id ? { ...c, lastInteraction: at, history: [...c.history, { at, text }] } : c));
};

export function PlanFollowupModal({ contactId, requestId, propertyRef, onClose }: { contactId?: string; requestId?: string; propertyRef?: string; onClose: () => void }) {
  const { db, update, toast, log } = useStore();
  const [cid, setCid] = useState(contactId ?? "");
  const [date, setDate] = useState(isoDay(nextWorkingDay()));
  const [time, setTime] = useState("10:00");
  const [note, setNote] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const errors: Record<string, string> = {};
  if (!cid) errors.cid = "Choisissez le contact à relancer.";
  if (!date) errors.date = "Choisissez une date.";
  if (!time) errors.time = "Choisissez une heure.";
  else if (time < "08:00" || time > "17:00") errors.time = "Choisissez une heure entre 08:00 et 17:00 (heures ouvrables).";
  const contact = db.contacts.find((c) => c.id === cid);
  const save = () => {
    setSubmitted(true);
    if (Object.keys(errors).length) return;
    const ev: CalendarEvent = { id: `e-${Date.now()}`, date, time, kind: "Relance", contactId: cid, propertyRef, note: note || "Relance planifiée" };
    const text = `Relance planifiée le ${fmtDate(date)} à ${time}${note ? ` : ${note}` : ""}`;
    update((d) => ({
      ...d,
      events: [...d.events, ev],
      contacts: addHistory(d.contacts, cid, text),
      requests: requestId ? d.requests.map((r) => (r.id === requestId ? { ...r, history: [...r.history, { at: new Date().toISOString(), text }] } : r)) : d.requests,
    }));
    log("Modification", `Relance planifiée pour ${contactName(contact)} le ${fmtDate(date)} à ${time}`);
    toast(`Relance planifiée le ${fmtDate(date)} à ${time} avec ${contactName(contact)}. Le rappel vous sera envoyé par e-mail entre 8 h et 17 h.`, {
      action: { label: "Voir dans le calendrier", onClick: () => navigate(`/admin?semaine=${date}`) },
    });
    onClose();
  };
  return (
    <Modal
      title="Planifier une relance"
      onClose={onClose}
      actions={
        <>
          <Button variant="secondary" onClick={onClose}>Annuler</Button>
          <Button icon="calendar" onClick={save}>Planifier la relance</Button>
        </>
      }
    >
      <div className="stack">
        {contactId ? (
          <p>
            Contact : <strong>{contactName(contact)}</strong> ({contact?.company})
          </p>
        ) : (
          <SelectField label="Contact" name="fu-contact" required value={cid} onChange={(e) => setCid(e.target.value)} error={submitted ? errors.cid : undefined} options={[{ value: "", label: "Choisir un contact" }, ...db.contacts.map((c) => ({ value: c.id, label: `${contactName(c)} – ${c.company}` }))]} />
        )}
        <div className="form-grid">
          <TextField label="Date" name="fu-date" type="date" required value={date} onChange={(e) => setDate(e.target.value)} error={submitted ? errors.date : undefined} />
          <TextField label="Heure" name="fu-time" type="time" required min="08:00" max="17:00" value={time} onChange={(e) => setTime(e.target.value)} error={submitted ? errors.time : undefined} />
        </div>
        <TextAreaField label="Note" name="fu-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ex. Envoyer la plaquette et proposer une visite" />
        <Alert tone="info">La relance apparaîtra dans le calendrier. Un rappel vous sera envoyé par e-mail entre 8 h et 17 h.</Alert>
      </div>
    </Modal>
  );
}

export function RefuseModal({ req, onConfirm, onClose }: { req: Req; onConfirm: (reason: string, archive: boolean) => void; onClose: () => void }) {
  const { db } = useStore();
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  const [archive, setArchive] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const c = db.contacts.find((x) => x.id === req.contactId);
  return (
    <Modal
      title="Refuser la demande"
      tone="danger"
      onClose={onClose}
      actions={
        <>
          <Button variant="secondary" onClick={onClose}>Annuler</Button>
          <Button
            variant="danger"
            icon="xCircle"
            onClick={() => {
              setSubmitted(true);
              if (!reason) return;
              onConfirm(details ? `${reason} – ${details}` : reason, archive);
            }}
          >
            Confirmer le refus
          </Button>
        </>
      }
    >
      <div className="stack">
        <p>
          Vous allez refuser la demande <strong>{req.id}</strong> de <strong>{contactName(c)}</strong> ({c?.company}) pour le bien {req.propertyRef}.
        </p>
        <SelectField
          label="Motif du refus"
          name="refuse-reason"
          required
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          error={submitted && !reason ? "Choisissez un motif de refus." : undefined}
          options={[{ value: "", label: "Choisir un motif" }, "Bien non adapté au besoin", "Budget insuffisant", "Surface déjà louée ou vendue", "Dossier incomplet", "Autre motif"]}
        />
        <TextAreaField label="Précisions (texte libre)" name="refuse-details" value={details} onChange={(e) => setDetails(e.target.value)} />
        <CheckboxField name="refuse-archive" checked={archive} onChange={setArchive} label="Archiver la demande pour un matching futur" />
      </div>
    </Modal>
  );
}

/** Traiter / refuser une demande, avec « Annuler » dans le toast et proposition de relance. */
export function useRequestActions() {
  const { db, update, toast, log, currentAdmin } = useStore();
  const [askFollowup, setAskFollowup] = useState<Req | null>(null);
  const [followup, setFollowup] = useState<{ contactId?: string; requestId?: string; propertyRef?: string } | null>(null);
  const [refusing, setRefusing] = useState<Req | null>(null);
  const nameOf = (r: Req) => contactName(db.contacts.find((c) => c.id === r.contactId));
  const restore = (before: Req) => {
    update((d) => ({ ...d, requests: d.requests.map((x) => (x.id === before.id ? before : x)) }));
    toast(`Action annulée : la demande ${before.id} est de nouveau « En cours ».`, { tone: "info" });
  };
  const treat = (r: Req) => {
    const at = new Date().toISOString();
    update((d) => ({
      ...d,
      requests: d.requests.map((x) => (x.id === r.id ? { ...x, status: "Traitée", history: [...x.history, { at, text: `Demande traitée par ${currentAdmin?.name}` }] } : x)),
      contacts: addHistory(d.contacts, r.contactId, `Demande ${r.id} traitée`),
    }));
    log("Modification", `Demande ${r.id} traitée`);
    toast(`Demande de ${nameOf(r)} traitée`, { action: { label: "Annuler", onClick: () => { restore(r); setAskFollowup(null); } } });
    setAskFollowup(r);
  };
  const refuse = (r: Req, reason: string, archive: boolean) => {
    const at = new Date().toISOString();
    update((d) => ({
      ...d,
      requests: d.requests.map((x) => (x.id === r.id ? { ...x, status: "Refusée", archived: archive, refusalReason: reason, history: [...x.history, { at, text: `Demande refusée (${reason})${archive ? " et archivée pour un matching futur" : ""}` }] } : x)),
      contacts: addHistory(d.contacts, r.contactId, `Demande ${r.id} refusée${archive ? " et archivée" : ""}`),
    }));
    log("Modification", `Demande ${r.id} refusée${archive ? " et archivée" : ""}`);
    toast(`Demande de ${nameOf(r)} refusée${archive ? " et archivée pour un matching futur" : ""}`, { action: { label: "Annuler", onClick: () => restore(r) } });
    setRefusing(null);
  };
  const modals = (
    <>
      {askFollowup && (
        <Modal
          title="Planifier une relance ?"
          onClose={() => setAskFollowup(null)}
          actions={
            <>
              <Button variant="secondary" onClick={() => setAskFollowup(null)}>Plus tard</Button>
              <Button icon="calendar" onClick={() => { setFollowup({ contactId: askFollowup.contactId, requestId: askFollowup.id, propertyRef: askFollowup.propertyRef }); setAskFollowup(null); }}>
                Planifier une relance
              </Button>
            </>
          }
        >
          <p>
            La demande de <strong>{nameOf(askFollowup)}</strong> est traitée. Souhaitez-vous planifier une relance avec ce contact ?
          </p>
        </Modal>
      )}
      {followup && <PlanFollowupModal {...followup} onClose={() => setFollowup(null)} />}
      {refusing && <RefuseModal req={refusing} onClose={() => setRefusing(null)} onConfirm={(reason, archive) => refuse(refusing, reason, archive)} />}
    </>
  );
  return { treat, startRefuse: setRefusing, planFollowup: (r: Req) => setFollowup({ contactId: r.contactId, requestId: r.id, propertyRef: r.propertyRef }), modals };
}

export function eventLabel(ev: CalendarEvent, contacts: Contact[], properties: Property[]) {
  const c = contacts.find((x) => x.id === ev.contactId);
  const p = properties.find((x) => x.ref === ev.propertyRef);
  return `${ev.time} ${ev.kind} – ${contactName(c)}${p ? ` – ${p.locality}` : ""}`;
}

export function EventModal({ ev, onClose }: { ev: CalendarEvent; onClose: () => void }) {
  const { db, update, toast, log } = useStore();
  const c = db.contacts.find((x) => x.id === ev.contactId);
  const p = db.properties.find((x) => x.ref === ev.propertyRef);
  const [confirmDelete, setConfirmDelete] = useState(false);
  return (
    <Modal
      title={`${ev.kind} – ${contactName(c)}`}
      onClose={onClose}
      actions={
        confirmDelete ? (
          <>
            <Button variant="secondary" onClick={() => setConfirmDelete(false)}>Ne pas supprimer</Button>
            <Button variant="danger" icon="trash" onClick={() => { update((d) => ({ ...d, events: d.events.filter((x) => x.id !== ev.id) })); log("Modification", `${ev.kind} du ${fmtDate(ev.date)} supprimée`); toast(`${ev.kind} supprimée du calendrier.`); onClose(); }}>
              Confirmer la suppression
            </Button>
          </>
        ) : (
          <>
            <Button variant="secondary" icon="trash" onClick={() => setConfirmDelete(true)}>Supprimer</Button>
            {!ev.done && (
              <Button icon="check" onClick={() => { update((d) => ({ ...d, events: d.events.map((x) => (x.id === ev.id ? { ...x, done: true } : x)), contacts: addHistory(d.contacts, ev.contactId, `${ev.kind} du ${fmtDate(ev.date)} effectuée`) })); toast(`${ev.kind} marquée comme effectuée.`); onClose(); }}>
                Marquer comme effectuée
              </Button>
            )}
          </>
        )
      }
    >
      {confirmDelete && <Alert tone="wait">Voulez-vous vraiment supprimer cet élément du calendrier ?</Alert>}
      <dl className="detail-list">
        <div><dt>Date</dt><dd>{dayName(ev.date)} {fmtDate(ev.date)} à {ev.time}</dd></div>
        <div><dt>Type</dt><dd>{ev.kind}</dd></div>
        <div><dt>Contact</dt><dd>{c ? <Link to={`/admin/contacts/${c.id}`} onClick={onClose}>{contactName(c)} – {c.company}</Link> : "—"}</dd></div>
        <div><dt>Téléphone</dt><dd>{c?.phone ? <a href={`tel:${c.phone}`}>{c.phone}</a> : "—"}</dd></div>
        <div><dt>Bien</dt><dd>{p ? <Link to={`/admin/biens/${p.ref}/modifier`} onClick={onClose}>{fullTitle(p)} ({p.ref})</Link> : "—"}</dd></div>
        <div><dt>Note</dt><dd>{ev.note}</dd></div>
        <div><dt>Statut</dt><dd>{ev.done ? "Effectuée" : "À venir"}</dd></div>
      </dl>
    </Modal>
  );
}

export type CalView = "jour" | "semaine" | "mois";
const CAL_VIEWS: [CalView, string][] = [
  ["jour", "Jour"],
  ["semaine", "Semaine"],
  ["mois", "Mois"],
];

/** Lit la vue (jour, semaine, mois) et la date d'ancrage dans l'URL. */
const CAL_KEY = "lgroup-cal-view";
function savedCalView(): CalView | null {
  try {
    const v = window.localStorage.getItem(CAL_KEY);
    return v === "jour" || v === "semaine" || v === "mois" ? v : null;
  } catch {
    return null;
  }
}
function saveCalView(v: CalView) {
  try {
    window.localStorage.setItem(CAL_KEY, v);
  } catch {
    /* stockage indisponible : la vue reste celle de l'URL */
  }
}

export function calendarFromQuery(q: { get(name: string): string | null }): { view: CalView; anchor: Date } {
  const v = q.get("vue");
  const view: CalView = v === "jour" || v === "semaine" || v === "mois" ? v : savedCalView() ?? "semaine";
  const d = q.get("date");
  return { view, anchor: d ? toDate(d) : new Date() };
}

function calendarDays(view: CalView, anchor: Date): Date[] {
  if (view === "jour") return [anchor];
  if (view === "semaine") {
    const s = startOfWeek(anchor);
    return Array.from({ length: 7 }, (_, i) => addDays(s, i));
  }
  const s = startOfWeek(new Date(anchor.getFullYear(), anchor.getMonth(), 1));
  return Array.from({ length: 42 }, (_, i) => addDays(s, i));
}

function shiftCalendar(view: CalView, anchor: Date, dir: number): Date {
  if (view === "jour") return addDays(anchor, dir);
  if (view === "semaine") return addDays(anchor, 7 * dir);
  return new Date(anchor.getFullYear(), anchor.getMonth() + dir, 1);
}

function calendarTitle(view: CalView, anchor: Date, days: Date[]): string {
  if (view === "jour") return `${dayName(anchor)} ${fmtDate(anchor)}`;
  if (view === "semaine") return `Semaine du ${fmtDate(days[0])} au ${fmtDate(days[6])}`;
  const m = anchor.toLocaleDateString("fr-CH", { month: "long", year: "numeric" });
  return m.charAt(0).toUpperCase() + m.slice(1);
}

const TG_START = 7;
const TG_END = 19;
const TG_HOUR = 56;
const TG_EVENT_MIN = 30;

function eventsOn(all: CalendarEvent[], key: string): CalendarEvent[] {
  return all.filter((e) => e.date === key && e.kind === "Relance").sort((a, b) => a.time.localeCompare(b.time));
}

/** Position verticale (px) et colonne d'un événement dans la grille horaire. Les événements qui se chevauchent se partagent la colonne. */
function placeEvent(ev: CalendarEvent, sameDay: CalendarEvent[]): { top: number; left: number; width: number } {
  const toMin = (t: string) => {
    const [h, m] = t.split(":").map(Number);
    return h * 60 + (m || 0);
  };
  const min = Math.min(Math.max(toMin(ev.time) - TG_START * 60, 0), (TG_END - TG_START) * 60 - TG_EVENT_MIN);
  const top = (min / 60) * TG_HOUR;
  const group = sameDay.filter((o) => Math.abs(toMin(o.time) - toMin(ev.time)) < TG_EVENT_MIN);
  const idx = group.findIndex((o) => o.id === ev.id);
  const n = Math.max(group.length, 1);
  return { top, left: (idx / n) * 100, width: 100 / n };
}

/** Calendrier des relances et visites, en vue jour, semaine ou mois. */
export function CalendarPanel({ basePath, view, anchor }: { basePath: string; view: CalView; anchor: Date }) {
  const { db } = useStore();
  const [open, setOpen] = useState<CalendarEvent | null>(null);
  const days = calendarDays(view, anchor);
  const today = isoDay(new Date());
  const go = (v: CalView, d: Date) => {
    saveCalView(v);
    navigate(`${basePath}?vue=${v}&date=${isoDay(d)}`, true);
  };
  return (
    <section className="panel calendar-panel" aria-labelledby="cal-title">
      <div className="panel-head">
        <h2 id="cal-title">{calendarTitle(view, anchor, days)}</h2>
        <div className="button-row calendar-nav">
          <Button variant="secondary" icon="chevronLeft" onClick={() => go(view, shiftCalendar(view, anchor, -1))}>Précédent</Button>
          <Button variant="secondary" onClick={() => go(view, new Date())}>Aujourd&apos;hui</Button>
          <Button variant="secondary" iconRight="chevronRight" onClick={() => go(view, shiftCalendar(view, anchor, 1))}>Suivant</Button>
        </div>
      </div>
      <div className="button-row calendar-views" role="group" aria-label="Affichage du calendrier">
        {CAL_VIEWS.map(([v, label]) => (
          <Button key={v} variant={v === view ? "primary" : "secondary"} aria-pressed={v === view} onClick={() => go(v, anchor)}>
            {label}
          </Button>
        ))}
      </div>
      {view === "mois" && (
        <div className="week week-head" aria-hidden="true">
          {SHORT_DAYS.map((d) => (
            <p key={d}>{d}</p>
          ))}
        </div>
      )}
      {view === "mois" ? (
        <ol className="week week-mois">
          {days.map((d) => {
            const key = isoDay(d);
            const events = eventsOn(db.events, key);
            const outside = d.getMonth() !== anchor.getMonth();
            return (
              <li key={key} className={`week-day ${key === today ? "week-today" : ""} ${outside ? "week-outside" : ""}`}>
                <p className="week-date">
                  {d.getDate()}
                  {key === today && <span className="today-tag">Aujourd&apos;hui</span>}
                </p>
                {events.length > 0 && (
                  <ul>
                    {events.map((ev) => (
                      <li key={ev.id}>
                        <button type="button" className={`pill pill-${ev.kind === "Visite" ? "visit" : "follow"} ${ev.done ? "pill-done" : ""}`} onClick={() => setOpen(ev)}>
                          <Icon name={ev.kind === "Visite" ? "eye" : "bell"} size={16} />
                          <span>{eventLabel(ev, db.contacts, db.properties)}{ev.done ? " (effectuée)" : ""}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ol>
      ) : (
        <div className="tgrid" style={{ ["--cols" as string]: days.length }}>
          <div className="tgrid-row tgrid-head">
            <span className="tgrid-corner" />
            {days.map((d, i) => {
              const key = isoDay(d);
              const label = view === "jour" ? `${dayName(d)} ${fmtDate(d)}` : `${SHORT_DAYS[i]} ${fmtDate(d).slice(0, 5)}`;
              return (
                <span key={key} className={`tgrid-day-head ${key === today ? "week-today" : ""}`}>
                  {label}
                  {key === today && <span className="today-tag">Aujourd&apos;hui</span>}
                </span>
              );
            })}
          </div>
          <div className="tgrid-row tgrid-body" style={{ height: (TG_END - TG_START) * TG_HOUR }}>
            <div className="tgrid-hours">
              {Array.from({ length: TG_END - TG_START }, (_, h) => (
                <span key={h} className="tgrid-hour" style={{ top: h * TG_HOUR }}>
                  {String(TG_START + h).padStart(2, "0")}:00
                </span>
              ))}
            </div>
            {days.map((d) => {
              const key = isoDay(d);
              const events = eventsOn(db.events, key);
              return (
                <div key={key} className={`tgrid-col ${key === today ? "week-today" : ""}`}>
                  {events.map((ev) => {
                    const { top, left, width } = placeEvent(ev, events);
                    return (
                      <button
                        key={ev.id}
                        type="button"
                        className={`pill tgrid-ev pill-${ev.kind === "Visite" ? "visit" : "follow"} ${ev.done ? "pill-done" : ""}`}
                        style={{ top, left: `${left}%`, width: `${width}%` }}
                        onClick={() => setOpen(ev)}
                        title={`${ev.time} · ${eventLabel(ev, db.contacts, db.properties)}`}
                      >
                        <span><strong>{ev.time}</strong> {contactName(db.contacts.find((x) => x.id === ev.contactId))}{ev.done ? " (effectuée)" : ""}</span>
                      </button>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      )}
      {open && <EventModal ev={db.events.find((e) => e.id === open.id) ?? open} onClose={() => setOpen(null)} />}
    </section>
  );
}

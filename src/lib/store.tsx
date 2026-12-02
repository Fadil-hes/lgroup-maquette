import { createContext, ReactNode, useCallback, useContext, useEffect, useRef, useState } from "react";
import { Admin, buildSeed, Contact, DB, LogEntry } from "./data";

/** Données enregistrées avant les rôles multiples : `role` devient `roles`. */
function migrateDb(d: DB): DB {
  return {
    ...d,
    contacts: d.contacts.map((c) => (Array.isArray((c as Partial<Contact>).roles) ? c : { ...c, roles: [(c as unknown as { role: Contact["roles"][number] }).role] })),
  };
}

type Session = { clientId: string | null; adminId: string | null; pendingAdminId: string | null; pendingClientId: string | null };
export type Toast = { id: number; message: string; tone: "success" | "error" | "info"; action?: { label: string; onClick: () => void } };
export type CookieConsent = { stats: boolean; thirdParty: boolean } | null;

const DB_KEY = "lgroup-demo-db-v7";
const SESSION_KEY = "lgroup-demo-session-v2";
const COOKIE_KEY = "lgroup-cookies-v1";

function load<T>(key: string, fallback: () => T, storage: Storage = localStorage): T {
  try {
    const raw = storage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback();
  } catch {
    return fallback();
  }
}

type Store = {
  db: DB;
  update: (fn: (db: DB) => DB) => void;
  session: Session;
  setSession: (s: Partial<Session>) => void;
  currentAdmin: Admin | undefined;
  toasts: Toast[];
  toast: (message: string, opts?: { tone?: Toast["tone"]; action?: Toast["action"] }) => void;
  dismiss: (id: number) => void;
  log: (action: LogEntry["action"], detail: string) => void;
  cookie: CookieConsent;
  cookieChosen: boolean;
  saveCookie: (c: { stats: boolean; thirdParty: boolean }) => void;
  cookieModal: boolean;
  setCookieModal: (open: boolean) => void;
  reset: () => void;
};

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [db, setDb] = useState<DB>(() => migrateDb(load(DB_KEY, buildSeed)));
  const [session, setSessionState] = useState<Session>(() => load(SESSION_KEY, () => ({ clientId: null, adminId: null, pendingAdminId: null, pendingClientId: null }), sessionStorage));
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [cookie, setCookie] = useState<CookieConsent>(() => load<CookieConsent>(COOKIE_KEY, () => null));
  const [cookieModal, setCookieModal] = useState(false);
  const nextId = useRef(1);
  const sessionRef = useRef(session);
  sessionRef.current = session;

  useEffect(() => {
    try {
      localStorage.setItem(DB_KEY, JSON.stringify(db));
    } catch {
      /* quota dépassé (photos importées) : la démo continue en mémoire */
    }
  }, [db]);
  useEffect(() => {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
  }, [session]);

  const update = useCallback((fn: (db: DB) => DB) => setDb((d) => fn(d)), []);
  const setSession = useCallback((s: Partial<Session>) => setSessionState((prev) => ({ ...prev, ...s })), []);
  const dismiss = useCallback((id: number) => setToasts((t) => t.filter((x) => x.id !== id)), []);
  const toast = useCallback<Store["toast"]>(
    (message, opts) => {
      const id = nextId.current++;
      setToasts((t) => [...t.slice(-2), { id, message, tone: opts?.tone ?? "success", action: opts?.action }]);
      // visible au moins 5 s (7 s si une action « Annuler » est proposée)
      window.setTimeout(() => dismiss(id), opts?.action ? 8000 : 6000);
    },
    [dismiss],
  );
  const log = useCallback<Store["log"]>((action, detail) => {
    setDb((d) => {
      const admin = d.admins.find((a) => a.id === sessionRef.current.adminId) ?? d.admins.find((a) => a.id === sessionRef.current.pendingAdminId);
      return { ...d, logs: [{ at: new Date().toISOString(), user: admin?.name ?? "Système", action, detail }, ...d.logs] };
    });
  }, []);
  const saveCookie = useCallback((c: { stats: boolean; thirdParty: boolean }) => {
    localStorage.setItem(COOKIE_KEY, JSON.stringify(c));
    setCookie(c);
    setCookieModal(false);
  }, []);
  const reset = useCallback(() => {
    localStorage.removeItem(DB_KEY);
    setDb(buildSeed());
  }, []);

  const currentAdmin = db.admins.find((a) => a.id === session.adminId);
  return (
    <Ctx.Provider
      value={{ db, update, session, setSession, currentAdmin, toasts, toast, dismiss, log, cookie, cookieChosen: cookie !== null, saveCookie, cookieModal, setCookieModal, reset }}
    >
      {children}
    </Ctx.Provider>
  );
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error("StoreProvider manquant");
  return s;
}

import {
  AnchorHTMLAttributes,
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  KeyboardEvent as ReactKeyboardEvent,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { useStore } from "./lib/store";
import { useI18n } from "./lib/i18n";

const ICONS: Record<string, ReactNode> = {
  moon: <><path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5Z" /></>,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" /></>,
  search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
  arrow: <><path d="M5 12h14" /><path d="m13 6 6 6-6 6" /></>,
  back: <><path d="M19 12H5" /><path d="m11 6-6 6 6 6" /></>,
  pin: <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></>,
  area: <><path d="M4 9V4h5M20 15v5h-5M4 4l6 6M20 20l-6-6" /></>,
  building: <><path d="M4 21V5l8-3v19M12 8h8v13M2 21h20" /><path d="M7 8h2M7 12h2M7 16h2M15 12h2M15 16h2" /></>,
  user: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
  users: <><circle cx="9" cy="8" r="3.5" /><path d="M2 20a7 7 0 0 1 14 0" /><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 13.5a7 7 0 0 1 4 6.5" /></>,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  check: <path d="m5 12.5 4.5 4.5L19 7" />,
  checkCircle: <><circle cx="12" cy="12" r="9" /><path d="m8 12.5 3 3 5-6" /></>,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  xCircle: <><circle cx="12" cy="12" r="9" /><path d="m9 9 6 6m0-6-6 6" /></>,
  alert: <><circle cx="12" cy="12" r="9" /><path d="M12 7.5v5.5M12 16.5v.01" /></>,
  warning: <><path d="M12 3 2 20h20Z" /><path d="M12 10v4M12 17v.01" /></>,
  info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v6M12 7.5v.01" /></>,
  download: <><path d="M12 3v12m-5-5 5 5 5-5" /><path d="M4 20h16" /></>,
  upload: <><path d="M12 16V4m-5 5 5-5 5 5" /><path d="M4 20h16" /></>,
  chevronRight: <path d="m9 6 6 6-6 6" />,
  chevronLeft: <path d="m15 6-6 6 6 6" />,
  chevronDown: <path d="m6 9 6 6 6-6" />,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M8 3v4M16 3v4M3 10h18" /></>,
  home: <><path d="m3 11 9-8 9 8" /><path d="M5 10v11h14V10" /></>,
  file: <><path d="M6 2h8l5 5v15H6Z" /><path d="M14 2v5h5M9 13h7M9 17h7" /></>,
  mail: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m4 7 8 6 8-6" /></>,
  inbox: <><path d="M3 13h5l2 3h4l2-3h5" /><path d="M5 5h14l2 8v6H3v-6Z" /></>,
  phone: <path d="M5 3h4l2 5-2.5 1.5a12 12 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A17 17 0 0 1 3 5a2 2 0 0 1 2-2Z" />,
  plus: <path d="M12 5v14M5 12h14" />,
  logout: <><path d="M10 4H5v16h5" /><path d="m15 8 4 4-4 4M19 12H9" /></>,
  eye: <><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></>,
  eyeOff: <><path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6 0 10 7 10 7a17 17 0 0 1-3 3.6M6.6 6.6C3.8 8.4 2 12 2 12s4 7 10 7a9.6 9.6 0 0 0 4.4-1" /></>,
  edit: <><path d="M4 20h4L19 9l-4-4L4 16Z" /><path d="m13.5 6.5 4 4" /></>,
  copy: <><rect x="8" y="8" width="13" height="13" rx="2" /><path d="M16 8V4H3v13h5" /></>,
  archive: <><rect x="3" y="4" width="18" height="5" rx="1" /><path d="M5 9v11h14V9M10 13h4" /></>,
  trash: <><path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14" /></>,
  arrowUp: <path d="M12 19V5m-6 6 6-6 6 6" />,
  arrowDown: <path d="M12 5v14m-6-6 6 6 6-6" />,
  filter: <path d="M3 5h18l-7 8v6l-4 2v-8Z" />,
  chart: <><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></>,
  key: <><circle cx="8" cy="15" r="4" /><path d="m11 12 9-9M17 6l3 3" /></>,
  list: <><path d="M9 6h12M9 12h12M9 18h12" /><path d="M4 6h.01M4 12h.01M4 18h.01" /></>,
  settings: <><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" /></>,
  news: <><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M7 8h10M7 12h10M7 16h6" /></>,
  bell: <><path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10 21h4" /></>,
  layout: <><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M3 9h18M9 21V9" /></>,
  image: <><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="9" cy="10" r="2" /><path d="m21 16-5-5-9 9" /></>,
  map: <><path d="m9 4-6 2v14l6-2 6 2 6-2V4l-6 2Z" /><path d="M9 4v14M15 6v14" /></>,
  shield: <path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6Z" />,
  lock: <><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></>,
  send: <path d="m3 11 18-8-8 18-2-8Z" />,
  truck: <><path d="M2 6h12v10H2zM14 10h4l3 3v3h-7" /><circle cx="6" cy="18" r="2" /><circle cx="17" cy="18" r="2" /></>,
  height: <path d="M12 3v18M8 7l4-4 4 4M8 17l4 4 4-4" />,
  car: <><path d="M5 16V11l2-5h10l2 5v5Z" /><circle cx="8" cy="16" r="1.5" /><circle cx="16" cy="16" r="1.5" /><path d="M5 11h14" /></>,
};
export type IconName = keyof typeof ICONS;


/* Thème : le site public reste toujours clair ; le back-office est toujours sombre. Pas de bouton de changement. */
export function applyAreaTheme(admin: boolean) {
  document.documentElement.dataset.theme = admin ? "dark" : "light";
}

export function Icon({ name, size = 20, className }: { name: IconName; size?: number; className?: string }) {
  return (
    <svg className={className} aria-hidden="true" focusable="false" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      {ICONS[name]}
    </svg>
  );
}

export function Logo({ inverse = false, tagline = true }: { inverse?: boolean; tagline?: boolean }) {
  const { t } = useI18n();
  return (
    <span className={`logo ${inverse ? "logo-inverse" : ""}`} role="img" aria-label={t("ui.logo")}>
      <span className="logo-word" aria-hidden="true">
        L<span className="logo-dash" />GROUP
      </span>
      {tagline && <span className="logo-tagline" aria-hidden="true">{t("ui.logo_tag")}</span>}
    </span>
  );
}

export function Link({ to, children, className, ...rest }: { to: string; children: ReactNode; className?: string } & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href">) {
  return (
    <a href={`#${to}`} className={className} {...rest}>
      {children}
    </a>
  );
}

type Variant = "primary" | "secondary" | "ghost" | "danger" | "inverse";
export function Button({ variant = "primary", icon, iconRight, children, className = "", type = "button", ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; icon?: IconName; iconRight?: IconName }) {
  return (
    <button type={type} className={`btn btn-${variant} ${className}`} {...rest}>
      {icon && <Icon name={icon} />}
      {children}
      {iconRight && <Icon name={iconRight} />}
    </button>
  );
}
export function ButtonLink({ to, variant = "primary", icon, iconRight, children, className = "", ...rest }: { to: string; variant?: Variant; icon?: IconName; iconRight?: IconName; children: ReactNode; className?: string } & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href">) {
  return (
    <a href={`#${to}`} className={`btn btn-${variant} ${className}`} {...rest}>
      {icon && <Icon name={icon} />}
      {children}
      {iconRight && <Icon name={iconRight} />}
    </a>
  );
}

const STATUS: Record<string, { icon: IconName; tone: string }> = {
  "En cours": { icon: "clock", tone: "wait" },
  Traitée: { icon: "checkCircle", tone: "ok" },
  Refusée: { icon: "xCircle", tone: "err" },
  Archivée: { icon: "archive", tone: "neutral" },
  Publiée: { icon: "checkCircle", tone: "ok" },
  Brouillon: { icon: "edit", tone: "neutral" },
  Dépubliée: { icon: "eyeOff", tone: "wait" },
  Disponible: { icon: "checkCircle", tone: "ok" },
  Inactif: { icon: "warning", tone: "wait" },
  Effectuée: { icon: "checkCircle", tone: "ok" },
  "À venir": { icon: "clock", tone: "wait" },
};
export function Badge({ status, label }: { status: string; label?: string }) {
  const s = STATUS[status] ?? { icon: "calendar" as IconName, tone: "wait" };
  return (
    <span className={`badge badge-${s.tone}`}>
      <Icon name={s.icon} size={17} />
      {label ?? status}
    </span>
  );
}

function useDescribed(name: string, hint?: string, error?: string) {
  const uid = useId();
  const id = `${uid}-${name}`;
  const describedBy = [hint ? `${id}-hint` : "", error ? `${id}-err` : ""].filter(Boolean).join(" ") || undefined;
  return { id, describedBy };
}
type FieldBase = { label: ReactNode; name: string; required?: boolean; error?: string; hint?: string; className?: string };
function FieldShell({ id, label, required, hint, error, className, children }: { id: string; label: ReactNode; required?: boolean; hint?: string; error?: string; className?: string; children: ReactNode }) {
  const { t } = useI18n();
  return (
    <div className={`field ${error ? "field-invalid" : ""} ${className ?? ""}`}>
      <label htmlFor={id}>
        {label}
        {required && <span className="req-star"> {t("ui.required")}</span>}
      </label>
      {hint && (
        <p className="hint" id={`${id}-hint`}>
          {hint}
        </p>
      )}
      {children}
      {error && (
        <p className="field-error" id={`${id}-err`}>
          <Icon name="alert" size={18} />
          {error}
        </p>
      )}
    </div>
  );
}
export function TextField({ label, name, required, error, hint, className, ...input }: FieldBase & InputHTMLAttributes<HTMLInputElement>) {
  const { t } = useI18n();
  const { id, describedBy } = useDescribed(name, hint, error);
  const password = input.type === "password";
  const [visible, setVisible] = useState(false);
  const allDescriptions = [describedBy, input["aria-describedby"]].filter(Boolean).join(" ") || undefined;
  return (
    <FieldShell id={id} label={label} required={required} hint={hint} error={error} className={className}>
      <div className={password ? "password-field" : undefined}>
        <input
          {...input}
          id={id}
          name={name}
          aria-invalid={error ? true : input["aria-invalid"]}
          aria-required={required || undefined}
          aria-describedby={allDescriptions}
          type={password && visible ? "text" : input.type}
        />
        {password && (
          <Button
            variant="ghost"
            className="password-toggle"
            icon={visible ? "eyeOff" : "eye"}
            aria-label={visible ? t("ui.pw_hide") : t("ui.pw_show")}
            aria-pressed={visible}
            onClick={() => setVisible((v) => !v)}
          />
        )}
      </div>
    </FieldShell>
  );
}
export function TextAreaField({ label, name, required, error, hint, className, ...input }: FieldBase & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const { id, describedBy } = useDescribed(name, hint, error);
  return (
    <FieldShell id={id} label={label} required={required} hint={hint} error={error} className={className}>
      <textarea id={id} name={name} rows={4} aria-invalid={error ? true : undefined} aria-required={required || undefined} aria-describedby={describedBy} {...input} />
    </FieldShell>
  );
}
export function SelectField({ label, name, required, error, hint, className, options, ...input }: FieldBase & SelectHTMLAttributes<HTMLSelectElement> & { options: (string | { value: string; label: string })[] }) {
  const { id, describedBy } = useDescribed(name, hint, error);
  return (
    <FieldShell id={id} label={label} required={required} hint={hint} error={error} className={className}>
      <select id={id} name={name} aria-invalid={error ? true : undefined} aria-required={required || undefined} aria-describedby={describedBy} {...input}>
        {options.map((o) => {
          const opt = typeof o === "string" ? { value: o, label: o } : o;
          return (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          );
        })}
      </select>
    </FieldShell>
  );
}
export function CheckboxField({ label, checked, onChange, error, name, required }: { label: ReactNode; checked: boolean; onChange: (v: boolean) => void; error?: string; name: string; required?: boolean }) {
  const { id, describedBy } = useDescribed(name, undefined, error);
  return (
    <div className={`check-field ${error ? "field-invalid" : ""}`}>
      <div className="check-row">
        <input id={id} type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} aria-invalid={error ? true : undefined} aria-required={required || undefined} aria-describedby={describedBy} />
        <label htmlFor={id}>{label}</label>
      </div>
      {error && (
        <p className="field-error" id={`${id}-err`}>
          <Icon name="alert" size={18} />
          {error}
        </p>
      )}
    </div>
  );
}
export function Switch({ label, description, checked, onChange, disabled }: { label: string; description?: ReactNode; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  const id = useId();
  return (
    <div className="switch-row">
      <span className="switch-text">
        <span id={`${id}-l`} className="switch-label">{label}</span>
        {description && <span id={`${id}-d`} className="muted">{description}</span>}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={`${id}-l`}
        aria-describedby={description ? `${id}-d` : undefined}
        disabled={disabled}
        className={`switch ${checked ? "switch-on" : ""}`}
        onClick={() => onChange(!checked)}
      >
        <span className="switch-thumb" />
        <span className="switch-state">{checked ? "Activé" : "Désactivé"}</span>
      </button>
    </div>
  );
}

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
export function Modal({ title, onClose, children, actions, wide = false, tone }: { title: string; onClose: () => void; children: ReactNode; actions?: ReactNode; wide?: boolean; tone?: "danger" }) {
  const ref = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const titleId = useId();
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const node = ref.current!;
    const items = () => Array.from(node.querySelectorAll<HTMLElement>(FOCUSABLE));
    const firstField = node.querySelector<HTMLElement>(".modal-body input, .modal-body select, .modal-body textarea");
    (firstField ?? items()[0])?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        closeRef.current();
      }
      if (e.key === "Tab") {
        const f = items();
        if (!f.length) return;
        if (e.shiftKey && document.activeElement === f[0]) {
          e.preventDefault();
          f[f.length - 1].focus();
        } else if (!e.shiftKey && document.activeElement === f[f.length - 1]) {
          e.preventDefault();
          f[0].focus();
        }
      }
    };
    document.addEventListener("keydown", onKey, true);
    document.body.classList.add("no-scroll");
    return () => {
      document.removeEventListener("keydown", onKey, true);
      document.body.classList.remove("no-scroll");
      if (previous && document.contains(previous)) previous.focus();
    };
  }, []);
  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} className={`modal ${wide ? "modal-wide" : ""} ${tone === "danger" ? "modal-danger" : ""}`} role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <div className="modal-head">
          <h2 id={titleId}>{title}</h2>
          <Button variant="ghost" icon="close" onClick={onClose} className="modal-close">
            Fermer
          </Button>
        </div>
        <div className="modal-body">{children}</div>
        {actions && <div className="modal-actions">{actions}</div>}
      </div>
    </div>
  );
}

export function Tabs({ label, tabs, active, onChange, idPrefix = "tab" }: { label: string; tabs: { id: string; label: string; count?: number }[]; active: string; onChange: (id: string) => void; idPrefix?: string }) {
  const onKey = (e: ReactKeyboardEvent, index: number) => {
    let next = -1;
    if (e.key === "ArrowRight") next = (index + 1) % tabs.length;
    if (e.key === "ArrowLeft") next = (index - 1 + tabs.length) % tabs.length;
    if (e.key === "Home") next = 0;
    if (e.key === "End") next = tabs.length - 1;
    if (next >= 0) {
      e.preventDefault();
      onChange(tabs[next].id);
      document.getElementById(`${idPrefix}-${tabs[next].id}`)?.focus();
    }
  };
  return (
    <div className="tabs" role="tablist" aria-label={label}>
      {tabs.map((t, i) => (
        <button
          key={t.id}
          id={`${idPrefix}-${t.id}`}
          role="tab"
          type="button"
          aria-selected={active === t.id}
          aria-controls={`${idPrefix}-panel-${t.id}`}
          tabIndex={active === t.id ? 0 : -1}
          className={`tab ${active === t.id ? "tab-active" : ""}`}
          onClick={() => onChange(t.id)}
          onKeyDown={(e) => onKey(e, i)}
        >
          {t.label}
          {t.count !== undefined && <span className="tab-count">{t.count}</span>}
        </button>
      ))}
    </div>
  );
}
export function TabPanel({ id, idPrefix = "tab", children }: { id: string; idPrefix?: string; children: ReactNode }) {
  return (
    <div role="tabpanel" id={`${idPrefix}-panel-${id}`} aria-labelledby={`${idPrefix}-${id}`} tabIndex={0} className="tab-panel">
      {children}
    </div>
  );
}

export function EmptyState({ title, text, children, icon = "search" }: { title: string; text?: string; children?: ReactNode; icon?: IconName }) {
  return (
    <div className="empty-state" role="status">
      <Icon name={icon} size={36} />
      <p className="empty-title">{title}</p>
      {text && <p>{text}</p>}
      {children}
    </div>
  );
}
export function ErrorState({ title, text, onRetry }: { title: string; text: string; onRetry?: () => void }) {
  return (
    <div className="error-state" role="alert">
      <Icon name="alert" size={32} />
      <p className="empty-title">{title}</p>
      <p>{text}</p>
      {onRetry && (
        <Button variant="secondary" onClick={onRetry}>
          Réessayer
        </Button>
      )}
    </div>
  );
}
export function Skeleton({ rows = 4, variant = "card" }: { rows?: number; variant?: "card" | "row" }) {
  return (
    <div className="skeleton-list" aria-busy="true" aria-live="polite">
      <span className="sr-only">Chargement en cours…</span>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className={`skeleton skeleton-${variant}`} aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
      ))}
    </div>
  );
}
export function useLoading(ms = 450) {
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const t = window.setTimeout(() => setLoading(false), ms);
    return () => window.clearTimeout(t);
  }, [ms]);
  return loading;
}
export function usePageTitle(title: string) {
  useEffect(() => {
    document.title = `${title} | L-GROUP`;
  }, [title]);
}

export function Alert({ tone, children, title }: { tone: "info" | "ok" | "wait" | "err"; children: ReactNode; title?: string }) {
  const icon: IconName = tone === "ok" ? "checkCircle" : tone === "err" ? "alert" : tone === "wait" ? "warning" : "info";
  return (
    <div className={`alert alert-${tone}`} role={tone === "err" ? "alert" : undefined}>
      <Icon name={icon} size={22} />
      <div>
        {title && <p className="alert-title">{title}</p>}
        <div>{children}</div>
      </div>
    </div>
  );
}

export function Toasts() {
  const { t: tr } = useI18n();
  const { toasts, dismiss } = useStore();
  return (
    <div className="toast-region" aria-live="polite" aria-relevant="additions" role="status">
      {toasts.map((t) => (
        <div key={t.id} className={`toast toast-${t.tone}`}>
          <Icon name={t.tone === "error" ? "alert" : t.tone === "info" ? "info" : "checkCircle"} size={22} />
          <p>{t.message}</p>
          {t.action && (
            <button
              type="button"
              className="toast-action"
              onClick={() => {
                t.action!.onClick();
                dismiss(t.id);
              }}
            >
              {t.action.label}
            </button>
          )}
          <button type="button" className="toast-close" onClick={() => dismiss(t.id)} aria-label={tr("ui.toast_close")}>
            <Icon name="close" size={20} />
          </button>
        </div>
      ))}
    </div>
  );
}

export function Breadcrumb({ items }: { items: { label: string; to?: string }[] }) {
  const { t } = useI18n();
  return (
    <nav aria-label={t("ui.breadcrumb")} className="breadcrumb">
      <ol>
        {items.map((it, i) => (
          <li key={i}>
            {it.to ? <Link to={it.to}>{it.label}</Link> : <span aria-current="page">{it.label}</span>}
            {i < items.length - 1 && <Icon name="chevronRight" size={16} />}
          </li>
        ))}
      </ol>
    </nav>
  );
}

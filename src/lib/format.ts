const DAYS = ["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];
export const SHORT_DAYS = ["Lun.", "Mar.", "Mer.", "Jeu.", "Ven.", "Sam.", "Dim."];

const pad = (n: number) => String(n).padStart(2, "0");

/** 2450 -> "2'450" (apostrophe suisse des milliers) */
export function num(n: number): string {
  const [int, dec] = String(Math.round(n * 100) / 100).split(".");
  return int.replace(/\B(?=(\d{3})+(?!\d))/g, "'") + (dec ? `.${dec}` : "");
}
export const chf = (n: number) => `${num(n)} CHF`;

export function toDate(value: string | Date): Date {
  if (value instanceof Date) return value;
  // "yyyy-mm-dd" doit être lu en heure locale
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [y, m, d] = value.split("-").map(Number);
    return new Date(y, m - 1, d);
  }
  return new Date(value);
}
export function fmtDate(value: string | Date): string {
  const d = toDate(value);
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`;
}
export function fmtTime(value: string | Date): string {
  const d = toDate(value);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
export function dayName(value: string | Date): string {
  return DAYS[toDate(value).getDay()];
}
const DAYS_EN = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const DAYS_DE = ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"];
/** "Mardi 12.10.2027 à 09:42" (ou « at » / « um » selon la langue) */
export function fmtLong(value: string | Date, locale: "fr" | "en" | "de" = "fr"): string {
  const d = toDate(value).getDay();
  if (locale === "en") return `${DAYS_EN[d]} ${fmtDate(value)} at ${fmtTime(value)}`;
  if (locale === "de") return `${DAYS_DE[d]}, ${fmtDate(value)} um ${fmtTime(value)}`;
  return `${dayName(value)} ${fmtDate(value)} à ${fmtTime(value)}`;
}
export function isoDay(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
export function startOfWeek(d: Date): Date {
  const x = new Date(d);
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  x.setHours(0, 0, 0, 0);
  return x;
}
export function addDays(d: Date, n: number): Date {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}
export function nextWorkingDay(d = new Date()): Date {
  let x = addDays(d, 1);
  while (x.getDay() === 0 || x.getDay() === 6) x = addDays(x, 1);
  return x;
}
export function initials(name: string): string {
  return name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}
export function slug(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function escapeHtml(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
/** Génère un vrai fichier Excel (tableau HTML lisible par Excel). */
/** CSV comme le site publié : séparateur «;», BOM UTF-8, fins de ligne CRLF. */
export function downloadCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  const cell = (v: unknown) => {
    const s = String(v);
    return /[";\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [headers, ...rows].map((r) => r.map(cell).join(";"));
  const blob = new Blob(["\ufeff" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${filename}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadExcel(filename: string, headers: string[], rows: (string | number)[][]) {
  const html = `<html><head><meta charset="utf-8"></head><body><table border="1"><tr>${headers
    .map((h) => `<th>${escapeHtml(h)}</th>`)
    .join("")}</tr>${rows
    .map((r) => `<tr>${r.map((c) => `<td>${escapeHtml(String(c))}</td>`).join("")}</tr>`)
    .join("")}</table></body></html>`;
  const blob = new Blob(["\ufeff" + html], { type: "application/vnd.ms-excel" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${filename}.xls`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

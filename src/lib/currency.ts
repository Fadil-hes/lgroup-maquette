import { useSyncExternalStore } from "react";

export type Currency = "CHF" | "EUR" | "GBP" | "USD";
export const CURRENCIES: Currency[] = ["CHF", "EUR", "GBP", "USD"];
/** Taux indicatifs : 1 CHF = x devise. */
export const RATES: Record<Currency, number> = { CHF: 1, EUR: 1.05, GBP: 0.89, USD: 1.13 };

const KEY = "lgroup-currency";
let current: Currency = (() => {
  try {
    const v = localStorage.getItem(KEY) as Currency | null;
    return v && CURRENCIES.includes(v) ? v : "CHF";
  } catch {
    return "CHF";
  }
})();
const listeners = new Set<() => void>();

export function setCurrency(c: Currency) {
  current = c;
  try {
    localStorage.setItem(KEY, c);
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => l());
}
/** Le choix de devise est retiré du site : les prix restent en CHF. */
export function useCurrency(): Currency {
  return "CHF";
}
export const fromChf = (chf: number, c: Currency) => chf * RATES[c];
export const toChf = (v: number, c: Currency) => v / RATES[c];
export const group = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, "'");
/** Convertit un libellé du type « 28 CHF/m²/an ». */
export function convertLabel(text: string, c: Currency): string {
  return text.replace(/([\d']+(?:\.\d+)?)\s*CHF/g, (_m, n: string) => `${group(fromChf(Number(n.replace(/'/g, "")), c))} ${c}`);
}

import { useSyncExternalStore } from "react";

// Pause partagée du diaporama d'accueil. Démarre en pause si l'utilisateur
// demande une réduction des animations dans son système.
const prefersReduced = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
let paused = prefersReduced;
const listeners = new Set<() => void>();

export function setSlideshowPaused(value: boolean) {
  if (paused === value) return;
  paused = value;
  listeners.forEach((listener) => listener());
}

export function useSlideshowPaused(): boolean {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => paused,
    () => prefersReduced,
  );
}

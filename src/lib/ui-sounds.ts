"use client";

import { useSyncExternalStore } from "react";

/** Preference key shared by the title-bar toggle and the app-wide sound gate. */
export const uiSoundsKey = "ui-sounds";

const listeners = new Set<() => void>();

function read(): boolean {
  try {
    return localStorage.getItem(uiSoundsKey) === "on";
  } catch {
    // Storage can be unavailable (privacy mode); treat that as the default: off.
    return false;
  }
}

// Module-level so every consumer sees one value, and so toggle/subscribe don't
// depend on a React provider. Defaults to off when nothing is stored.
let enabled = read();

function setEnabled(next: boolean): void {
  if (next === enabled) return;
  enabled = next;
  try {
    localStorage.setItem(uiSoundsKey, next ? "on" : "off");
  } catch {
    // The in-memory value still applies for this run.
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  // The storage event only fires in other windows; it keeps a second window
  // (if one is ever opened) in step without changing the local write path.
  const onStorage = (event: StorageEvent) => {
    if (event.key !== null && event.key !== uiSoundsKey) return;
    const next = read();
    if (next === enabled) return;
    enabled = next;
    listeners.forEach((current) => current());
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function getSnapshot(): boolean {
  return enabled;
}

/** Flips the persisted preference. UI sounds start off on first run. */
export function toggleUiSounds(): void {
  setEnabled(!enabled);
}

/**
 * `[enabled, toggle]` for UI feedback sounds (toasts, saves, deletes,
 * connections). The value is persisted under `ui-sounds`.
 */
export function useUiSounds(): [boolean, () => void] {
  const current = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  return [current, toggleUiSounds];
}

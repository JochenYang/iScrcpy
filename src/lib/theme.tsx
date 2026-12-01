"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { electronAPI } from "@/utils/electron";

type ThemeName = "light" | "dark";

interface ThemeContextValue {
  theme: ThemeName;
  resolvedTheme: ThemeName;
  setTheme: (theme: ThemeName) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: "dark",
  resolvedTheme: "dark",
  setTheme: () => {},
});

const STORAGE_KEY = "theme";

function readStoredTheme(fallback: ThemeName): ThemeName {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored === "light" || stored === "dark" ? stored : fallback;
  } catch {
    return fallback;
  }
}

/**
 * Minimal class-based theme provider (replaces next-themes, whose always-rendered
 * inline <script> trips React 19's "script inside a component" warning). The
 * first-paint class is applied by index.html before React mounts; this keeps it in
 * sync afterwards and persists the choice under the same "theme" key.
 */
export function ThemeProvider({
  defaultTheme = "dark",
  children,
}: {
  defaultTheme?: ThemeName;
  children: ReactNode;
}) {
  const [theme, setThemeState] = useState<ThemeName>(() => readStoredTheme(defaultTheme));

  useEffect(() => {
    // Both classes are explicit: index.html keys the <html> background on light|dark and
    // leaves an unclassed <html> transparent (window colour) for the pre-script frames.
    document.documentElement.classList.toggle("dark", theme === "dark");
    document.documentElement.classList.toggle("light", theme === "light");
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // Storage may be unavailable (private mode); the in-memory choice still applies.
    }
    // Mirror the choice into settings.json so the next launch can paint the window in
    // this colour before the renderer exists (no dark flash for light-theme users).
    electronAPI.setTheme?.(theme)?.catch?.(() => {
      // The main process refused or is unavailable (tests); the renderer still applies it.
    });
  }, [theme]);

  const setTheme = useCallback((next: ThemeName) => setThemeState(next), []);
  const value = useMemo(
    () => ({ theme, resolvedTheme: theme, setTheme }),
    [theme, setTheme],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}

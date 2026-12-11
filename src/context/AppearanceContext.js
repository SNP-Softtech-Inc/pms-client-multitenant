import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { ThemeProvider as MuiThemeProvider, createTheme } from "@mui/material/styles";

// Light / dark mode, as in the new client design (header moon/sun button).
// Saved on this device only. The same key is read by the small script in
// public/index.html so the page does not flash light before React starts.
export const APPEARANCE_STORAGE_KEY = "client-portal-appearance";
const THEMES = ["light", "dark", "system"];
const DEFAULT_THEME = "light";

function readSavedTheme() {
  try {
    const saved = JSON.parse(localStorage.getItem(APPEARANCE_STORAGE_KEY) || "{}");
    return THEMES.includes(saved.theme) ? saved.theme : DEFAULT_THEME;
  } catch {
    return DEFAULT_THEME;
  }
}

const darkQuery = () =>
  typeof window !== "undefined" && window.matchMedia
    ? window.matchMedia("(prefers-color-scheme: dark)")
    : null;

const AppearanceContext = createContext(null);

export function AppearanceProvider({ children }) {
  const [theme, setThemeState] = useState(readSavedTheme);
  const [systemDark, setSystemDark] = useState(() => !!darkQuery()?.matches);

  // Follow the device setting while "system" is chosen
  useEffect(() => {
    const mq = darkQuery();
    if (!mq || !mq.addEventListener) return undefined;
    const onChange = (e) => setSystemDark(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const resolvedTheme = theme === "system" ? (systemDark ? "dark" : "light") : theme;

  // Apply to <html> and save on this device
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", resolvedTheme === "dark");
    root.style.colorScheme = resolvedTheme;
    try {
      localStorage.setItem(APPEARANCE_STORAGE_KEY, JSON.stringify({ theme }));
    } catch {
      /* storage can be unavailable (private mode); the choice still applies for this visit */
    }
  }, [theme, resolvedTheme]);

  const setTheme = useCallback((next) => {
    if (THEMES.includes(next)) setThemeState(next);
  }, []);

  // MUI pieces (drawers, dialogs, menus) follow the same mode. In light mode
  // this is MUI's default theme, so nothing changes there.
  const muiTheme = useMemo(
    () =>
      resolvedTheme === "dark"
        ? createTheme({
            palette: {
              mode: "dark",
              background: { default: "hsl(224 24% 6%)", paper: "hsl(224 20% 9%)" },
            },
          })
        : createTheme(),
    [resolvedTheme]
  );

  const value = useMemo(() => ({ theme, resolvedTheme, setTheme }), [theme, resolvedTheme, setTheme]);

  return (
    <AppearanceContext.Provider value={value}>
      <MuiThemeProvider theme={muiTheme}>{children}</MuiThemeProvider>
    </AppearanceContext.Provider>
  );
}

/** Returns null outside <AppearanceProvider>, so callers can fall back safely. */
export function useAppearance() {
  return useContext(AppearanceContext);
}

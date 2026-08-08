import React, { createContext, useContext, useMemo, useState } from "react";

/** "Clipboard & Red Pen" palette -- a kraft-clipboard/paper aesthetic with
 * red/blue teacher's-ink accents, sourced directly from the approved
 * design mockup's CSS custom properties (see direction-a-full.html). */
export interface ThemeColors {
  // Screen + card surfaces.
  background: string; // mockup --page-bg: the screen background behind cards
  surface: string; // mockup --paper: card/sheet background. Also doubles as
  // the readable text/icon color for anything drawn on a solid
  // ink-colored background (buttons, active tab bubble, stamp badges) --
  // in both themes `paper` reads clearly against `accentText`/`danger`.
  chipBg: string; // mockup --chip-bg: a slightly warmer recessed card tone
  // used for stat/hero blocks (heroTally, cardBlock) to sit a notch above
  // the page background without being as bright as `surface`.
  board: string; // mockup --board: clipboard-board top stop (decorative chrome)
  boardDeep: string; // mockup --board-deep: clipboard-board bottom stop
  paperLine: string; // mockup --paper-line: faint ruled/graph-paper line color

  text: string;
  subtleText: string; // mockup --sub
  border: string;

  // Functional colors. This palette has no distinct "success green" --
  // positive/neutral emphasis reuses the ink-blue accent, red ink stays
  // reserved for errors/weak-band/destructive actions.
  danger: string; // mockup --ink-red
  success: string; // same value as accentText/ink-blue
  successTint: string;

  gold: string;
  goldTint: string;

  accentText: string; // mockup --ink-blue: the app's primary accent --
  // readable as text/icon color AND usable as a solid button / active-state
  // background (replaces the old violet gradient).
  inkBlueLight: string; // mockup --ink-blue-light: lighter secondary accent
  // for subtle glows/decorative fills where full ink-blue would be too heavy.

  // Floating bottom tab bar (frosted glass effect over the new paper/board
  // background instead of the old violet-tinted glass).
  tabBarOverlay: string;
  tabBarBorder: string;
}

const lightColors: ThemeColors = {
  background: "#efe9db",
  surface: "#faf6ec",
  chipBg: "#f0e8d4",
  board: "#cbb896",
  boardDeep: "#a68f68",
  paperLine: "rgba(38, 65, 94, 0.13)",

  text: "#2a2416",
  subtleText: "#7a6f56",
  border: "#cabf9e",

  danger: "#b3413a",
  success: "#26415e",
  successTint: "rgba(38, 65, 94, 0.1)",

  gold: "#b8862f",
  goldTint: "#f2e2bb",

  accentText: "#26415e",
  inkBlueLight: "#4a72a8",

  tabBarOverlay: "rgba(250, 246, 236, 0.72)",
  tabBarBorder: "rgba(203, 184, 150, 0.6)",
};

const darkColors: ThemeColors = {
  background: "#171310",
  surface: "#2a2419",
  chipBg: "#322a1a",
  board: "#221d14",
  boardDeep: "#171308",
  paperLine: "rgba(138, 180, 240, 0.16)",

  text: "#f0ead9",
  subtleText: "#a89a78",
  border: "#4a4128",

  danger: "#d9635a",
  success: "#8fb4e0",
  successTint: "rgba(143, 180, 224, 0.14)",

  gold: "#d9a94a",
  goldTint: "#3a3018",

  accentText: "#8fb4e0",
  inkBlueLight: "#6f9bd6",

  tabBarOverlay: "rgba(42, 36, 25, 0.72)",
  tabBarBorder: "rgba(74, 65, 40, 0.7)",
};

interface ThemeContextValue {
  isDark: boolean;
  colors: ThemeColors;
  toggleDarkMode: () => void;
  setDarkMode: (value: boolean) => void;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  // Note: resets to light mode on app restart until persistence
  // (e.g. AsyncStorage) is added.
  const [isDark, setIsDark] = useState(false);

  const value = useMemo<ThemeContextValue>(
    () => ({
      isDark,
      colors: isDark ? darkColors : lightColors,
      toggleDarkMode: () => setIsDark((prev) => !prev),
      setDarkMode: setIsDark,
    }),
    [isDark]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return ctx;
}

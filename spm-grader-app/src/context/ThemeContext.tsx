import React, { createContext, useContext, useMemo, useState } from "react";

/** "Soft Pastel" palette, in its "Forest Sage" colourway -- rounded cards,
 * a sage/forest-green/sky/pink/butter/lavender token system. The
 * background/panel/surface neutrals and the primary accent (hero,
 * buttons, active states, "mint" family) follow the approved Forest Sage
 * ramp (see compare-schemes.html); the other five functional token
 * families (sky/pink/butter/lavender/danger) are unchanged from the
 * original Soft Pastel mockup since they encode per-criteria/per-status
 * meaning, not the app's overall mood. */
export interface ThemeColors {
  // Screen + card surfaces.
  background: string; // mockup --bg: the screen background behind cards
  panel: string; // mockup --panel: a recessed card tone, one notch above
  // background without being as bright as `surface` -- stat cards sit on
  // top of colored tints, but neutral recessed blocks (chips, tracks,
  // calendar cells) use this.
  surface: string; // mockup --surface: card/sheet background, also the
  // readable text/icon color for anything drawn on a solid accent
  // background (primary buttons, active tab bubble, badges).

  text: string;
  subtleText: string; // mockup --sub
  faintText: string; // mockup --faint: very low-emphasis captions
  // (calendar day-of-week labels, footnotes)
  border: string;

  // Hero gradient (Home hero card, Results score hero) + its primary
  // accent ring/button color.
  heroA: string; // mockup --hero-a: gradient start
  heroB: string; // mockup --hero-b: gradient end
  heroRing: string; // mockup --hero-ring: the app's primary accent --
  // progress rings, primary buttons, active tab/segment fills, links.
  heroText: string; // mockup --hero-text: text/icon color drawn on the
  // hero gradient.

  // Six pastel token families (bg/ring/deep triads), used across stat
  // cards, badges, tags, criteria bars/tabs, and tinted point cards.
  mintBg: string;
  mintRing: string;
  mintDeep: string;

  skyBg: string;
  skyRing: string;
  skyDeep: string;

  pinkBg: string;
  pinkRing: string;
  pinkDeep: string;

  butterBg: string;
  butterRing: string;
  butterDeep: string;

  lavBg: string;
  lavRing: string;
  lavDeep: string;

  dangerBg: string;
  dangerRing: string;
  dangerDeep: string;

  // Floating bottom tab bar (frosted glass effect).
  tabBarOverlay: string;
  tabBarBorder: string;
}

const lightColors: ThemeColors = {
  background: "#e7ece4",
  panel: "#dce6d8",
  surface: "#fdfefc",
  border: "rgba(34, 53, 38, 0.14)",
  text: "#223526",
  subtleText: "#62755f",
  faintText: "#93a68f",

  heroA: "#cfdecb",
  heroB: "#9cc0a0",
  heroRing: "#6fa075",
  heroText: "#223526",

  mintBg: "#dce6d8",
  mintRing: "#6fa075",
  mintDeep: "#33522f",

  skyBg: "#dcedfa",
  skyRing: "#4f97cf",
  skyDeep: "#24567d",

  pinkBg: "#fbe3ea",
  pinkRing: "#de7c9c",
  pinkDeep: "#7d3350",

  butterBg: "#fbefd4",
  butterRing: "#dda23a",
  butterDeep: "#6e4c14",

  lavBg: "#ece3fa",
  lavRing: "#9a76d1",
  lavDeep: "#4d3577",

  dangerBg: "#fbe4e1",
  dangerRing: "#d9705c",
  dangerDeep: "#7a3324",

  tabBarOverlay: "rgba(253, 254, 252, 0.72)",
  tabBarBorder: "rgba(34, 53, 38, 0.08)",
};

/** Dark mode, "Graphite": neutral dark greys with clear steps between
 * surfaces, a deep green hero as the one block of colour, and softened
 * sage and pastel accents. */
const darkColors: ThemeColors = {
  background: "#161618",
  panel: "#2c2c30",
  surface: "#222225",
  border: "rgba(255, 255, 255, 0.09)",
  text: "#ededf0",
  subtleText: "#ababb3",
  faintText: "#8e8e97",

  heroA: "#31523b",
  heroB: "#263f2e",
  heroRing: "#93c29a",
  heroText: "#eef6ef",

  mintBg: "#293b2e",
  mintRing: "#93c29a",
  mintDeep: "#cfe6d2",

  skyBg: "#26384a",
  skyRing: "#86b4d8",
  skyDeep: "#cfe3f4",

  pinkBg: "#42293a",
  pinkRing: "#d99ab4",
  pinkDeep: "#f4d5e1",

  butterBg: "#40361f",
  butterRing: "#ddba72",
  butterDeep: "#f4e2b8",

  lavBg: "#342d49",
  lavRing: "#b3a0dc",
  lavDeep: "#e4daf7",

  dangerBg: "#452b28",
  dangerRing: "#e09c8a",
  dangerDeep: "#f6d3ca",

  tabBarOverlay: "rgba(34, 34, 37, 0.78)",
  tabBarBorder: "rgba(255, 255, 255, 0.09)",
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

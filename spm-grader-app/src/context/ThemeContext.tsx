import React, { createContext, useContext, useMemo, useState } from "react";

/** "Soft Pastel" palette -- rounded cards, a sage-green/mint/sky/pink/
 * butter/lavender token system, sourced directly from the approved
 * design mockup's CSS custom properties (see soft-pastel-v2.html). */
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
  background: "#f2f6f0",
  panel: "#e9f0e6",
  surface: "#ffffff",
  border: "rgba(51, 66, 47, 0.09)",
  text: "#33422f",
  subtleText: "#7c8c78",
  faintText: "#a6b3a2",

  heroA: "#daeed7",
  heroB: "#c3e2bf",
  heroRing: "#5fa46a",
  heroText: "#2c3d2a",

  mintBg: "#deefe1",
  mintRing: "#5fa671",
  mintDeep: "#2f5c3b",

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

  tabBarOverlay: "rgba(255, 255, 255, 0.72)",
  tabBarBorder: "rgba(51, 66, 47, 0.08)",
};

const darkColors: ThemeColors = {
  background: "#171c16",
  panel: "#1e251c",
  surface: "#232b21",
  border: "rgba(234, 240, 231, 0.08)",
  text: "#eaf0e7",
  subtleText: "#9bab96",
  faintText: "#5e6c5a",

  heroA: "#26382a",
  heroB: "#1c2c20",
  heroRing: "#7fc48d",
  heroText: "#eaf3e8",

  mintBg: "#22322a",
  mintRing: "#6fbb84",
  mintDeep: "#b3e2bf",

  skyBg: "#1f2c36",
  skyRing: "#5fa9de",
  skyDeep: "#aed4f2",

  pinkBg: "#33222c",
  pinkRing: "#ec96b4",
  pinkDeep: "#f3c1d3",

  butterBg: "#332c1a",
  butterRing: "#eab84f",
  butterDeep: "#f3d99a",

  lavBg: "#2a2438",
  lavRing: "#b191e8",
  lavDeep: "#dcc9f5",

  dangerBg: "#34231f",
  dangerRing: "#e8896f",
  dangerDeep: "#f4c2b2",

  tabBarOverlay: "rgba(35, 43, 33, 0.72)",
  tabBarBorder: "rgba(234, 240, 231, 0.1)",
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

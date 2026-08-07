import React, { createContext, useContext, useMemo, useState } from "react";

export interface ThemeColors {
  background: string;
  surface: string;
  text: string;
  subtleText: string;
  border: string;
  danger: string;
  success: string;
  successTint: string;

  // Warm encouragement accent -- score progress bars, positive badges.
  // Deliberately distinct from success/danger (which are functional) and
  // from gradA/gradB (which are the primary brand color).
  gold: string;
  goldTint: string;

  // Gradient accent (violet), used for primary buttons, active toggle
  // states, and the active bottom-tab bubble. gradB is tuned dark enough
  // to sit at the end of a gradient/fill -- too dark to also work as
  // foreground text on a dark background, so accentText is the
  // readable-as-text version of the same hue for labels/icons/emphasis.
  gradA: string;
  gradB: string;
  accentText: string;
  onGrad: string;
  gradShadow: string;

  // Floating bottom tab bar (frosted glass effect)
  tabBarOverlay: string;
  tabBarBorder: string;

  // Two-stop gradients for the Results score hero card, keyed by
  // band_prestasi -- green/blue/red so the card itself communicates the
  // verdict at a glance, not just the small band badge on top of it.
  // sederhana reuses gradA/gradB (the app's default brand blue).
  bandGradients: {
    cemerlang: [string, string];
    sederhana: [string, string];
    lemah: [string, string];
  };
}

const lightColors: ThemeColors = {
  background: "#ffffff",
  surface: "#ffffff",
  text: "#1c1526",
  subtleText: "#6e6779",
  border: "#d6e4f7",
  danger: "#e5484d",
  success: "#2f9e5c",
  successTint: "rgba(47,158,92,0.08)",

  gold: "#d98c2b",
  goldTint: "#fbead2",

  gradA: "#6f9bd6",
  gradB: "#2f5fa8",
  accentText: "#2f5fa8",
  onGrad: "#ffffff",
  gradShadow: "rgba(47,95,168,0.16)",

  tabBarOverlay: "rgba(255,255,255,0.55)",
  tabBarBorder: "rgba(199,220,245,0.6)",

  bandGradients: {
    cemerlang: ["#7bd7a4", "#2f9e5c"],
    sederhana: ["#6f9bd6", "#2f5fa8"],
    lemah: ["#f0898d", "#e5484d"],
  },
};

const darkColors: ThemeColors = {
  background: "#100e15",
  surface: "rgba(255,255,255,0.05)",
  text: "#f3f1f7",
  subtleText: "#a7a2b3",
  border: "rgba(160,190,230,0.22)",
  danger: "#e5484d",
  success: "#3ebd76",
  successTint: "rgba(62,189,118,0.1)",

  gold: "#eab05a",
  goldTint: "rgba(234,176,90,0.14)",

  gradA: "#4a72a8",
  gradB: "#1f3a63",
  accentText: "#8ab4f0",
  onGrad: "#ffffff",
  gradShadow: "rgba(31,58,99,0.24)",

  tabBarOverlay: "rgba(255,255,255,0.07)",
  tabBarBorder: "rgba(255,255,255,0.1)",

  bandGradients: {
    cemerlang: ["#5bcf8f", "#3ebd76"],
    sederhana: ["#4a72a8", "#1f3a63"],
    lemah: ["#e97478", "#e5484d"],
  },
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

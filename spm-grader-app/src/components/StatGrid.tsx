/** Four numbers on pastel tiles, used by both kinds of Home stats. */
import React, { useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTheme, ThemeColors } from "../context/ThemeContext";
import { fontFamily, withFontFamily } from "../theme/typography";

export interface Stat {
  label: string;
  /** Null shows a dash. */
  value: string | number | null | undefined;
  unit?: string;
  /** For words rather than a number. */
  small?: boolean;
  bg: string;
  fg: string;
}

export default function StatGrid({ stats }: { stats: Stat[] }) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  return (
    <View style={styles.grid}>
      {stats.map((s) => {
        const empty = s.value == null || s.value === "";
        return (
          <View key={s.label} style={[styles.stat, { backgroundColor: s.bg }]}>
            <Text style={[styles.label, { color: s.fg }]}>{s.label}</Text>
            <Text style={[styles.value, s.small && !empty && styles.small]} numberOfLines={2}>
              {empty ? "–" : s.value}
              {!empty && s.unit ? <Text style={styles.unit}>{s.unit}</Text> : null}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create(
    withFontFamily({
      grid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
      stat: { flexBasis: 150, flexGrow: 1, borderRadius: 22, padding: 15, minHeight: 92, justifyContent: "space-between", gap: 8 },
      label: { fontSize: 12, fontFamily: fontFamily.quicksand.bold },
      value: { fontSize: 24, color: colors.text, fontFamily: fontFamily.quicksand.bold },
      small: { fontSize: 15, lineHeight: 19 },
      unit: { fontSize: 13, color: colors.subtleText },
    })
  );

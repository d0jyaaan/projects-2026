import React, { useMemo, useState } from "react";
import { View, Text, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useTheme, ThemeColors } from "../context/ThemeContext";
import { KesalahanEjaan } from "../../services/gradingApi";
import { withFontFamily } from "../theme/typography";
import PressScale from "./PressScale";

interface KesalahanItemProps {
  item: KesalahanEjaan;
}

export default function KesalahanItem({ item }: KesalahanItemProps) {
  const { colors } = useTheme();
  const [expanded, setExpanded] = useState(false);
  const styles = useMemo(() => createStyles(colors), [colors]);

  return (
    <PressScale
      style={styles.row}
      onPress={() => setExpanded((e) => !e)}
      accessibilityLabel={`${item.kesalahan} to ${item.pembetulan}`}
      accessibilityState={{ expanded }}
    >
      <View style={styles.summaryRow}>
        <Text style={styles.wrong} numberOfLines={1}>
          {item.kesalahan}
        </Text>
        <Feather name="arrow-right" size={14} color={colors.subtleText} />
        <Text style={styles.correct} numberOfLines={1}>
          {item.pembetulan}
        </Text>
        <Feather
          name={expanded ? "chevron-up" : "chevron-down"}
          size={16}
          color={colors.subtleText}
          style={styles.chevron}
        />
      </View>

      {expanded && (
        <View style={[styles.detail, { borderColor: colors.border }]}>
          <Text style={[styles.explanation, { color: colors.subtleText }]}>
            {item.penerangan_ringkas}
          </Text>
        </View>
      )}
    </PressScale>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create(withFontFamily({
    row: {
      borderTopWidth: 1,
      borderTopColor: colors.border,
      paddingVertical: 10,
    },
    summaryRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
    },
    wrong: {
      flexShrink: 1,
      fontSize: 15,
      fontWeight: "600",
      color: colors.dangerRing,
      textDecorationLine: "line-through",
    },
    correct: {
      flexShrink: 1,
      fontSize: 15,
      fontWeight: "700",
      color: colors.mintRing,
    },
    chevron: {
      marginLeft: "auto",
    },
    detail: {
      marginTop: 10,
      borderTopWidth: 1,
      paddingTop: 10,
    },
    explanation: {
      fontSize: 14.5,
      lineHeight: 21,
    },
  }));

import React, { useMemo, useState } from "react";
import { View, Text, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useTheme, ThemeColors } from "../context/ThemeContext";
import { IdeaTambahan } from "../../services/gradingApi";
import { withFontFamily } from "../theme/typography";
import PressScale from "./PressScale";

interface IdeaCardProps {
  item: IdeaTambahan;
}

/** kegunaan (the "how to use it" note) is hidden until tapped, so the
 * card leads with just the idea itself. */
export default function IdeaCard({ item }: IdeaCardProps) {
  const { colors } = useTheme();
  const [expanded, setExpanded] = useState(false);
  const styles = useMemo(() => createStyles(colors), [colors]);

  return (
    <PressScale
      style={[styles.card, { borderColor: colors.border }]}
      onPress={() => setExpanded((e) => !e)}
      accessibilityState={{ expanded }}
    >
      <View style={styles.row}>
        <Text style={[styles.cadangan, { color: colors.text }]}>{item.cadangan}</Text>
        <Feather
          name={expanded ? "chevron-up" : "chevron-down"}
          size={16}
          color={colors.subtleText}
          style={styles.chevron}
        />
      </View>

      {expanded && (
        <Text style={[styles.kegunaan, { color: colors.subtleText }]}>{item.kegunaan}</Text>
      )}
    </PressScale>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create(withFontFamily({
    card: {
      backgroundColor: colors.surface,
      borderWidth: 1.5,
      borderRadius: 16,
      padding: 14,
      marginBottom: 10,
    },
    row: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 8,
    },
    cadangan: {
      flex: 1,
      fontSize: 15,
      lineHeight: 22,
    },
    chevron: {
      marginTop: 2,
    },
    kegunaan: {
      fontSize: 13,
      marginTop: 8,
      fontStyle: "italic",
    },
  }));

import React, { useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useTheme, ThemeColors } from "../context/ThemeContext";
import { KesalahanEjaan } from "../../services/gradingApi";

interface KesalahanItemProps {
  item: KesalahanEjaan;
}

export default function KesalahanItem({ item }: KesalahanItemProps) {
  const { colors } = useTheme();
  const [expanded, setExpanded] = useState(false);
  const styles = createStyles(colors);

  return (
    <TouchableOpacity
      style={styles.row}
      activeOpacity={0.8}
      onPress={() => setExpanded((e) => !e)}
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
          <Text style={styles.detailHeader}>
            <Text style={styles.wrong}>{item.kesalahan}</Text>
            <Text style={{ color: colors.subtleText }}> {"→"} </Text>
            <Text style={styles.correct}>{item.pembetulan}</Text>
          </Text>
          <Text style={[styles.explanation, { color: colors.subtleText }]}>
            {item.penerangan_ringkas}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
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
      fontSize: 13.5,
      fontWeight: "600",
      color: colors.danger,
      textDecorationLine: "line-through",
    },
    correct: {
      flexShrink: 1,
      fontSize: 13.5,
      fontWeight: "700",
      color: colors.success,
    },
    chevron: {
      marginLeft: "auto",
    },
    detail: {
      marginTop: 10,
      borderTopWidth: 1,
      paddingTop: 10,
    },
    detailHeader: {
      fontSize: 13.5,
      marginBottom: 6,
    },
    explanation: {
      fontSize: 13,
      lineHeight: 18,
    },
  });

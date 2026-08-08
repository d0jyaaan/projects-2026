import React, { useMemo, useState } from "react";
import { View, Text, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useTheme, ThemeColors } from "../context/ThemeContext";
import { KesalahanStruktur } from "../../services/gradingApi";
import { formatJenis } from "../utils/text";
import { withFontFamily } from "../theme/typography";
import PressScale from "./PressScale";

interface StrukturItemProps {
  item: KesalahanStruktur;
}

/** Collapsed row shows just the issue type + where it is; tap to expand
 * the explanation and suggested fix. Replaces cramming lokasi +
 * penerangan + cadangan into one long line. */
export default function StrukturItem({ item }: StrukturItemProps) {
  const { colors } = useTheme();
  const [expanded, setExpanded] = useState(false);
  const styles = useMemo(() => createStyles(colors), [colors]);

  return (
    <PressScale
      style={styles.row}
      onPress={() => setExpanded((e) => !e)}
      accessibilityLabel={`${formatJenis(item.jenis)}, ${item.lokasi}`}
      accessibilityState={{ expanded }}
    >
      <View style={styles.summaryRow}>
        <Text style={[styles.jenis, { color: colors.text }]} numberOfLines={1}>
          {formatJenis(item.jenis)}
        </Text>
        <View style={[styles.lokasiTag, { backgroundColor: `${colors.accentText}22` }]}>
          <Text style={[styles.lokasiText, { color: colors.accentText }]}>{item.lokasi}</Text>
        </View>
        <Feather
          name={expanded ? "chevron-up" : "chevron-down"}
          size={16}
          color={colors.subtleText}
          style={styles.chevron}
        />
      </View>

      {expanded && (
        <View style={[styles.detail, { borderColor: colors.border }]}>
          {item.konteks.length > 0 && (
            <View style={[styles.quoteBlock, { borderLeftColor: colors.gold, backgroundColor: colors.goldTint }]}>
              <Text style={[styles.quoteText, { color: colors.text }]}>&ldquo;{item.konteks}&rdquo;</Text>
            </View>
          )}
          <Text style={[styles.detailText, { color: colors.text }]}>{item.penerangan}</Text>
          <Text style={[styles.cadanganLabel, { color: colors.accentText }]}>Cadangan</Text>
          <Text style={[styles.detailText, { color: colors.subtleText }]}>{item.cadangan}</Text>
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
    jenis: {
      flexShrink: 1,
      fontSize: 15,
      fontWeight: "700",
    },
    lokasiTag: {
      borderRadius: 999,
      paddingHorizontal: 9,
      paddingVertical: 3,
    },
    lokasiText: {
      fontSize: 11.5,
      fontWeight: "700",
    },
    chevron: {
      marginLeft: "auto",
    },
    detail: {
      marginTop: 10,
      borderTopWidth: 1,
      paddingTop: 10,
    },
    quoteBlock: {
      borderLeftWidth: 3,
      borderRadius: 8,
      paddingVertical: 8,
      paddingHorizontal: 10,
      marginBottom: 10,
    },
    quoteText: {
      fontSize: 13.5,
      lineHeight: 19,
      fontStyle: "italic",
    },
    detailText: {
      fontSize: 14.5,
      lineHeight: 21,
    },
    cadanganLabel: {
      fontSize: 11,
      fontWeight: "700",
      textTransform: "uppercase",
      letterSpacing: 0.4,
      marginTop: 8,
      marginBottom: 4,
    },
  }));

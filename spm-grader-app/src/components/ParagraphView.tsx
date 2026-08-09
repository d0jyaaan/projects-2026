import React, { useMemo } from "react";
import { View, Text, StyleSheet } from "react-native";
import { useTheme, ThemeColors } from "../context/ThemeContext";
import { KesalahanEjaan, KesalahanStruktur } from "../../services/gradingApi";
import KesalahanItem from "./KesalahanItem";
import StrukturItem from "./StrukturItem";
import { withFontFamily } from "../theme/typography";
import { Subject } from "../types";

interface ParagraphViewProps {
  subject?: Subject;
  essayText: string;
  kesalahanList: KesalahanEjaan[];
  strukturList: KesalahanStruktur[];
}

const COPY: Record<Subject, { paragraph: (n: number) => string; overall: string; empty: string }> = {
  bm: {
    paragraph: (n) => `Perenggan ${n}`,
    overall: "Keseluruhan",
    empty: "Tiada kelemahan bahasa atau struktur dikesan.",
  },
  english: {
    paragraph: (n) => `Paragraph ${n}`,
    overall: "Overall",
    empty: "No language or structural issues detected.",
  },
};

/** Groups kesalahan_ejaan + kesalahan_struktur by which paragraph of the
 * essay they actually occur in, instead of the flat overall lists.
 * Criterion-level boleh_ditambah_baik notes aren't included -- those
 * describe a criterion as a whole, not one paragraph. */
export default function ParagraphView({ subject = "bm", essayText, kesalahanList, strukturList }: ParagraphViewProps) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const copy = COPY[subject];

  const paragraphs = essayText
    .split(/\n\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  const paragraphIndexOf = (needle: string): number => {
    if (!needle) return -1;
    return paragraphs.findIndex((p) => p.includes(needle));
  };

  const groups = paragraphs
    .map((paragraph, index) => ({
      index,
      ejaan: kesalahanList.filter((k) => paragraphIndexOf(k.kesalahan) === index),
      struktur: strukturList.filter((s) => paragraphIndexOf(s.konteks) === index),
    }))
    .filter((g) => g.ejaan.length > 0 || g.struktur.length > 0);

  const unmatchedEjaan = kesalahanList.filter((k) => paragraphIndexOf(k.kesalahan) === -1);
  const unmatchedStruktur = strukturList.filter((s) => paragraphIndexOf(s.konteks) === -1);

  if (groups.length === 0 && unmatchedEjaan.length === 0 && unmatchedStruktur.length === 0) {
    return (
      <View style={[styles.card, { borderColor: colors.border }]}>
        <Text style={[styles.emptyText, { color: colors.subtleText }]}>
          {copy.empty}
        </Text>
      </View>
    );
  }

  return (
    <View>
      {groups.map((g) => (
        <View key={g.index} style={[styles.card, { backgroundColor: colors.dangerBg }]}>
          <Text style={[styles.paragraphLabel, { color: colors.dangerDeep }]}>{copy.paragraph(g.index + 1)}</Text>
          {g.ejaan.map((k, i) => (
            <KesalahanItem key={`e-${i}`} item={k} />
          ))}
          {g.struktur.map((s, i) => (
            <StrukturItem key={`s-${i}`} item={s} />
          ))}
        </View>
      ))}

      {(unmatchedEjaan.length > 0 || unmatchedStruktur.length > 0) && (
        <View style={[styles.card, { borderColor: colors.border }]}>
          <Text style={[styles.paragraphLabel, { color: colors.subtleText }]}>{copy.overall}</Text>
          {unmatchedEjaan.map((k, i) => (
            <KesalahanItem key={`e-${i}`} item={k} />
          ))}
          {unmatchedStruktur.map((s, i) => (
            <StrukturItem key={`s-${i}`} item={s} />
          ))}
        </View>
      )}
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create(withFontFamily({
    card: {
      backgroundColor: colors.surface,
      borderWidth: 1.5,
      borderRadius: 18,
      padding: 16,
      marginBottom: 12,
    },
    paragraphLabel: {
      fontSize: 12.5,
      fontWeight: "700",
      textTransform: "uppercase",
      letterSpacing: 0.4,
      marginBottom: 8,
    },
    emptyText: {
      fontSize: 14,
      textAlign: "center",
    },
  }));

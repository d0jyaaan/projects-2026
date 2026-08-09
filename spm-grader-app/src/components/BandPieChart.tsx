import React, { useMemo } from "react";
import { View, Text, StyleSheet } from "react-native";
import Svg, { Circle } from "react-native-svg";
import { useTheme, ThemeColors } from "../context/ThemeContext";
import { withFontFamily } from "../theme/typography";
import { BandCounts } from "../utils/historyStats";
import { Subject } from "../types";

interface BandPieChartProps {
  counts: BandCounts;
  subject?: Subject;
}

const EMPTY_TEXT: Record<Subject, string> = {
  bm: "Belum ada esei dinilai.",
  english: "No essays graded yet.",
};

const UNIT_LABEL: Record<Subject, string> = { bm: "esei", english: "essays" };

const SIZE = 116;
const STROKE_WIDTH = 14;
const RADIUS = (SIZE - STROKE_WIDTH) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const CENTER = SIZE / 2;

const BAND_ORDER: (keyof BandCounts)[] = ["top", "mid", "low"];

/** Real band names per subject, in top/mid/low order -- BandCounts itself
 * is subject-agnostic (tier buckets), this is just the display label. */
const BAND_LABELS: Record<Subject, Record<keyof BandCounts, string>> = {
  bm: { top: "Cemerlang", mid: "Sederhana", low: "Lemah" },
  english: { top: "Excellent", mid: "Satisfactory", low: "Weak" },
};

/** Donut chart built from three stacked, rotated Circle strokes (one per
 * band) rather than drawn pie wedges -- simpler to get pixel-exact with
 * react-native-svg's stroke-dasharray than hand-rolled arc paths, and
 * looks identical for a 3-segment breakdown. The legend below is a
 * stacked column of full-width rows (dot + label + count), not
 * side-by-side chips, so every band's count stays easy to scan. */
export default function BandPieChart({ counts, subject = "bm" }: BandPieChartProps) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const total = counts.top + counts.mid + counts.low;
  const labels = BAND_LABELS[subject];

  const bandColors: Record<keyof BandCounts, string> = {
    top: colors.mintRing,
    mid: colors.skyRing,
    low: colors.dangerRing,
  };

  if (total === 0) {
    return (
      <View style={styles.emptyBox}>
        <Text style={styles.emptyText}>{EMPTY_TEXT[subject]}</Text>
      </View>
    );
  }

  let cumulative = 0;
  const segments = BAND_ORDER.filter((band) => counts[band] > 0).map((band) => {
    const fraction = counts[band] / total;
    const length = fraction * CIRCUMFERENCE;
    const offset = cumulative;
    cumulative += length;
    return { band, length, offset };
  });

  return (
    <View style={styles.column}>
      <View style={styles.chartWrap}>
        <Svg width={SIZE} height={SIZE}>
          <Circle
            cx={CENTER}
            cy={CENTER}
            r={RADIUS}
            stroke={colors.border}
            strokeWidth={STROKE_WIDTH}
            fill="none"
          />
          {segments.map(({ band, length, offset }) => (
            <Circle
              key={band}
              cx={CENTER}
              cy={CENTER}
              r={RADIUS}
              stroke={bandColors[band]}
              strokeWidth={STROKE_WIDTH}
              strokeDasharray={`${length} ${CIRCUMFERENCE - length}`}
              strokeDashoffset={-offset}
              strokeLinecap={segments.length > 1 ? "butt" : "round"}
              fill="none"
              rotation={-90}
              origin={`${CENTER}, ${CENTER}`}
            />
          ))}
        </Svg>
        <View style={styles.centerLabel} pointerEvents="none">
          <Text style={styles.centerValue}>{total}</Text>
          <Text style={styles.centerCaption}>{UNIT_LABEL[subject]}</Text>
        </View>
      </View>

      <View style={styles.legend}>
        {BAND_ORDER.map((band) => (
          <View key={band} style={styles.legendRow}>
            <View style={[styles.legendDot, { backgroundColor: bandColors[band] }]} />
            <Text style={styles.legendLabel}>{labels[band]}</Text>
            <Text style={styles.legendCount}>{counts[band]}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create(withFontFamily({
    column: {
      alignItems: "center",
    },
    chartWrap: {
      width: SIZE,
      height: SIZE,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 14,
    },
    centerLabel: {
      position: "absolute",
      alignItems: "center",
    },
    centerValue: {
      fontSize: 24,
      fontWeight: "800",
      color: colors.text,
    },
    centerCaption: {
      fontSize: 11,
      color: colors.subtleText,
      textTransform: "uppercase",
      letterSpacing: 0.4,
      marginTop: 2,
    },
    legend: {
      width: "100%",
      gap: 7,
    },
    legendRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
    },
    legendDot: {
      width: 9,
      height: 9,
      borderRadius: 4.5,
    },
    legendLabel: {
      flex: 1,
      fontSize: 13,
      color: colors.text,
    },
    legendCount: {
      fontSize: 13.5,
      fontWeight: "700",
      color: colors.text,
    },
    emptyBox: {
      height: SIZE,
      alignItems: "center",
      justifyContent: "center",
    },
    emptyText: {
      fontSize: 13.5,
      color: colors.subtleText,
    },
  }));

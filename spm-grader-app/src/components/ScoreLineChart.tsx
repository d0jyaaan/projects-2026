import React, { useMemo, useState } from "react";
import { View, Text, StyleSheet, LayoutChangeEvent, Alert } from "react-native";
import Svg, { Line, Path, Circle } from "react-native-svg";
import { useTheme, ThemeColors } from "../context/ThemeContext";
import { withFontFamily } from "../theme/typography";
import { ChartPoint } from "../utils/historyStats";
import { Subject } from "../types";

interface ScoreLineChartProps {
  points: ChartPoint[];
  subject?: Subject;
}

const HEIGHT = 150;
const Y_LABEL_WIDTH = 26;
const PADDING_X = 10;
const PADDING_Y = 12;
const GRID_PERCENTS = [0, 25, 50, 75, 100];
const V_LINE_COUNT = 7;

const LOCALE: Record<Subject, string> = { bm: "ms-MY", english: "en-GB" };
const EMPTY_TEXT: Record<Subject, string> = {
  bm: "Belum ada esei dinilai.",
  english: "No essays graded yet.",
};

/** Turns a series of (x, y) pairs into a smooth cubic-bezier path instead
 * of straight polyline segments -- purely cosmetic, makes the trend read
 * as a curve rather than a jagged line. */
function smoothPath(pts: [number, number][]): string {
  if (pts.length < 2) return "";
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[i + 1];
    const mx = (x0 + x1) / 2;
    d += ` C ${mx},${y0} ${mx},${y1} ${x1},${y1}`;
  }
  return d;
}

/** Custom SVG line chart (no third-party charting lib) -- x-axis is
 * essay index in chronological order rather than a true date scale,
 * since attempts are typically sparse/irregular and evenly-spaced points
 * read more clearly than clustered ones. Drawn on an actual graph-paper
 * grid (horizontal + vertical rules, numbered y-axis) with a plain
 * ink-blue line -- no area fill/gradient -- matching the "Clipboard &
 * Red Pen" hand-plotted look. */
export default function ScoreLineChart({ points, subject = "bm" }: ScoreLineChartProps) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  // Seeded with a reasonable phone-width guess (not 0) so the chart still
  // draws even in environments where `onLayout` never fires on this
  // container (observed on react-native-web) -- it's corrected to the
  // real measured width the moment `onLayout` does fire.
  const [width, setWidth] = useState(320);
  const locale = LOCALE[subject];

  const handleLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);

  if (points.length === 0) {
    return (
      <View style={styles.emptyBox}>
        <Text style={styles.emptyText}>{EMPTY_TEXT[subject]}</Text>
      </View>
    );
  }

  const plotLeft = Y_LABEL_WIDTH + PADDING_X;
  const plotRight = Math.max(width - PADDING_X, plotLeft + 1);
  const plotWidth = plotRight - plotLeft;
  const plotHeight = HEIGHT - PADDING_Y * 2;

  const xFor = (index: number) =>
    points.length === 1 ? plotLeft + plotWidth / 2 : plotLeft + (index / (points.length - 1)) * plotWidth;
  const yFor = (percent: number) => PADDING_Y + plotHeight - (percent / 100) * plotHeight;

  const pts: [number, number][] = points.map((p, i) => [xFor(i), yFor(p.percent)]);
  const linePath = smoothPath(pts);

  const handlePointPress = (p: ChartPoint) => {
    Alert.alert(
      p.date.toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" }),
      `${Math.round(p.percent)}% — ${p.item.result.pemarkahan.band_prestasi}`
    );
  };

  return (
    <View style={styles.container} onLayout={handleLayout}>
      <View style={styles.graphPaper}>
        <Svg width={width} height={HEIGHT}>
          {GRID_PERCENTS.map((pct) => (
            <Line
              key={`h${pct}`}
              x1={plotLeft}
              x2={plotRight}
              y1={yFor(pct)}
              y2={yFor(pct)}
              stroke={colors.paperLine}
              strokeWidth={1}
            />
          ))}
          {Array.from({ length: V_LINE_COUNT }, (_, i) => {
            const x = plotLeft + (i / (V_LINE_COUNT - 1)) * plotWidth;
            return (
              <Line
                key={`v${i}`}
                x1={x}
                x2={x}
                y1={PADDING_Y}
                y2={HEIGHT - PADDING_Y}
                stroke={colors.paperLine}
                strokeWidth={1}
              />
            );
          })}

          {pts.length > 1 && (
            <Path
              d={linePath}
              fill="none"
              stroke={colors.accentText}
              strokeWidth={2.2}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          )}

          {points.map((p, i) => {
            const isLast = i === points.length - 1;
            return (
              <Circle
                key={i}
                cx={xFor(i)}
                cy={yFor(p.percent)}
                r={isLast ? 4.5 : 3.5}
                fill={isLast ? colors.accentText : colors.surface}
                stroke={colors.accentText}
                strokeWidth={2}
                onPress={() => handlePointPress(p)}
              />
            );
          })}
        </Svg>

        <View style={styles.yLabels} pointerEvents="none">
          {GRID_PERCENTS.slice()
            .reverse()
            .map((pct) => (
              <Text key={pct} style={[styles.yLabel, { top: yFor(pct) - 6 }]}>
                {pct}
              </Text>
            ))}
        </View>
      </View>

      <View style={styles.axisLabels}>
        <Text style={styles.axisLabel}>{points[0].date.toLocaleDateString(locale, { day: "numeric", month: "short" })}</Text>
        {points.length > 1 && (
          <Text style={styles.axisLabel}>
            {points[points.length - 1].date.toLocaleDateString(locale, { day: "numeric", month: "short" })}
          </Text>
        )}
      </View>
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create(withFontFamily({
    container: {
      width: "100%",
    },
    graphPaper: {
      backgroundColor: colors.chipBg,
      borderRadius: 6,
      position: "relative",
    },
    yLabels: {
      position: "absolute",
      left: 0,
      top: 0,
      width: Y_LABEL_WIDTH,
      height: HEIGHT,
    },
    yLabel: {
      position: "absolute",
      left: 0,
      width: Y_LABEL_WIDTH - 6,
      fontSize: 9,
      textAlign: "right",
      color: colors.subtleText,
    },
    axisLabels: {
      flexDirection: "row",
      justifyContent: "space-between",
      paddingHorizontal: Y_LABEL_WIDTH + PADDING_X,
      marginTop: 4,
    },
    axisLabel: {
      fontSize: 10.5,
      color: colors.subtleText,
    },
    emptyBox: {
      height: HEIGHT,
      alignItems: "center",
      justifyContent: "center",
    },
    emptyText: {
      fontSize: 13.5,
      color: colors.subtleText,
    },
  }));

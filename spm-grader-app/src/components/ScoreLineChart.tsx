import React, { useMemo, useState } from "react";
import { View, Text, StyleSheet, LayoutChangeEvent } from "react-native";
import Svg, { Path, Circle, Line, Defs, LinearGradient, Stop } from "react-native-svg";
import { useTheme, ThemeColors } from "../context/ThemeContext";
import { useAppAlert } from "../context/AppAlertContext";
import { withFontFamily } from "../theme/typography";
import { ChartPoint, summarize } from "../utils/historyStats";
import { Subject } from "../types";

interface ScoreLineChartProps {
  points: ChartPoint[];
  subject?: Subject;
  /** Stroke/fill/dot color for this criterion's line -- passed by the
   * caller so the chart recolors per active criteria tab. */
  lineColor: string;
  emptyText?: string;
}

const HEIGHT = 130;
const PADDING_X = 10;
const PADDING_Y = 14;
const Y_LABEL_WIDTH = 36;
// Only the upper three quarter-lines are drawn/labeled (not 0%/25%) -- a
// quiet reference grid, not a full graph-paper ruling.
const GRID_PERCENTS = [50, 75, 100];

const LOCALE: Record<Subject, string> = { bm: "ms-MY", english: "en-GB" };
const EMPTY_TEXT: Record<Subject, string> = {
  bm: "Belum ada esei dinilai.",
  english: "No essays marked yet.",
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
 * read more clearly than clustered ones. "Soft Pastel" look: a smooth
 * line with an area gradient fill underneath (react-native-svg's in-SVG
 * LinearGradient/Defs/Stop, not expo-linear-gradient) -- no graph-paper
 * grid, no y-axis numbers. */
export default function ScoreLineChart({ points, subject = "bm", lineColor, emptyText }: ScoreLineChartProps) {
  const { colors } = useTheme();
  const { showAlert } = useAppAlert();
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
        <Text style={styles.emptyText}>{emptyText ?? EMPTY_TEXT[subject]}</Text>
      </View>
    );
  }

  const plotLeft = Y_LABEL_WIDTH + PADDING_X;
  const plotRight = Math.max(width - PADDING_X, plotLeft + 1);
  const plotWidth = plotRight - plotLeft;
  const plotHeight = HEIGHT - PADDING_Y * 2;
  const baseline = HEIGHT - PADDING_Y;

  const xFor = (index: number) =>
    points.length === 1 ? plotLeft + plotWidth / 2 : plotLeft + (index / (points.length - 1)) * plotWidth;
  const yFor = (percent: number) => PADDING_Y + plotHeight - (percent / 100) * plotHeight;

  const pts: [number, number][] = points.map((p, i) => [xFor(i), yFor(p.percent)]);
  const linePath = smoothPath(pts);
  const areaPath =
    pts.length > 1
      ? `${linePath} L ${pts[pts.length - 1][0]},${baseline} L ${pts[0][0]},${baseline} Z`
      : "";

  const handlePointPress = (p: ChartPoint) => {
    showAlert(
      p.date.toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" }),
      p.item ? `${Math.round(p.percent)}% — ${summarize(p.item).band}` : `${Math.round(p.percent)}%${p.detail ? `, ${p.detail}` : ""}`
    );
  };

  return (
    <View style={styles.container} onLayout={handleLayout}>
      <Svg width={width} height={HEIGHT}>
        <Defs>
          <LinearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor={lineColor} stopOpacity={0.28} />
            <Stop offset="100%" stopColor={lineColor} stopOpacity={0} />
          </LinearGradient>
        </Defs>

        {GRID_PERCENTS.map((pct) => (
          <Line
            key={pct}
            x1={plotLeft}
            x2={plotRight}
            y1={yFor(pct)}
            y2={yFor(pct)}
            stroke={colors.border}
            strokeWidth={1}
            strokeDasharray="4,4"
          />
        ))}

        {areaPath.length > 0 && <Path d={areaPath} fill="url(#trendFill)" />}

        {pts.length > 1 && (
          <Path
            d={linePath}
            fill="none"
            stroke={lineColor}
            strokeWidth={3}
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
              r={isLast ? 5 : 3.5}
              fill={isLast ? lineColor : colors.surface}
              stroke={lineColor}
              strokeWidth={2}
              onPress={() => handlePointPress(p)}
            />
          );
        })}
      </Svg>

      <View style={styles.yLabels} pointerEvents="none">
        {GRID_PERCENTS.map((pct) => (
          <Text key={pct} style={[styles.yLabel, { top: yFor(pct) - 6 }]}>
            {pct}%
          </Text>
        ))}
      </View>

      <View style={[styles.axisLabels, { paddingLeft: plotLeft }]}>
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
      fontSize: 9.5,
      textAlign: "right",
      color: colors.faintText,
    },
    axisLabels: {
      flexDirection: "row",
      justifyContent: "space-between",
      paddingHorizontal: PADDING_X,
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

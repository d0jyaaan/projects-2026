import React, { useMemo, useState } from "react";
import { View, Text, StyleSheet, LayoutChangeEvent, Alert } from "react-native";
import Svg, { Line, Path, Circle, Defs, LinearGradient, Stop } from "react-native-svg";
import { useTheme, ThemeColors } from "../context/ThemeContext";
import { withFontFamily } from "../theme/typography";
import { ChartPoint } from "../utils/historyStats";
import { Subject } from "../types";

interface ScoreLineChartProps {
  points: ChartPoint[];
  subject?: Subject;
}

const HEIGHT = 150;
const PADDING_X = 14;
const PADDING_Y = 14;
const GRID_PERCENTS = [0, 50, 100];

const LOCALE: Record<Subject, string> = { bm: "ms-MY", english: "en-GB" };
const EMPTY_TEXT: Record<Subject, string> = {
  bm: "Tiada data untuk tempoh ini.",
  english: "No data for this period.",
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
 * read more clearly than clustered ones. */
export default function ScoreLineChart({ points, subject = "bm" }: ScoreLineChartProps) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [width, setWidth] = useState(0);
  const locale = LOCALE[subject];

  const handleLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);

  if (points.length === 0) {
    return (
      <View style={styles.emptyBox}>
        <Text style={styles.emptyText}>{EMPTY_TEXT[subject]}</Text>
      </View>
    );
  }

  const plotWidth = Math.max(width - PADDING_X * 2, 1);
  const plotHeight = HEIGHT - PADDING_Y * 2;

  const xFor = (index: number) =>
    points.length === 1
      ? PADDING_X + plotWidth / 2
      : PADDING_X + (index / (points.length - 1)) * plotWidth;
  const yFor = (percent: number) => PADDING_Y + plotHeight - (percent / 100) * plotHeight;

  const pts: [number, number][] = points.map((p, i) => [xFor(i), yFor(p.percent)]);
  const linePath = smoothPath(pts);
  const areaPath =
    pts.length > 1 ? `${linePath} L ${pts[pts.length - 1][0]},${HEIGHT} L ${pts[0][0]},${HEIGHT} Z` : "";

  const handlePointPress = (p: ChartPoint) => {
    Alert.alert(
      p.date.toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" }),
      `${Math.round(p.percent)}% — ${p.item.result.pemarkahan.band_prestasi}`
    );
  };

  return (
    <View style={styles.container} onLayout={handleLayout}>
      {width > 0 && (
        <Svg width={width} height={HEIGHT}>
          <Defs>
            <LinearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={colors.accentText} stopOpacity={0.22} />
              <Stop offset="1" stopColor={colors.accentText} stopOpacity={0} />
            </LinearGradient>
          </Defs>

          {GRID_PERCENTS.map((pct) => (
            <Line
              key={pct}
              x1={PADDING_X}
              x2={width - PADDING_X}
              y1={yFor(pct)}
              y2={yFor(pct)}
              stroke={colors.border}
              strokeWidth={1}
            />
          ))}

          {pts.length > 1 && <Path d={areaPath} fill="url(#areaGradient)" />}

          {pts.length > 1 && (
            <Path
              d={linePath}
              fill="none"
              stroke={colors.accentText}
              strokeWidth={2.5}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          )}

          {points.map((p, i) => (
            <Circle
              key={i}
              cx={xFor(i)}
              cy={yFor(p.percent)}
              r={i === points.length - 1 ? 5.5 : 4}
              fill={i === points.length - 1 ? colors.accentText : colors.background}
              stroke={colors.accentText}
              strokeWidth={2.5}
              onPress={() => handlePointPress(p)}
            />
          ))}
        </Svg>
      )}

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
    axisLabels: {
      flexDirection: "row",
      justifyContent: "space-between",
      paddingHorizontal: PADDING_X,
      marginTop: 2,
    },
    axisLabel: {
      fontSize: 11,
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

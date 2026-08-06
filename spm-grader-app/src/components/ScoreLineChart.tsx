import React, { useState } from "react";
import { View, Text, StyleSheet, LayoutChangeEvent, Alert } from "react-native";
import Svg, { Line, Polyline, Circle } from "react-native-svg";
import { useTheme, ThemeColors } from "../context/ThemeContext";
import { withFontFamily } from "../theme/typography";
import { ChartPoint } from "../utils/historyStats";

interface ScoreLineChartProps {
  points: ChartPoint[];
}

const HEIGHT = 160;
const PADDING_X = 14;
const PADDING_Y = 16;
const GRID_PERCENTS = [0, 50, 100];

/** Custom SVG line chart (no third-party charting lib) -- x-axis is
 * essay index in chronological order rather than a true date scale,
 * since attempts are typically sparse/irregular and evenly-spaced points
 * read more clearly than clustered ones. */
export default function ScoreLineChart({ points }: ScoreLineChartProps) {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const [width, setWidth] = useState(0);

  const handleLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);

  if (points.length === 0) {
    return (
      <View style={styles.emptyBox}>
        <Text style={styles.emptyText}>Tiada data untuk tempoh ini.</Text>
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

  const polylinePoints = points.map((p, i) => `${xFor(i)},${yFor(p.percent)}`).join(" ");

  const handlePointPress = (p: ChartPoint) => {
    Alert.alert(
      p.date.toLocaleDateString("ms-MY", { day: "numeric", month: "short", year: "numeric" }),
      `${Math.round(p.percent)}% — ${p.item.result.pemarkahan.band_prestasi}`
    );
  };

  return (
    <View style={styles.container} onLayout={handleLayout}>
      {width > 0 && (
        <Svg width={width} height={HEIGHT}>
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

          {points.length > 1 && (
            <Polyline
              points={polylinePoints}
              fill="none"
              stroke={colors.gradB}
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
              r={5}
              fill={colors.background}
              stroke={colors.gradB}
              strokeWidth={2.5}
              onPress={() => handlePointPress(p)}
            />
          ))}
        </Svg>
      )}

      <View style={styles.axisLabels}>
        <Text style={styles.axisLabel}>{points[0].date.toLocaleDateString("ms-MY", { day: "numeric", month: "short" })}</Text>
        {points.length > 1 && (
          <Text style={styles.axisLabel}>
            {points[points.length - 1].date.toLocaleDateString("ms-MY", { day: "numeric", month: "short" })}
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

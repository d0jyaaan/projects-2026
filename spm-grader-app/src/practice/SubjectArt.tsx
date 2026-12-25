/** The look of each subject: an exercise-book cover with a taped spine and
 * one drawing from that subject. Used on the Practice page, the subject
 * page and the Home stats, so a subject is recognisable everywhere. */
import React from "react";
import { StyleProp, View, ViewStyle } from "react-native";
import Svg, { Circle, G, Line, Path } from "react-native-svg";
import { useTheme } from "../context/ThemeContext";
import { SubjectId } from "./subjects";

export interface SubjectPalette {
  cover: string;
  spine: string;
  /** Text and drawing colour on the cover. */
  ink: string;
  /** Pale fill for badges and bar tracks. */
  tint: string;
  /** Buttons, bars and chart lines. */
  accent: string;
  onAccent: string;
}

const LIGHT: Record<SubjectId, SubjectPalette> = {
  fizik: { cover: "#bfdcf1", spine: "#4f97cf", ink: "#1f4d72", tint: "#dcedfa", accent: "#2f6ea8", onAccent: "#ffffff" },
  kimia: { cover: "#d8caf1", spine: "#9a76d1", ink: "#4d3577", tint: "#ece3fa", accent: "#7350ad", onAccent: "#ffffff" },
  biologi: { cover: "#bfdcbe", spine: "#6fa075", ink: "#2b4a29", tint: "#dcebd9", accent: "#447a4b", onAccent: "#ffffff" },
  "matematik-tambahan": { cover: "#f6dca4", spine: "#dda23a", ink: "#654510", tint: "#fbefd4", accent: "#93600f", onAccent: "#ffffff" },
};

const DARK: Record<SubjectId, SubjectPalette> = {
  fizik: { cover: "#1d3142", spine: "#5fa9de", ink: "#bfdff6", tint: "#18232d", accent: "#5fa9de", onAccent: "#0f1c26" },
  kimia: { cover: "#322846", spine: "#b191e8", ink: "#dcc9f5", tint: "#231e30", accent: "#b191e8", onAccent: "#1c1429" },
  biologi: { cover: "#22382a", spine: "#7fb487", ink: "#c5e3c8", tint: "#1c2920", accent: "#7fb487", onAccent: "#122016" },
  "matematik-tambahan": { cover: "#40341a", spine: "#eab84f", ink: "#f3d99a", tint: "#2a2417", accent: "#eab84f", onAccent: "#241b08" },
};

export function useSubjectPalette(id: SubjectId): SubjectPalette {
  const { isDark } = useTheme();
  return (isDark ? DARK : LIGHT)[id];
}

/** Drawn on a 160 x 100 grid. */
export function SubjectDrawing({ subject, width, height }: { subject: SubjectId; width: number | `${number}%`; height: number }) {
  const { ink, spine } = useSubjectPalette(subject);
  const line = { stroke: ink, strokeWidth: 2.4, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, fill: "none" };
  return (
    <Svg width={width} height={height} viewBox="0 0 160 100">
      {subject === "fizik" && (
        // Parallel rays through a convex lens, meeting at the focal point.
        <G>
          <Line x1={8} y1={50} x2={152} y2={50} stroke={ink} strokeWidth={1.4} strokeDasharray="5,5" opacity={0.55} />
          <Path d="M76 8 Q100 50 76 92 Q52 50 76 8 Z" fill={spine} fillOpacity={0.35} stroke={ink} strokeWidth={2.4} strokeLinejoin="round" />
          <Path d="M8 28 H76 L152 66" {...line} />
          <Path d="M8 72 H76 L152 34" {...line} />
          <Circle cx={120} cy={50} r={4.5} fill={ink} />
        </G>
      )}
      {subject === "kimia" && (
        <G>
          <Path d="M59.4 64 H100.6 L112 84 Q115 91 108 91 H52 Q45 91 48 84 Z" fill={spine} fillOpacity={0.6} />
          <Path d="M66 10 H94 M72 10 V42 L48 84 Q45 91 52 91 H108 Q115 91 112 84 L88 42 V10" {...line} />
          <Path d="M59.4 64 H100.6" {...line} />
          <Circle cx={72} cy={78} r={4} {...line} />
          <Circle cx={90} cy={74} r={3} {...line} />
          <Circle cx={82} cy={52} r={3} {...line} />
          <Circle cx={78} cy={32} r={2.4} {...line} />
        </G>
      )}
      {subject === "biologi" && (
        <G>
          <Path d="M46 80 C32 40 70 10 128 12 C134 62 96 98 46 80 Z" fill={spine} fillOpacity={0.45} stroke={ink} strokeWidth={2.4} strokeLinejoin="round" />
          <Path d="M28 94 Q70 66 112 26" {...line} />
          <Path d="M62 74 L58 50 M80 60 L78 32 M96 43 L98 22 M62 74 L86 80 M80 60 L108 62 M96 43 L121 41" {...line} strokeWidth={1.8} />
        </G>
      )}
      {subject === "matematik-tambahan" && (
        // A curve and its tangent.
        <G>
          <Path d="M14 86 H148 M40 96 V6" {...line} strokeWidth={1.8} />
          <Path d="M56 16 Q90 134 124 16 Z" fill={spine} fillOpacity={0.35} />
          <Path d="M56 16 Q90 134 124 16" {...line} />
          <Path d="M88 92 L128 27" {...line} strokeWidth={1.8} />
          <Circle cx={107} cy={61} r={4.5} fill={ink} />
        </G>
      )}
    </Svg>
  );
}

/** Cover shape: square-ish on the bound edge, round on the open edge. */
export function Cover({ subject, style, children }: { subject: SubjectId; style?: StyleProp<ViewStyle>; children: React.ReactNode }) {
  const p = useSubjectPalette(subject);
  return (
    <View
      style={[
        {
          backgroundColor: p.cover,
          borderTopLeftRadius: 8,
          borderBottomLeftRadius: 8,
          borderTopRightRadius: 24,
          borderBottomRightRadius: 24,
          overflow: "hidden",
          paddingLeft: 14,
        },
        style,
      ]}
    >
      <View style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 14, backgroundColor: p.spine }} />
      {children}
    </View>
  );
}

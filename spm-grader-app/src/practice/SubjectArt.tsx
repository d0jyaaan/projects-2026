/** The look of each subject: an exercise-book cover with a taped spine and
 * the subject's icon. Used on the Practice and Essays pages and
 * the Home stats, so a subject is recognisable everywhere. */
import React, { useEffect, useRef } from "react";
import { Animated, StyleProp, View, ViewStyle } from "react-native";
import Svg, { Path } from "react-native-svg";
import { useTheme } from "../context/ThemeContext";
import useReducedMotion from "../hooks/useReducedMotion";
import { Subject } from "../types";
import { SubjectId } from "./subjects";

/** Practice subjects, plus the two languages essays are written in. */
export type BookId = SubjectId | Subject;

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

const LIGHT: Record<BookId, SubjectPalette> = {
  fizik: { cover: "#bfdcf1", spine: "#4f97cf", ink: "#1f4d72", tint: "#dcedfa", accent: "#2f6ea8", onAccent: "#ffffff" },
  kimia: { cover: "#d8caf1", spine: "#9a76d1", ink: "#4d3577", tint: "#ece3fa", accent: "#7350ad", onAccent: "#ffffff" },
  biologi: { cover: "#bfdcbe", spine: "#6fa075", ink: "#2b4a29", tint: "#dcebd9", accent: "#447a4b", onAccent: "#ffffff" },
  "matematik-tambahan": { cover: "#f6dca4", spine: "#dda23a", ink: "#654510", tint: "#fbefd4", accent: "#93600f", onAccent: "#ffffff" },
  english: { cover: "#f3c9d3", spine: "#d0738c", ink: "#6d2a3d", tint: "#fae3e9", accent: "#a8455f", onAccent: "#ffffff" },
  bm: { cover: "#b8dcd9", spine: "#4f9d98", ink: "#1d4f4c", tint: "#d8eeec", accent: "#2b7571", onAccent: "#ffffff" },
};

const DARK: Record<BookId, SubjectPalette> = {
  fizik: { cover: "#2f4a61", spine: "#7fb0d6", ink: "#d6e8f6", tint: "#26384a", accent: "#8bb8da", onAccent: "#10202d" },
  kimia: { cover: "#453a63", spine: "#a994d6", ink: "#e6dcf8", tint: "#342d49", accent: "#b3a0dc", onAccent: "#1d152d" },
  biologi: { cover: "#33523c", spine: "#8dbb94", ink: "#d8ecda", tint: "#283c2e", accent: "#96c29c", onAccent: "#122016" },
  "matematik-tambahan": { cover: "#5c4a26", spine: "#d9b469", ink: "#f5e4ba", tint: "#40361f", accent: "#dcb970", onAccent: "#241b08" },
  english: { cover: "#5d3542", spine: "#d493a6", ink: "#f8dbe3", tint: "#42282f", accent: "#da9cae", onAccent: "#2a0f17" },
  bm: { cover: "#28504d", spine: "#77b8b2", ink: "#cdebe8", tint: "#213b39", accent: "#82bfb9", onAccent: "#0b201e" },
};

export function useSubjectPalette(id: BookId): SubjectPalette {
  const { isDark } = useTheme();
  return (isDark ? DARK : LIGHT)[id];
}

/** Phosphor Icons, duotone (MIT licence): a soft shape under a bold line. */
const ICONS: Record<BookId, { tone: string; line: string }> = {
  // atom
  fizik: {
    tone: "M210.26 210.26c-17.23 17.23-68-5.63-113.46-51.06S28.51 63 45.74 45.74s68 5.63 113.46 51.06s68.29 96.2 51.06 113.46",
    line: "M196.12 128c24.65-34.61 37.22-70.38 19.74-87.86S162.61 35.23 128 59.88C93.39 35.23 57.62 22.66 40.14 40.14S35.23 93.39 59.88 128c-24.65 34.61-37.22 70.38-19.74 87.86c5.63 5.63 13.15 8.14 21.91 8.14c18.48 0 42.48-11.17 66-27.88C151.47 212.83 175.47 224 194 224c8.76 0 16.29-2.52 21.91-8.14c17.43-17.48 4.86-53.25-19.79-87.86m8.43-76.55c7.64 7.64 2.48 32.4-18.52 63.28a300 300 0 0 0-21.19-23.57A300 300 0 0 0 141.27 70c30.88-21 55.64-26.2 63.28-18.55M176.29 128a289 289 0 0 1-22.76 25.53A289 289 0 0 1 128 176.29a289 289 0 0 1-25.53-22.76A289 289 0 0 1 79.71 128A298.6 298.6 0 0 1 128 79.71a289 289 0 0 1 25.53 22.76A289 289 0 0 1 176.29 128M51.45 51.45c2.2-2.21 5.83-3.35 10.62-3.35c11.82 0 30.69 6.9 52.65 21.9a304 304 0 0 0-23.56 21.16A300 300 0 0 0 70 114.73C49 83.85 43.81 59.09 51.45 51.45m0 153.1c-7.64-7.64-2.45-32.4 18.55-63.28a300 300 0 0 0 21.19 23.57A304 304 0 0 0 114.73 186c-30.88 21-55.64 26.2-63.28 18.55m153.1 0c-7.64 7.65-32.4 2.48-63.28-18.52a304 304 0 0 0 23.57-21.19A300 300 0 0 0 186 141.27c21 30.88 26.19 55.64 18.55 63.28M140 128a12 12 0 1 1-12-12a12 12 0 0 1 12 12",
  },
  // flask
  kimia: {
    tone: "M208 216H48a8 8 0 0 1-6.86-12.12l30.48-50.8c13.23-2.48 32-1.41 56.37 10.92c32.25 16.33 54.75 12.91 67.5 7.65l19.34 32.23A8 8 0 0 1 208 216",
    line: "M221.69 199.77L160 96.92V40h8a8 8 0 0 0 0-16H88a8 8 0 0 0 0 16h8v56.92L34.31 199.77A16 16 0 0 0 48 224h160a16 16 0 0 0 13.72-24.23Zm-110.83-96.52a7.93 7.93 0 0 0 1.14-4.11V40h32v59.14a7.93 7.93 0 0 0 1.14 4.11L183.36 167c-12 2.37-29.07 1.37-51.75-10.11c-15.91-8.05-31.05-12.32-45.22-12.81ZM48 208l28.54-47.58c14.25-1.73 30.31 1.85 47.82 10.72c19 9.61 35 12.88 48 12.88a69.9 69.9 0 0 0 19.55-2.7L208 208Z",
  },
  // dna
  biologi: {
    tone: "M103.8 140.1L128 128l24.2 12.1a72 72 0 0 1 39.8 64.4v3.5H64v-3.5a72 72 0 0 1 39.8-64.4M192 51.5V48H64v3.5a72 72 0 0 0 39.8 64.4L128 128l24.2-12.1A72 72 0 0 0 192 51.5",
    line: "M200 204.5V232a8 8 0 0 1-16 0v-27.5a63.67 63.67 0 0 0-35.38-57.25l-48.4-24.19A79.58 79.58 0 0 1 56 51.5V24a8 8 0 0 1 16 0v27.5a63.67 63.67 0 0 0 35.38 57.25l48.4 24.19A79.58 79.58 0 0 1 200 204.5m-40-4.5H72.17a63.6 63.6 0 0 1 3.23-16h72.71a8 8 0 0 0 0-16H83.46a63.7 63.7 0 0 1 14.65-15.08A8 8 0 1 0 88.64 140A80.27 80.27 0 0 0 56 204.5V232a8 8 0 0 0 16 0v-16h88a8 8 0 0 0 0-16m32-184a8 8 0 0 0-8 8v16H96a8 8 0 0 0 0 16h87.83a63.6 63.6 0 0 1-3.23 16h-72.71a8 8 0 1 0 0 16h64.65a63.7 63.7 0 0 1-14.65 15.08a8 8 0 0 0 9.47 12.9A80.27 80.27 0 0 0 200 51.5V24a8 8 0 0 0-8-8",
  },
  // function
  "matematik-tambahan": {
    tone: "M200 40v160a16 16 0 0 1-16 16H56V56a16 16 0 0 1 16-16Z",
    line: "M208 40a8 8 0 0 1-8 8h-29.29a24 24 0 0 0-23.62 19.71l-9.5 52.29H184a8 8 0 0 1 0 16h-49.32l-10 55.16A40 40 0 0 1 85.29 224H56a8 8 0 0 1 0-16h29.29a24 24 0 0 0 23.62-19.71l9.5-52.29H72a8 8 0 0 1 0-16h49.32l10-55.16A40 40 0 0 1 170.71 32H200a8 8 0 0 1 8 8",
  },
  // pen-nib
  english: {
    tone: "M128 48L68.32 70.38a8 8 0 0 0-5.08 6.17L40 216l139.45-23.24a8 8 0 0 0 6.17-5.08L208 128Zm-4 104a20 20 0 1 1 20-20a20 20 0 0 1-20 20",
    line: "M248 92.68a15.86 15.86 0 0 0-4.69-11.31l-68.68-68.69a16 16 0 0 0-22.63 0l-28.43 28.43l-58 21.77a16.06 16.06 0 0 0-10.22 12.35L32.11 214.68A8 8 0 0 0 40 224a8.4 8.4 0 0 0 1.32-.11l139.44-23.24a16 16 0 0 0 12.35-10.17l21.77-58L243.31 104A15.87 15.87 0 0 0 248 92.68m-69.87 92.19L63.32 204l47.37-47.37a28 28 0 1 0-11.32-11.32L52 192.7L71.13 77.86L126 57.29L198.7 130ZM112 132a12 12 0 1 1 12 12a12 12 0 0 1-12-12m96-15.32L139.31 48l24-24L232 92.68Z",
  },
  // book-open-text
  bm: {
    tone: "M232 56v144h-72a32 32 0 0 0-32 32V88a32 32 0 0 1 32-32Z",
    line: "M232 48h-72a40 40 0 0 0-32 16a40 40 0 0 0-32-16H24a8 8 0 0 0-8 8v144a8 8 0 0 0 8 8h72a24 24 0 0 1 24 24a8 8 0 0 0 16 0a24 24 0 0 1 24-24h72a8 8 0 0 0 8-8V56a8 8 0 0 0-8-8M96 192H32V64h64a24 24 0 0 1 24 24v112a39.8 39.8 0 0 0-24-8m128 0h-64a39.8 39.8 0 0 0-24 8V88a24 24 0 0 1 24-24h64ZM160 88h40a8 8 0 0 1 0 16h-40a8 8 0 0 1 0-16m48 40a8 8 0 0 1-8 8h-40a8 8 0 0 1 0-16h40a8 8 0 0 1 8 8m0 32a8 8 0 0 1-8 8h-40a8 8 0 0 1 0-16h40a8 8 0 0 1 8 8",
  },
};

/** `pop` springs the icon in, for the shelves where a subject is picked. */
export function SubjectDrawing({ subject, width, height, pop = false }: { subject: BookId; width: number | `${number}%`; height: number; pop?: boolean }) {
  const { ink, spine } = useSubjectPalette(subject);
  const reduce = useReducedMotion();
  const v = useRef(new Animated.Value(pop ? 0 : 1)).current;
  useEffect(() => {
    if (!pop) return;
    if (reduce) v.setValue(1);
    else Animated.spring(v, { toValue: 1, friction: 5, tension: 60, useNativeDriver: true }).start();
  }, [pop, reduce, v]);
  const icon = ICONS[subject];
  return (
    <Animated.View
      style={{
        width,
        height,
        opacity: v.interpolate({ inputRange: [0, 0.4], outputRange: [0, 1], extrapolate: "clamp" }),
        transform: [
          { scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] }) },
          { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ["-14deg", "0deg"] }) },
        ],
      }}
    >
      <Svg width="100%" height="100%" viewBox="10 10 236 236">
        <Path d={icon.tone} fill={spine} fillOpacity={0.55} />
        <Path d={icon.line} fill={ink} />
      </Svg>
    </Animated.View>
  );
}

/** Cover shape: square-ish on the bound edge, round on the open edge. */
export function Cover({ subject, style, children }: { subject: BookId; style?: StyleProp<ViewStyle>; children: React.ReactNode }) {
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

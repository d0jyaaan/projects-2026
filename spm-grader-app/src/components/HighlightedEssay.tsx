import React from "react";
import { Text, Alert, TextStyle, StyleProp } from "react-native";
import { useTheme, ThemeColors } from "../context/ThemeContext";
import { KesalahanEjaan } from "../../services/gradingApi";

interface HighlightedEssayProps {
  text: string;
  kesalahanList: KesalahanEjaan[];
  textStyle?: StyleProp<TextStyle>;
}

interface Segment {
  text: string;
  error?: KesalahanEjaan;
}

interface Match {
  start: number;
  end: number;
  item: KesalahanEjaan;
}

/** Locates each kesalahan's exact wrong text inside the essay (first
 * occurrence), drops any that can't be found (e.g. edited after grading)
 * or that overlap an earlier match, and returns plain/highlighted
 * segments in reading order. */
function buildSegments(text: string, kesalahanList: KesalahanEjaan[]): Segment[] {
  const matches: Match[] = [];
  for (const item of kesalahanList) {
    if (!item.kesalahan) continue;
    const start = text.indexOf(item.kesalahan);
    if (start === -1) continue;
    matches.push({ start, end: start + item.kesalahan.length, item });
  }
  matches.sort((a, b) => a.start - b.start);

  const nonOverlapping: Match[] = [];
  let lastEnd = -1;
  for (const m of matches) {
    if (m.start >= lastEnd) {
      nonOverlapping.push(m);
      lastEnd = m.end;
    }
  }

  const segments: Segment[] = [];
  let cursor = 0;
  for (const m of nonOverlapping) {
    if (m.start > cursor) segments.push({ text: text.slice(cursor, m.start) });
    segments.push({ text: text.slice(m.start, m.end), error: m.item });
    cursor = m.end;
  }
  if (cursor < text.length) segments.push({ text: text.slice(cursor) });
  return segments;
}

export default function HighlightedEssay({ text, kesalahanList, textStyle }: HighlightedEssayProps) {
  const { colors } = useTheme();
  const segments = buildSegments(text, kesalahanList);

  return (
    <Text style={textStyle}>
      {segments.map((seg, i) =>
        seg.error ? (
          <Text
            key={i}
            style={highlightStyle(colors)}
            onPress={() =>
              Alert.alert(
                `"${seg.error!.kesalahan}" → "${seg.error!.pembetulan}"`,
                seg.error!.penerangan_ringkas
              )
            }
          >
            {seg.text}
          </Text>
        ) : (
          <Text key={i}>{seg.text}</Text>
        )
      )}
    </Text>
  );
}

const highlightStyle = (colors: ThemeColors): TextStyle => ({
  backgroundColor: `${colors.danger}33`,
  color: colors.danger,
  fontWeight: "700",
  textDecorationLine: "underline",
});

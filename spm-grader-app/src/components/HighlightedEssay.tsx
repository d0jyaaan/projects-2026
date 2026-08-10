import React from "react";
import { Text, TextStyle, StyleProp } from "react-native";
import { useTheme, ThemeColors } from "../context/ThemeContext";
import { useAppAlert } from "../context/AppAlertContext";
import { KesalahanEjaan, KesalahanStruktur } from "../../services/gradingApi";
import { formatJenis } from "../utils/text";

interface HighlightedEssayProps {
  text: string;
  kesalahanList: KesalahanEjaan[];
  strukturList?: KesalahanStruktur[];
  textStyle?: StyleProp<TextStyle>;
}

type HighlightKind = "ejaan" | "struktur";

interface Segment {
  text: string;
  kind?: HighlightKind;
  onPress?: () => void;
}

interface Match {
  start: number;
  end: number;
  kind: HighlightKind;
  onPress: () => void;
}

/** Locates each item's exact span inside the essay (first occurrence),
 * drops any that can't be found (e.g. edited after grading) or that
 * overlap an earlier match, and returns plain/highlighted segments in
 * reading order. Mixes kesalahan_ejaan (language errors) and
 * kesalahan_struktur (structural issues) into one pass so overlaps
 * between the two are resolved consistently. */
function buildSegments(
  text: string,
  kesalahanList: KesalahanEjaan[],
  strukturList: KesalahanStruktur[],
  showAlert: ReturnType<typeof useAppAlert>["showAlert"]
): Segment[] {
  const matches: Match[] = [];

  for (const item of kesalahanList) {
    if (!item.kesalahan) continue;
    const start = text.indexOf(item.kesalahan);
    if (start === -1) continue;
    matches.push({
      start,
      end: start + item.kesalahan.length,
      kind: "ejaan",
      onPress: () =>
        showAlert(`"${item.kesalahan}" → "${item.pembetulan}"`, item.penerangan_ringkas),
    });
  }

  for (const item of strukturList) {
    if (!item.konteks) continue;
    const start = text.indexOf(item.konteks);
    if (start === -1) continue;
    matches.push({
      start,
      end: start + item.konteks.length,
      kind: "struktur",
      onPress: () => showAlert(formatJenis(item.jenis), `${item.penerangan}\n\n${item.cadangan}`),
    });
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
    segments.push({ text: text.slice(m.start, m.end), kind: m.kind, onPress: m.onPress });
    cursor = m.end;
  }
  if (cursor < text.length) segments.push({ text: text.slice(cursor) });
  return segments;
}

export default function HighlightedEssay({
  text,
  kesalahanList,
  strukturList = [],
  textStyle,
}: HighlightedEssayProps) {
  const { colors } = useTheme();
  const { showAlert } = useAppAlert();
  const segments = buildSegments(text, kesalahanList, strukturList, showAlert);

  return (
    <Text style={textStyle}>
      {segments.map((seg, i) =>
        seg.kind ? (
          <Text key={i} style={highlightStyle(seg.kind, colors)} onPress={seg.onPress}>
            {seg.text}
          </Text>
        ) : (
          <Text key={i}>{seg.text}</Text>
        )
      )}
    </Text>
  );
}

const highlightStyle = (kind: HighlightKind, colors: ThemeColors): TextStyle =>
  kind === "ejaan"
    ? {
        backgroundColor: colors.dangerBg,
        color: colors.dangerDeep,
        fontWeight: "800",
      }
    : {
        backgroundColor: colors.butterBg,
        color: colors.butterDeep,
        fontWeight: "800",
      };

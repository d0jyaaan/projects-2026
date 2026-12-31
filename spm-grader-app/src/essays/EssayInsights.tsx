/** The statistics on an essay subject page: marks over time, skills and
 * common mistakes. */
import React, { useMemo, useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { HistoryItem } from "../../services/historyStorage";
import { useLanguage } from "../context/LanguageContext";
import { useTheme, ThemeColors } from "../context/ThemeContext";
import { useSubjectPalette } from "../practice/SubjectArt";
import { fontFamily, withFontFamily } from "../theme/typography";
import { Subject } from "../types";
import { CRITERIA_LABELS, summarize } from "../utils/historyStats";
import { essayTitle } from "../utils/text";
import { commonMistakes, RECENT_COUNT, skillInsights } from "./insights";

const BARS = 7;
const BAR_HEIGHT = 96;

/** One bar per essay, oldest on the left. Needs two essays to say anything. */
export function MarksChart({ items, subject, onOpen }: { items: HistoryItem[]; subject: Subject; onOpen: (item: HistoryItem) => void }) {
  const { colors } = useTheme();
  const { lang, t } = useLanguage();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const p = useSubjectPalette(subject);
  if (items.length < 2) return null;
  const shown = items.slice(0, BARS).reverse();
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{t("Marks", "Markah")}</Text>
      <View style={[styles.card, styles.chart]}>
        {shown.map((item) => {
          const sum = summarize(item);
          const percent = Math.round(sum.percent);
          const date = new Date(item.createdAt).toLocaleDateString(lang === "ms" ? "ms-MY" : "en-GB", { day: "numeric", month: "short" });
          return (
            <TouchableOpacity
              key={item.id}
              style={styles.column}
              onPress={() => onOpen(item)}
              accessibilityRole="button"
              accessibilityLabel={`${essayTitle(item)}, ${t("Section", "Bahagian")} ${sum.sectionCode}, ${percent}%, ${date}`}
            >
              <Text style={styles.barValue}>{percent}%</Text>
              <View style={[styles.barTrack, { backgroundColor: p.tint }]}>
                <View style={{ height: (BAR_HEIGHT * percent) / 100, backgroundColor: p.accent, borderRadius: 8 }} />
              </View>
              <Text style={styles.barSection}>{sum.sectionCode}</Text>
              <Text style={styles.barDate} numberOfLines={1}>
                {date}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

/** Weakest first, and open on the weakest: tapping a skill shows what the
 * marker said about it. */
export function SkillList({ items, subject }: { items: HistoryItem[]; subject: Subject }) {
  const { colors } = useTheme();
  const { t } = useLanguage();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const p = useSubjectPalette(subject);
  const skills = useMemo(() => skillInsights(items), [items]);
  const [picked, setPicked] = useState<string | null>();
  if (!skills.length) return null;
  const open = picked === undefined ? skills.find((s) => s.advice.length)?.criteria : picked;
  return (
    <View style={styles.section}>
      <View style={styles.sectionHead}>
        <Text style={styles.sectionTitle}>{t("Skills", "Kemahiran")}</Text>
        {items.length > RECENT_COUNT && <Text style={styles.scope}>{t(`Last ${RECENT_COUNT} essays`, `${RECENT_COUNT} esei terakhir`)}</Text>}
      </View>
      <View style={styles.card}>
        {skills.map((s, i) => {
          const label = CRITERIA_LABELS[subject][s.criteria];
          const change = s.before == null ? 0 : s.percent - s.before;
          const on = open === s.criteria;
          const canOpen = s.advice.length > 0;
          return (
            <View key={s.criteria} style={i > 0 && styles.divider}>
              <TouchableOpacity
                style={styles.skill}
                disabled={!canOpen}
                onPress={() => setPicked(on ? null : s.criteria)}
                accessibilityRole={canOpen ? "button" : undefined}
                accessibilityState={canOpen ? { expanded: on } : undefined}
                accessibilityLabel={`${label}, ${s.percent}%${change ? `, ${change > 0 ? "+" : ""}${change}%` : ""}`}
              >
                <View style={styles.rowHead}>
                  <Text style={[styles.rowTitle, { flex: 1 }]}>{label}</Text>
                  {change !== 0 && (
                    <View style={styles.change}>
                      <Feather name={change > 0 ? "arrow-up" : "arrow-down"} size={13} color={change > 0 ? colors.mintDeep : colors.dangerDeep} />
                      <Text style={[styles.changeText, { color: change > 0 ? colors.mintDeep : colors.dangerDeep }]}>{Math.abs(change)}%</Text>
                    </View>
                  )}
                  <Text style={styles.value}>{s.percent}%</Text>
                  {canOpen && <Feather name={on ? "chevron-up" : "chevron-down"} size={18} color={colors.subtleText} />}
                </View>
                <View style={[styles.meter, { backgroundColor: p.tint }]}>
                  <View style={[styles.meterFill, { width: `${s.percent}%`, backgroundColor: p.accent }]} />
                </View>
              </TouchableOpacity>
              {on && (
                <View style={styles.detail}>
                  {s.advice.map((a, n) => (
                    <View key={n} style={styles.note}>
                      <Text style={styles.noteTitle}>{a.focus}</Text>
                      <Text style={styles.noteText}>{a.suggestion}</Text>
                    </View>
                  ))}
                </View>
              )}
            </View>
          );
        })}
      </View>
    </View>
  );
}

export function MistakeList({ items, subject }: { items: HistoryItem[]; subject: Subject }) {
  const { colors } = useTheme();
  const { t } = useLanguage();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const p = useSubjectPalette(subject);
  const groups = useMemo(() => commonMistakes(items), [items]);
  const [open, setOpen] = useState<string | null>(null);
  if (!groups.length) return null;
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{t("Common mistakes", "Kesalahan kerap")}</Text>
      <View style={styles.card}>
        {groups.map((g, i) => {
          const name = g.name ?? t("Spelling", "Ejaan");
          const on = open === name;
          return (
            <View key={name} style={i > 0 && styles.divider}>
              <TouchableOpacity
                style={[styles.rowHead, styles.mistake]}
                onPress={() => setOpen(on ? null : name)}
                accessibilityRole="button"
                accessibilityState={{ expanded: on }}
                accessibilityLabel={`${name}, ${g.count}`}
              >
                <View style={[styles.countBadge, { backgroundColor: p.tint }]}>
                  <Text style={[styles.countText, { color: p.ink }]}>{g.count}</Text>
                </View>
                <Text style={[styles.rowTitle, { flex: 1 }]}>{name}</Text>
                <Feather name={on ? "chevron-up" : "chevron-down"} size={18} color={colors.subtleText} />
              </TouchableOpacity>
              {on && (
                <View style={styles.detail}>
                  {g.examples.map((e, n) => (
                    <View key={n} style={styles.note}>
                      {!!e.wrong && <Text style={[styles.noteText, { color: colors.dangerDeep }]}>{e.wrong}</Text>}
                      <Text style={[styles.noteText, { color: colors.text }]}>{e.fix}</Text>
                    </View>
                  ))}
                </View>
              )}
            </View>
          );
        })}
      </View>
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create(
    withFontFamily({
      section: { marginTop: 28 },
      sectionHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline" },
      sectionTitle: { fontSize: 18, color: colors.text, fontFamily: fontFamily.quicksand.bold, marginBottom: 12 },
      scope: { fontSize: 13, color: colors.subtleText, fontWeight: "700" },
      card: { backgroundColor: colors.surface, borderRadius: 22, paddingHorizontal: 14 },
      divider: { borderTopWidth: 1, borderTopColor: colors.border },
      chart: { flexDirection: "row", justifyContent: "space-around", gap: 4, paddingVertical: 16, paddingHorizontal: 10 },
      column: { flex: 1, maxWidth: 64, alignItems: "center" },
      barValue: { fontSize: 12.5, color: colors.text, fontWeight: "800", marginBottom: 6 },
      barTrack: { width: "72%", maxWidth: 32, height: BAR_HEIGHT, borderRadius: 8, justifyContent: "flex-end", overflow: "hidden" },
      barSection: { fontSize: 13, color: colors.text, fontWeight: "800", marginTop: 7 },
      barDate: { fontSize: 11, color: colors.subtleText, fontWeight: "600" },
      rowHead: { flexDirection: "row", alignItems: "center", gap: 10 },
      rowTitle: { fontSize: 15, color: colors.text, fontWeight: "700" },
      value: { fontSize: 15, color: colors.text, fontWeight: "800", fontVariant: ["tabular-nums"] },
      change: { flexDirection: "row", alignItems: "center", gap: 2 },
      changeText: { fontSize: 13, fontWeight: "800" },
      skill: { paddingVertical: 14, gap: 9 },
      meter: { height: 7, borderRadius: 4, overflow: "hidden" },
      meterFill: { height: 7, borderRadius: 4 },
      detail: { gap: 12, paddingBottom: 16 },
      note: { gap: 2 },
      noteTitle: { fontSize: 14, color: colors.text, fontWeight: "800" },
      noteText: { fontSize: 14, lineHeight: 20, color: colors.subtleText, fontWeight: "600" },
      mistake: { minHeight: 54, paddingVertical: 10 },
      countBadge: { minWidth: 34, height: 34, borderRadius: 11, alignItems: "center", justifyContent: "center", paddingHorizontal: 6 },
      countText: { fontSize: 15, fontFamily: fontFamily.quicksand.bold },
    })
  );

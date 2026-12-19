import React, { useMemo } from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useTheme, ThemeColors } from "../../context/ThemeContext";
import { useAppAlert } from "../../context/AppAlertContext";
import { RootStackParamList } from "../../navigation/types";
import { withFontFamily, fontFamily } from "../../theme/typography";
import { usePractice } from "../../practice/PracticeContext";
import { CHAPTERS, QUESTIONS, tagName } from "../../practice/bank";
import { START_RATING, topicStats } from "../../practice/skill";
import { Header } from "../../practice/ui";
import { useBank } from "../../practice/remote";

type Nav = NativeStackNavigationProp<RootStackParamList>;

function level(skill: number, attempts: number): { label: string; tone: "danger" | "butter" | "mint" | "none" } {
  if (attempts === 0) return { label: "Not started", tone: "none" };
  if (attempts < 2) return { label: "Just started", tone: "none" };
  if (skill < START_RATING - 25) return { label: "Needs work", tone: "danger" };
  if (skill < START_RATING + 25) return { label: "Getting there", tone: "butter" };
  return { label: "Strong", tone: "mint" };
}

const DAY = 24 * 60 * 60 * 1000;

export default function PracticeProgressScreen() {
  const { version: bankVersion } = useBank(); // re-render when a new copy of the bank arrives
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const navigation = useNavigation<Nav>();
  const { showAlert } = useAppAlert();
  const { progress, skill, log, resetProgress, lang } = usePractice();
  const alt = lang === "ms" ? "en" : "ms";
  const stats = useMemo(() => topicStats(progress, skill), [progress, skill, bankVersion]);

  // Answers per day, last 7 days (oldest first).
  const week = useMemo(() => {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const days = Array.from({ length: 7 }, (_, i) => {
      const from = start.getTime() - (6 - i) * DAY;
      const items = log.filter((a) => a.at >= from && a.at < from + DAY);
      return {
        label: new Date(from).toLocaleDateString(undefined, { weekday: "narrow" }),
        n: items.length,
        r: items.filter((a) => a.correct).length,
      };
    });
    return days;
  }, [log]);
  const maxDay = Math.max(1, ...week.map((d) => d.n));
  const attempts = log.length;
  const right = log.filter((a) => a.correct).length;
  const printed = QUESTIONS.filter((q) => progress[q.id]?.done).length;
  const avgSec = attempts ? Math.round(log.reduce((s, a) => s + a.ms, 0) / attempts / 1000) : 0;

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <StatusBar style={isDark ? "light" : "dark"} />
      <Header title="Progress" />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.statsRow}>
          <Stat label="Answers" value={String(attempts)} bg={colors.mintBg} fg={colors.mintDeep} />
          <Stat label="Right" value={attempts ? `${Math.round((100 * right) / attempts)}%` : "–"} bg={colors.skyBg} fg={colors.skyDeep} />
          <Stat label="Avg time" value={attempts ? `${avgSec}s` : "–"} bg={colors.lavBg} fg={colors.lavDeep} />
          <Stat label="Printed" value={String(printed)} bg={colors.butterBg} fg={colors.butterDeep} />
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>This week</Text>
          <View style={styles.chart}>
            {week.map((d, i) => (
              <View key={i} style={styles.col} accessibilityLabel={`${d.n} answers, ${d.r} right`}>
                <View style={styles.colTrack}>
                  <View style={[styles.colFill, { height: `${(d.n / maxDay) * 100}%`, backgroundColor: colors.mintBg }]}>
                    <View style={{ height: d.n ? `${(d.r / d.n) * 100}%` : 0, backgroundColor: colors.heroRing, borderRadius: 6 }} />
                  </View>
                </View>
                <Text style={styles.colLabel}>{d.label}</Text>
              </View>
            ))}
          </View>
          <Text style={styles.hint}>Dark green is answers you got right.</Text>
        </View>

        <Text style={styles.sectionTitle}>By chapter</Text>
        {CHAPTERS.map((c) => {
          const st = stats[c.id];
          if (!st) return null;
          const lv = level(st.skill, st.attempts);
          const tone =
            lv.tone === "danger"
              ? { bg: colors.dangerBg, fg: colors.dangerDeep }
              : lv.tone === "butter"
                ? { bg: colors.butterBg, fg: colors.butterDeep }
                : lv.tone === "mint"
                  ? { bg: colors.mintBg, fg: colors.mintDeep }
                  : { bg: colors.panel, fg: colors.subtleText };
          const printedHere = QUESTIONS.filter((q) => q.topic === c.id && progress[q.id]?.done).length;
          return (
            <TouchableOpacity
              key={c.id}
              style={styles.row}
              onPress={() => navigation.navigate("QuestionBrowser", { filter: { chapters: [c.id] }, title: tagName(c.id, lang) })}
              accessibilityRole="button"
            >
              <View style={{ flex: 1, gap: 3 }}>
                <Text style={styles.rowTitle}>{tagName(c.id, lang)}</Text>
                <Text style={styles.rowSub}>
                  {tagName(c.id, alt)} · {st.answered}/{st.total} {lang === "ms" ? "dijawab" : "answered"}
                  {printedHere ? ` · ${printedHere} printed` : ""}
                  {st.attempts ? ` · ${Math.round(st.accuracy * 100)}% right` : ""}
                </Text>
                <View style={styles.bar}>
                  <View style={[styles.barFill, { width: `${(st.answered / st.total) * 100}%` }]} />
                </View>
              </View>
              <View style={[styles.level, { backgroundColor: tone.bg }]}>
                <Text style={[styles.levelText, { color: tone.fg }]}>{lv.label}</Text>
              </View>
            </TouchableOpacity>
          );
        })}

        <TouchableOpacity
          style={styles.reset}
          onPress={() =>
            showAlert(
              "Reset progress?",
              "Clears your answers, topic levels and printed marks on this device. Your paper stays.",
              [
                { text: "Cancel", style: "cancel" },
                { text: "Reset", style: "destructive", onPress: resetProgress },
              ],
              "destructive"
            )
          }
        >
          <Text style={styles.resetText}>Reset progress</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

function Stat({ label, value, bg, fg }: { label: string; value: string; bg: string; fg: string }) {
  return (
    <View style={{ flex: 1, backgroundColor: bg, borderRadius: 16, paddingVertical: 12, paddingHorizontal: 10, gap: 2 }}>
      <Text style={{ fontSize: 18, color: fg, fontFamily: fontFamily.quicksand.bold }}>{value}</Text>
      <Text style={{ fontSize: 11.5, color: fg, fontFamily: fontFamily.nunito.bold }}>{label}</Text>
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create(
    withFontFamily({
      safeArea: { flex: 1, backgroundColor: colors.background },
      scroll: { padding: 20, paddingTop: 8, gap: 10, paddingBottom: 40 },
      statsRow: { flexDirection: "row", gap: 8 },
      card: { backgroundColor: colors.surface, borderRadius: 20, padding: 16, marginTop: 4 },
      cardTitle: { fontSize: 16, color: colors.text, fontFamily: fontFamily.quicksand.bold },
      chart: { flexDirection: "row", gap: 8, height: 120, marginTop: 12 },
      col: { flex: 1, alignItems: "center", gap: 6 },
      colTrack: { flex: 1, width: "100%", justifyContent: "flex-end" },
      colFill: { width: "100%", borderRadius: 6, justifyContent: "flex-end", overflow: "hidden", minHeight: 2 },
      colLabel: { fontSize: 11.5, color: colors.subtleText, fontWeight: "700" },
      hint: { fontSize: 12.5, color: colors.subtleText, marginTop: 8 },
      sectionTitle: { fontSize: 17, color: colors.text, fontFamily: fontFamily.quicksand.bold, marginTop: 14 },
      row: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: colors.surface, borderRadius: 16, padding: 14 },
      rowTitle: { fontSize: 15, color: colors.text, fontWeight: "800" },
      rowSub: { fontSize: 12.5, color: colors.subtleText },
      bar: { height: 5, borderRadius: 3, backgroundColor: colors.panel, overflow: "hidden", marginTop: 3 },
      barFill: { height: 5, backgroundColor: colors.heroRing },
      level: { paddingHorizontal: 9, paddingVertical: 5, borderRadius: 8, maxWidth: 110 },
      levelText: { fontSize: 11.5, fontWeight: "800", textAlign: "center" },
      reset: { alignSelf: "center", marginTop: 18, padding: 10 },
      resetText: { fontSize: 14, color: colors.dangerDeep, fontWeight: "800" },
    })
  );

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
import { chapterScores, isWeak, MIN_ANSWERS, topicStats } from "../../practice/skill";
import { Header } from "../../practice/ui";
import { useBank } from "../../practice/remote";
import { subjectLog } from "../../practice/practiceStats";
import { useSubjectPalette } from "../../practice/SubjectArt";
import { subjectName } from "../../practice/subjects";

type Nav = NativeStackNavigationProp<RootStackParamList>;

function level(percent: number, n: number, ms: boolean): { label: string; tone: "danger" | "butter" | "mint" | "none" } {
  if (n === 0) return { label: ms ? "Belum mula" : "Not started", tone: "none" };
  if (n < MIN_ANSWERS) return { label: ms ? "Belum cukup jawapan" : "Not enough answers yet", tone: "none" };
  if (isWeak({ n, percent })) return { label: ms ? "Perlu latihan" : "Needs work", tone: "danger" };
  if (percent < 80) return { label: ms ? "Semakin baik" : "Getting there", tone: "butter" };
  return { label: ms ? "Kukuh" : "Strong", tone: "mint" };
}

const DAY = 24 * 60 * 60 * 1000;

export default function PracticeProgressScreen() {
  const { version: bankVersion, subject } = useBank(); // re-render when a new copy of the bank arrives
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const navigation = useNavigation<Nav>();
  const { showAlert } = useAppAlert();
  const { progress, log: allLog, resetProgress, lang } = usePractice();
  const p = useSubjectPalette(subject);
  const t = (en: string, ms: string) => (lang === "ms" ? ms : en);
  const name = subjectName(subject, lang);
  const log = useMemo(() => subjectLog(allLog, subject), [allLog, subject]);
  const stats = useMemo(() => topicStats(progress), [progress, bankVersion]);
  const scores = useMemo(() => new Map(chapterScores(log).map((c) => [c.id, c])), [log, bankVersion]);

  // Answers per day, last 7 days (oldest first).
  const week = useMemo(() => {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const days = Array.from({ length: 7 }, (_, i) => {
      const from = start.getTime() - (6 - i) * DAY;
      const items = log.filter((a) => a.at >= from && a.at < from + DAY);
      return {
        label: new Date(from).toLocaleDateString(lang === "ms" ? "ms-MY" : "en-GB", { weekday: "narrow" }),
        n: items.length,
        r: items.filter((a) => a.correct).length,
      };
    });
    return days;
  }, [log, lang]);
  const maxDay = Math.max(1, ...week.map((d) => d.n));
  const attempts = log.length;
  const right = log.filter((a) => a.correct).length;
  const printed = QUESTIONS.filter((q) => progress[q.id]?.done).length;
  const avgSec = attempts ? Math.round(log.reduce((s, a) => s + a.ms, 0) / attempts / 1000) : 0;

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <StatusBar style={isDark ? "light" : "dark"} />
      <Header title={t(`${name} progress`, `Kemajuan ${name}`)} maxWidth={1080} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.statsRow}>
          <Stat label={t("Answers", "Jawapan")} value={String(attempts)} bg={p.tint} fg={p.ink} />
          <Stat label={t("Correct", "Betul")} value={attempts ? `${Math.round((100 * right) / attempts)}%` : "–"} bg={colors.mintBg} fg={colors.mintDeep} />
          <Stat label={t("Avg time", "Purata masa")} value={attempts ? `${avgSec}s` : "–"} bg={colors.surface} fg={colors.text} />
          <Stat label={t("Printed", "Dicetak")} value={String(printed)} bg={colors.butterBg} fg={colors.butterDeep} />
        </View>

        <View style={styles.card}>
          <View style={styles.cardHead}>
            <Text style={styles.cardTitle}>{t("Last 7 days", "7 hari lepas")}</Text>
            <View style={styles.legend}>
              <View style={[styles.key, { backgroundColor: p.accent }]} />
              <Text style={styles.colLabel}>{t("Correct", "Betul")}</Text>
              <View style={[styles.key, { backgroundColor: p.spine + "55", marginLeft: 8 }]} />
              <Text style={styles.colLabel}>{t("Wrong", "Salah")}</Text>
            </View>
          </View>
          <View style={styles.chart}>
            {week.map((d, i) => (
              <View key={i} style={styles.col} accessibilityLabel={`${d.n} answers, ${d.r} right`}>
                <View style={styles.colTrack}>
                  <View style={[styles.colFill, { height: `${(d.n / maxDay) * 100}%`, backgroundColor: p.spine + "55" }]}>
                    <View style={{ height: d.n ? `${(d.r / d.n) * 100}%` : 0, backgroundColor: p.accent, borderRadius: 6 }} />
                  </View>
                </View>
                <Text style={styles.colLabel}>{d.label}</Text>
              </View>
            ))}
          </View>
        </View>

        <Text style={styles.sectionTitle}>{t("Chapters", "Bab")}</Text>
        {CHAPTERS.map((c) => {
          const st = stats[c.id];
          if (!st) return null;
          const lv = level(scores.get(c.id)?.percent ?? 0, scores.get(c.id)?.n ?? 0, lang === "ms");
          const tone =
            lv.tone === "danger"
              ? { bg: colors.dangerBg, fg: colors.dangerDeep }
              : lv.tone === "butter"
                ? { bg: colors.butterBg, fg: colors.butterDeep }
                : lv.tone === "mint"
                  ? { bg: colors.mintBg, fg: colors.mintDeep }
                  : { bg: colors.panel, fg: colors.subtleText };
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
                  {st.answered}/{st.total} {t("answered", "dijawab")}
                </Text>
                <View style={[styles.bar, { backgroundColor: p.tint }]}>
                  <View style={[styles.barFill, { width: `${(st.answered / st.total) * 100}%`, backgroundColor: p.accent }]} />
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
              `Reset ${subjectName(subject, "en")} progress?`,
              "Your answers, chapter levels and printed marks will be deleted. This can't be undone.",
              [
                { text: "Cancel", style: "cancel" },
                { text: "Hold to reset", style: "destructive", hold: true, onPress: resetProgress },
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
      scroll: { width: "100%", maxWidth: 1080, alignSelf: "center", padding: 20, paddingTop: 8, gap: 10, paddingBottom: 40 },
      statsRow: { flexDirection: "row", gap: 8 },
      card: { backgroundColor: colors.surface, borderRadius: 20, padding: 16, marginTop: 4 },
      cardTitle: { fontSize: 16, color: colors.text, fontFamily: fontFamily.quicksand.bold },
      chart: { flexDirection: "row", gap: 8, height: 120, marginTop: 12 },
      col: { flex: 1, alignItems: "center", gap: 6 },
      colTrack: { flex: 1, width: "100%", justifyContent: "flex-end" },
      colFill: { width: "100%", borderRadius: 6, justifyContent: "flex-end", overflow: "hidden", minHeight: 2 },
      colLabel: { fontSize: 11.5, color: colors.subtleText, fontWeight: "700" },
      cardHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
      legend: { flexDirection: "row", alignItems: "center", gap: 5 },
      key: { width: 10, height: 10, borderRadius: 3 },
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

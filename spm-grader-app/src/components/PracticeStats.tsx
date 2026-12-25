/** Home's stats and graphs for one practice subject. */
import React, { useMemo } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useTheme, ThemeColors } from "../context/ThemeContext";
import { RootStackParamList } from "../navigation/types";
import { usePractice } from "../practice/PracticeContext";
import { chapterScores, dailyAccuracy, subjectLog, subjectSummary } from "../practice/practiceStats";
import { useBank, useTopicName } from "../practice/remote";
import { useSubjectPalette } from "../practice/SubjectArt";
import { SubjectId, subjectName } from "../practice/subjects";
import { fontFamily, withFontFamily } from "../theme/typography";
import { TimeRange } from "../utils/historyStats";
import ScoreLineChart from "./ScoreLineChart";

const MAX_CHAPTERS = 6;

export default function PracticeStats({
  subject,
  range,
  rangeChips,
}: {
  subject: SubjectId;
  range: TimeRange;
  /** Home's time-range chips, shared with the essay chart. */
  rangeChips: (color: string, onColor: string) => React.ReactNode;
}) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const p = useSubjectPalette(subject);
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { counts, setSubject } = useBank();
  const { progress, log, lang } = usePractice();
  const topicName = useTopicName(subject, lang);
  const t = (en: string, ms: string) => (lang === "ms" ? ms : en);

  const sum = useMemo(() => subjectSummary(progress, subject), [progress, subject]);
  const mine = useMemo(() => subjectLog(log, subject), [log, subject]);
  const points = useMemo(
    () => dailyAccuracy(mine, range, (right, n) => (lang === "ms" ? `${right} daripada ${n} betul` : `${right} of ${n} correct`)),
    [mine, range, lang]
  );
  const chapters = useMemo(() => chapterScores(mine), [mine]);
  const weakest = chapters.find((c) => c.n >= 2 && c.percent < 100);
  const total = counts[subject];

  const cards = [
    { label: t("Answered", "Dijawab"), value: String(sum.answered), unit: total ? `/${total}` : "", bg: p.tint, fg: p.ink },
    { label: t("Correct", "Betul"), value: sum.accuracy == null ? "–" : String(sum.accuracy), unit: sum.accuracy == null ? "" : "%", bg: colors.mintBg, fg: colors.mintDeep },
    { label: t("Weakest chapter", "Bab paling lemah"), value: (weakest && topicName(weakest.topic)) || "–", small: true, bg: colors.dangerBg, fg: colors.dangerDeep },
    { label: t("Printed", "Dicetak"), value: String(sum.printed), bg: colors.butterBg, fg: colors.butterDeep },
  ];

  return (
    <>
      <View style={styles.grid}>
        {cards.map((c) => (
          <View key={c.label} style={[styles.stat, { backgroundColor: c.bg }]}>
            <Text style={[styles.statLabel, { color: c.fg }]}>{c.label}</Text>
            <Text style={[styles.statValue, c.small && c.value !== "–" && styles.statValueSmall]} numberOfLines={2}>
              {c.value}
              {c.unit ? <Text style={styles.unit}>{c.unit}</Text> : null}
            </Text>
          </View>
        ))}
      </View>

      <View style={styles.card}>
        <View style={styles.cardHead}>
          <Text style={styles.cardTitle}>{t("Correct answers", "Jawapan betul")}</Text>
          {rangeChips(p.accent, p.onAccent)}
        </View>
        <ScoreLineChart
          points={points}
          subject={lang === "ms" ? "bm" : "english"}
          lineColor={p.accent}
          emptyText={
            mine.length
              ? t("No answers in this period.", "Tiada jawapan dalam tempoh ini.")
              : t("No questions answered yet.", "Belum ada soalan dijawab.")
          }
        />
      </View>

      {chapters.length > 0 && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t("Correct by chapter", "Betul mengikut bab")}</Text>
          <View style={styles.bars}>
            {chapters.slice(0, MAX_CHAPTERS).map((c) => (
              <View key={c.topic} style={{ gap: 5 }} accessible accessibilityLabel={`${topicName(c.topic)}, ${c.percent}%`}>
                <View style={styles.barHead}>
                  <Text style={styles.barName} numberOfLines={1}>
                    {topicName(c.topic)}
                  </Text>
                  <Text style={styles.barValue}>{c.percent}%</Text>
                </View>
                <View style={[styles.track, { backgroundColor: p.tint }]}>
                  <View style={[styles.fill, { width: `${c.percent}%`, backgroundColor: p.accent }]} />
                </View>
              </View>
            ))}
          </View>
        </View>
      )}

      <TouchableOpacity
        style={[styles.open, { backgroundColor: p.accent }]}
        activeOpacity={0.85}
        onPress={() => {
          setSubject(subject);
          navigation.navigate("PracticeSubject", { subject });
        }}
        accessibilityRole="button"
      >
        <Text style={[styles.openText, { color: p.onAccent }]}>
          {t(`Practise ${subjectName(subject, "en")}`, `Latih ${subjectName(subject, "ms")}`)}
        </Text>
        <Feather name="chevron-right" size={18} color={p.onAccent} />
      </TouchableOpacity>
    </>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create(
    withFontFamily({
      grid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
      stat: { flexBasis: "47%", flexGrow: 1, borderRadius: 22, padding: 15, minHeight: 92, justifyContent: "space-between", gap: 8 },
      statLabel: { fontSize: 12, fontFamily: fontFamily.quicksand.bold },
      statValue: { fontSize: 24, color: colors.text, fontFamily: fontFamily.quicksand.bold },
      statValueSmall: { fontSize: 15, lineHeight: 19 },
      unit: { fontSize: 13, color: colors.subtleText },
      card: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 24, padding: 16 },
      cardHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 8, marginBottom: 10 },
      cardTitle: { fontSize: 14.5, color: colors.text, fontFamily: fontFamily.quicksand.bold },
      bars: { gap: 14, marginTop: 14 },
      barHead: { flexDirection: "row", justifyContent: "space-between", gap: 12 },
      barName: { flex: 1, fontSize: 13, color: colors.text, fontWeight: "700" },
      barValue: { fontSize: 13, color: colors.text, fontWeight: "800" },
      track: { height: 8, borderRadius: 4, overflow: "hidden" },
      fill: { height: 8, borderRadius: 4 },
      open: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, borderRadius: 18, minHeight: 52 },
      openText: { fontSize: 15, fontFamily: fontFamily.quicksand.bold },
    })
  );

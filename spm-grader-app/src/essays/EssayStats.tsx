/** Home's stats and score chart for one essay subject. */
import React, { useMemo, useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { HistoryItem } from "../../services/historyStorage";
import ScoreLineChart from "../components/ScoreLineChart";
import StatGrid from "../components/StatGrid";
import { useLanguage } from "../context/LanguageContext";
import { useTheme, ThemeColors } from "../context/ThemeContext";
import { RootStackParamList } from "../navigation/types";
import { useSubjectPalette } from "../practice/SubjectArt";
import { fontFamily, withFontFamily } from "../theme/typography";
import { Subject } from "../types";
import {
  averagePercent,
  buildChartPoints,
  CRITERIA_LABELS,
  CriteriaKey,
  filterHistory,
  personalBest,
  TimeRange,
  weakestCriterion,
} from "../utils/historyStats";
import { ESSAY_NAME } from "./subjects";

const CRITERIA: CriteriaKey[] = ["keseluruhan", "criterion1", "criterion2", "criterion3", "criterion4"];

export default function EssayStats({
  subject,
  items,
  range,
  rangeChips,
}: {
  subject: Subject;
  /** This subject's essays. */
  items: HistoryItem[];
  range: TimeRange;
  rangeChips: (color: string, onColor: string) => React.ReactNode;
}) {
  const { colors } = useTheme();
  const { lang, t } = useLanguage();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const p = useSubjectPalette(subject);
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [criteria, setCriteria] = useState<CriteriaKey>("keseluruhan");

  const average = useMemo(() => averagePercent(items), [items]);
  const best = useMemo(() => personalBest(items), [items]);
  const weakest = useMemo(() => weakestCriterion(items), [items]);
  const points = useMemo(() => buildChartPoints(filterHistory(items, range, "Semua"), criteria), [items, range, criteria]);

  return (
    <>
      <StatGrid
        stats={[
          { label: t("Essays marked", "Esei dinilai"), value: String(items.length), bg: p.tint, fg: p.ink },
          { label: t("Average", "Purata"), value: average, unit: "%", bg: colors.mintBg, fg: colors.mintDeep },
          {
            label: t("Weakest skill", "Kemahiran paling lemah"),
            value: weakest && CRITERIA_LABELS[subject][weakest.criteria],
            small: true,
            bg: colors.dangerBg,
            fg: colors.dangerDeep,
          },
          { label: t("Best", "Terbaik"), value: best && Math.round(best.percent), unit: "%", bg: colors.butterBg, fg: colors.butterDeep },
        ]}
      />

      <View style={styles.card}>
        <View style={styles.cardHead}>
          <Text style={styles.cardTitle}>{t("Scores", "Markah")}</Text>
          {rangeChips(p.accent, p.onAccent)}
        </View>
        {items.length > 0 && (
          <View style={styles.tabs}>
            {CRITERIA.map((key) => {
              const on = key === criteria;
              return (
                <TouchableOpacity
                  key={key}
                  style={[styles.tab, on && { backgroundColor: p.tint }]}
                  onPress={() => setCriteria(key)}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: on }}
                >
                  <Text style={[styles.tabText, on && { color: p.ink }]}>{CRITERIA_LABELS[subject][key]}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
        <ScoreLineChart
          points={points}
          subject={lang === "ms" ? "bm" : "english"}
          lineColor={p.accent}
          emptyText={items.length ? t("No essays in this period.", "Tiada esei dalam tempoh ini.") : t("No essays marked yet.", "Belum ada esei dinilai.")}
        />
      </View>

      <TouchableOpacity
        style={[styles.open, { backgroundColor: p.accent }]}
        activeOpacity={0.85}
        onPress={() => navigation.navigate("EssaySubject", { subject })}
        accessibilityRole="button"
      >
        <Text style={[styles.openText, { color: p.onAccent }]}>{t(`${ESSAY_NAME[subject]} essays`, `Esei ${ESSAY_NAME[subject]}`)}</Text>
        <Feather name="chevron-right" size={18} color={p.onAccent} />
      </TouchableOpacity>
    </>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create(
    withFontFamily({
      card: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 24, padding: 16 },
      cardHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 8, marginBottom: 10 },
      cardTitle: { fontSize: 14.5, color: colors.text, fontFamily: fontFamily.quicksand.bold },
      tabs: { flexDirection: "row", flexWrap: "wrap", gap: 2, marginBottom: 10, marginLeft: -10 },
      tab: { borderRadius: 999, paddingHorizontal: 10, minHeight: 30, justifyContent: "center" },
      tabText: { fontSize: 12, color: colors.subtleText, fontWeight: "700" },
      open: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, borderRadius: 18, minHeight: 52 },
      openText: { fontSize: 15, fontFamily: fontFamily.quicksand.bold },
    })
  );

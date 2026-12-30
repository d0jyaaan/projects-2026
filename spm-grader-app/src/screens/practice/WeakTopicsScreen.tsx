/** Every topic that is or was weak in this subject: how far each has come,
 * what to practise first, a printed paper and a re-test. */
import React, { useMemo } from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Feather } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useTheme, ThemeColors } from "../../context/ThemeContext";
import { useAppAlert } from "../../context/AppAlertContext";
import { RootStackParamList } from "../../navigation/types";
import { withFontFamily, fontFamily } from "../../theme/typography";
import { chapterIndex, getQuestion, tagName } from "../../practice/bank";
import { usePractice } from "../../practice/PracticeContext";
import { subjectLog } from "../../practice/practiceStats";
import { useBank } from "../../practice/remote";
import { basicFor, conceptDrill, conceptScores, drillSize, Journey, journeys, retest, topicPaper } from "../../practice/skill";
import { useSubjectPalette } from "../../practice/SubjectArt";
import { Header } from "../../practice/ui";

type Nav = NativeStackNavigationProp<RootStackParamList>;

const PAPER_SIZE = 15;
/** A paper covers this many topics, so each gets a few questions. */
const PAPER_TOPICS = 5;

export default function WeakTopicsScreen() {
  const { version: bankVersion, subject } = useBank();
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const navigation = useNavigation<Nav>();
  const { showAlert } = useAppAlert();
  const { progress, log: allLog, paper, addToPaper, lang } = usePractice();
  const p = useSubjectPalette(subject);
  const t = (en: string, ms: string) => (lang === "ms" ? ms : en);

  const log = useMemo(() => subjectLog(allLog, subject), [allLog, subject]);
  const all = useMemo(() => journeys(log), [log, bankVersion]);
  const scores = useMemo(() => new Map(conceptScores(log).map((s) => [s.id, s])), [log, bankVersion]);
  const weak = all.filter((j) => j.state === "weak");
  const improving = all.filter((j) => j.state === "improving");
  const fixed = all.filter((j) => j.state === "fixed");

  const drill = (ids: string[], title: string) => {
    if (ids.length) navigation.navigate("Question", { ids, index: 0, mode: "drill", title });
    else showAlert(t("No questions for this topic yet", "Belum ada soalan untuk topik ini"));
  };
  const practise = (id: string) => drill(conceptDrill(id, progress, drillSize()), tagName(id, lang));

  const makePaper = () => {
    const topics = [...weak, ...improving].slice(0, PAPER_TOPICS).map((j) => j.id);
    const ids = topicPaper(topics, progress, PAPER_SIZE, paper.ids);
    if (!ids.length) {
      showAlert(t("No new questions for these topics", "Tiada soalan baharu untuk topik ini"));
      return;
    }
    // Syllabus order, like a real trial paper.
    const chapter = (id: string) => chapterIndex(getQuestion(id)?.topic ?? "");
    addToPaper(ids.sort((a, b) => chapter(a) - chapter(b)));
    navigation.navigate("PaperBuilder");
  };

  const row = (j: Journey, i: number) => {
    const basic = j.state === "weak" ? basicFor(j.id, scores) : undefined;
    return (
      <View key={j.id} style={[styles.row, i > 0 && styles.divider]}>
        <TouchableOpacity style={styles.rowMain} onPress={() => practise(j.id)} accessibilityRole="button">
          <View style={{ flex: 1, gap: 7 }}>
            <View style={styles.rowHead}>
              <Text style={styles.rowTitle}>{tagName(j.id, lang)}</Text>
              <Text style={styles.score}>{j.percent > j.low ? `${j.low}% → ${j.percent}%` : `${j.percent}%`}</Text>
            </View>
            <View style={[styles.bar, { backgroundColor: p.tint }]}>
              <View style={[styles.barFill, { width: `${j.percent}%`, backgroundColor: p.accent }]} />
            </View>
          </View>
          <Text style={[styles.link, { color: p.accent }]}>{t("Practise", "Latih")}</Text>
        </TouchableOpacity>
        {basic && (
          <TouchableOpacity style={styles.basic} onPress={() => practise(basic)} hitSlop={6} accessibilityRole="button">
            <Feather name="corner-down-right" size={15} color={colors.subtleText} />
            <Text style={styles.basicText}>
              {t("Start with ", "Mulakan dengan ")}
              <Text style={{ color: p.accent }}>{tagName(basic, lang)}</Text>
            </Text>
          </TouchableOpacity>
        )}
      </View>
    );
  };

  const group = (title: string, items: Journey[], action?: React.ReactNode) =>
    items.length > 0 && (
      <View style={styles.section}>
        <View style={styles.sectionHead}>
          <Text style={styles.sectionTitle}>
            {title} <Text style={styles.count}>{items.length}</Text>
          </Text>
          {action}
        </View>
        <View style={styles.list}>{items.map(row)}</View>
      </View>
    );

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <StatusBar style={isDark ? "light" : "dark"} />
      <Header title={t("Weak topics", "Topik lemah")} maxWidth={760} />
      <ScrollView contentContainerStyle={styles.scroll}>
        {all.length === 0 && <Text style={styles.empty}>{t("No weak topics yet", "Belum ada topik lemah")}</Text>}

        {weak.length + improving.length > 0 && (
          <TouchableOpacity style={[styles.primary, { backgroundColor: p.accent }]} onPress={makePaper} accessibilityRole="button">
            <Feather name="file-text" size={18} color={p.onAccent} />
            <Text style={[styles.primaryText, { color: p.onAccent }]}>{t("Make a paper from these", "Bina kertas daripada topik ini")}</Text>
          </TouchableOpacity>
        )}

        {group(t("To fix", "Perlu dibaiki"), weak)}
        {group(t("Improving", "Semakin baik"), improving)}
        {group(
          t("Fixed", "Sudah dibaiki"),
          fixed,
          <TouchableOpacity
            onPress={() => drill(retest(fixed.map((j) => j.id), progress), t("Re-test", "Uji semula"))}
            hitSlop={8}
            accessibilityRole="button"
          >
            <Text style={[styles.link, { color: p.accent }]}>{t("Re-test", "Uji semula")}</Text>
          </TouchableOpacity>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create(
    withFontFamily({
      safeArea: { flex: 1, backgroundColor: colors.background },
      scroll: { padding: 20, paddingTop: 6, paddingBottom: 40, width: "100%", maxWidth: 760, alignSelf: "center" },
      empty: { fontSize: 15, color: colors.subtleText, textAlign: "center", marginTop: 60 },
      primary: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 10,
        borderRadius: 18,
        minHeight: 56,
        paddingHorizontal: 16,
      },
      primaryText: { fontSize: 16, fontFamily: fontFamily.quicksand.bold },
      section: { marginTop: 26 },
      sectionHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline" },
      sectionTitle: { fontSize: 18, color: colors.text, fontFamily: fontFamily.quicksand.bold, marginBottom: 12 },
      count: { color: colors.subtleText },
      list: { backgroundColor: colors.surface, borderRadius: 22, paddingHorizontal: 14 },
      row: { paddingVertical: 14, gap: 10 },
      divider: { borderTopWidth: 1, borderTopColor: colors.border },
      rowMain: { flexDirection: "row", alignItems: "center", gap: 14 },
      rowHead: { flexDirection: "row", alignItems: "baseline", gap: 10 },
      rowTitle: { flexGrow: 1, flexShrink: 1, fontSize: 15, color: colors.text, fontWeight: "700" },
      score: { fontSize: 13, color: colors.subtleText, fontWeight: "800", fontVariant: ["tabular-nums"] },
      link: { fontSize: 14, fontWeight: "800" },
      bar: { height: 5, borderRadius: 3, overflow: "hidden" },
      barFill: { height: 5, borderRadius: 3 },
      basic: { flexDirection: "row", alignItems: "center", gap: 7, minHeight: 28 },
      basicText: { flex: 1, fontSize: 14, color: colors.subtleText, fontWeight: "700" },
    })
  );

import React, { useMemo, useState } from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Feather } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useTheme, ThemeColors } from "../../context/ThemeContext";
import { RootStackParamList } from "../../navigation/types";
import { withFontFamily, fontFamily } from "../../theme/typography";
import { usePractice } from "../../practice/PracticeContext";
import { CHAPTERS, PAPERS, QUESTIONS, tagName } from "../../practice/bank";
import { buildDrill, dueIds, topicStats, weakTopics } from "../../practice/skill";
import { Segmented } from "../../practice/ui";
import { useBank } from "../../practice/remote";

type Nav = NativeStackNavigationProp<RootStackParamList>;

export default function PracticeScreen() {
  const { version: bankVersion } = useBank(); // re-render when a new copy of the bank arrives
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const navigation = useNavigation<Nav>();
  const insets = useSafeAreaInsets();
  const { progress, skill, paper, lang } = usePractice();
  const t = (en: string, ms: string) => (lang === "ms" ? ms : en);
  const alt = lang === "ms" ? "en" : "ms";
  const [form, setForm] = useState<4 | 5>(4);

  const now = Date.now();
  const stats = useMemo(() => topicStats(progress, skill), [progress, skill, bankVersion]);
  const due = useMemo(() => dueIds(progress, now), [progress]); // eslint-disable-line react-hooks/exhaustive-deps
  const weak = useMemo(() => weakTopics(stats, 3), [stats]);

  const answered = QUESTIONS.filter((q) => progress[q.id]?.attempts).length;
  const done = QUESTIONS.filter((q) => progress[q.id]?.done).length;
  const totals = Object.values(stats).reduce((a, s) => ({ att: a.att + s.attempts, cor: a.cor + s.correct }), { att: 0, cor: 0 });
  const accuracy = totals.att ? Math.round((100 * totals.cor) / totals.att) : null;

  const startDrill = () => {
    const ids = buildDrill(progress, skill, 10);
    if (ids.length) navigation.navigate("Question", { ids, index: 0, mode: "drill", title: t("Smart drill", "Latihan pintar") });
  };
  const practiseTopic = (topic: string) => {
    const ids = QUESTIONS.filter((q) => q.topic === topic && q.type === "mcq").map((q) => q.id);
    navigation.navigate("Question", { ids, index: 0, mode: "drill", title: tagName(topic, lang) });
  };

  const chapters = CHAPTERS.filter((c) => c.form === form);

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <StatusBar style={isDark ? "light" : "dark"} />
      <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + (paper.ids.length ? 190 : 120) }]}>
        <Text style={styles.eyebrow}>{t("Practice · Physics", "Latihan · Fizik")}</Text>
        <Text style={styles.title}>{t("Every trial question. One place.", "Semua soalan percubaan. Satu tempat.")}</Text>
        <Text style={styles.sub}>
          {t(
            `${QUESTIONS.length} questions from ${PAPERS.length} trial ${PAPERS.length === 1 ? "paper" : "papers"}. More are on the way.`,
            `${QUESTIONS.length} soalan daripada ${PAPERS.length} kertas percubaan. Lagi akan datang.`
          )}
        </Text>

        <View style={styles.statsRow}>
          <Stat colors={colors} label={t("Answered", "Dijawab")} value={`${answered}/${QUESTIONS.length}`} bg={colors.mintBg} fg={colors.mintDeep} />
          <Stat colors={colors} label={t("Accuracy", "Ketepatan")} value={accuracy == null ? "–" : `${accuracy}%`} bg={colors.skyBg} fg={colors.skyDeep} />
          <Stat colors={colors} label={t("Printed", "Dicetak")} value={String(done)} bg={colors.butterBg} fg={colors.butterDeep} />
        </View>

        <TouchableOpacity style={styles.primary} onPress={startDrill} accessibilityRole="button">
          <Feather name="zap" size={18} color={colors.surface} />
          <View style={{ flex: 1 }}>
            <Text style={styles.primaryText}>{t("Smart drill", "Latihan pintar")}</Text>
            <Text style={styles.primarySub}>{t("10 questions picked for you", "10 soalan dipilih untuk anda")}</Text>
          </View>
          <Feather name="chevron-right" size={20} color={colors.surface} />
        </TouchableOpacity>

        <View style={styles.actionRow}>
          <TouchableOpacity style={styles.action} onPress={() => navigation.navigate("QuestionBrowser")} accessibilityRole="button">
            <Feather name="search" size={18} color={colors.text} />
            <Text style={styles.actionText}>{t("Browse questions", "Cari soalan")}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.action} onPress={() => navigation.navigate("PaperBuilder")} accessibilityRole="button">
            <Feather name="file-text" size={18} color={colors.text} />
            <Text style={styles.actionText}>{t("Build a paper", "Bina kertas")}</Text>
          </TouchableOpacity>
        </View>

        {due.length > 0 && (
          <TouchableOpacity
            style={[styles.banner, { backgroundColor: colors.pinkBg }]}
            onPress={() => navigation.navigate("Question", { ids: due, index: 0, mode: "drill", title: t("Review", "Ulang kaji") })}
            accessibilityRole="button"
          >
            <Feather name="rotate-ccw" size={18} color={colors.pinkDeep} />
            <Text style={[styles.bannerText, { color: colors.pinkDeep }]}>
              {t(
                `${due.length} missed ${due.length === 1 ? "question is" : "questions are"} due for review`,
                `${due.length} soalan yang salah perlu diulang kaji`
              )}
            </Text>
            <Feather name="chevron-right" size={18} color={colors.pinkDeep} />
          </TouchableOpacity>
        )}

        {weak.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHead}>
              <Text style={styles.sectionTitle}>{t("Work on these", "Perlu diperbaiki")}</Text>
              <TouchableOpacity onPress={() => navigation.navigate("PracticeProgress")} hitSlop={8}>
                <Text style={styles.link}>{t("All progress", "Semua kemajuan")}</Text>
              </TouchableOpacity>
            </View>
            {weak.map((w) => (
              <TouchableOpacity key={w.topic} style={styles.weakRow} onPress={() => practiseTopic(w.topic)} accessibilityRole="button">
                <View style={{ flex: 1 }}>
                  <Text style={styles.rowTitle}>{tagName(w.topic, lang)}</Text>
                  <Text style={styles.rowSub}>
                    {t(
                      `${Math.round(w.accuracy * 100)}% right over ${w.attempts} ${w.attempts === 1 ? "try" : "tries"}`,
                      `${Math.round(w.accuracy * 100)}% betul dalam ${w.attempts} cubaan`
                    )}
                  </Text>
                </View>
                <Text style={styles.link}>{t("Practise", "Latih")}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        <View style={styles.section}>
          <View style={styles.sectionHead}>
            <Text style={styles.sectionTitle}>{t("Chapters", "Bab")}</Text>
            {weak.length === 0 && (
              <TouchableOpacity onPress={() => navigation.navigate("PracticeProgress")} hitSlop={8}>
                <Text style={styles.link}>{t("Progress", "Kemajuan")}</Text>
              </TouchableOpacity>
            )}
          </View>
          <Segmented
            options={[
              { value: 4 as const, label: t("Form 4", "Tingkatan 4") },
              { value: 5 as const, label: t("Form 5", "Tingkatan 5") },
            ]}
            value={form}
            onChange={setForm}
            style={{ marginBottom: 12 }}
          />
          {chapters.map((c) => {
            const st = stats[c.id];
            const total = st?.total ?? 0;
            const pct = total ? (st.answered / total) * 100 : 0;
            const n = CHAPTERS.indexOf(c) + 1;
            return (
              <TouchableOpacity
                key={c.id}
                style={styles.chapter}
                disabled={!total}
                onPress={() => navigation.navigate("QuestionBrowser", { filter: { chapters: [c.id] }, title: tagName(c.id, lang) })}
                accessibilityRole="button"
                accessibilityLabel={`${tagName(c.id, lang)}, ${total}`}
              >
                <View style={[styles.badge, { backgroundColor: PASTEL(colors, n).bg }]}>
                  <Text style={[styles.badgeText, { color: PASTEL(colors, n).fg }]}>{n}</Text>
                </View>
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={styles.rowTitle}>{tagName(c.id, lang)}</Text>
                  <Text style={styles.rowSub}>
                    {tagName(c.id, alt)} ·{" "}
                    {total ? t(`${st.answered}/${total} answered`, `${st.answered}/${total} dijawab`) : t("no questions yet", "belum ada soalan")}
                  </Text>
                  {total > 0 && (
                    <View style={styles.bar}>
                      <View style={[styles.barFill, { width: `${pct}%` }]} />
                    </View>
                  )}
                </View>
                {total > 0 && <Feather name="chevron-right" size={18} color={colors.faintText} />}
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>

      {paper.ids.length > 0 && (
        <TouchableOpacity
          style={[styles.basket, { bottom: insets.bottom + 92 }]}
          onPress={() => navigation.navigate("PaperBuilder")}
          accessibilityRole="button"
        >
          <Feather name="file-text" size={18} color={colors.surface} />
          <View style={{ flex: 1 }}>
            <Text style={styles.basketTitle} numberOfLines={1}>{paper.title || t("Your paper", "Kertas anda")}</Text>
            <Text style={styles.basketSub}>{t(`${paper.ids.length} questions`, `${paper.ids.length} soalan`)}</Text>
          </View>
          <Text style={styles.basketTitle}>{t("Build", "Bina")}</Text>
          <Feather name="chevron-right" size={18} color={colors.surface} />
        </TouchableOpacity>
      )}
    </SafeAreaView>
  );
}

function PASTEL(colors: ThemeColors, n: number) {
  const set = [
    { bg: colors.skyBg, fg: colors.skyDeep },
    { bg: colors.mintBg, fg: colors.mintDeep },
    { bg: colors.butterBg, fg: colors.butterDeep },
    { bg: colors.lavBg, fg: colors.lavDeep },
    { bg: colors.pinkBg, fg: colors.pinkDeep },
  ];
  return set[(n - 1) % set.length];
}

function Stat({ label, value, bg, fg, colors }: { label: string; value: string; bg: string; fg: string; colors: ThemeColors }) {
  return (
    <View style={{ flex: 1, backgroundColor: bg, borderRadius: 18, padding: 12, gap: 2 }}>
      <Text style={{ fontSize: 20, color: fg, fontFamily: fontFamily.quicksand.bold }}>{value}</Text>
      <Text style={{ fontSize: 12, color: fg, fontFamily: fontFamily.nunito.bold }}>{label}</Text>
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create(
    withFontFamily({
      safeArea: { flex: 1, backgroundColor: colors.background },
      scroll: { padding: 20, paddingTop: 16 },
      eyebrow: { fontSize: 12.5, color: colors.subtleText, fontWeight: "800", letterSpacing: 0.6, textTransform: "uppercase" },
      title: { fontSize: 28, lineHeight: 33, color: colors.text, fontFamily: fontFamily.quicksand.bold, marginTop: 4 },
      sub: { fontSize: 14, color: colors.subtleText, marginTop: 6 },
      statsRow: { flexDirection: "row", gap: 10, marginTop: 18 },
      primary: {
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        backgroundColor: colors.heroRing,
        borderRadius: 20,
        padding: 16,
        marginTop: 14,
      },
      primaryText: { color: colors.surface, fontSize: 16, fontFamily: fontFamily.quicksand.bold },
      primarySub: { color: colors.surface, fontSize: 12.5, opacity: 0.9 },
      actionRow: { flexDirection: "row", gap: 10, marginTop: 10 },
      action: {
        flex: 1,
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        backgroundColor: colors.surface,
        borderRadius: 16,
        paddingHorizontal: 14,
        minHeight: 52,
      },
      actionText: { fontSize: 14, color: colors.text, fontWeight: "800" },
      banner: { flexDirection: "row", alignItems: "center", gap: 10, borderRadius: 16, padding: 14, marginTop: 12 },
      bannerText: { flex: 1, fontSize: 14, fontWeight: "800" },
      section: { marginTop: 24 },
      sectionHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", marginBottom: 10 },
      sectionTitle: { fontSize: 18, color: colors.text, fontFamily: fontFamily.quicksand.bold },
      link: { fontSize: 14, color: colors.mintDeep, fontWeight: "800" },
      weakRow: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: colors.surface,
        borderRadius: 16,
        padding: 14,
        marginBottom: 8,
      },
      rowTitle: { fontSize: 15, color: colors.text, fontWeight: "800" },
      rowSub: { fontSize: 12.5, color: colors.subtleText },
      chapter: {
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        backgroundColor: colors.surface,
        borderRadius: 18,
        padding: 14,
        marginBottom: 8,
      },
      badge: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center" },
      badgeText: { fontSize: 16, fontFamily: fontFamily.quicksand.bold },
      bar: { height: 5, borderRadius: 3, backgroundColor: colors.panel, overflow: "hidden", marginTop: 2 },
      barFill: { height: 5, borderRadius: 3, backgroundColor: colors.heroRing },
      basket: {
        position: "absolute",
        left: 20,
        right: 20,
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        backgroundColor: colors.text,
        borderRadius: 18,
        paddingHorizontal: 16,
        minHeight: 58,
      },
      basketTitle: { color: colors.surface, fontSize: 15, fontWeight: "800" },
      basketSub: { color: colors.surface, fontSize: 12, opacity: 0.8 },
    })
  );

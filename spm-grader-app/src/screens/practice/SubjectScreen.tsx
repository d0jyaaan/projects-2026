/** One subject: drills, browsing, the paper builder and its chapters. */
import React, { useMemo, useState } from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, useWindowDimensions, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Feather } from "@expo/vector-icons";
import { RouteProp, useNavigation, useRoute } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { SkeletonHandoff, SkeletonLine, SkeletonRows } from "../../components/motion";
import { LoadingScene, OfflineScene } from "../../components/Scenes";
import { useTheme, ThemeColors } from "../../context/ThemeContext";
import { RootStackParamList } from "../../navigation/types";
import { withFontFamily, fontFamily } from "../../theme/typography";
import { usePractice } from "../../practice/PracticeContext";
import { CHAPTERS, QUESTIONS, tagName } from "../../practice/bank";
import { buildDrill, chapterMastery, chapterScores, conceptDrill, conceptScores, drillSize, dueIds, isWeak, journeys, reviewIds, topicStats } from "../../practice/skill";
import { ChapterBadge } from "../../practice/TopicLevel";
import { subjectLog, subjectSummary } from "../../practice/practiceStats";
import { Header, Segmented } from "../../practice/ui";
import { useBank } from "../../practice/remote";
import { Cover, SubjectDrawing, useSubjectPalette } from "../../practice/SubjectArt";
import { SubjectId, subjectName, subjectOf } from "../../practice/subjects";

type Nav = NativeStackNavigationProp<RootStackParamList>;

/** Shows the subject's cover while its questions load, then the page. */
export default function SubjectScreen() {
  const { params } = useRoute<RouteProp<RootStackParamList, "PracticeSubject">>();
  const { ready, switching, switchError } = useBank();
  const { colors } = useTheme();
  const { lang } = usePractice();
  if (switchError === params.subject) return <SubjectPage />;
  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <SkeletonHandoff
        fill
        ready={ready && !switching}
        label={lang === "ms" ? "Memuatkan soalan" : "Loading questions"}
        skeleton={<SubjectSkeleton subject={params.subject} />}
      >
        <SubjectPage />
      </SkeletonHandoff>
    </View>
  );
}

function SubjectSkeleton({ subject }: { subject: SubjectId }) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { lang } = usePractice();
  const wide = useWindowDimensions().width >= 860;
  const p = useSubjectPalette(subject);
  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <Header title={lang === "ms" ? "Latihan" : "Practice"} maxWidth={1080} />
      <View style={styles.scroll}>
        <Cover subject={subject}>
          <View style={styles.coverArt} pointerEvents="none">
            <SubjectDrawing subject={subject} width={wide ? 220 : 168} height={wide ? 138 : 105} />
          </View>
          <View style={styles.cover}>
            <Text style={[styles.title, { color: p.ink }]}>{subjectName(subject, lang)}</Text>
            <View style={styles.numbers}>
              {[0, 1, 2].map((i) => (
                <View key={i} style={{ gap: 7, height: 42, justifyContent: "center" }}>
                  <SkeletonLine width={46} height={16} order={i} color={p.ink} />
                  <SkeletonLine width={58} height={9} order={i + 1} color={p.ink} />
                </View>
              ))}
            </View>
          </View>
        </Cover>
        <LoadingScene size={150} style={{ alignSelf: "center", marginVertical: 12 }} />
        <SkeletonRows rows={5} badge={38} color={p.accent} />
      </View>
    </SafeAreaView>
  );
}

function SubjectPage() {
  const { params } = useRoute<RouteProp<RootStackParamList, "PracticeSubject">>();
  // The filter panel can switch subject too, so the bank decides which
  // subject this page shows; params only says which one was tapped.
  const { version: bankVersion, subject, setSubject, ready, switching, switchError } = useBank();
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const navigation = useNavigation<Nav>();
  const insets = useSafeAreaInsets();
  const wide = useWindowDimensions().width >= 860;
  const { progress, log: allLog, paper, lang } = usePractice();
  const t = (en: string, ms: string) => (lang === "ms" ? ms : en);
  const [form, setForm] = useState<4 | 5>(4);
  const failed = switchError === params.subject;
  const p = useSubjectPalette(failed ? params.subject : subject);

  const stats = useMemo(() => topicStats(progress), [progress, bankVersion]);
  const log = useMemo(() => subjectLog(allLog, subject), [allLog, subject]);
  const due = useMemo(() => dueIds(progress, Date.now()).filter((id) => subjectOf(id) === subject), [progress, subject]);
  const weak = useMemo(() => conceptScores(log).filter(isWeak).slice(0, 3), [log, bankVersion]);
  const chapters = useMemo(() => new Map(chapterScores(log).map((c) => [c.id, c])), [log, bankVersion]);
  const past = useMemo(() => journeys(log).length, [log, bankVersion]);
  const sum = useMemo(() => subjectSummary(progress, subject), [progress, subject]);

  if (failed || !ready || switching) {
    const name = subjectName(params.subject, lang);
    return (
      <SafeAreaView style={styles.safeArea} edges={["top"]}>
        <StatusBar style={isDark ? "light" : "dark"} />
        <Header title={name} maxWidth={1080} />
        <View style={styles.center}>
          {failed ? (
            <>
              <OfflineScene />
              <Text style={styles.rowTitle}>
                {t(`Can't load ${name}. Check your connection.`, `${name} tidak dapat dimuatkan. Semak sambungan anda.`)}
              </Text>
              <TouchableOpacity
                style={[styles.retry, { backgroundColor: p.accent }]}
                onPress={() => setSubject(params.subject)}
                accessibilityRole="button"
              >
                <Text style={[styles.primaryText, { color: p.onAccent }]}>{t("Try again", "Cuba lagi")}</Text>
              </TouchableOpacity>
            </>
          ) : null}
        </View>
      </SafeAreaView>
    );
  }

  const total = QUESTIONS.length;
  const startDrill = () => {
    const ids = buildDrill(progress, log);
    if (ids.length) navigation.navigate("Question", { ids, index: 0, mode: "drill", title: t("Drill", "Latih tubi") });
  };
  const size = drillSize();
  const practiseConcept = (id: string) => {
    const ids = conceptDrill(id, progress, size);
    if (ids.length) navigation.navigate("Question", { ids, index: 0, mode: "drill", title: tagName(id, lang) });
  };

  const chapterList = (f: number) => (
    <View style={styles.list}>
      {CHAPTERS.filter((c) => c.form === f).map((c, i) => {
        const st = stats[c.id];
        const n = st?.total ?? 0;
        return (
          <TouchableOpacity
            key={c.id}
            style={[styles.chapter, i > 0 && styles.divider, !n && { opacity: 0.5 }]}
            disabled={!n}
            onPress={() => navigation.navigate("QuestionBrowser", { filter: { chapters: [c.id] }, title: tagName(c.id, lang) })}
            accessibilityRole="button"
            accessibilityLabel={`${tagName(c.id, lang)}, ${st?.answered ?? 0}/${n} ${t("answered", "dijawab")}`}
          >
            <ChapterBadge id={c.id} subject={subject} value={chapterMastery(chapters.get(c.id))} from={0} size={46} delay={100 + i * 80} />
            <View style={{ flex: 1, gap: 7 }}>
              <View style={styles.chapterHead}>
                <Text style={[styles.rowTitle, { flex: 1 }]}>
                  {CHAPTERS.indexOf(c) + 1}. {tagName(c.id, lang)}
                </Text>
                <Text style={styles.count}>
                  {st?.answered ?? 0}/{n}
                </Text>
              </View>
              <View style={[styles.bar, { backgroundColor: p.tint }]}>
                <View style={[styles.barFill, { width: `${n ? (100 * st.answered) / n : 0}%`, backgroundColor: p.accent }]} />
              </View>
            </View>
          </TouchableOpacity>
        );
      })}
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <StatusBar style={isDark ? "light" : "dark"} />
      <Header title={t("Practice", "Latihan")} maxWidth={1080} />
      <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + (paper.ids.length ? 110 : 32) }]}>
        <Cover subject={subject}>
          <View style={styles.coverArt} pointerEvents="none">
            <SubjectDrawing subject={subject} width={wide ? 220 : 168} height={wide ? 138 : 105} />
          </View>
          <View style={styles.cover}>
            <Text style={[styles.title, { color: p.ink }]}>{subjectName(subject, lang)}</Text>
            <View style={styles.numbers}>
              <Num color={p.ink} label={t("Answered", "Dijawab")} value={String(sum.answered)} of={total} />
              <Num color={p.ink} label={t("Correct", "Betul")} value={sum.accuracy == null ? "–" : `${sum.accuracy}%`} />
              <Num color={p.ink} label={t("Printed", "Dicetak")} value={String(sum.printed)} />
            </View>
          </View>
        </Cover>

        <TouchableOpacity style={[styles.primary, { backgroundColor: p.accent }]} onPress={startDrill} accessibilityRole="button">
          <Feather name="zap" size={18} color={p.onAccent} />
          <Text style={[styles.primaryText, { color: p.onAccent }]}>
            {t(`Start a ${size}-question drill`, `Mula latih tubi ${size} soalan`)}
          </Text>
        </TouchableOpacity>

        <View style={styles.actionRow}>
          {(
            [
              ["search", wide ? t("Browse questions", "Cari soalan") : t("Browse", "Cari soalan"), "QuestionBrowser"],
              ["file-text", t("Build a paper", "Bina kertas"), "PaperBuilder"],
              ["award", t("Full paper", "Kertas penuh"), "ExamPaper"],
            ] as const
          ).map(([icon, label, to]) => (
            <TouchableOpacity
              key={to}
              style={[styles.action, !wide && styles.actionNarrow]}
              onPress={() => navigation.navigate(to)}
              accessibilityRole="button"
            >
              <Feather name={icon} size={18} color={p.accent} />
              <Text style={styles.actionText}>{label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {due.length > 0 && (
          <TouchableOpacity
            style={[styles.banner, { backgroundColor: colors.pinkBg }]}
            onPress={() => navigation.navigate("Question", { ids: reviewIds(due, progress), index: 0, mode: "drill", title: t("Review", "Ulang kaji") })}
            accessibilityRole="button"
          >
            <Feather name="rotate-ccw" size={18} color={colors.pinkDeep} />
            <Text style={[styles.bannerText, { color: colors.pinkDeep }]}>
              {t(
                `Review ${due.length} missed ${due.length === 1 ? "question" : "questions"}`,
                `Ulang kaji ${due.length} soalan yang salah`
              )}
            </Text>
            <Feather name="chevron-right" size={18} color={colors.pinkDeep} />
          </TouchableOpacity>
        )}

        {past > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHead}>
              <Text style={styles.sectionTitle}>{t("Weakest topics", "Topik paling lemah")}</Text>
              <TouchableOpacity onPress={() => navigation.navigate("WeakTopics")} hitSlop={8} accessibilityRole="button">
                <Text style={[styles.link, { color: p.accent }]}>{t("See all", "Lihat semua")}</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.list}>
              {weak.length === 0 && (
                <View style={styles.chapter}>
                  <Text style={[styles.rowTitle, { flex: 1 }]}>{t("No weak topics now", "Tiada topik lemah sekarang")}</Text>
                </View>
              )}
              {weak.map((w, i) => (
                <TouchableOpacity
                  key={w.id}
                  style={[styles.chapter, i > 0 && styles.divider]}
                  onPress={() => practiseConcept(w.id)}
                  accessibilityRole="button"
                >
                  <View style={{ flex: 1, gap: 7 }}>
                    <View style={styles.chapterHead}>
                      <Text style={[styles.rowTitle, { flex: 1 }]}>{tagName(w.id, lang)}</Text>
                      <Text style={styles.count}>{w.percent}%</Text>
                    </View>
                    <View style={[styles.bar, { backgroundColor: p.tint }]}>
                      <View style={[styles.barFill, { width: `${w.percent}%`, backgroundColor: p.accent }]} />
                    </View>
                  </View>
                  <Text style={[styles.link, { color: p.accent }]}>{t("Practise", "Latih")}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        <View style={styles.section}>
          <View style={styles.sectionHead}>
            <Text style={styles.sectionTitle}>{t("Chapters", "Bab")}</Text>
            <TouchableOpacity onPress={() => navigation.navigate("PracticeProgress")} hitSlop={8} accessibilityRole="button">
              <Text style={[styles.link, { color: p.accent }]}>{t("Progress", "Kemajuan")}</Text>
            </TouchableOpacity>
          </View>
          {wide ? (
            <View style={styles.columns}>
              {[4, 5].map((f) => (
                <View key={f} style={{ flex: 1 }}>
                  <Text style={styles.formTitle}>{t(`Form ${f}`, `Tingkatan ${f}`)}</Text>
                  {chapterList(f)}
                </View>
              ))}
            </View>
          ) : (
            <>
              <Segmented
                options={[
                  { value: 4 as const, label: t("Form 4", "Tingkatan 4") },
                  { value: 5 as const, label: t("Form 5", "Tingkatan 5") },
                ]}
                value={form}
                onChange={setForm}
                style={{ marginBottom: 12 }}
              />
              {chapterList(form)}
            </>
          )}
        </View>
      </ScrollView>

      {paper.ids.length > 0 && (
        <TouchableOpacity
          style={[styles.basket, { bottom: insets.bottom + 20 }]}
          onPress={() => navigation.navigate("PaperBuilder")}
          accessibilityRole="button"
        >
          <Feather name="file-text" size={18} color={colors.surface} />
          <Text style={[styles.basketText, { flex: 1 }]} numberOfLines={1}>
            {paper.title || t("Your paper", "Kertas anda")}
          </Text>
          <Text style={styles.basketText}>{t(`${paper.ids.length} questions`, `${paper.ids.length} soalan`)}</Text>
          <Feather name="chevron-right" size={18} color={colors.surface} />
        </TouchableOpacity>
      )}
    </SafeAreaView>
  );
}

function Num({ label, value, of, color }: { label: string; value: string; of?: number; color: string }) {
  return (
    <View>
      <Text style={{ fontSize: 20, color, fontFamily: fontFamily.quicksand.bold }}>
        {value}
        {of != null && <Text style={{ fontSize: 13 }}>/{of}</Text>}
      </Text>
      <Text style={{ fontSize: 12.5, color, fontFamily: fontFamily.nunito.bold }}>{label}</Text>
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create(
    withFontFamily({
      safeArea: { flex: 1, backgroundColor: colors.background },
      scroll: { padding: 20, paddingTop: 6, width: "100%", maxWidth: 1080, alignSelf: "center" },
      center: { flex: 1, alignItems: "center", justifyContent: "center", padding: 32, gap: 16 },
      retry: { borderRadius: 16, paddingHorizontal: 22, minHeight: 46, justifyContent: "center" },
      cover: { padding: 18, minHeight: 176, justifyContent: "space-between", gap: 34 },
      coverArt: { position: "absolute", right: 10, top: 10 },
      title: { fontSize: 28, lineHeight: 34, fontFamily: fontFamily.quicksand.bold, maxWidth: "56%" },
      numbers: { flexDirection: "row", gap: 28 },
      primary: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 10,
        borderRadius: 18,
        minHeight: 56,
        paddingHorizontal: 16,
        marginTop: 14,
      },
      primaryText: { fontSize: 16, fontFamily: fontFamily.quicksand.bold },
      actionRow: { flexDirection: "row", gap: 10, marginTop: 10 },
      action: {
        flex: 1,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        backgroundColor: colors.surface,
        borderRadius: 18,
        paddingHorizontal: 10,
        minHeight: 52,
      },
      actionNarrow: { flexDirection: "column", gap: 6, paddingHorizontal: 4, paddingVertical: 12, minHeight: 68 },
      actionText: { fontSize: 14, color: colors.text, fontWeight: "800" },
      banner: { flexDirection: "row", alignItems: "center", gap: 10, borderRadius: 18, padding: 15, marginTop: 10 },
      bannerText: { flex: 1, fontSize: 14, fontWeight: "800" },
      section: { marginTop: 28 },
      sectionHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline" },
      sectionTitle: { fontSize: 18, color: colors.text, fontFamily: fontFamily.quicksand.bold, marginBottom: 12 },
      formTitle: { fontSize: 14, color: colors.subtleText, fontWeight: "800", marginBottom: 8 },
      columns: { flexDirection: "row", gap: 16, alignItems: "flex-start" },
      link: { fontSize: 14, fontWeight: "800" },
      list: { backgroundColor: colors.surface, borderRadius: 22, paddingHorizontal: 14 },
      chapter: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 14 },
      divider: { borderTopWidth: 1, borderTopColor: colors.border },
      chapterHead: { flexDirection: "row", alignItems: "baseline", gap: 10 },
      rowTitle: { fontSize: 15, color: colors.text, fontWeight: "700" },
      count: { fontSize: 13, color: colors.subtleText, fontWeight: "700", fontVariant: ["tabular-nums"] },
      bar: { height: 5, borderRadius: 3, overflow: "hidden" },
      barFill: { height: 5, borderRadius: 3 },
      basket: {
        position: "absolute",
        left: 20,
        right: 20,
        maxWidth: 1040,
        marginHorizontal: "auto",
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        backgroundColor: colors.text,
        borderRadius: 18,
        paddingHorizontal: 16,
        minHeight: 56,
      },
      basketText: { color: colors.surface, fontSize: 15, fontWeight: "800" },
    })
  );

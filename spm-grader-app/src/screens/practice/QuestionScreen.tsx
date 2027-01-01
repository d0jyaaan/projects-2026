import React, { useEffect, useMemo, useRef, useState } from "react";
import { Image, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Feather, Ionicons } from "@expo/vector-icons";
import { RouteProp, useNavigation, useRoute } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { FinishedScene } from "../../components/Scenes";
import { useTheme, ThemeColors } from "../../context/ThemeContext";
import { RootStackParamList } from "../../navigation/types";
import { withFontFamily, fontFamily } from "../../theme/typography";
import { usePractice } from "../../practice/PracticeContext";
import { figureAsset, getQuestion, tagName } from "../../practice/bank";
import { Header } from "../../practice/ui";
import QuestionPanel from "../../practice/QuestionPanel";
import { subjectLog } from "../../practice/practiceStats";
import { Attempt, chapterMastery, chapterScores, conceptDrill, conceptScores, conceptsIn, followUp, isWeak, mastery, PASS } from "../../practice/skill";
import GrowthPopup, { Growth } from "../../practice/GrowthPopup";
import { PlantPicture } from "../../practice/Plant";
import { DrillBar, levelOf, PopIn, ScoreRing, TopicBar } from "../../practice/TopicLevel";
import { subjectOf } from "../../practice/subjects";
import { loadFull, useBank } from "../../practice/remote";
import useStudyMotion from "../../hooks/useStudyMotion";

/** After a miss, another question on the topic comes up this many places later. */
const FOLLOW_UP_GAP = 3;
const MAX_FOLLOW_UPS = 3;

type Nav = NativeStackNavigationProp<RootStackParamList>;

export default function QuestionScreen() {
  useBank(); // re-render when a new copy of the bank arrives
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const navigation = useNavigation<Nav>();
  const insets = useSafeAreaInsets();
  const { params } = useRoute<RouteProp<RootStackParamList, "Question">>();
  const { recordAttempt, recordMarks, progress, log, paper, togglePaper, lang } = usePractice();
  const t = (en: string, ms: string) => (lang === "ms" ? ms : en);
  // A drill grows by up to MAX_FOLLOW_UPS questions when some are missed.
  const [ids, setIds] = useState(params.ids);
  const [index, setIndex] = useState(params.index);
  const [chosen, setChosen] = useState<Record<string, string>>({});
  const [marked, setMarked] = useState<Record<string, { got: number; outOf: number }>>({});
  /** Right answers in a row, up to the latest one. */
  const [run, setRun] = useState(0);
  const motion = useStudyMotion();
  /** The level-up pop-up: opens once the score has counted up. */
  const [popup, setPopup] = useState<"waiting" | "open" | "closed">("waiting");
  // The scores before this drill, for the summary.
  const [logAtStart] = useState(log);
  const started = useRef(Date.now());

  const finished = params.mode === "drill" && index >= ids.length;
  const q = !finished ? getQuestion(ids[index]) : undefined;

  useEffect(() => {
    started.current = Date.now();
  }, [index]);

  useEffect(() => {
    if (!finished) return;
    const timer = setTimeout(() => setPopup((x) => (x === "waiting" ? "open" : x)), 1500);
    return () => clearTimeout(timer);
  }, [finished]);

  // Fetch the next questions and their pictures early, so Next is instant.
  useEffect(() => {
    const ahead = ids.slice(index + 1, index + 4);
    if (!ahead.length) return;
    loadFull(ahead, getQuestion)
      .then((found) => {
        for (const x of Object.values(found)) {
          for (const f of x.figures ?? []) {
            const uri = f.key && figureAsset(f.key)?.uri;
            if (uri) Image.prefetch(uri).catch(() => {});
          }
        }
      })
      .catch(() => {}); // the panel shows its own error
  }, [ids, index]);

  if (finished) {
    // Marks out of the total: one per multiple-choice question.
    const result = (id: string) => marked[id] ?? (chosen[id] ? { got: chosen[id] === getQuestion(id)?.answer ? 1 : 0, outOf: 1 } : undefined);
    const answered = ids.filter((id) => result(id));
    const missed = answered.filter((id) => result(id)!.got / result(id)!.outOf < PASS);
    const got = answered.reduce((n, id) => n + result(id)!.got, 0);
    const outOf = answered.reduce((n, id) => n + result(id)!.outOf, 0);
    const practised: Record<string, { got: number; outOf: number }> = {};
    for (const id of answered) {
      for (const c of conceptsIn(getQuestion(id)!)) {
        practised[c] ??= { got: 0, outOf: 0 };
        practised[c].got += result(id)!.got;
        practised[c].outOf += result(id)!.outOf;
      }
    }
    const subject = subjectOf(ids[0]);
    const scoresOf = (log: Attempt[]) => new Map(conceptScores(subject ? subjectLog(log, subject) : []).map((c) => [c.id, c]));
    const before = scoresOf(logAtStart);
    const after = scoresOf(log);
    // Chapters whose plant reached a new level in this drill. They grow from
    // the start of their old level, so the change is easy to see.
    const chaptersOf = (log: Attempt[]) => new Map(chapterScores(subject ? subjectLog(log, subject) : []).map((c) => [c.id, c]));
    const chaptersBefore = chaptersOf(logAtStart);
    const grown: Growth[] = [...chaptersOf(log).values()]
      .map((c) => ({ id: c.id, name: tagName(c.id, lang), from: levelOf(chapterMastery(chaptersBefore.get(c.id))), to: chapterMastery(c) }))
      .filter((c) => levelOf(c.to) > c.from);
    const next = [...after.values()].find((c) => practised[c.id] && isWeak(c));
    const nextIds = next ? conceptDrill(next.id, progress, 5) : [];
    return (
      <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
        <StatusBar style={isDark ? "light" : "dark"} />
        <Header title={params.title ?? t("Practice", "Latihan")} />
        <ScrollView contentContainerStyle={{ padding: 20, gap: 14 }}>
          <View style={styles.summary}>
            {answered.length > 0 && <FinishedScene size={150} still={!motion.on} />}
            <ScoreRing got={got} outOf={outOf}>
              {(n) => (
                <Text style={styles.summaryBig}>
                  {n}/{outOf}
                </Text>
              )}
            </ScoreRing>
          </View>
          {grown.length > 0 && (popup === "closed" || !motion.on) && (
            <PopIn style={styles.card}>
              {grown.map((c) => (
                <View key={c.id} style={styles.grownRow}>
                  <PlantPicture subject={subject!} id={c.id} growth={c.to} size={48} close />
                  <Text style={[styles.topicName, { flex: 1 }]}>{c.name}</Text>
                  <Text style={styles.grownLevel}>
                    {t("Level", "Tahap")} {levelOf(c.to)}
                  </Text>
                </View>
              ))}
            </PopIn>
          )}
          {answered.length > 0 && (
            <View style={styles.card}>
              {Object.keys(practised).map((c, i) => (
                <View key={c} style={{ gap: 7 }}>
                  <View style={styles.topicHead}>
                    <Text style={[styles.topicName, { flex: 1 }]}>{tagName(c, lang)}</Text>
                    <Text style={styles.topicScore}>
                      {practised[c].got}/{practised[c].outOf}
                    </Text>
                  </View>
                  <TopicBar from={mastery(before.get(c))} to={mastery(after.get(c))} delay={400 + i * 80} />
                </View>
              ))}
            </View>
          )}
          {next && nextIds.length > 0 && (
            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={() => navigation.replace("Question", { ids: nextIds, index: 0, mode: "drill", title: tagName(next.id, lang) })}
            >
              <Text style={styles.primaryBtnText}>
                {t(`${nextIds.length} more on ${tagName(next.id, lang)}`, `${nextIds.length} lagi soalan ${tagName(next.id, lang)}`)}
              </Text>
            </TouchableOpacity>
          )}
          {missed.length > 0 && (
            <TouchableOpacity
              style={next ? styles.secondaryBtn : styles.primaryBtn}
              onPress={() => navigation.replace("Question", { ids: missed, index: 0, mode: "drill", title: t("Missed questions", "Soalan yang salah") })}
            >
              <Text style={next ? styles.secondaryBtnText : styles.primaryBtnText}>{t(`Redo ${missed.length} missed`, `Ulang ${missed.length} yang salah`)}</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity style={styles.secondaryBtn} onPress={() => navigation.goBack()}>
            <Text style={styles.secondaryBtnText}>{t("Done", "Selesai")}</Text>
          </TouchableOpacity>
        </ScrollView>
        {motion.on && popup === "open" && grown.length > 0 && <GrowthPopup subject={subject!} plants={grown} lang={lang} onClose={() => setPopup("closed")} />}
      </SafeAreaView>
    );
  }

  if (!q) return null;

  const added = paper.ids.includes(q.id);
  const last = index === ids.length - 1;

  const pick = (k: string) => {
    if (chosen[q.id] || !q.answer) return;
    setChosen((c) => ({ ...c, [q.id]: k }));
    recordAttempt(q.id, k, Date.now() - started.current);
    setRun(k === q.answer ? run + 1 : 0);
    if (params.mode !== "drill" || k === q.answer || ids.length >= params.ids.length + MAX_FOLLOW_UPS) return;
    const extra = followUp(q, progress, ids);
    if (extra) setIds([...ids.slice(0, index + FOLLOW_UP_GAP), extra, ...ids.slice(index + FOLLOW_UP_GAP)]);
  };

  const mark = (got: number, outOf: number) => {
    if (marked[q.id]) return;
    setMarked((m) => ({ ...m, [q.id]: { got, outOf } }));
    recordMarks(q.id, got, outOf, Date.now() - started.current);
    setRun(got / outOf >= PASS ? run + 1 : 0);
  };

  const go = (d: number) => {
    const next = index + d;
    if (next < 0) return;
    if (next >= ids.length) {
      if (params.mode === "drill") setIndex(ids.length);
      return;
    }
    setIndex(next);
  };
  const revealed = !!chosen[q.id] || !!marked[q.id];
  const drill = params.mode === "drill";
  const solid = revealed || !drill;

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <StatusBar style={isDark ? "light" : "dark"} />
      <Header
        title={params.title ?? t("Question", "Soalan")}
        right={
          <TouchableOpacity
            onPress={() => motion.setOn(!motion.on)}
            hitSlop={10}
            accessibilityRole="switch"
            accessibilityState={{ checked: motion.on }}
            accessibilityLabel={t("Study animations", "Animasi belajar")}
          >
            <Feather name={motion.on ? "zap" : "zap-off"} size={20} color={motion.on ? colors.heroRing : colors.subtleText} />
          </TouchableOpacity>
        }
      />
      {params.mode === "drill" && (
        <View style={styles.progressRow}>
          <DrillBar value={(index + (revealed ? 1 : 0)) / ids.length} hot={motion.on && run >= 3} />
          {motion.on && run >= 2 && (
            <PopIn key={run} style={[styles.run, { backgroundColor: colors.butterBg }]}>
              <Ionicons name="flame" size={14} color={colors.butterDeep} />
              <Text style={[styles.runText, { color: colors.butterDeep }]}>{t(`${run} in a row`, `${run} berturut-turut`)}</Text>
            </PopIn>
          )}
        </View>
      )}

      <QuestionPanel
        q={q}
        choice={chosen[q.id]}
        onPick={pick}
        marked={marked[q.id]}
        onMark={mark}
        position={`${index + 1} / ${ids.length}`}
        bottomInset={insets.bottom + 77}
      />

      <View style={[styles.bottomBar, { paddingBottom: insets.bottom + 12 }]}>
        <TouchableOpacity
          onPress={() => go(-1)}
          disabled={index === 0}
          style={[styles.navBtn, index === 0 && { opacity: 0.35 }]}
          accessibilityRole="button"
          accessibilityLabel="Previous question"
        >
          <Feather name="chevron-left" size={22} color={colors.text} />
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => togglePaper(q.id)}
          style={[styles.navBtn, added && { backgroundColor: colors.mintBg }]}
          accessibilityRole="button"
          accessibilityState={{ selected: added }}
          accessibilityLabel={added ? t("Remove from paper", "Buang daripada kertas") : t("Add to paper", "Tambah ke kertas")}
        >
          <Feather name={added ? "check" : "file-plus"} size={20} color={colors.mintDeep} />
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => go(1)}
          disabled={last && !drill}
          style={[styles.nextBtn, { backgroundColor: solid ? colors.heroRing : colors.surface }, last && !drill && { opacity: 0.35 }]}
          accessibilityRole="button"
        >
          <Text style={[styles.nextText, { color: solid ? colors.surface : colors.text }]}>
            {drill && last ? t("Finish", "Tamat") : drill && !revealed ? t("Skip", "Langkau") : t("Next", "Seterusnya")}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create(
    withFontFamily({
      safeArea: { flex: 1, backgroundColor: colors.background },
      iconBtn: { width: 36, height: 44, alignItems: "center", justifyContent: "center" },
      progressRow: { flexDirection: "row", alignItems: "center", gap: 10, marginHorizontal: 20, height: 30 },
      run: { flexDirection: "row", alignItems: "center", gap: 5, borderRadius: 999, paddingHorizontal: 10, height: 26 },
      runText: { fontSize: 13, fontWeight: "800" },
      scroll: { padding: 20 },
      metaRow: { flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" },
      typePill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
      typeText: { fontSize: 11, fontWeight: "800", letterSpacing: 0.4, textTransform: "uppercase" },
      src: { fontSize: 13, color: colors.subtleText, fontWeight: "800" },
      history: { fontSize: 12, color: colors.subtleText, marginLeft: "auto" },
      stem: { fontSize: 17, lineHeight: 25, color: colors.text, fontWeight: "600", marginTop: 12 },
      options: { gap: 10, marginTop: 16 },
      option: {
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        minHeight: 56,
        paddingHorizontal: 14,
        paddingVertical: 10,
        borderRadius: 16,
        borderWidth: 2,
      },
      optKey: { width: 30, height: 30, borderRadius: 10, alignItems: "center", justifyContent: "center" },
      optKeyText: { fontSize: 14, fontWeight: "800" },
      optText: { flex: 1, fontSize: 15, lineHeight: 21, color: colors.text },
      peek: { alignSelf: "center", marginTop: 14, paddingVertical: 6 },
      peekText: { fontSize: 13.5, color: colors.subtleText, fontWeight: "700", textDecorationLine: "underline" },
      result: { borderRadius: 16, padding: 14, marginTop: 14, gap: 2 },
      resultTitle: { fontSize: 16, fontFamily: fontFamily.quicksand.bold },
      resultSub: { fontSize: 13.5, lineHeight: 19 },
      part: { backgroundColor: colors.surface, borderRadius: 16, padding: 14 },
      partText: { flex: 1, fontSize: 15, lineHeight: 21, color: colors.text },
      marks: { fontSize: 12.5, color: colors.subtleText, fontWeight: "800" },
      suggested: { backgroundColor: colors.mintBg, borderRadius: 12, padding: 10, marginTop: 10, gap: 3 },
      suggestedLabel: { fontSize: 11.5, color: colors.mintDeep, fontWeight: "800", textTransform: "uppercase", letterSpacing: 0.4 },
      suggestedText: { fontSize: 14, color: colors.mintDeep, lineHeight: 20 },
      footnote: { flexDirection: "row", gap: 10, backgroundColor: colors.butterBg, borderRadius: 14, padding: 12, marginTop: 14 },
      footnoteText: { flex: 1, fontSize: 13.5, lineHeight: 19, color: colors.butterDeep },
      tagRow: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 16 },
      tag: { backgroundColor: colors.panel, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999 },
      tagText: { fontSize: 12, color: colors.subtleText, fontWeight: "700" },
      related: { fontSize: 13, color: colors.subtleText, marginTop: 10 },
      bottomBar: {
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 0,
        flexDirection: "row",
        gap: 10,
        paddingHorizontal: 20,
        paddingTop: 12,
        backgroundColor: colors.background,
        borderTopWidth: 1,
        borderTopColor: colors.border,
      },
      navBtn: { width: 52, height: 52, borderRadius: 16, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center" },
      nextBtn: { flex: 1, height: 52, borderRadius: 16, alignItems: "center", justifyContent: "center" },
      nextText: { fontSize: 16, fontWeight: "800" },
      summary: { paddingVertical: 22, alignItems: "center" },
      summaryBig: { fontSize: 36, color: colors.text, fontFamily: fontFamily.quicksand.bold },
      card: { backgroundColor: colors.surface, borderRadius: 18, padding: 16, gap: 16 },
      grownRow: { flexDirection: "row", alignItems: "center", gap: 12 },
      grownLevel: { fontSize: 14, color: colors.butterDeep, fontWeight: "800" },
      topicHead: { flexDirection: "row", alignItems: "baseline", gap: 12 },
      topicName: { fontSize: 15, color: colors.text, fontWeight: "700" },
      topicScore: { fontSize: 15, color: colors.text, fontWeight: "800" },
      primaryBtn: { backgroundColor: colors.heroRing, borderRadius: 16, minHeight: 52, alignItems: "center", justifyContent: "center" },
      primaryBtnText: { color: colors.surface, fontSize: 15, fontWeight: "800" },
      secondaryBtn: { backgroundColor: colors.surface, borderRadius: 16, minHeight: 48, alignItems: "center", justifyContent: "center", paddingHorizontal: 16 },
      secondaryBtnText: { color: colors.text, fontSize: 15, fontWeight: "800" },
    })
  );

import React, { useEffect, useMemo, useRef, useState } from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Feather } from "@expo/vector-icons";
import { RouteProp, useNavigation, useRoute } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useTheme, ThemeColors } from "../../context/ThemeContext";
import { RootStackParamList } from "../../navigation/types";
import { withFontFamily, fontFamily } from "../../theme/typography";
import { usePractice } from "../../practice/PracticeContext";
import { getQuestion, tagName } from "../../practice/bank";
import { Header } from "../../practice/ui";
import QuestionPanel from "../../practice/QuestionPanel";
import { useBank } from "../../practice/remote";

type Nav = NativeStackNavigationProp<RootStackParamList>;

export default function QuestionScreen() {
  useBank(); // re-render when a new copy of the bank arrives
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const navigation = useNavigation<Nav>();
  const insets = useSafeAreaInsets();
  const { params } = useRoute<RouteProp<RootStackParamList, "Question">>();
  const { recordAttempt, paper, togglePaper, lang } = usePractice();
  const t = (en: string, ms: string) => (lang === "ms" ? ms : en);
  const ids = params.ids;
  const [index, setIndex] = useState(params.index);
  const [chosen, setChosen] = useState<Record<string, string>>({});
  const started = useRef(Date.now());

  const finished = params.mode === "drill" && index >= ids.length;
  const q = !finished ? getQuestion(ids[index]) : undefined;

  useEffect(() => {
    started.current = Date.now();
  }, [index]);

  if (finished) {
    const answered = ids.filter((id) => chosen[id]);
    const right = answered.filter((id) => chosen[id] === getQuestion(id)?.answer);
    const missed = answered.filter((id) => chosen[id] !== getQuestion(id)?.answer);
    const byTopic: Record<string, { n: number; r: number }> = {};
    for (const id of answered) {
      const t = getQuestion(id)!.topic;
      byTopic[t] ??= { n: 0, r: 0 };
      byTopic[t].n++;
      if (chosen[id] === getQuestion(id)?.answer) byTopic[t].r++;
    }
    return (
      <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
        <StatusBar style={isDark ? "light" : "dark"} />
        <Header title={params.title ?? t("Practice", "Latihan")} />
        <ScrollView contentContainerStyle={{ padding: 20, gap: 14 }}>
          <View style={[styles.summary, { backgroundColor: colors.mintBg }]}>
            <Text style={[styles.summaryBig, { color: colors.mintDeep }]}>
              {right.length}/{answered.length}
            </Text>
            <Text style={[styles.summaryText, { color: colors.mintDeep }]}>
              {answered.length === 0
                ? t("No questions answered.", "Tiada soalan dijawab.")
                : right.length === answered.length
                  ? t("Clean sweep.", "Semua betul.")
                  : t(
                      `${missed.length} to look at again. They come back for review tomorrow.`,
                      `${missed.length} untuk dilihat semula. Soalan ini akan diulang esok.`
                    )}
            </Text>
          </View>
          {Object.entries(byTopic).map(([t, v]) => (
            <View key={t} style={styles.topicRow}>
              <Text style={styles.topicName}>{tagName(t, lang)}</Text>
              <Text style={styles.topicScore}>
                {v.r}/{v.n}
              </Text>
            </View>
          ))}
          {missed.length > 0 && (
            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={() => navigation.replace("Question", { ids: missed, index: 0, mode: "drill", title: t("Missed questions", "Soalan yang salah") })}
            >
              <Text style={styles.primaryBtnText}>{t("Try the missed ones again", "Cuba semula yang salah")}</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity style={styles.secondaryBtn} onPress={() => navigation.goBack()}>
            <Text style={styles.secondaryBtnText}>{t("Done", "Selesai")}</Text>
          </TouchableOpacity>
        </ScrollView>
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
  const revealed = !!chosen[q.id];

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <StatusBar style={isDark ? "light" : "dark"} />
      <Header title={params.title ?? t("Question", "Soalan")} />
      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${((index + 1) / ids.length) * 100}%` }]} />
      </View>

      <QuestionPanel
        q={q}
        choice={chosen[q.id]}
        onPick={pick}
        position={`${index + 1} / ${ids.length}`}
        bottomInset={insets.bottom + 84}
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
          style={[styles.addBtn, { backgroundColor: added ? colors.mintBg : colors.surface }]}
          accessibilityRole="button"
        >
          <Feather name={added ? "check" : "plus"} size={17} color={colors.mintDeep} />
          <Text style={[styles.addText, { color: colors.mintDeep }]}>{added ? t("In paper", "Dalam kertas") : t("Add to paper", "Tambah ke kertas")}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => go(1)}
          disabled={last && params.mode !== "drill"}
          style={[
            styles.navBtn,
            { backgroundColor: revealed || params.mode === "browse" ? colors.heroRing : colors.surface },
            last && params.mode !== "drill" && { opacity: 0.35 },
          ]}
          accessibilityRole="button"
          accessibilityLabel={last && params.mode === "drill" ? "Finish" : "Next question"}
        >
          <Feather
            name={last && params.mode === "drill" ? "flag" : "chevron-right"}
            size={22}
            color={revealed || params.mode === "browse" ? colors.surface : colors.text}
          />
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
      progressTrack: { height: 4, backgroundColor: colors.panel, marginHorizontal: 20, borderRadius: 2, overflow: "hidden" },
      progressFill: { height: 4, backgroundColor: colors.heroRing },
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
      addBtn: { flex: 1, height: 52, borderRadius: 16, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
      addText: { fontSize: 15, fontWeight: "800" },
      summary: { borderRadius: 22, padding: 20, gap: 4 },
      summaryBig: { fontSize: 40, fontFamily: fontFamily.quicksand.bold },
      summaryText: { fontSize: 15, lineHeight: 21 },
      topicRow: { flexDirection: "row", justifyContent: "space-between", backgroundColor: colors.surface, borderRadius: 14, padding: 14 },
      topicName: { fontSize: 15, color: colors.text, fontWeight: "700", flex: 1 },
      topicScore: { fontSize: 15, color: colors.text, fontWeight: "800" },
      primaryBtn: { backgroundColor: colors.heroRing, borderRadius: 16, minHeight: 52, alignItems: "center", justifyContent: "center" },
      primaryBtnText: { color: colors.surface, fontSize: 15, fontWeight: "800" },
      secondaryBtn: { backgroundColor: colors.surface, borderRadius: 16, minHeight: 48, alignItems: "center", justifyContent: "center", paddingHorizontal: 16 },
      secondaryBtnText: { color: colors.text, fontSize: 15, fontWeight: "800" },
    })
  );

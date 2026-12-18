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
import { FOOTNOTE_LABEL, getQuestion, optionText, relatedConcepts, sourceLabel, tagName } from "../../practice/bank";
import { Figure, Header, Segmented } from "../../practice/ui";

type Nav = NativeStackNavigationProp<RootStackParamList>;

export default function QuestionScreen() {
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const navigation = useNavigation<Nav>();
  const insets = useSafeAreaInsets();
  const { params } = useRoute<RouteProp<RootStackParamList, "Question">>();
  const { lang, setLang, recordAttempt, progress, toggleBookmark, paper, togglePaper } = usePractice();
  const ids = params.ids;
  const [index, setIndex] = useState(params.index);
  const [chosen, setChosen] = useState<Record<string, string>>({});
  const [peek, setPeek] = useState<Record<string, boolean>>({});
  const [showParts, setShowParts] = useState(false);
  const started = useRef(Date.now());
  const scrollRef = useRef<ScrollView>(null);

  const finished = params.mode === "drill" && index >= ids.length;
  const q = !finished ? getQuestion(ids[index]) : undefined;

  useEffect(() => {
    started.current = Date.now();
    setShowParts(false);
    scrollRef.current?.scrollTo({ y: 0, animated: false });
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
        <Header title={params.title ?? "Practice"} />
        <ScrollView contentContainerStyle={{ padding: 20, gap: 14 }}>
          <View style={[styles.summary, { backgroundColor: colors.mintBg }]}>
            <Text style={[styles.summaryBig, { color: colors.mintDeep }]}>
              {right.length}/{answered.length}
            </Text>
            <Text style={[styles.summaryText, { color: colors.mintDeep }]}>
              {answered.length === 0
                ? "No questions answered."
                : right.length === answered.length
                  ? "Clean sweep."
                  : `${missed.length} to look at again. They come back for review tomorrow.`}
            </Text>
          </View>
          {Object.entries(byTopic).map(([t, v]) => (
            <View key={t} style={styles.topicRow}>
              <Text style={styles.topicName}>{tagName(t)}</Text>
              <Text style={styles.topicScore}>
                {v.r}/{v.n}
              </Text>
            </View>
          ))}
          {missed.length > 0 && (
            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={() => navigation.replace("Question", { ids: missed, index: 0, mode: "drill", title: "Missed questions" })}
            >
              <Text style={styles.primaryBtnText}>Try the missed ones again</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity style={styles.secondaryBtn} onPress={() => navigation.goBack()}>
            <Text style={styles.secondaryBtnText}>Done</Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (!q) return null;

  const choice = chosen[q.id];
  const revealed = !!choice || !!peek[q.id];
  const isRight = choice === q.answer;
  const p = progress[q.id];
  const added = paper.ids.includes(q.id);
  const stemFigs = q.figures.filter((f) => f.role === "stem");
  const optFigs = q.figures.filter((f) => f.role === "options");
  const last = index === ids.length - 1;

  const pick = (k: string) => {
    if (choice || peek[q.id] || !q.answer) return;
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

  const missedConcepts = choice && !isRight ? q.tags.flatMap((t) => relatedConcepts(t)).slice(0, 3) : [];

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <StatusBar style={isDark ? "light" : "dark"} />
      <Header
        title={`${index + 1} / ${ids.length}`}
        right={
          <>
            <Segmented
              options={[
                { value: "ms" as const, label: "BM" },
                { value: "en" as const, label: "EN" },
              ]}
              value={lang}
              onChange={setLang}
              style={{ width: 96 }}
            />
            <TouchableOpacity
              onPress={() => toggleBookmark(q.id)}
              style={styles.iconBtn}
              accessibilityRole="button"
              accessibilityLabel={p?.bookmarked ? "Remove from saved" : "Save question"}
            >
              <Feather name="bookmark" size={20} color={p?.bookmarked ? colors.lavRing : colors.subtleText} />
            </TouchableOpacity>
          </>
        }
      />
      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${((index + 1) / ids.length) * 100}%` }]} />
      </View>

      <ScrollView ref={scrollRef} contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 110 }]}>
        <View style={styles.metaRow}>
          <View style={[styles.typePill, { backgroundColor: q.type === "mcq" ? colors.skyBg : colors.butterBg }]}>
            <Text style={[styles.typeText, { color: q.type === "mcq" ? colors.skyDeep : colors.butterDeep }]}>
              {q.type === "mcq" ? "Objektif" : "Struktur"}
            </Text>
          </View>
          <Text style={styles.src}>{sourceLabel(q)}</Text>
          {p?.attempts ? (
            <Text style={styles.history}>
              {p.correct}/{p.attempts} before
            </Text>
          ) : null}
        </View>

        <Text style={styles.stem}>{q.stem[lang]}</Text>
        {stemFigs.map((f) => (
          <Figure key={f.path} figKey={f.key} />
        ))}
        {optFigs.map((f) => (
          <Figure key={f.path} figKey={f.key} maxHeight={420} />
        ))}

        {q.type === "mcq" && q.options && (
          <View style={styles.options}>
            {Object.entries(q.options).map(([k, v]) => {
              const isAns = k === q.answer;
              const isPick = k === choice;
              let bg = colors.surface;
              let border = colors.surface;
              let keyBg = colors.panel;
              let keyFg = colors.text;
              if (revealed && isAns) {
                bg = colors.mintBg;
                border = colors.mintRing;
                keyBg = colors.mintRing;
                keyFg = colors.surface;
              } else if (revealed && isPick) {
                bg = colors.dangerBg;
                border = colors.dangerRing;
                keyBg = colors.dangerRing;
                keyFg = colors.surface;
              }
              return (
                <TouchableOpacity
                  key={k}
                  onPress={() => pick(k)}
                  disabled={revealed}
                  style={[styles.option, { backgroundColor: bg, borderColor: border }]}
                  accessibilityRole="button"
                  accessibilityLabel={`Option ${k}: ${optionText(v, lang)}`}
                  accessibilityState={{ selected: isPick, disabled: revealed }}
                >
                  <View style={[styles.optKey, { backgroundColor: keyBg }]}>
                    <Text style={[styles.optKeyText, { color: keyFg }]}>{k}</Text>
                  </View>
                  <Text style={styles.optText}>{optionText(v, lang).replace(/ \| /g, "\n")}</Text>
                  {revealed && isAns && <Feather name="check" size={18} color={colors.mintDeep} />}
                  {revealed && isPick && !isAns && <Feather name="x" size={18} color={colors.dangerDeep} />}
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {q.type === "mcq" && !revealed && (
          <TouchableOpacity onPress={() => setPeek((x) => ({ ...x, [q.id]: true }))} style={styles.peek} hitSlop={6}>
            <Text style={styles.peekText}>Show answer without answering</Text>
          </TouchableOpacity>
        )}

        {q.type === "mcq" && revealed && (
          <View style={[styles.result, { backgroundColor: choice ? (isRight ? colors.mintBg : colors.dangerBg) : colors.panel }]}>
            <Text style={[styles.resultTitle, { color: choice ? (isRight ? colors.mintDeep : colors.dangerDeep) : colors.text }]}>
              {choice ? (isRight ? "Correct" : "Not quite") : `Answer: ${q.answer}`}
            </Text>
            <Text style={[styles.resultSub, { color: choice ? (isRight ? colors.mintDeep : colors.dangerDeep) : colors.subtleText }]}>
              {choice && !isRight ? `Answer is ${q.answer}. ` : ""}
              {q.answer_source === "skema" ? "From the official skema." : "Unverified answer."}
              {choice && !isRight ? " It comes back for review tomorrow." : ""}
            </Text>
            {q.explanation && <Text style={[styles.resultSub, { color: colors.text, marginTop: 6 }]}>{q.explanation[lang]}</Text>}
          </View>
        )}

        {q.type === "structured" && q.parts && (
          <View style={{ gap: 10, marginTop: 14 }}>
            {q.parts.map((part) => (
              <View key={part.label} style={styles.part}>
                <View style={{ flexDirection: "row", gap: 8 }}>
                  <Text style={styles.partText}>
                    <Text style={{ fontFamily: fontFamily.nunito.extrabold }}>{part.label} </Text>
                    {part.stem[lang]}
                  </Text>
                  <Text style={styles.marks}>[{part.marks}]</Text>
                </View>
                {showParts && (
                  <View style={styles.suggested}>
                    <Text style={styles.suggestedLabel}>Suggested answer</Text>
                    {(part.suggested_answer ?? []).map((a, i) => (
                      <Text key={i} style={styles.suggestedText}>
                        {typeof a === "string" ? a : a[lang]}
                      </Text>
                    ))}
                  </View>
                )}
              </View>
            ))}
            <TouchableOpacity style={styles.secondaryBtn} onPress={() => setShowParts((x) => !x)}>
              <Text style={styles.secondaryBtnText}>{showParts ? "Hide suggested answers" : "Show suggested answers"}</Text>
            </TouchableOpacity>
          </View>
        )}

        {q.footnotes.map((f, i) => (
          <View key={i} style={styles.footnote}>
            <Feather name="info" size={16} color={colors.butterDeep} style={{ marginTop: 2 }} />
            <Text style={styles.footnoteText}>
              <Text style={{ fontFamily: fontFamily.nunito.extrabold }}>{FOOTNOTE_LABEL[f.type]?.[lang] ?? f.type}. </Text>
              {f.text[lang]}
            </Text>
          </View>
        ))}

        <View style={styles.tagRow}>
          {[q.topic, ...q.tags].map((t) => (
            <View key={t} style={styles.tag}>
              <Text style={styles.tagText}>{tagName(t)}</Text>
            </View>
          ))}
        </View>
        {missedConcepts.length > 0 && (
          <Text style={styles.related}>Worth revising too: {missedConcepts.map((t) => t.name).join(", ")}</Text>
        )}
      </ScrollView>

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
          <Text style={[styles.addText, { color: colors.mintDeep }]}>{added ? "In paper" : "Add to paper"}</Text>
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

import React, { useMemo, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Feather } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useTheme, ThemeColors } from "../../context/ThemeContext";
import { useAppAlert } from "../../context/AppAlertContext";
import { RootStackParamList } from "../../navigation/types";
import { withFontFamily, fontFamily } from "../../theme/typography";
import { PaperLang, usePractice } from "../../practice/PracticeContext";
import { CHAPTERS, getQuestion, Question, questionMarks, QUESTIONS, sourceLabel, chapterIndex } from "../../practice/bank";
import { topicStats } from "../../practice/skill";
import { answerSchemeHtml, exportPdf, questionPaperHtml } from "../../practice/pdf";
import { Chip, Header, Segmented, Toggle } from "../../practice/ui";

type Nav = NativeStackNavigationProp<RootStackParamList>;

function shuffle<T>(xs: T[]): T[] {
  const a = xs.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export default function PaperBuilderScreen() {
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const navigation = useNavigation<Nav>();
  const insets = useSafeAreaInsets();
  const { showAlert } = useAppAlert();
  const { paper, updatePaper, togglePaper, movePaper, clearPaper, addToPaper, markDone, progress, skill, lang } = usePractice();
  const [qfChapters, setQfChapters] = useState<string[]>([]);
  const [qfCount, setQfCount] = useState(10);
  const [qfFresh, setQfFresh] = useState(true);
  const [qfWeak, setQfWeak] = useState(false);
  const [busy, setBusy] = useState<null | "paper" | "scheme">(null);

  const qs = paper.ids.map(getQuestion).filter((q): q is Question => !!q);
  const marks = qs.reduce((s, q) => s + questionMarks(q), 0);
  const withQuestions = CHAPTERS.filter((c) => QUESTIONS.some((q) => q.topic === c.id));

  const quickFill = () => {
    const have = new Set(paper.ids);
    let pool = QUESTIONS.filter((q) => !have.has(q.id) && (!qfChapters.length || qfChapters.includes(q.topic)));
    if (qfFresh) pool = pool.filter((q) => !progress[q.id]?.done && !progress[q.id]?.attempts);
    pool = shuffle(pool);
    if (qfWeak) {
      const st = topicStats(progress, skill);
      pool.sort((a, b) => (st[a.topic]?.skill ?? 1000) - (st[b.topic]?.skill ?? 1000));
    }
    const pick = pool.slice(0, qfCount);
    if (!pick.length) {
      showAlert("Nothing new to add", qfFresh ? "Every question there is done or tried. Turn off \u201cFresh only\u201d to reuse them." : "Those chapters have no more questions yet.");
      return;
    }
    // Keep the paper in syllabus order, like a real trial paper.
    pick.sort((a, b) => chapterIndex(a.topic) - chapterIndex(b.topic));
    addToPaper(pick.map((q) => q.id));
  };

  const generate = async (kind: "paper" | "scheme") => {
    if (!qs.length) return;
    setBusy(kind);
    try {
      if (kind === "paper") {
        const html = await questionPaperHtml(paper);
        await exportPdf(html, paper.title || "Latihan Fizik");
        markDone(paper.ids);
        showAlert("Paper ready", `${paper.ids.length} questions marked as done.`, undefined, "success");
      } else {
        await exportPdf(answerSchemeHtml(paper), `${paper.title || "Latihan Fizik"} - Skema`);
      }
    } catch (e) {
      showAlert("Couldn't make the PDF", e instanceof Error ? e.message : "Try again.", undefined, "error");
    } finally {
      setBusy(null);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <StatusBar style={isDark ? "light" : "dark"} />
      <Header
        title="Build a paper"
        right={
          qs.length > 0 ? (
            <TouchableOpacity
              onPress={() =>
                showAlert("Clear this paper?", "Your progress stays. Only the question list is emptied.", [
                  { text: "Cancel", style: "cancel" },
                  { text: "Clear", style: "destructive", onPress: clearPaper },
                ])
              }
              hitSlop={8}
            >
              <Text style={styles.danger}>Clear</Text>
            </TouchableOpacity>
          ) : undefined
        }
      />
      <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 150 }]} keyboardShouldPersistTaps="handled">
        <View style={styles.card}>
          <Text style={styles.label}>Title</Text>
          <TextInput
            value={paper.title}
            onChangeText={(title) => updatePaper({ title })}
            placeholder="Latihan Fizik"
            placeholderTextColor={colors.faintText}
            style={styles.input}
            accessibilityLabel="Paper title"
          />
          <Text style={[styles.label, { marginTop: 12 }]}>School or class (optional)</Text>
          <TextInput
            value={paper.subtitle}
            onChangeText={(subtitle) => updatePaper({ subtitle })}
            placeholder="e.g. SMK Taman Desa · 5 Sains 1"
            placeholderTextColor={colors.faintText}
            style={styles.input}
            accessibilityLabel="School or class"
          />
        </View>

        <View style={[styles.card, { backgroundColor: colors.lavBg }]}>
          <View style={styles.cardHead}>
            <Feather name="zap" size={17} color={colors.lavDeep} />
            <Text style={[styles.cardTitle, { color: colors.lavDeep }]}>Quick fill</Text>
          </View>
          <Text style={[styles.hint, { color: colors.lavDeep }]}>Pick chapters (or none for all) and a count.</Text>
          <View style={styles.chips}>
            {withQuestions.map((c) => (
              <Chip
                key={c.id}
                small
                tone="lav"
                label={c.name}
                active={qfChapters.includes(c.id)}
                onPress={() => setQfChapters((xs) => (xs.includes(c.id) ? xs.filter((x) => x !== c.id) : [...xs, c.id]))}
              />
            ))}
          </View>
          <Segmented
            options={[5, 10, 20, 40].map((n) => ({ value: n, label: String(n) }))}
            value={qfCount}
            onChange={setQfCount}
            style={{ marginTop: 12 }}
          />
          <Toggle label="Fresh only" hint="Skip questions you've answered or printed" value={qfFresh} onChange={setQfFresh} />
          <Toggle label="Weak topics first" hint="Uses your in-app answers" value={qfWeak} onChange={setQfWeak} />
          <TouchableOpacity style={[styles.btn, { backgroundColor: colors.lavDeep }]} onPress={quickFill} accessibilityRole="button">
            <Text style={styles.btnText}>Add {qfCount} questions</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.sectionHead}>
          <Text style={styles.sectionTitle}>
            {qs.length} questions · {marks} marks
          </Text>
          <View style={{ flexDirection: "row", gap: 14 }}>
            {qs.length > 1 && (
              <TouchableOpacity onPress={() => updatePaper({ ids: shuffle(paper.ids) })} hitSlop={8}>
                <Text style={styles.link}>Shuffle</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity onPress={() => navigation.navigate("QuestionBrowser")} hitSlop={8}>
              <Text style={styles.link}>Browse</Text>
            </TouchableOpacity>
          </View>
        </View>

        {qs.length === 0 && (
          <View style={[styles.card, { alignItems: "center", paddingVertical: 26 }]}>
            <Text style={styles.emptyTitle}>No questions yet</Text>
            <Text style={styles.hint}>Use Quick fill, or tap + on any question.</Text>
          </View>
        )}

        {qs.map((q, i) => (
          <View key={q.id} style={styles.item}>
            <Text style={styles.itemNum}>{i + 1}</Text>
            <TouchableOpacity
              style={{ flex: 1, gap: 2 }}
              onPress={() => navigation.navigate("Question", { ids: paper.ids, index: i, mode: "browse", title: paper.title })}
            >
              <Text style={styles.itemStem} numberOfLines={2}>
                {q.stem[lang]}
              </Text>
              <Text style={styles.itemMeta}>
                {sourceLabel(q)}
                {progress[q.id]?.done ? " · printed" : ""}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => movePaper(i, i - 1)} disabled={i === 0} style={styles.iconBtn} accessibilityLabel="Move up">
              <Feather name="arrow-up" size={17} color={i === 0 ? colors.border : colors.subtleText} />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => movePaper(i, i + 1)}
              disabled={i === qs.length - 1}
              style={styles.iconBtn}
              accessibilityLabel="Move down"
            >
              <Feather name="arrow-down" size={17} color={i === qs.length - 1 ? colors.border : colors.subtleText} />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => togglePaper(q.id)} style={styles.iconBtn} accessibilityLabel="Remove">
              <Feather name="x" size={17} color={colors.dangerRing} />
            </TouchableOpacity>
          </View>
        ))}

        <Text style={[styles.sectionTitle, { marginTop: 20, marginBottom: 10 }]}>Layout</Text>
        <View style={styles.card}>
          <Text style={styles.label}>Language</Text>
          <Segmented<PaperLang>
            options={[
              { value: "ms", label: "BM" },
              { value: "en", label: "English" },
              { value: "both", label: "Both" },
            ]}
            value={paper.lang}
            onChange={(l) => updatePaper({ lang: l })}
            style={{ marginTop: 6, marginBottom: 4 }}
          />
          <Toggle label="Instructions" hint="“Jawab semua soalan” line at the top" value={paper.instructions} onChange={(v) => updatePaper({ instructions: v })} />
          <Toggle label="Show sources" hint="Small “Kedah 2025 · K1 · S12” under each question" value={paper.showSources} onChange={(v) => updatePaper({ showSources: v })} />
        </View>
        <Text style={[styles.hint, { marginTop: 10 }]}>
          Downloading the question paper marks its questions as done in your progress.
        </Text>
      </ScrollView>

      <View style={[styles.bottomBar, { paddingBottom: insets.bottom + 12 }]}>
        <TouchableOpacity
          style={[styles.bottomBtn, { backgroundColor: colors.surface }, !qs.length && { opacity: 0.5 }]}
          disabled={!qs.length || !!busy}
          onPress={() => generate("scheme")}
          accessibilityRole="button"
        >
          {busy === "scheme" ? <ActivityIndicator color={colors.text} /> : <Feather name="check-square" size={17} color={colors.text} />}
          <Text style={[styles.bottomText, { color: colors.text }]}>Answer scheme</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.bottomBtn, { backgroundColor: colors.heroRing, flex: 1.3 }, !qs.length && { opacity: 0.5 }]}
          disabled={!qs.length || !!busy}
          onPress={() => generate("paper")}
          accessibilityRole="button"
        >
          {busy === "paper" ? <ActivityIndicator color={colors.surface} /> : <Feather name="download" size={17} color={colors.surface} />}
          <Text style={[styles.bottomText, { color: colors.surface }]}>Question paper</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create(
    withFontFamily({
      safeArea: { flex: 1, backgroundColor: colors.background },
      scroll: { padding: 20, paddingTop: 8, gap: 12 },
      card: { backgroundColor: colors.surface, borderRadius: 20, padding: 16 },
      cardHead: { flexDirection: "row", alignItems: "center", gap: 8 },
      cardTitle: { fontSize: 16, fontFamily: fontFamily.quicksand.bold },
      label: { fontSize: 12, color: colors.subtleText, fontWeight: "800", letterSpacing: 0.4, textTransform: "uppercase" },
      input: {
        fontSize: 16,
        color: colors.text,
        fontWeight: "700",
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
        paddingVertical: 8,
      },
      hint: { fontSize: 13, color: colors.subtleText, marginTop: 4 },
      chips: { flexDirection: "row", flexWrap: "wrap", gap: 7, marginTop: 10 },
      btn: { minHeight: 46, borderRadius: 14, alignItems: "center", justifyContent: "center", marginTop: 8 },
      btnText: { color: colors.surface, fontSize: 15, fontWeight: "800" },
      sectionHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", marginTop: 12 },
      sectionTitle: { fontSize: 17, color: colors.text, fontFamily: fontFamily.quicksand.bold },
      link: { fontSize: 14, color: colors.mintDeep, fontWeight: "800" },
      danger: { fontSize: 14, color: colors.dangerDeep, fontWeight: "800" },
      emptyTitle: { fontSize: 15, color: colors.text, fontWeight: "800" },
      item: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: colors.surface, borderRadius: 16, paddingVertical: 10, paddingLeft: 14, paddingRight: 6 },
      itemNum: { width: 24, fontSize: 16, color: colors.mintDeep, fontFamily: fontFamily.quicksand.bold },
      itemStem: { fontSize: 14, lineHeight: 19, color: colors.text },
      itemMeta: { fontSize: 12, color: colors.subtleText },
      iconBtn: { width: 32, height: 40, alignItems: "center", justifyContent: "center" },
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
      bottomBtn: { flex: 1, height: 54, borderRadius: 16, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
      bottomText: { fontSize: 15, fontWeight: "800" },
    })
  );

import React, { useMemo, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View, useWindowDimensions } from "react-native";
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
import { getQuestion, QuestionMeta, questionMarks, chapterIndex, chapterLabel, questionMeta } from "../../practice/bank";
import { topicStats } from "../../practice/skill";
import { answerSchemeHtml, exportPdf, questionPaperHtml } from "../../practice/pdf";
import { Chip, Header, Segmented, Toggle } from "../../practice/ui";
import { useBank } from "../../practice/remote";
import { subjectName } from "../../practice/subjects";
import FilterPanel from "../../practice/FilterPanel";
import { applyFilter, EMPTY_FILTER, QuestionFilter } from "../../practice/filters";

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
  const { subject } = useBank(); // also re-renders when a new copy of the bank arrives
  const fallbackTitle = `Latihan ${subjectName(subject, "ms")}`;
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const navigation = useNavigation<Nav>();
  const insets = useSafeAreaInsets();
  const { showAlert } = useAppAlert();
  const { paper, updatePaper, togglePaper, movePaper, clearPaper, addToPaper, markDone, progress, skill, lang } = usePractice();
  const { width } = useWindowDimensions();
  const t = (en: string, ms: string) => (lang === "ms" ? ms : en);
  // Step 1 picks the questions; step 2 sets the title and layout and makes the PDFs.
  const [stage, setStage] = useState<"pick" | "setup">("pick");
  const [qf, setQf] = useState<QuestionFilter>({ ...EMPTY_FILTER, status: "notDone" });
  const [qfOpen, setQfOpen] = useState(true);
  const [qfCount, setQfCount] = useState(10);
  const [qfWeak, setQfWeak] = useState(false);
  const [busy, setBusy] = useState<null | "paper" | "scheme">(null);

  const qs = paper.ids.map(getQuestion).filter((q): q is QuestionMeta => !!q);
  const marks = qs.reduce((s, q) => s + questionMarks(q), 0);

  const quickFill = () => {
    const have = new Set(paper.ids);
    let pool = shuffle(applyFilter(qf, progress).filter((q) => !have.has(q.id)));
    if (qfWeak) {
      const st = topicStats(progress, skill);
      pool.sort((a, b) => (st[a.topic]?.skill ?? 1000) - (st[b.topic]?.skill ?? 1000));
    }
    const pick = pool.slice(0, qfCount);
    if (!pick.length) {
      showAlert(
        t("Nothing new to add", "Tiada soalan baharu"),
        t("No more questions match these filters. Try loosening one, e.g. set Progress to Any.", "Tiada lagi soalan yang sepadan. Cuba longgarkan penapis.")
      );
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
        await exportPdf(html, paper.title || fallbackTitle);
        // Print and share dialogs don't say whether the student cancelled, so ask.
        // Only the questions that resolved in the bank went into the PDF.
        const ids = qs.map((q) => q.id);
        showAlert(
          t("Did you print or save it?", "Sudah cetak atau simpan?"),
          t(`Yes marks ${ids.length} questions as printed.`, `Jika sudah, ${ids.length} soalan ditandakan sudah dicetak.`),
          [
            { text: t("No", "Belum"), style: "cancel" },
            { text: t("Yes", "Sudah"), onPress: () => markDone(ids) },
          ]
        );
      } else {
        await exportPdf(await answerSchemeHtml(paper), `${paper.title || fallbackTitle} - Skema`);
      }
    } catch (e) {
      showAlert(
        t("Couldn't make the PDF", "Tidak dapat menyediakan PDF"),
        e instanceof Error ? e.message : t("Try again.", "Cuba lagi."),
        undefined,
        "error"
      );
    } finally {
      setBusy(null);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <StatusBar style={isDark ? "light" : "dark"} />
      <Header
        title={stage === "pick" ? t("Pick questions", "Pilih soalan") : t("Build paper", "Bina kertas")}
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
              <Text style={styles.danger}>{t("Clear", "Kosongkan")}</Text>
            </TouchableOpacity>
          ) : undefined
        }
      />
      {stage === "pick" ? (
        <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 110 }]} keyboardShouldPersistTaps="handled">
          <FilterPanel
            draft={qf}
            applied={qf}
            edit={(patch) => setQf((f) => ({ ...f, ...patch }))}
            onApply={quickFill}
            dirty
            wide={width >= 860}
            lang={lang}
            open={qfOpen}
            onToggle={() => setQfOpen((x) => !x)}
            title={t("Quick fill", "Isi pantas")}
            applyLabel={t(`Add ${qfCount} questions`, `Tambah ${qfCount} soalan`)}
            showSort={false}
            tone="lav"
            style={{ marginHorizontal: 0, marginTop: 0 }}
          >
            <Segmented
              options={[5, 10, 20, 40].map((n) => ({ value: n, label: String(n) }))}
              value={qfCount}
              onChange={setQfCount}
            />
            <Toggle
              label={t("Weak topics first", "Topik lemah dahulu")}
              value={qfWeak}
              onChange={setQfWeak}
            />
          </FilterPanel>

        <View style={styles.sectionHead}>
          <Text style={styles.sectionTitle}>
            {t(`${qs.length} questions · ${marks} marks`, `${qs.length} soalan · ${marks} markah`)}
          </Text>
          <View style={{ flexDirection: "row", gap: 14 }}>
            {qs.length > 1 && (
              <TouchableOpacity onPress={() => updatePaper({ ids: shuffle(paper.ids) })} hitSlop={8}>
                <Text style={styles.link}>{t("Shuffle", "Kocok")}</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity onPress={() => navigation.navigate("QuestionBrowser")} hitSlop={8}>
              <Text style={styles.link}>{t("Browse", "Cari")}</Text>
            </TouchableOpacity>
          </View>
        </View>

        {qs.length === 0 && (
          <View style={[styles.card, { alignItems: "center", paddingVertical: 26 }]}>
            <Text style={styles.emptyTitle}>{t("No questions yet", "Belum ada soalan")}</Text>
            <Text style={styles.hint}>{t("Use Quick fill, or tap + on any question in Browse.", "Guna Isi pantas, atau tekan + pada soalan.")}</Text>
          </View>
        )}

        {qs.map((q, i) => (
          <View key={q.id} style={styles.item}>
            <Text style={styles.itemNum}>{i + 1}</Text>
            <TouchableOpacity
              style={{ flex: 1, gap: 2 }}
              onPress={() => navigation.navigate("Question", { ids: paper.ids, index: i, mode: "browse", title: paper.title })}
            >
              <Text style={styles.itemStem} numberOfLines={1}>
                {chapterLabel(q.topic, lang)}
              </Text>
              <Text style={styles.itemMeta}>
                {questionMeta(q, lang)}
                {progress[q.id]?.done ? (lang === "ms" ? " · sudah dicetak" : " · printed before") : ""}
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

        </ScrollView>
      ) : (
        <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 150 }]} keyboardShouldPersistTaps="handled">
          <TouchableOpacity onPress={() => setStage("pick")} hitSlop={8} style={styles.backLink} accessibilityRole="button">
            <Feather name="chevron-left" size={16} color={colors.mintDeep} />
            <Text style={styles.link}>
              {t(`Questions (${qs.length})`, `Soalan (${qs.length})`)}
            </Text>
          </TouchableOpacity>
          <View style={styles.card}>
            <Text style={styles.label}>{t("Title", "Tajuk")}</Text>
            <TextInput
              value={paper.title}
              onChangeText={(title) => updatePaper({ title })}
              placeholder={fallbackTitle}
              placeholderTextColor={colors.faintText}
              style={styles.input}
              accessibilityLabel="Paper title"
            />
            <Text style={[styles.label, { marginTop: 12 }]}>{t("School or class (optional)", "Sekolah atau kelas (pilihan)")}</Text>
            <TextInput
              value={paper.subtitle}
              onChangeText={(subtitle) => updatePaper({ subtitle })}
              placeholder="e.g. SMK Taman Desa · 5 Sains 1"
              placeholderTextColor={colors.faintText}
              style={styles.input}
              accessibilityLabel="School or class"
            />
          </View>

          <Text style={[styles.sectionTitle, { marginTop: 8 }]}>{t("Layout", "Susun atur")}</Text>
          <View style={styles.card}>
            <Text style={styles.label}>{t("Paper language", "Bahasa kertas")}</Text>
            <Segmented<PaperLang>
              options={[
                { value: "en", label: "English" },
                { value: "ms", label: "BM" },
                { value: "both", label: t("Both", "Kedua-dua") },
              ]}
              value={paper.lang}
              onChange={(l) => updatePaper({ lang: l })}
              style={{ marginTop: 6, marginBottom: 4 }}
            />
            <Toggle
              label={t("Instructions", "Arahan")}
              value={paper.instructions}
              onChange={(v) => updatePaper({ instructions: v })}
            />
            <Toggle
              label={t("Show sources", "Tunjuk sumber")}
              value={paper.showSources}
              onChange={(v) => updatePaper({ showSources: v })}
            />
          </View>
          <Text style={[styles.hint, { marginTop: 10 }]}>
            {t(
              "Downloading the question paper marks its questions as printed in your progress.",
              "Memuat turun kertas soalan menandakan soalannya sebagai sudah dicetak."
            )}
          </Text>
        </ScrollView>
      )}

      <View style={[styles.bottomBar, { paddingBottom: insets.bottom + 12 }]}>
        {stage === "pick" ? (
          <TouchableOpacity
            style={[styles.bottomBtn, { backgroundColor: colors.heroRing }, !qs.length && { opacity: 0.5 }]}
            disabled={!qs.length}
            onPress={() => setStage("setup")}
            accessibilityRole="button"
          >
            <Feather name="file-text" size={17} color={colors.surface} />
            <Text style={[styles.bottomText, { color: colors.surface }]}>
              {t(`Build paper (${qs.length})`, `Bina kertas (${qs.length})`)}
            </Text>
          </TouchableOpacity>
        ) : (
          <>
            <TouchableOpacity
              style={[styles.bottomBtn, { backgroundColor: colors.surface }, !qs.length && { opacity: 0.5 }]}
              disabled={!qs.length || !!busy}
              onPress={() => generate("scheme")}
              accessibilityRole="button"
            >
              {busy === "scheme" ? <ActivityIndicator color={colors.text} /> : <Feather name="check-square" size={17} color={colors.text} />}
              <Text style={[styles.bottomText, { color: colors.text }]}>{t("Answer scheme", "Skema jawapan")}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.bottomBtn, { backgroundColor: colors.heroRing, flex: 1.3 }, !qs.length && { opacity: 0.5 }]}
              disabled={!qs.length || !!busy}
              onPress={() => generate("paper")}
              accessibilityRole="button"
            >
              {busy === "paper" ? <ActivityIndicator color={colors.surface} /> : <Feather name="download" size={17} color={colors.surface} />}
              <Text style={[styles.bottomText, { color: colors.surface }]}>{t("Question paper", "Kertas soalan")}</Text>
            </TouchableOpacity>
          </>
        )}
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
      backLink: { flexDirection: "row", alignItems: "center", gap: 4, alignSelf: "flex-start" },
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

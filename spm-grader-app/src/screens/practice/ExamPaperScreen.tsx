/** A full Paper 1 or Paper 2, made like a real past-year paper. */
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Animated, Easing, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Feather } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useAuth } from "../../context/AuthContext";
import { useAppAlert } from "../../context/AppAlertContext";
import { useLanguage } from "../../context/LanguageContext";
import { useTheme, ThemeColors } from "../../context/ThemeContext";
import { ProgressButton } from "../../components/motion";
import useReducedMotion from "../../hooks/useReducedMotion";
import { RootStackParamList } from "../../navigation/types";
import { withFontFamily, fontFamily } from "../../theme/typography";
import { getQuestion, questionMarks, questionMeta, tagName } from "../../practice/bank";
import { canMakeExam, ExamCode, examFormat, ExamPaper, ExamSection, examTitle, makeExam, sectionRule, swapQuestion } from "../../practice/examPaper";
import { answerSchemeHtml, exportPdf, questionPaperHtml } from "../../practice/pdf";
import { PaperDraft, PaperLang, usePractice } from "../../practice/PracticeContext";
import { useBank } from "../../practice/remote";
import { useSubjectPalette } from "../../practice/SubjectArt";
import { Header, Segmented } from "../../practice/ui";

type Nav = NativeStackNavigationProp<RootStackParamList>;

/** The paper on screen, kept on the device until a new one is made. */
interface Saved extends ExamPaper {
  /** Question numbers the student will answer in an "answer any" section. */
  chosen: number[];
}

const hasChoice = (s: ExamSection) => s.answer < s.to - s.from + 1;

export default function ExamPaperScreen() {
  const { subject, version, ready, switching } = useBank();
  const { user } = useAuth();
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const palette = useSubjectPalette(subject);
  const { lang, t } = useLanguage();
  const { progress, markDone } = usePractice();
  const { showAlert } = useAppAlert();
  const navigation = useNavigation<Nav>();
  const insets = useSafeAreaInsets();
  const [code, setCode] = useState<ExamCode>("K1");
  const [exam, setExam] = useState<Saved | null>(null);
  const [printLang, setPrintLang] = useState<PaperLang>("both");
  const [busy, setBusy] = useState(false);
  /** Bumped for each new paper, so its rows come in again. */
  const [round, setRound] = useState(0);
  const tried = useRef<Record<number, string[]>>({});

  const key = `exam.v1.${user?.uid ?? "guest"}.${subject}.${code}`;
  const format = examFormat(subject, code);
  const possible = useMemo(() => ready && !switching && canMakeExam(subject, code), [subject, code, version, ready, switching]);

  useEffect(() => {
    let alive = true;
    setExam(null);
    tried.current = {};
    if (!ready || switching) return;
    AsyncStorage.getItem(key)
      .then((raw) => {
        const saved = raw ? (JSON.parse(raw) as Saved) : null;
        // A question can leave the bank; the paper is no longer whole then.
        if (alive && saved?.ids.every((id) => getQuestion(id))) setExam(saved);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [key, ready, switching]);

  const keep = useCallback(
    (next: Saved) => {
      setExam(next);
      AsyncStorage.setItem(key, JSON.stringify(next)).catch(() => {});
    },
    [key]
  );

  const make = () => {
    const made = makeExam(subject, code, progress, exam?.ids);
    if (!made) return;
    tried.current = {};
    const chosen = format.sections
      .filter(hasChoice)
      .flatMap((s) => Array.from({ length: s.answer }, (_, i) => s.from + i));
    setRound((r) => r + 1);
    keep({ ...made, chosen });
  };

  const swap = (index: number) => {
    if (!exam) return;
    const id = swapQuestion(exam, index, progress, tried.current[index]);
    if (!id) {
      showAlert(
        t("No other question fits", "Tiada soalan lain yang sesuai"),
        t("The bank has no other question on this topic for this part of the paper.", "Tiada soalan lain bagi topik ini untuk bahagian kertas ini.")
      );
      return;
    }
    tried.current[index] = [...(tried.current[index] ?? []), exam.ids[index]];
    keep({ ...exam, ids: exam.ids.map((x, i) => (i === index ? id : x)) });
  };

  const print = async (kind: "paper" | "scheme") => {
    if (!exam) return;
    setBusy(true);
    const title = examTitle(subject, code, printLang === "en" ? "en" : "ms");
    const draft: PaperDraft = { title, subtitle: "", ids: exam.ids, lang: printLang, showSources: false, instructions: true };
    try {
      if (kind === "scheme") {
        await exportPdf(await answerSchemeHtml(draft, format), `${title} - ${printLang === "en" ? "Answers" : "Skema"}`);
        return;
      }
      await exportPdf(await questionPaperHtml(draft, format), title);
      // Print dialogs don't say whether the student cancelled, so ask.
      showAlert(
        t("Did you print or save it?", "Sudah cetak atau simpan?"),
        t(`Yes marks ${exam.ids.length} questions as printed.`, `Jika sudah, ${exam.ids.length} soalan akan ditandakan sebagai dicetak.`),
        [
          { text: t("No", "Belum"), style: "cancel" },
          { text: t("Yes", "Sudah"), onPress: () => markDone(exam.ids) },
        ]
      );
    } catch (e) {
      console.error(e);
      showAlert(
        t("Couldn't make the PDF", "Tidak dapat menyediakan PDF"),
        t("Try again. If it still fails, check your internet connection.", "Cuba lagi. Jika masih gagal, semak sambungan internet anda."),
        undefined,
        "error"
      );
      return false;
    } finally {
      setBusy(false);
    }
  };

  const total = format.sections[format.sections.length - 1].to;
  const hours = Math.floor(format.minutes / 60);
  const mins = format.minutes % 60;
  const time = [hours ? t(`${hours} h`, `${hours} jam`) : "", mins ? t(`${mins} min`, `${mins} minit`) : ""].filter(Boolean).join(" ");
  const sectionName = (s: ExamSection) => (s.key ? t(`Section ${s.key}`, `Bahagian ${s.key}`) : t("Questions", "Soalan"));

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <StatusBar style={isDark ? "light" : "dark"} />
      <Header title={t("Full paper", "Kertas penuh")} maxWidth={760} />
      <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + (exam ? 180 : 110) }]}>
        <Segmented<ExamCode>
          options={[
            { value: "K1", label: t("Paper 1", "Kertas 1") },
            { value: "K2", label: t("Paper 2", "Kertas 2") },
          ]}
          value={code}
          onChange={setCode}
        />

        <View style={[styles.cover, { backgroundColor: palette.cover }]}>
          <Text style={[styles.title, { color: palette.ink }]}>{examTitle(subject, code, lang)}</Text>
          <View style={styles.facts}>
            <Fact color={palette.ink} value={String(total)} label={t("Questions", "Soalan")} />
            <Fact color={palette.ink} value={String(format.marks)} label={t("Marks", "Markah")} />
            <Fact color={palette.ink} value={time} label={t("Time", "Masa")} />
          </View>
        </View>

        {ready && !switching && !possible && !exam && (
          <Text style={styles.empty}>
            {t("There aren't enough questions for this paper yet.", "Soalan belum mencukupi untuk kertas ini.")}
          </Text>
        )}

        {format.sections.map((s) => (
          <View key={s.key} style={styles.section}>
            <View style={styles.sectionHead}>
              <Text style={styles.sectionTitle}>{sectionName(s)}</Text>
              <Text style={styles.count}>{t(`${s.marks} marks`, `${s.marks} markah`)}</Text>
            </View>
            <Text style={styles.rule}>{sectionRule(s)[lang]}</Text>
            {exam && (
              <View style={styles.list}>
                {exam.ids.slice(s.from - 1, s.to).map((id, i) => {
                  const n = s.from + i;
                  const q = getQuestion(id);
                  if (!q) return null;
                  return (
                    <Arrive key={`${round}-${code}-${n}`} order={Math.min(n - 1, 14)}>
                      <View style={[styles.row, i > 0 && styles.divider]}>
                        <Text style={[styles.num, { color: palette.accent }]}>{n}</Text>
                        {/* Not a link: the question page shows answers, and this paper may be sat next. */}
                        <View style={{ flex: 1 }}>
                          <Text style={styles.topic}>{tagName(q.topic, lang)}</Text>
                          <Text style={styles.meta} numberOfLines={1}>
                            {questionMeta(q, lang)}
                          </Text>
                        </View>
                        {q.type !== "mcq" && <Text style={styles.count}>[{questionMarks(q)}]</Text>}
                        <TouchableOpacity
                          onPress={() => swap(n - 1)}
                          style={styles.iconBtn}
                          accessibilityRole="button"
                          accessibilityLabel={t(`Change question ${n}`, `Tukar soalan ${n}`)}
                        >
                          <Feather name="refresh-cw" size={16} color={colors.subtleText} />
                        </TouchableOpacity>
                      </View>
                    </Arrive>
                  );
                })}
              </View>
            )}
          </View>
        ))}

        {exam && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { marginBottom: 10 }]}>{t("Print", "Cetak")}</Text>
            <Segmented<PaperLang>
              options={[
                { value: "en", label: "English" },
                { value: "ms", label: "BM" },
                { value: "both", label: t("Both", "Kedua-dua") },
              ]}
              value={printLang}
              onChange={setPrintLang}
            />
            <View style={styles.buttons}>
              <ProgressButton
                style={styles.btn}
                textStyle={styles.btnText}
                color={colors.surface}
                onColor={colors.text}
                icon={<Feather name="check-square" size={17} color={colors.text} />}
                label={t("Answer scheme", "Skema jawapan")}
                disabled={busy}
                onPress={() => print("scheme")}
              />
              <ProgressButton
                style={styles.btn}
                textStyle={styles.btnText}
                color={colors.surface}
                onColor={colors.text}
                icon={<Feather name="download" size={17} color={colors.text} />}
                label={t("Question paper", "Kertas soalan")}
                disabled={busy}
                onPress={() => print("paper")}
              />
            </View>
          </View>
        )}
      </ScrollView>

      <View style={[styles.bottomBar, { paddingBottom: insets.bottom + 12 }]}>
        <View style={styles.bottomInner}>
          <TouchableOpacity
            style={[styles.btn, { backgroundColor: exam ? colors.surface : palette.accent }, !possible && { opacity: 0.5 }]}
            disabled={!possible}
            onPress={make}
            accessibilityRole="button"
          >
            <Feather name="shuffle" size={17} color={exam ? colors.text : palette.onAccent} />
            <Text style={[styles.btnText, { color: exam ? colors.text : palette.onAccent }]}>
              {exam ? t("New paper", "Kertas baharu") : t("Make paper", "Jana kertas")}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

/** Rows rise in one after another when a paper is made. */
function Arrive({ order, children }: { order: number; children: React.ReactNode }) {
  const reduce = useReducedMotion();
  const p = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduce) {
      p.setValue(1);
      return;
    }
    const a = Animated.timing(p, { toValue: 1, duration: 300, delay: order * 45, easing: Easing.out(Easing.cubic), useNativeDriver: true });
    a.start();
    return () => a.stop();
  }, [p, order, reduce]);
  return (
    <Animated.View style={{ opacity: p, transform: [{ translateY: p.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }] }}>
      {children}
    </Animated.View>
  );
}

function Fact({ value, label, color }: { value: string; label: string; color: string }) {
  return (
    <View>
      <Text style={{ fontSize: 20, color, fontFamily: fontFamily.quicksand.bold }}>{value}</Text>
      <Text style={{ fontSize: 12.5, color, fontFamily: fontFamily.nunito.bold }}>{label}</Text>
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create(
    withFontFamily({
      safeArea: { flex: 1, backgroundColor: colors.background },
      scroll: { padding: 20, paddingTop: 8, width: "100%", maxWidth: 760, alignSelf: "center" },
      cover: { borderRadius: 22, padding: 18, gap: 26, marginTop: 14 },
      title: { fontSize: 24, lineHeight: 30, fontFamily: fontFamily.quicksand.bold },
      facts: { flexDirection: "row", gap: 30 },
      empty: { fontSize: 15, color: colors.subtleText, fontWeight: "700", marginTop: 18 },
      section: { marginTop: 24 },
      sectionHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline" },
      sectionTitle: { fontSize: 18, color: colors.text, fontFamily: fontFamily.quicksand.bold },
      rule: { fontSize: 14, color: colors.subtleText, fontWeight: "700", marginTop: 2 },
      count: { fontSize: 13, color: colors.subtleText, fontWeight: "700", fontVariant: ["tabular-nums"] },
      list: { backgroundColor: colors.surface, borderRadius: 22, paddingHorizontal: 12, marginTop: 10 },
      row: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 9 },
      divider: { borderTopWidth: 1, borderTopColor: colors.border },
      num: { width: 26, fontSize: 16, textAlign: "center", fontFamily: fontFamily.quicksand.bold },
      topic: { fontSize: 15, color: colors.text, fontWeight: "700" },
      meta: { fontSize: 12.5, color: colors.subtleText },
      iconBtn: { width: 34, height: 42, alignItems: "center", justifyContent: "center" },
      buttons: { flexDirection: "row", gap: 10, marginTop: 10 },
      btn: { flex: 1, minHeight: 54, borderRadius: 16, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
      btnText: { fontSize: 15, fontWeight: "800" },
      bottomBar: {
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 0,
        paddingHorizontal: 20,
        paddingTop: 12,
        backgroundColor: colors.background,
        borderTopWidth: 1,
        borderTopColor: colors.border,
      },
      bottomInner: { flexDirection: "row", gap: 10, width: "100%", maxWidth: 720, alignSelf: "center" },
    })
  );

/** Submit one essay for marking. */
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Feather } from "@expo/vector-icons";
import { RouteProp, useNavigation, usePreventRemove, useRoute } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import CaptureField from "../../components/CaptureField";
import { ProgressButton } from "../../components/motion";
import { sectionsFor } from "../../essays/subjects";
import { useSubjectPalette } from "../../practice/SubjectArt";
import { Header } from "../../practice/ui";
import { useTheme } from "../../context/ThemeContext";
import { useAppAlert } from "../../context/AppAlertContext";
import { useNotifications } from "../../context/NotificationContext";
import { ApiError, startGradingJob } from "../../../services/gradingApi";
import { RootStackParamList } from "../../navigation/types";
import { withFontFamily, fontFamily } from "../../theme/typography";

// This form follows the essay's language rather than the app's. AI-generated feedback content isn't affected by this
// at all; it's static screen text only.
const COPY = {
  bm: {
    title: "Nilai esei",
    discardTitle: "Buang esei ini?",
    discardBody: "Teks dan gambar anda akan hilang.",
    discardKeep: "Terus menulis",
    discard: "Buang",
    soalanTitle: "Soalan",
    soalanPlaceholder: "Apakah soalannya?",
    eseiTitle: "Esei",
    eseiPlaceholder: "Tampal atau taip esei di sini.",
    submitLabel: "Nilai esei ini",
    missingTitle: "Soalan atau esei belum diisi",
    missingBody: "Tambah kedua-duanya. Jika anda menggunakan gambar, proses gambar dahulu.",
    startedTitle: "Sedang dinilai",
    startedBody: "Anda boleh menutup apl. Keputusan akan ada di ikon loceng pada halaman utama.",
    failedTitle: "Esei tidak dapat dihantar",
    failedFallback: "Cuba lagi. Jika masih gagal, semak sambungan internet anda.",
    limitTitle: "Had percuma dicapai",
    limitBody: "Anda telah menggunakan semua penilaian percuma bulan ini.",
    limitCancel: "Batal",
    limitUpgrade: "Naik taraf",
  },
  english: {
    title: "Mark an essay",
    discardTitle: "Discard this essay?",
    discardBody: "Your text and photos will be lost.",
    discardKeep: "Keep writing",
    discard: "Discard",
    soalanTitle: "Question",
    soalanPlaceholder: "What's the question?",
    eseiTitle: "Essay",
    eseiPlaceholder: "Paste or type the essay here.",
    submitLabel: "Mark this essay",
    missingTitle: "Question or essay missing",
    missingBody: "Add both. If you used photos, process them first.",
    startedTitle: "Marking your essay",
    startedBody: "You can close the app. Your result will be under the bell on Home.",
    failedTitle: "Couldn't send your essay",
    failedFallback: "Try again. If it still fails, check your internet connection.",
    limitTitle: "Free limit reached",
    limitBody: "You've used all your free essays this month.",
    limitCancel: "Cancel",
    limitUpgrade: "Upgrade",
  },
} as const;

export default function MarkEssayScreen() {
  const { colors, isDark } = useTheme();
  const { showAlert } = useAppAlert();
  const { submitGradingJob } = useNotifications();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { params } = useRoute<RouteProp<RootStackParamList, "MarkEssay">>();
  const { subject } = params;
  const p = useSubjectPalette(subject);
  const [section, setSection] = useState(params.section ?? "A");
  const [questionText, setQuestionText] = useState("");
  const [essayText, setEssayText] = useState("");
  const [questionDirty, setQuestionDirty] = useState(false);
  const [essayDirty, setEssayDirty] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const copy = COPY[subject];

  // Leaving the page would lose what was typed, so ask first.
  usePreventRemove((questionDirty || essayDirty) && !submitted, ({ data }) =>
    showAlert(copy.discardTitle, copy.discardBody, [
      { text: copy.discardKeep, style: "cancel" },
      { text: copy.discard, style: "destructive", onPress: () => navigation.dispatch(data.action) },
    ])
  );
  useEffect(() => {
    if (submitted) navigation.goBack();
  }, [submitted, navigation]);

  const isQuestionFilled = questionText.trim().length > 0;
  const isEssayFilled = essayText.trim().length > 0;

  // State updates too late to stop a fast double tap from paying twice.
  const inFlight = useRef(false);
  const handleSubmit = async () => {
    if (inFlight.current) return false;
    if (!isQuestionFilled || !isEssayFilled) {
      showAlert(copy.missingTitle, copy.missingBody);
      return false;
    }

    inFlight.current = true;
    const trimmedQuestion = questionText.trim();
    const trimmedEssay = essayText.trim();
    try {
      // Grading runs server-side and can take a couple of minutes -- start
      // the job and hand it to NotificationContext to track/poll, rather
      // than blocking this screen (and the user) on the full duration.
      const jobId = await startGradingJob(
        trimmedQuestion,
        trimmedEssay,
        subject,
        subject === "english" ? section : undefined
      );
      await submitGradingJob({
        jobId,
        subject,
        questionText: trimmedQuestion,
        essayText: trimmedEssay,
        submittedAt: new Date().toISOString(),
      });

      setSubmitted(true);
      showAlert(copy.startedTitle, copy.startedBody, undefined, "success");
    } catch (error) {
      console.error(error);
      if (error instanceof ApiError && error.status === 402) {
        showAlert(
          copy.limitTitle,
          copy.limitBody,
          [
            { text: copy.limitCancel, style: "cancel" },
            { text: copy.limitUpgrade, onPress: () => navigation.navigate("Upgrade") },
          ],
          "info"
        );
      } else {
        // error.message is written for developers; it is in the console.
        showAlert(copy.failedTitle, copy.failedFallback, undefined, "error");
      }
      return false;
    } finally {
      inFlight.current = false;
    }
  };

  const styles = useMemo(() => createStyles(colors), [colors]);

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <StatusBar style={isDark ? "light" : "dark"} />
      <Header title={copy.title} maxWidth={760} />
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <View style={styles.sections} accessibilityRole="radiogroup">
          {sectionsFor(subject).map((o, i) => {
            const on = o.value === section;
            return (
              <TouchableOpacity
                key={o.value}
                style={[styles.section, i > 0 && styles.divider]}
                activeOpacity={0.8}
                onPress={() => setSection(o.value)}
                accessibilityRole="radio"
                accessibilityLabel={`${o.label}, ${o.desc}`}
                accessibilityState={{ checked: on }}
              >
                <View style={[styles.badge, { backgroundColor: on ? p.accent : p.tint }]}>
                  <Text style={[styles.badgeText, { color: on ? p.onAccent : p.ink }]}>{o.value}</Text>
                </View>
                <Text style={[styles.sectionText, on && { color: colors.text }]}>{o.desc}</Text>
                {on && <Feather name="check" size={18} color={p.accent} />}
              </TouchableOpacity>
            );
          })}
        </View>

        <CaptureField
          title={copy.soalanTitle}
          placeholder={copy.soalanPlaceholder}
          kind="soalan"
          onTextResolved={setQuestionText}
          onDirtyChange={setQuestionDirty}
          language={subject}
        />

        <CaptureField
          title={copy.eseiTitle}
          placeholder={copy.eseiPlaceholder}
          kind="essay"
          onTextResolved={setEssayText}
          onDirtyChange={setEssayDirty}
          language={subject}
        />

        <ProgressButton
          style={styles.submitButton}
          textStyle={styles.submitButtonText}
          color={p.accent}
          onColor={p.onAccent}
          label={copy.submitLabel}
          onPress={handleSubmit}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const createStyles = (colors: ReturnType<typeof useTheme>["colors"]) =>
  StyleSheet.create(withFontFamily({
    safeArea: {
      flex: 1,
      backgroundColor: colors.background,
    },
    scrollContent: { padding: 20, paddingTop: 6, paddingBottom: 48, width: "100%", maxWidth: 760, alignSelf: "center" },
    sections: { backgroundColor: colors.surface, borderRadius: 22, paddingHorizontal: 14, marginBottom: 20 },
    section: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 11 },
    divider: { borderTopWidth: 1, borderTopColor: colors.border },
    sectionText: { flex: 1, fontSize: 15, color: colors.subtleText, fontWeight: "700" },
    badge: { width: 38, height: 38, borderRadius: 12, alignItems: "center", justifyContent: "center" },
    badgeText: { fontSize: 15, fontFamily: fontFamily.quicksand.bold },
    submitButton: {
      paddingVertical: 16,
      borderRadius: 18,
      alignItems: "center",
      overflow: "hidden",
    },
    submitButtonText: {
      fontSize: 16,
      fontFamily: fontFamily.quicksand.bold,
    },
  }));

/** Submit one essay for marking. */
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ActivityIndicator,
  Animated,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Feather } from "@expo/vector-icons";
import { RouteProp, useNavigation, usePreventRemove, useRoute } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import CaptureField from "../../components/CaptureField";
import { sectionsFor } from "../../essays/subjects";
import { useSubjectPalette } from "../../practice/SubjectArt";
import { Header } from "../../practice/ui";
import { useTheme } from "../../context/ThemeContext";
import { useAppAlert } from "../../context/AppAlertContext";
import { useNotifications } from "../../context/NotificationContext";
import { ApiError, startGradingJob } from "../../../services/gradingApi";
import { RootStackParamList } from "../../navigation/types";
import { withFontFamily, fontFamily } from "../../theme/typography";
import useReducedMotion from "../../hooks/useReducedMotion";

// This form follows the essay's language rather than the app's. AI-generated feedback content isn't affected by this
// at all; it's static screen text only.
const COPY = {
  bm: {
    title: "Nilai esei",
    discardTitle: "Buang esei ini?",
    discardBody: "Teks dan gambar anda belum dihantar.",
    discardKeep: "Terus menulis",
    discard: "Buang",
    soalanTitle: "Soalan",
    soalanPlaceholder: "Apakah soalannya?",
    eseiTitle: "Esei",
    eseiPlaceholder: "Tampal atau taip esei di sini.",
    submitLabel: "Nilai esei ini",
    missingTitle: "Maklumat tidak lengkap",
    missingBody: "Isikan (dan proses, jika diimbas) soalan dan esei terlebih dahulu.",
    startedTitle: "Sedang dinilai",
    startedBody: "Esei anda sedang dinilai. Anda boleh terus menggunakan apl atau menutupnya. Kami akan beritahu apabila siap.",
    failedTitle: "Penilaian gagal",
    failedFallback: "Sesuatu tidak kena. Sila cuba lagi.",
    limitTitle: "Had percuma dicapai",
    limitBody: "Anda telah menggunakan semua penilaian percuma bulan ini. Naik taraf untuk terus menilai esei.",
    limitCancel: "Batal",
    limitUpgrade: "Naik taraf",
  },
  english: {
    title: "Mark an essay",
    discardTitle: "Discard this essay?",
    discardBody: "Your text and photos haven't been submitted.",
    discardKeep: "Keep writing",
    discard: "Discard",
    soalanTitle: "Question",
    soalanPlaceholder: "What's the question?",
    eseiTitle: "Essay",
    eseiPlaceholder: "Paste or type the essay here.",
    submitLabel: "Mark this essay",
    missingTitle: "Missing input",
    missingBody: "Add (and process, if scanned) both the question and the essay first.",
    startedTitle: "Marking started",
    startedBody: "We're marking your essay now. You can keep using the app or close it. We'll notify you when it's ready.",
    failedTitle: "Marking failed",
    failedFallback: "Something went wrong. Please try again.",
    limitTitle: "Free limit reached",
    limitBody: "You've used all your free essays this month. Upgrade to keep going.",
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
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [questionDirty, setQuestionDirty] = useState(false);
  const [essayDirty, setEssayDirty] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  // Press-scale bounce + an expanding "splash" flash inside the button,
  // so tapping Nilai Esei/Grade feels like it registered instead of just
  // instantly spinning. Both are decorative, so they're skipped under
  // Reduce Motion.
  const reduceMotion = useReducedMotion();
  const submitScale = useRef(new Animated.Value(1)).current;
  const splashScale = useRef(new Animated.Value(0)).current;
  const splashOpacity = useRef(new Animated.Value(0)).current;

  const handleSubmitPressIn = () => {
    if (reduceMotion) return;
    Animated.spring(submitScale, { toValue: 0.96, useNativeDriver: true, speed: 40, bounciness: 6 }).start();
  };
  const handleSubmitPressOut = () => {
    if (reduceMotion) return;
    Animated.spring(submitScale, { toValue: 1, useNativeDriver: true, speed: 20, bounciness: 8 }).start();
  };
  const playSubmitSplash = () => {
    if (reduceMotion) return;
    splashScale.setValue(0);
    splashOpacity.setValue(0.4);
    Animated.parallel([
      Animated.timing(splashScale, { toValue: 1, duration: 550, useNativeDriver: true }),
      Animated.timing(splashOpacity, { toValue: 0, duration: 550, useNativeDriver: true }),
    ]).start();
  };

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
    if (inFlight.current) return;
    if (!isQuestionFilled || !isEssayFilled) {
      showAlert(copy.missingTitle, copy.missingBody);
      return;
    }

    inFlight.current = true;
    playSubmitSplash();
    setIsSubmitting(true);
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
    } finally {
      inFlight.current = false;
      setIsSubmitting(false);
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

        <TouchableOpacity
          onPress={handleSubmit}
          onPressIn={handleSubmitPressIn}
          onPressOut={handleSubmitPressOut}
          activeOpacity={0.9}
          disabled={isSubmitting}
          accessibilityRole="button"
          accessibilityLabel={copy.submitLabel}
          accessibilityState={{ disabled: isSubmitting, busy: isSubmitting }}
        >
          <Animated.View
            style={[
              styles.submitWrap,
              { opacity: isSubmitting ? 0.7 : 1, transform: [{ scale: submitScale }] },
            ]}
          >
            <View style={[styles.submitButton, { backgroundColor: p.accent }]}>
              <Animated.View
                pointerEvents="none"
                style={[
                  styles.splashCircle,
                  {
                    opacity: splashOpacity,
                    transform: [{ scale: splashScale.interpolate({ inputRange: [0, 1], outputRange: [0, 3] }) }],
                  },
                ]}
              />
              {isSubmitting ? (
                <ActivityIndicator color={p.onAccent} />
              ) : (
                <Text style={[styles.submitButtonText, { color: p.onAccent }]}>
                  {copy.submitLabel}
                </Text>
              )}
            </View>
          </Animated.View>
        </TouchableOpacity>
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
    submitWrap: {
      borderRadius: 18,
    },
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
    splashCircle: {
      position: "absolute",
      width: 140,
      height: 140,
      borderRadius: 70,
      backgroundColor: colors.surface,
      alignSelf: "center",
      top: "50%",
      left: "50%",
      marginLeft: -70,
      marginTop: -70,
    },
  }));

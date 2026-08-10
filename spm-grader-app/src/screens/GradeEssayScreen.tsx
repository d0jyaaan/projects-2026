import React, { useMemo, useRef, useState } from "react";
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Alert,
  ActivityIndicator,
  Animated,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Feather } from "@expo/vector-icons";
import CaptureField from "../components/CaptureField";
import SubjectSectionPicker, { Subject, sectionsFor, summaryFor } from "../components/SubjectSectionPicker";
import { useTheme } from "../context/ThemeContext";
import { useNotifications } from "../context/NotificationContext";
import { startGradingJob } from "../../services/gradingApi";
import { RootStackParamList } from "../navigation/types";
import { withFontFamily, fontFamily } from "../theme/typography";
import useReducedMotion from "../hooks/useReducedMotion";

// Scoped to this screen only -- the grading page's own copy follows the
// selected subject, separate from (and simpler than) an app-wide UI
// language setting. AI-generated feedback content isn't affected by this
// at all; it's static screen text only.
const COPY = {
  bm: {
    title: "Penyerahan Baharu",
    subtitle: "Tulis. Imbas. Nilai.",
    soalanTitle: "Soalan",
    soalanPlaceholder: "Apakah soalannya?",
    eseiTitle: "Esei",
    eseiPlaceholder: "Tampal atau taip esei di sini.",
    submitLabel: "Nilai Esei",
    missingTitle: "Maklumat tidak lengkap",
    missingBody: "Isikan (dan proses, jika diimbas) soalan dan esei terlebih dahulu.",
    startedTitle: "Sedang dinilai",
    startedBody: "Esei anda sedang dinilai. Boleh terus guna apl atau tutupnya -- kami akan beritahu apabila siap.",
    failedTitle: "Penilaian gagal",
    failedFallback: "Sesuatu tidak kena. Sila cuba lagi.",
    pickerHint: "Ketik untuk tukar",
  },
  english: {
    title: "New submission",
    subtitle: "Write it. Scan it. Grade it.",
    soalanTitle: "Question",
    soalanPlaceholder: "What's the question?",
    eseiTitle: "Essay",
    eseiPlaceholder: "Paste or type the essay here.",
    submitLabel: "Grade this essay",
    missingTitle: "Missing input",
    missingBody: "Add (and process, if scanned) both the question and the essay first.",
    startedTitle: "Grading started",
    startedBody: "We're grading your essay now. Keep using the app or close it -- we'll notify you the moment it's ready.",
    failedTitle: "Grading failed",
    failedFallback: "Something went wrong. Please try again.",
    pickerHint: "Tap to change",
  },
} as const;

/** Blends a hex color toward white to get a softer, pastel fill without
 * changing its hue -- used for the progress bar segments below, which read
 * as too saturated/solid next to the rest of the pastel palette. */
function pastelize(hex: string, amount: number): string {
  const clean = hex.replace("#", "");
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const mix = (channel: number) => Math.round(channel + (255 - channel) * amount);
  return `rgb(${mix(r)}, ${mix(g)}, ${mix(b)})`;
}

export default function GradeEssayScreen() {
  const { colors, isDark } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { submitGradingJob } = useNotifications();
  const [subject, setSubject] = useState<Subject>("english");
  const [section, setSection] = useState("A");
  // Expanded by default -- the approved design shows Subjek/Bahagian as an
  // always-visible card picker, with "Kecilkan" still available to
  // collapse it down to the compact summary pill once a choice is made.
  const [pickerExpanded, setPickerExpanded] = useState(true);
  const [questionText, setQuestionText] = useState("");
  const [essayText, setEssayText] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  // Bumped after each successful grade to remount CaptureField, clearing
  // both fields for the next submission.
  const [formKey, setFormKey] = useState(0);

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

  const handleSubjectChange = (next: Subject) => {
    setSubject(next);
    setSection(sectionsFor(next)[0].value);
  };

  const copy = COPY[subject];
  const summary = summaryFor(subject, section);

  const isQuestionFilled = questionText.trim().length > 0;
  const isEssayFilled = essayText.trim().length > 0;
  // Subject+bahagian always has a value (defaults exist), so that step
  // reads as done from the start; Question/Essay light up as they fill.
  const progressSteps = [true, isQuestionFilled, isEssayFilled];

  const handleSubmit = async () => {
    if (!isQuestionFilled || !isEssayFilled) {
      Alert.alert(copy.missingTitle, copy.missingBody);
      return;
    }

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

      setQuestionText("");
      setEssayText("");
      setFormKey((k) => k + 1);

      Alert.alert(copy.startedTitle, copy.startedBody);
    } catch (error) {
      console.error(error);
      Alert.alert(copy.failedTitle, error instanceof Error ? error.message : copy.failedFallback);
    } finally {
      setIsSubmitting(false);
    }
  };

  const styles = useMemo(() => createStyles(colors), [colors]);
  const progressDoneColor = useMemo(() => pastelize(colors.heroRing, 0.5), [colors.heroRing]);
  const progressCurrentColor = useMemo(() => pastelize(colors.butterRing, 0.4), [colors.butterRing]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style={isDark ? "light" : "dark"} />
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Text style={styles.title}>{copy.title}</Text>
        <Text style={styles.subtitle}>{copy.subtitle}</Text>

        <View style={styles.progressRow}>
          {progressSteps.map((done, i) => {
            const isCurrent = !done && progressSteps.slice(0, i).every(Boolean);
            return (
              <View
                key={i}
                style={[
                  styles.progressStep,
                  done && { backgroundColor: progressDoneColor },
                  isCurrent && { backgroundColor: progressCurrentColor },
                ]}
              />
            );
          })}
        </View>

        {pickerExpanded ? (
          <SubjectSectionPicker
            subject={subject}
            onSubjectChange={handleSubjectChange}
            section={section}
            onSectionChange={setSection}
          />
        ) : (
          <TouchableOpacity
            style={styles.summaryPill}
            activeOpacity={0.85}
            onPress={() => setPickerExpanded(true)}
            accessibilityRole="button"
            accessibilityLabel={`${summary.title}, ${summary.sub}. ${copy.pickerHint}`}
          >
            <View style={[styles.summaryBadge, { backgroundColor: colors.lavBg }]}>
              <Text style={[styles.summaryBadgeText, { color: colors.lavDeep }]}>{summary.code}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.summaryTitle}>{summary.title}</Text>
              <Text style={styles.summarySub}>
                {summary.sub} — {copy.pickerHint}
              </Text>
            </View>
            <Feather name="chevron-down" size={18} color={colors.subtleText} />
          </TouchableOpacity>
        )}
        {pickerExpanded && (
          <TouchableOpacity
            style={styles.collapseLink}
            activeOpacity={0.7}
            onPress={() => setPickerExpanded(false)}
            hitSlop={10}
            accessibilityRole="button"
          >
            <Feather name="chevron-up" size={14} color={colors.heroRing} />
            <Text style={[styles.collapseLinkText, { color: colors.heroRing }]}>
              {subject === "bm" ? "Kecilkan" : "Collapse"}
            </Text>
          </TouchableOpacity>
        )}

        {subject === "english" && (
          <TouchableOpacity
            style={styles.sampleLink}
            activeOpacity={0.85}
            onPress={() => navigation.navigate("SampleEssay")}
            accessibilityRole="button"
            accessibilityLabel="View a sample essay"
          >
            <View style={[styles.sampleLinkIcon, { backgroundColor: colors.lavBg }]}>
              <Feather name="book-open" size={15} color={colors.lavDeep} />
            </View>
            <Text style={styles.sampleLinkText}>View a sample essay</Text>
            <Feather name="chevron-right" size={16} color={colors.subtleText} />
          </TouchableOpacity>
        )}

        <View style={styles.divider} />

        <CaptureField
          key={`question-${formKey}`}
          title={copy.soalanTitle}
          placeholder={copy.soalanPlaceholder}
          kind="soalan"
          onTextResolved={setQuestionText}
          language={subject}
        />

        <CaptureField
          key={`essay-${formKey}`}
          title={copy.eseiTitle}
          placeholder={copy.eseiPlaceholder}
          kind="essay"
          onTextResolved={setEssayText}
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
              styles.submitShadowWrap,
              { shadowColor: colors.heroRing, opacity: isSubmitting ? 0.7 : 1, transform: [{ scale: submitScale }] },
            ]}
          >
            <View style={[styles.submitButton, { backgroundColor: colors.heroRing }]}>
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
                <ActivityIndicator color={colors.surface} />
              ) : (
                <Text style={[styles.submitButtonText, { color: colors.surface }]}>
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
    scrollContent: {
      padding: 20,
      paddingBottom: 120,
    },
    title: {
      fontSize: 28,
      fontWeight: "800",
      color: colors.text,
      marginBottom: 8,
      letterSpacing: -0.3,
      fontFamily: fontFamily.quicksand.semibold,
    },
    subtitle: {
      fontSize: 14,
      color: colors.subtleText,
      marginBottom: 18,
    },
    progressRow: {
      flexDirection: "row",
      gap: 6,
      marginBottom: 16,
    },
    progressStep: {
      flex: 1,
      height: 4,
      borderRadius: 2,
      backgroundColor: colors.border,
    },
    summaryPill: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 18,
      padding: 14,
    },
    summaryBadge: {
      width: 34,
      height: 34,
      borderRadius: 12,
      alignItems: "center",
      justifyContent: "center",
    },
    summaryBadgeText: {
      fontSize: 11,
      fontWeight: "600",
      letterSpacing: 0.2,
      fontFamily: fontFamily.quicksand.semibold,
    },
    summaryTitle: {
      fontSize: 13.5,
      fontWeight: "700",
      color: colors.text,
    },
    summarySub: {
      fontSize: 11.5,
      color: colors.subtleText,
      marginTop: 1,
    },
    collapseLink: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 4,
      paddingVertical: 10,
    },
    collapseLinkText: {
      fontSize: 12.5,
      fontWeight: "700",
    },
    sampleLink: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 16,
      padding: 12,
      marginTop: 4,
    },
    sampleLinkIcon: {
      width: 30,
      height: 30,
      borderRadius: 11,
      alignItems: "center",
      justifyContent: "center",
    },
    sampleLinkText: {
      flex: 1,
      fontSize: 13,
      fontFamily: fontFamily.quicksand.bold,
      color: colors.text,
    },
    divider: {
      height: 1.5,
      backgroundColor: colors.border,
      marginVertical: 12,
    },
    submitShadowWrap: {
      borderRadius: 18,
      marginTop: 6,
      shadowOpacity: 1,
      shadowRadius: 14,
      shadowOffset: { width: 0, height: 8 },
      elevation: 4,
    },
    submitButton: {
      paddingVertical: 16,
      borderRadius: 18,
      alignItems: "center",
      marginTop: 6,
      overflow: "hidden",
    },
    submitButtonText: {
      fontSize: 14.5,
      fontWeight: "600",
      letterSpacing: 0.8,
      textTransform: "uppercase",
      fontFamily: fontFamily.quicksand.semibold,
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

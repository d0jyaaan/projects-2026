import React, { useState } from "react";
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Alert,
  ActivityIndicator,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { LinearGradient } from "expo-linear-gradient";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Feather } from "@expo/vector-icons";
import CaptureField from "../components/CaptureField";
import SubjectSectionPicker, { Subject, sectionsFor, summaryFor } from "../components/SubjectSectionPicker";
import { useTheme } from "../context/ThemeContext";
import { gradeSubmission } from "../../services/gradingApi";
import { addHistoryItem } from "../../services/historyStorage";
import { RootStackParamList } from "../navigation/types";
import { withFontFamily } from "../theme/typography";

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
    submitLabel: "Nilai esei ini",
    missingTitle: "Maklumat tidak lengkap",
    missingBody: "Isikan (dan proses, jika diimbas) soalan dan esei terlebih dahulu.",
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
    failedTitle: "Grading failed",
    failedFallback: "Something went wrong. Please try again.",
    pickerHint: "Tap to change",
  },
} as const;

export default function GradeEssayScreen() {
  const { colors, isDark } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [subject, setSubject] = useState<Subject>("english");
  const [section, setSection] = useState("A");
  // Collapsed by default -- a sensible subject+bahagian is already
  // selected, so showing the full picker up front just pushes down the
  // fields people actually fill in every time (Question/Essay).
  const [pickerExpanded, setPickerExpanded] = useState(false);
  const [questionText, setQuestionText] = useState("");
  const [essayText, setEssayText] = useState("");
  const [isGrading, setIsGrading] = useState(false);
  // Bumped after each successful grade to remount CaptureField, clearing
  // both fields for the next submission.
  const [formKey, setFormKey] = useState(0);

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

    setIsGrading(true);
    try {
      const result = await gradeSubmission(questionText.trim(), essayText.trim());
      const item = await addHistoryItem({
        subject,
        questionText: questionText.trim(),
        essayText: essayText.trim(),
        result,
      });

      setQuestionText("");
      setEssayText("");
      setFormKey((k) => k + 1);

      navigation.navigate("Results", { item });
    } catch (error) {
      console.error(error);
      Alert.alert(copy.failedTitle, error instanceof Error ? error.message : copy.failedFallback);
    } finally {
      setIsGrading(false);
    }
  };

  const styles = createStyles(colors);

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
                  done && { backgroundColor: colors.success },
                  isCurrent && { backgroundColor: colors.gradB },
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
          >
            <Text style={styles.summaryFlag}>{summary.flag}</Text>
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
          >
            <Feather name="chevron-up" size={14} color={colors.accentText} />
            <Text style={[styles.collapseLinkText, { color: colors.accentText }]}>
              {subject === "bm" ? "Kecilkan" : "Collapse"}
            </Text>
          </TouchableOpacity>
        )}

        <View style={styles.divider} />

        <CaptureField
          key={`question-${formKey}`}
          title={copy.soalanTitle}
          placeholder={copy.soalanPlaceholder}
          kind="soalan"
          onTextResolved={setQuestionText}
        />

        <CaptureField
          key={`essay-${formKey}`}
          title={copy.eseiTitle}
          placeholder={copy.eseiPlaceholder}
          kind="essay"
          onTextResolved={setEssayText}
        />

        {subject === "english" ? (
          <View style={[styles.submitButton, styles.submitButtonDisabled, { backgroundColor: colors.border }]}>
            <Text style={[styles.submitButtonText, { color: colors.subtleText }]}>Coming soon</Text>
          </View>
        ) : (
          <TouchableOpacity onPress={handleSubmit} activeOpacity={0.9} disabled={isGrading}>
            <LinearGradient
              colors={[colors.gradA, colors.gradB]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[
                styles.submitButton,
                { shadowColor: colors.gradB, opacity: isGrading ? 0.7 : 1 },
              ]}
            >
              {isGrading ? (
                <ActivityIndicator color={colors.onGrad} />
              ) : (
                <Text style={[styles.submitButtonText, { color: colors.onGrad }]}>
                  {copy.submitLabel}
                </Text>
              )}
            </LinearGradient>
          </TouchableOpacity>
        )}
        {subject === "english" && (
          <Text style={styles.submitHint}>English grading is still being calibrated — coming soon.</Text>
        )}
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
      borderWidth: 1.5,
      borderColor: colors.border,
      borderRadius: 16,
      padding: 14,
    },
    summaryFlag: {
      fontSize: 18,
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
    divider: {
      height: 1.5,
      backgroundColor: colors.border,
      marginVertical: 12,
    },
    submitButtonDisabled: {
      alignItems: "center",
      justifyContent: "center",
    },
    submitHint: {
      fontSize: 12,
      color: colors.subtleText,
      textAlign: "center",
      marginTop: 10,
    },
    submitButton: {
      paddingVertical: 16,
      borderRadius: 16,
      alignItems: "center",
      marginTop: 6,
      shadowOpacity: 1,
      shadowRadius: 14,
      shadowOffset: { width: 0, height: 8 },
      elevation: 4,
    },
    submitButtonText: {
      fontSize: 16,
      fontWeight: "700",
      letterSpacing: -0.2,
    },
  }));

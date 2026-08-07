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
import CaptureField from "../components/CaptureField";
import SubjectSectionPicker, { Subject, sectionsFor } from "../components/SubjectSectionPicker";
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
  },
} as const;

export default function GradeEssayScreen() {
  const { colors, isDark } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [subject, setSubject] = useState<Subject>("english");
  const [section, setSection] = useState("A");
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

  const isQuestionFilled = questionText.trim().length > 0;
  const isEssayFilled = essayText.trim().length > 0;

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

        <SubjectSectionPicker
          subject={subject}
          onSubjectChange={handleSubjectChange}
          section={section}
          onSectionChange={setSection}
        />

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
      marginBottom: 22,
    },
    divider: {
      height: 1.5,
      backgroundColor: colors.border,
      marginVertical: 20,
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

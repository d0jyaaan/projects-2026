import React, { useState } from "react";
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { LinearGradient } from "expo-linear-gradient";
import InputSection from "../components/InputSection";
import { SubmissionContent, emptySubmissionContent } from "../types";
import { useTheme } from "../context/ThemeContext";
import { gradeSubmission } from "../../services/gradingApi";

export default function GradeEssayScreen() {
  const { colors, isDark } = useTheme();
  const [question, setQuestion] = useState<SubmissionContent>(
    emptySubmissionContent()
  );
  const [essay, setEssay] = useState<SubmissionContent>(
    emptySubmissionContent()
  );
  const [isGrading, setIsGrading] = useState(false);

  const isQuestionFilled =
    question.mode === "text"
      ? question.text.trim().length > 0
      : question.photoUris.length > 0;
  const isEssayFilled =
    essay.mode === "text" ? essay.text.trim().length > 0 : essay.photoUris.length > 0;

  const handleSubmit = async () => {
    if (!isQuestionFilled || !isEssayFilled) {
      Alert.alert("Missing input", "Add both the question and the essay first.");
      return;
    }

    setIsGrading(true);
    try {
      const { scoreOutOf, breakdown, strengths, weaknesses, suggestions } =
        await gradeSubmission(question, essay);

      // Alert is a placeholder until there's a dedicated results screen —
      // ask for one whenever you're ready to build it out.
      Alert.alert(
        `Score: ${scoreOutOf}`,
        [
          `Isi: ${breakdown.isi} · Bahasa: ${breakdown.bahasa} · Gaya bahasa: ${breakdown.gayaBahasa} · Format: ${breakdown.format}`,
          "",
          "Kekuatan:",
          ...strengths.map((s) => `• ${s}`),
          "",
          "Kelemahan:",
          ...weaknesses.map((w) => `• ${w}`),
          "",
          "Cadangan:",
          ...suggestions.map((s) => `• ${s}`),
        ].join("\n")
      );
    } catch (error) {
      console.error(error);
      Alert.alert(
        "Grading failed",
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setIsGrading(false);
    }
  };

  const styles = createStyles(colors);

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style={isDark ? "light" : "dark"} />
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Text style={styles.eyebrow}>Bahasa Melayu · Karangan</Text>
        <Text style={styles.title}>New submission</Text>
        <Text style={styles.subtitle}>Write it. Scan it. Grade it.</Text>

        <InputSection
          title="Soalan"
          placeholder="What's the question?"
          value={question}
          onChange={setQuestion}
        />

        <InputSection
          title="Esei"
          placeholder="Paste or type the essay here."
          value={essay}
          onChange={setEssay}
        />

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
                Grade this essay
              </Text>
            )}
          </LinearGradient>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const createStyles = (colors: ReturnType<typeof useTheme>["colors"]) =>
  StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: colors.background,
    },
    scrollContent: {
      padding: 20,
      paddingBottom: 120,
    },
    eyebrow: {
      fontSize: 12,
      fontWeight: "600",
      letterSpacing: 0.6,
      textTransform: "uppercase",
      color: colors.gradB,
      marginBottom: 6,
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
  });

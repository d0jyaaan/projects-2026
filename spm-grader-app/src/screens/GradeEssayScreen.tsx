import React, { useState } from "react";
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  View,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { LinearGradient } from "expo-linear-gradient";
import InputSection from "../components/InputSection";
import { SubmissionContent, emptySubmissionContent } from "../types";
import { useTheme } from "../context/ThemeContext";
import { gradeSubmission, ocrEssay, KawasanTidakPasti } from "../../services/gradingApi";

export default function GradeEssayScreen() {
  const { colors, isDark } = useTheme();
  const [question, setQuestion] = useState<SubmissionContent>(
    emptySubmissionContent()
  );
  const [essay, setEssay] = useState<SubmissionContent>(
    emptySubmissionContent()
  );

  // Holds the transcribed (and optionally user-edited) text once the
  // essay's photos have been processed. Reset whenever the photos or
  // mode change, so a stale transcription can never be graded against
  // pages that no longer match it.
  const [essayTranscription, setEssayTranscription] = useState<string | null>(
    null
  );
  const [uncertainAreas, setUncertainAreas] = useState<KawasanTidakPasti[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isGrading, setIsGrading] = useState(false);

  const handleEssayChange = (value: SubmissionContent) => {
    if (essayTranscription !== null) {
      setEssayTranscription(null);
      setUncertainAreas([]);
    }
    setEssay(value);
  };

  const isQuestionFilled = question.text.trim().length > 0;

  const essayTextToGrade =
    essay.mode === "text" ? essay.text.trim() : (essayTranscription ?? "").trim();
  const isEssayFilled = essayTextToGrade.length > 0;

  const showProcessButton =
    essay.mode === "camera" && essay.photoUris.length > 0 && essayTranscription === null;
  const showTranscription = essay.mode === "camera" && essayTranscription !== null;

  const handleProcess = async () => {
    if (essay.photoUris.length === 0) return;

    setIsProcessing(true);
    try {
      const result = await ocrEssay(essay.photoUris);
      setEssayTranscription(result.teks_transkripsi);
      setUncertainAreas(result.kawasan_tidak_pasti);
    } catch (error) {
      console.error(error);
      Alert.alert(
        "Processing failed",
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSubmit = async () => {
    if (!isQuestionFilled || !isEssayFilled) {
      Alert.alert(
        "Missing input",
        showProcessButton
          ? "Process the photos into text before grading."
          : "Add both the question and the essay first."
      );
      return;
    }

    setIsGrading(true);
    try {
      const result = await gradeSubmission(question.text.trim(), essayTextToGrade);

      // Alert is a placeholder until there's a dedicated results screen —
      // ask for one whenever you're ready to build it out.
      const { pemarkahan } = result;
      Alert.alert(
        `${pemarkahan.markah_akhir}/${pemarkahan.markah_penuh} — ${pemarkahan.band_prestasi}`,
        [
          `Isi kandungan: ${pemarkahan.kriteria.isi_kandungan.markah}/10`,
          `Bahasa: ${pemarkahan.kriteria.bahasa.markah}/10`,
          `Gaya penulisan: ${pemarkahan.kriteria.gaya_penulisan.markah}/10`,
          `Format & struktur: ${pemarkahan.kriteria.format_struktur.markah}/10`,
          "",
          `${result.kesalahan_ejaan.length} kesalahan bahasa dikesan.`,
          "",
          "Langkah seterusnya:",
          ...result.langkah_seterusnya.map((s) => `• ${s}`),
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
          allowCamera={false}
        />

        <InputSection
          title="Esei"
          placeholder="Paste or type the essay here."
          value={essay}
          onChange={handleEssayChange}
        />

        {showProcessButton && (
          <TouchableOpacity onPress={handleProcess} activeOpacity={0.9} disabled={isProcessing}>
            <LinearGradient
              colors={[colors.gradA, colors.gradB]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[styles.processButton, { opacity: isProcessing ? 0.7 : 1 }]}
            >
              {isProcessing ? (
                <ActivityIndicator color={colors.onGrad} />
              ) : (
                <Text style={[styles.processButtonText, { color: colors.onGrad }]}>
                  Process photos
                </Text>
              )}
            </LinearGradient>
          </TouchableOpacity>
        )}

        {showTranscription && (
          <View style={styles.transcriptionBox}>
            <Text style={styles.transcriptionLabel}>
              Transcribed text — check it matches your photos:
            </Text>
            <TextInput
              style={styles.transcriptionInput}
              multiline
              textAlignVertical="top"
              value={essayTranscription ?? ""}
              onChangeText={setEssayTranscription}
            />
            {uncertainAreas.length > 0 && (
              <View style={styles.uncertainList}>
                <Text style={styles.uncertainTitle}>Double-check these spots:</Text>
                {uncertainAreas.map((area, index) => (
                  <Text key={index} style={styles.uncertainItem}>
                    • "{area.petikan_anggaran}" — {area.sebab}
                  </Text>
                ))}
              </View>
            )}
          </View>
        )}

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
    processButton: {
      paddingVertical: 14,
      borderRadius: 16,
      alignItems: "center",
      marginBottom: 20,
      shadowOpacity: 1,
      shadowRadius: 10,
      shadowOffset: { width: 0, height: 6 },
      elevation: 3,
    },
    processButtonText: {
      fontSize: 14.5,
      fontWeight: "700",
      letterSpacing: -0.2,
    },
    transcriptionBox: {
      marginBottom: 20,
      backgroundColor: colors.surface,
      borderWidth: 1.5,
      borderColor: colors.border,
      borderRadius: 22,
      padding: 18,
    },
    transcriptionLabel: {
      fontSize: 13,
      fontWeight: "600",
      color: colors.text,
      marginBottom: 10,
    },
    transcriptionInput: {
      minHeight: 140,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 14,
      padding: 12,
      fontSize: 13.5,
      color: colors.text,
    },
    uncertainList: {
      marginTop: 12,
    },
    uncertainTitle: {
      fontSize: 12,
      fontWeight: "600",
      color: colors.danger,
      marginBottom: 4,
    },
    uncertainItem: {
      fontSize: 12,
      color: colors.subtleText,
      marginBottom: 2,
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

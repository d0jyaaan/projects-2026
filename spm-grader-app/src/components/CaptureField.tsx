import React, { useMemo, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import InputSection from "./InputSection";
import { SubmissionContent, emptySubmissionContent, Subject } from "../types";
import { useTheme } from "../context/ThemeContext";
import { ocrEssay, ocrSoalan } from "../../services/gradingApi";
import { withFontFamily } from "../theme/typography";

interface CaptureFieldProps {
  title: string;
  placeholder: string;
  kind: "essay" | "soalan";
  /** Called with the current gradeable text: live as the user types in
   * Write mode, or the transcription once Scan mode has been processed. */
  onTextResolved: (text: string) => void;
  language: Subject;
}

const CAPTURE_COPY = {
  bm: {
    processEssay: "Proses gambar",
    processSoalan: "Ekstrak soalan",
    transcriptionLabelEssay: "Teks transkripsi — semak ia sepadan dengan gambar anda:",
    transcriptionLabelSoalan: "Soalan diekstrak — semak ia sepadan dengan gambar anda:",
    failedTitle: "Pemprosesan gagal",
    failedFallback: "Sesuatu tidak kena. Sila cuba lagi.",
  },
  english: {
    processEssay: "Process photos",
    processSoalan: "Extract question",
    transcriptionLabelEssay: "Transcribed text — check it matches your photos:",
    transcriptionLabelSoalan: "Extracted question — check it matches your photo:",
    failedTitle: "Processing failed",
    failedFallback: "Something went wrong. Please try again.",
  },
} as const;

export default function CaptureField({
  title,
  placeholder,
  kind,
  onTextResolved,
  language,
}: CaptureFieldProps) {
  const { colors } = useTheme();
  const copy = CAPTURE_COPY[language];
  const [value, setValue] = useState<SubmissionContent>(emptySubmissionContent());

  // Holds the transcribed (and optionally user-edited) text once photos
  // have been processed. Reset on any capture change, so a stale
  // transcription can never be graded against photos that no longer
  // match it.
  const [transcription, setTranscription] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const handleChange = (next: SubmissionContent) => {
    setValue(next);
    setTranscription(null);
    onTextResolved(next.mode === "text" ? next.text.trim() : "");
  };

  const handleProcess = async () => {
    if (value.photoUris.length === 0) return;

    setIsProcessing(true);
    try {
      const text =
        kind === "essay"
          ? (await ocrEssay(value.photoUris)).teks_transkripsi
          : (await ocrSoalan(value.photoUris)).teks_soalan;
      setTranscription(text);
      onTextResolved(text.trim());
    } catch (error) {
      console.error(error);
      Alert.alert(
        copy.failedTitle,
        error instanceof Error ? error.message : copy.failedFallback
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const handleTranscriptionEdit = (text: string) => {
    setTranscription(text);
    onTextResolved(text.trim());
  };

  const showProcessButton =
    value.mode === "camera" && value.photoUris.length > 0 && transcription === null;
  const showTranscription = value.mode === "camera" && transcription !== null;

  const styles = useMemo(() => createStyles(colors), [colors]);

  return (
    <>
      <InputSection
        title={title}
        placeholder={placeholder}
        value={value}
        onChange={handleChange}
        language={language}
      />

      {showProcessButton && (
        <TouchableOpacity
          onPress={handleProcess}
          activeOpacity={0.9}
          disabled={isProcessing}
          accessibilityRole="button"
          accessibilityLabel={kind === "essay" ? copy.processEssay : copy.processSoalan}
          accessibilityState={{ disabled: isProcessing, busy: isProcessing }}
        >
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
                {kind === "essay" ? copy.processEssay : copy.processSoalan}
              </Text>
            )}
          </LinearGradient>
        </TouchableOpacity>
      )}

      {showTranscription && (
        <View style={styles.transcriptionBox}>
          <Text style={styles.transcriptionLabel}>
            {kind === "essay" ? copy.transcriptionLabelEssay : copy.transcriptionLabelSoalan}
          </Text>
          <TextInput
            style={styles.transcriptionInput}
            multiline
            textAlignVertical="top"
            value={transcription ?? ""}
            onChangeText={handleTranscriptionEdit}
          />
        </View>
      )}
    </>
  );
}

const createStyles = (colors: ReturnType<typeof useTheme>["colors"]) =>
  StyleSheet.create(withFontFamily({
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
      textAlign: "justify",
    },
  }));

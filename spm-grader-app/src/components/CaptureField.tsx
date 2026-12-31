import React, { useMemo, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import InputSection from "./InputSection";
import { SubmissionContent, emptySubmissionContent, Subject } from "../types";
import { useTheme } from "../context/ThemeContext";
import { useAppAlert } from "../context/AppAlertContext";
import { ocrEssay, ocrSoalan } from "../../services/gradingApi";
import { withFontFamily, fontFamily } from "../theme/typography";

interface CaptureFieldProps {
  title: string;
  placeholder: string;
  kind: "essay" | "soalan";
  /** Called with the current gradeable text: live as the user types in
   * Write mode, or the transcription once Scan mode has been processed. */
  onTextResolved: (text: string) => void;
  language: Subject;
  /** Whether anything has been typed or photographed. */
  onDirtyChange?: (dirty: boolean) => void;
}

const CAPTURE_COPY = {
  bm: {
    processEssay: "Proses gambar",
    processSoalan: "Ekstrak soalan",
    transcriptionLabelEssay: "Teks transkripsi. Semak ia sepadan dengan gambar anda:",
    transcriptionLabelSoalan: "Soalan diekstrak. Semak ia sepadan dengan gambar anda:",
    failedTitle: "Gambar tidak dapat dibaca",
    failedFallback: "Semak sambungan internet anda, atau ambil gambar yang lebih jelas.",
  },
  english: {
    processEssay: "Process photos",
    processSoalan: "Extract question",
    transcriptionLabelEssay: "Transcribed text. Check it matches your photos:",
    transcriptionLabelSoalan: "Extracted question. Check it matches your photo:",
    failedTitle: "Couldn't read your photos",
    failedFallback: "Check your internet connection, or take a clearer photo.",
  },
} as const;

export default function CaptureField({
  title,
  placeholder,
  kind,
  onTextResolved,
  language,
  onDirtyChange,
}: CaptureFieldProps) {
  const { colors } = useTheme();
  const { showAlert } = useAppAlert();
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
    onDirtyChange?.(!!next.text.trim() || next.photoUris.length > 0);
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
      showAlert(
        copy.failedTitle,
        error instanceof Error ? error.message : copy.failedFallback,
        undefined,
        "error"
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
          <View
            style={[
              styles.processButton,
              { backgroundColor: colors.heroRing, opacity: isProcessing ? 0.7 : 1 },
            ]}
          >
            {isProcessing ? (
              <ActivityIndicator color={colors.surface} />
            ) : (
              <Text style={[styles.processButtonText, { color: colors.surface }]}>
                {kind === "essay" ? copy.processEssay : copy.processSoalan}
              </Text>
            )}
          </View>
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
    },
    processButtonText: {
      fontSize: 13,
      fontWeight: "600",
      letterSpacing: 0.6,
      textTransform: "uppercase",
      fontFamily: fontFamily.quicksand.semibold,
    },
    transcriptionBox: {
      marginBottom: 20,
      backgroundColor: colors.panel,
      borderWidth: 1.5,
      borderColor: colors.border,
      borderStyle: "dashed",
      borderRadius: 16,
      padding: 16,
    },
    transcriptionLabel: {
      fontSize: 12,
      fontWeight: "600",
      color: colors.text,
      marginBottom: 10,
    },
    transcriptionInput: {
      minHeight: 140,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 12,
      padding: 12,
      fontSize: 13.5,
      color: colors.text,
      textAlign: "justify",
      backgroundColor: colors.surface,
    },
  }));

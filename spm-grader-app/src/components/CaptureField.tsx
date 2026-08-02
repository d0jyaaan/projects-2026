import React, { useState } from "react";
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
import { SubmissionContent, emptySubmissionContent } from "../types";
import { useTheme } from "../context/ThemeContext";
import { ocrEssay, ocrSoalan, KawasanTidakPasti } from "../../services/gradingApi";

interface CaptureFieldProps {
  title: string;
  placeholder: string;
  kind: "essay" | "soalan";
  /** Called with the current gradeable text: live as the user types in
   * Write mode, or the transcription once Scan mode has been processed. */
  onTextResolved: (text: string) => void;
}

export default function CaptureField({
  title,
  placeholder,
  kind,
  onTextResolved,
}: CaptureFieldProps) {
  const { colors } = useTheme();
  const [value, setValue] = useState<SubmissionContent>(emptySubmissionContent());

  // Holds the transcribed (and optionally user-edited) text once photos
  // have been processed. Reset on any capture change, so a stale
  // transcription can never be graded against photos that no longer
  // match it.
  const [transcription, setTranscription] = useState<string | null>(null);
  const [uncertainAreas, setUncertainAreas] = useState<KawasanTidakPasti[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);

  const handleChange = (next: SubmissionContent) => {
    setValue(next);
    setTranscription(null);
    setUncertainAreas([]);
    onTextResolved(next.mode === "text" ? next.text.trim() : "");
  };

  const handleProcess = async () => {
    if (value.photoUris.length === 0) return;

    setIsProcessing(true);
    try {
      let text: string;
      let areas: KawasanTidakPasti[];
      if (kind === "essay") {
        const result = await ocrEssay(value.photoUris);
        text = result.teks_transkripsi;
        areas = result.kawasan_tidak_pasti;
      } else {
        const result = await ocrSoalan(value.photoUris);
        text = result.teks_soalan;
        areas = result.kawasan_tidak_pasti;
      }
      setTranscription(text);
      setUncertainAreas(areas);
      onTextResolved(text.trim());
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

  const handleTranscriptionEdit = (text: string) => {
    setTranscription(text);
    onTextResolved(text.trim());
  };

  const showProcessButton =
    value.mode === "camera" && value.photoUris.length > 0 && transcription === null;
  const showTranscription = value.mode === "camera" && transcription !== null;

  const styles = createStyles(colors);

  return (
    <>
      <InputSection
        title={title}
        placeholder={placeholder}
        value={value}
        onChange={handleChange}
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
                {kind === "essay" ? "Process photos" : "Extract question"}
              </Text>
            )}
          </LinearGradient>
        </TouchableOpacity>
      )}

      {showTranscription && (
        <View style={styles.transcriptionBox}>
          <Text style={styles.transcriptionLabel}>
            {kind === "essay"
              ? "Transcribed text — check it matches your photos:"
              : "Extracted question — check it matches your photo:"}
          </Text>
          <TextInput
            style={styles.transcriptionInput}
            multiline
            textAlignVertical="top"
            value={transcription ?? ""}
            onChangeText={handleTranscriptionEdit}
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
    </>
  );
}

const createStyles = (colors: ReturnType<typeof useTheme>["colors"]) =>
  StyleSheet.create({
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
  });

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
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import CaptureField from "../components/CaptureField";
import { useTheme } from "../context/ThemeContext";
import { gradeSubmission } from "../../services/gradingApi";
import { addHistoryItem } from "../../services/historyStorage";
import { RootStackParamList } from "../navigation/types";
import { withFontFamily } from "../theme/typography";

export default function GradeEssayScreen() {
  const { colors, isDark } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [questionText, setQuestionText] = useState("");
  const [essayText, setEssayText] = useState("");
  const [isGrading, setIsGrading] = useState(false);
  // Bumped after each successful grade to remount CaptureField, clearing
  // both fields for the next submission.
  const [formKey, setFormKey] = useState(0);

  const isQuestionFilled = questionText.trim().length > 0;
  const isEssayFilled = essayText.trim().length > 0;

  const handleSubmit = async () => {
    if (!isQuestionFilled || !isEssayFilled) {
      Alert.alert(
        "Missing input",
        "Add (and process, if scanned) both the question and the essay first."
      );
      return;
    }

    setIsGrading(true);
    try {
      const result = await gradeSubmission(questionText.trim(), essayText.trim());
      const item = await addHistoryItem({
        questionText: questionText.trim(),
        essayText: essayText.trim(),
        result,
      });

      setQuestionText("");
      setEssayText("");
      setFormKey((k) => k + 1);

      // Replace rather than push -- backing out of Results should return
      // to Home, not to this now-empty form.
      navigation.replace("Results", { item });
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
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton} hitSlop={10}>
            <Feather name="chevron-left" size={22} color={colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Nilai Esei</Text>
          <View style={styles.headerSpacer} />
        </View>

        <Text style={styles.eyebrow}>Bahasa Melayu · Karangan</Text>
        <Text style={styles.title}>New submission</Text>
        <Text style={styles.subtitle}>Write it. Scan it. Grade it.</Text>

        <CaptureField
          key={`question-${formKey}`}
          title="Soalan"
          placeholder="What's the question?"
          kind="soalan"
          onTextResolved={setQuestionText}
        />

        <CaptureField
          key={`essay-${formKey}`}
          title="Esei"
          placeholder="Paste or type the essay here."
          kind="essay"
          onTextResolved={setEssayText}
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
  StyleSheet.create(withFontFamily({
    safeArea: {
      flex: 1,
      backgroundColor: colors.background,
    },
    scrollContent: {
      padding: 20,
      paddingBottom: 120,
    },
    headerRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 18,
    },
    backButton: {
      padding: 4,
    },
    headerSpacer: {
      width: 22,
    },
    headerTitle: {
      fontSize: 16,
      fontWeight: "700",
      color: colors.text,
    },
    eyebrow: {
      fontSize: 12,
      fontWeight: "600",
      letterSpacing: 0.6,
      textTransform: "uppercase",
      color: colors.accentText,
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
  }));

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

export default function GradeEssayScreen() {
  const { colors, isDark } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [subject, setSubject] = useState<Subject>("bm");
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

      navigation.navigate("Results", { item });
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
        <Text style={styles.title}>New submission</Text>
        <Text style={styles.subtitle}>Write it. Scan it. Grade it.</Text>

        <SubjectSectionPicker
          subject={subject}
          onSubjectChange={handleSubjectChange}
          section={section}
          onSectionChange={setSection}
        />

        <View style={styles.divider} />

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
                  Grade this essay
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

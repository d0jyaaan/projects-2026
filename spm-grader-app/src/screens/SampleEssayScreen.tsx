import React, { useMemo } from "react";
import { SafeAreaView, ScrollView, StyleSheet, Text, View, TouchableOpacity } from "react-native";
import { StatusBar } from "expo-status-bar";
import { Feather } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { useTheme, ThemeColors } from "../context/ThemeContext";
import { withFontFamily, fontFamily } from "../theme/typography";

// A single model answer for Part 3 (Extended Writing, Section C) --
// the "story" genre, the most classically essay-like of the paper's 3
// question types. Written to score at the top of the rubric in
// Essay_Scoring_Output_Format_English_Part3.md: both required points
// covered in full, a consistent narrative voice, deliberate paragraphing
// with cohesive devices, and varied vocabulary/sentence structure.
const QUESTION = {
  genre: "Story",
  prompt: "Write a story for your school's English magazine.",
  requiredPoints: ["An argument between two close friends", "How the friendship was repaired"],
  wordRange: "200–250 words",
};

const ESSAY_TITLE = "The Silence Between Us";

const ESSAY_PARAGRAPHS = [
  `The classroom fell silent the moment Mei Ling snapped at her best friend, Aisyah, in front of everyone. "You never think before you speak!" she shouted, still stinging from a joke Aisyah had made about her failed science project. Aisyah's face turned red with embarrassment, and without another word, she gathered her books and walked away.`,
  `For the next two weeks, the two girls who used to share every secret barely exchanged a glance. Mei Ling told herself she was right to be angry, yet every time she saw Aisyah eating lunch alone, a heavy feeling settled in her chest. She missed their inside jokes and the way Aisyah always knew exactly what to say whenever she felt overwhelmed.`,
  `One rainy afternoon, Mei Ling found a folded note tucked inside her locker. It was from Aisyah, apologising sincerely and admitting that her joke had been thoughtless. Overwhelmed with relief, Mei Ling rushed to find her, and the two friends finally spoke honestly about how much the silence had hurt them both.`,
  `By the end of that conversation, they had not only made up but had also promised to talk things through instead of storming off whenever they disagreed. Their friendship, tested by a single careless remark, grew stronger because they had finally learned the value of listening before reacting.`,
];

interface CriterionNote {
  label: string;
  colorKey: "pink" | "sky" | "butter" | "mint";
  note: string;
}

const CRITERIA_NOTES: CriterionNote[] = [
  {
    label: "Content",
    colorKey: "pink",
    note: "Both required points -- the argument and how it was repaired -- are covered in full, specific detail.",
  },
  {
    label: "Communicative Achievement",
    colorKey: "sky",
    note: "A consistent narrative voice with dialogue and description holds the reader's attention, like a real magazine story.",
  },
  {
    label: "Organisation",
    colorKey: "butter",
    note: "Each paragraph covers one clear stage of the story, linked with devices like \"For the next two weeks\" and \"By the end of that conversation.\"",
  },
  {
    label: "Language",
    colorKey: "mint",
    note: "Varied vocabulary (\"overwhelmed,\" \"sincerely,\" \"thoughtless\") and a mix of simple and complex sentences are used with control.",
  },
];

function colorFamily(key: CriterionNote["colorKey"], colors: ThemeColors) {
  switch (key) {
    case "pink":
      return { bg: colors.pinkBg, deep: colors.pinkDeep };
    case "sky":
      return { bg: colors.skyBg, deep: colors.skyDeep };
    case "butter":
      return { bg: colors.butterBg, deep: colors.butterDeep };
    case "mint":
      return { bg: colors.mintBg, deep: colors.mintDeep };
  }
}

/** A single top-band model answer (English Paper 2, Part 3 -- Section C,
 * story genre), for a student to read before attempting their own essay.
 * Reachable from GradeEssayScreen via a "View sample essay" link. */
export default function SampleEssayScreen() {
  const { colors, isDark } = useTheme();
  const navigation = useNavigation();
  const styles = useMemo(() => createStyles(colors), [colors]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style={isDark ? "light" : "dark"} />
      <View style={styles.headerRow}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backButton}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Feather name="chevron-left" size={22} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Sample Essay</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.tagRow}>
          <View style={[styles.tag, { backgroundColor: colors.lavBg }]}>
            <Text style={[styles.tagText, { color: colors.lavDeep }]}>PAPER 2 · PART 3</Text>
          </View>
          <View style={[styles.tag, { backgroundColor: colors.skyBg }]}>
            <Text style={[styles.tagText, { color: colors.skyDeep }]}>SECTION C</Text>
          </View>
          <View style={[styles.tag, { backgroundColor: colors.butterBg }]}>
            <Text style={[styles.tagText, { color: colors.butterDeep }]}>{QUESTION.genre.toUpperCase()}</Text>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardLabel}>Question</Text>
          <Text style={styles.prompt}>{QUESTION.prompt}</Text>
          <Text style={styles.mustInclude}>Your story must include:</Text>
          {QUESTION.requiredPoints.map((point, i) => (
            <View key={i} style={styles.pointRow}>
              <View style={[styles.pointDot, { backgroundColor: colors.heroRing }]} />
              <Text style={styles.pointText}>{point}</Text>
            </View>
          ))}
          <Text style={styles.wordRange}>{QUESTION.wordRange}</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardLabel}>Model Answer</Text>
          <Text style={styles.essayTitle}>{ESSAY_TITLE}</Text>
          {ESSAY_PARAGRAPHS.map((paragraph, i) => (
            <Text key={i} style={styles.essayParagraph}>
              {paragraph}
            </Text>
          ))}
        </View>

        <View style={styles.card}>
          <Text style={styles.cardLabel}>Why this scores well</Text>
          {CRITERIA_NOTES.map((c) => {
            const tint = colorFamily(c.colorKey, colors);
            return (
              <View key={c.label} style={[styles.noteCard, { backgroundColor: tint.bg }]}>
                <Text style={[styles.noteLabel, { color: tint.deep }]}>{c.label}</Text>
                <Text style={[styles.noteText, { color: tint.deep }]}>{c.note}</Text>
              </View>
            );
          })}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create(withFontFamily({
    safeArea: {
      flex: 1,
      backgroundColor: colors.background,
    },
    headerRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingHorizontal: 20,
      paddingTop: 20,
    },
    backButton: {
      padding: 4,
    },
    headerSpacer: {
      width: 22,
    },
    headerTitle: {
      fontSize: 14,
      letterSpacing: 0.4,
      color: colors.text,
      fontFamily: fontFamily.quicksand.bold,
    },
    scrollContent: {
      padding: 20,
      paddingBottom: 60,
      gap: 14,
    },
    tagRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 8,
    },
    tag: {
      borderRadius: 999,
      paddingHorizontal: 10,
      paddingVertical: 5,
    },
    tagText: {
      fontSize: 10,
      fontFamily: fontFamily.quicksand.bold,
      letterSpacing: 0.4,
    },
    card: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 24,
      padding: 16,
    },
    cardLabel: {
      fontSize: 11,
      fontWeight: "700",
      letterSpacing: 0.6,
      textTransform: "uppercase",
      color: colors.subtleText,
      marginBottom: 8,
      fontFamily: fontFamily.quicksand.semibold,
    },
    prompt: {
      fontSize: 14.5,
      fontFamily: fontFamily.quicksand.bold,
      color: colors.text,
      lineHeight: 21,
    },
    mustInclude: {
      fontSize: 12,
      fontWeight: "700",
      color: colors.subtleText,
      marginTop: 12,
      marginBottom: 6,
    },
    pointRow: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 8,
      marginBottom: 6,
    },
    pointDot: {
      width: 6,
      height: 6,
      borderRadius: 3,
      marginTop: 6,
      flexShrink: 0,
    },
    pointText: {
      flex: 1,
      fontSize: 13,
      color: colors.text,
      lineHeight: 19,
    },
    wordRange: {
      fontSize: 11.5,
      color: colors.faintText,
      marginTop: 8,
      fontWeight: "700",
    },
    essayTitle: {
      fontSize: 16,
      fontFamily: fontFamily.quicksand.bold,
      color: colors.text,
      marginBottom: 10,
    },
    essayParagraph: {
      fontSize: 13.5,
      color: colors.text,
      lineHeight: 21,
      textAlign: "justify",
      marginBottom: 12,
    },
    noteCard: {
      borderRadius: 16,
      padding: 12,
      marginBottom: 8,
    },
    noteLabel: {
      fontSize: 11.5,
      fontFamily: fontFamily.quicksand.bold,
      marginBottom: 4,
    },
    noteText: {
      fontSize: 12.5,
      lineHeight: 18,
    },
  }));

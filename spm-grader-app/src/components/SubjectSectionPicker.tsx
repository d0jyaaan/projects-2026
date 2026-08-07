import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { useTheme, ThemeColors } from "../context/ThemeContext";
import { withFontFamily } from "../theme/typography";
import PressScale from "./PressScale";
import { Subject } from "../types";

export type { Subject };

interface SectionOption {
  value: string;
  label: string;
  desc: string;
  draft?: boolean;
}

const SECTIONS: Record<Subject, SectionOption[]> = {
  bm: [
    { value: "A", label: "Bahagian A", desc: "Soalan wajib — respons grafik/rangsangan" },
    { value: "B", label: "Bahagian B", desc: "Pilih satu daripada 4 soalan karangan" },
  ],
  english: [
    { value: "A", label: "Section A", desc: "Directed / guided writing", draft: true },
    { value: "B", label: "Section B", desc: "Continuous writing (essay)", draft: true },
    { value: "C", label: "Section C", desc: "Summary / comprehension writing", draft: true },
  ],
};

export function sectionsFor(subject: Subject): SectionOption[] {
  return SECTIONS[subject];
}

interface SubjectSectionPickerProps {
  subject: Subject;
  onSubjectChange: (subject: Subject) => void;
  section: string;
  onSectionChange: (section: string) => void;
}

/** Subject (BM/English) + bahagian/section picker for GradeEssayScreen --
 * bahagian used to be left for the AI to infer from the question; asking
 * the user upfront removes that guesswork and, for English, that field's
 * options are still placeholders pending the real rubric. */
export default function SubjectSectionPicker({
  subject,
  onSubjectChange,
  section,
  onSectionChange,
}: SubjectSectionPickerProps) {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const sections = SECTIONS[subject];

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Subjek</Text>
      <View style={styles.subjectRow}>
        <View style={styles.subjectSlot}>
          <PressScale
            style={[
              styles.subjectCard,
              { borderColor: subject === "bm" ? colors.gradB : colors.border },
              subject === "bm" && { backgroundColor: `${colors.gradA}14` },
            ]}
            onPress={() => onSubjectChange("bm")}
          >
            <Text style={styles.subjectFlag}>🇲🇾</Text>
            <Text style={styles.subjectName}>Bahasa Melayu</Text>
            <Text style={styles.subjectSub}>Karangan 1103/1</Text>
          </PressScale>
        </View>
        <View style={styles.subjectSlot}>
          <PressScale
            style={[
              styles.subjectCard,
              { borderColor: subject === "english" ? colors.gradB : colors.border },
              subject === "english" && { backgroundColor: `${colors.gradA}14` },
            ]}
            onPress={() => onSubjectChange("english")}
          >
            <Text style={styles.subjectFlag}>🇬🇧</Text>
            <Text style={styles.subjectName}>English</Text>
            <Text style={styles.subjectSub}>Essay writing</Text>
          </PressScale>
        </View>
      </View>

      <Text style={[styles.label, { marginTop: 16 }]}>Bahagian</Text>
      {sections.map((opt) => {
        const active = section === opt.value;
        return (
          <PressScale
            key={opt.value}
            style={[
              styles.sectionCard,
              { borderColor: active ? colors.gradB : colors.border },
              active && { backgroundColor: `${colors.gradA}14` },
            ]}
            onPress={() => onSectionChange(opt.value)}
          >
            <View style={[styles.radio, { borderColor: active ? colors.gradB : colors.border }]}>
              {active && <View style={[styles.radioDot, { backgroundColor: colors.gradB }]} />}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.sectionName}>{opt.label}</Text>
              <Text style={styles.sectionDesc}>{opt.desc}</Text>
            </View>
            {opt.draft && (
              <View style={[styles.draftTag, { backgroundColor: colors.goldTint }]}>
                <Text style={[styles.draftTagText, { color: colors.gold }]}>Draf</Text>
              </View>
            )}
          </PressScale>
        );
      })}
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create(withFontFamily({
    container: {
      marginBottom: 4,
    },
    label: {
      fontSize: 13,
      fontWeight: "700",
      color: colors.text,
      marginBottom: 8,
    },
    subjectRow: {
      flexDirection: "row",
      gap: 8,
      marginBottom: 4,
    },
    subjectSlot: {
      flex: 1,
    },
    subjectCard: {
      width: "100%",
      borderWidth: 1.5,
      borderRadius: 16,
      padding: 14,
    },
    subjectFlag: {
      fontSize: 20,
      marginBottom: 6,
    },
    subjectName: {
      fontSize: 14,
      fontWeight: "700",
      color: colors.text,
    },
    subjectSub: {
      fontSize: 11.5,
      color: colors.subtleText,
      marginTop: 2,
    },
    sectionCard: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      borderWidth: 1.5,
      borderRadius: 14,
      paddingVertical: 12,
      paddingHorizontal: 14,
      marginBottom: 8,
    },
    radio: {
      width: 18,
      height: 18,
      borderRadius: 9,
      borderWidth: 2,
      alignItems: "center",
      justifyContent: "center",
    },
    radioDot: {
      width: 9,
      height: 9,
      borderRadius: 4.5,
    },
    sectionName: {
      fontSize: 13.5,
      fontWeight: "700",
      color: colors.text,
    },
    sectionDesc: {
      fontSize: 11.5,
      color: colors.subtleText,
      marginTop: 1,
    },
    draftTag: {
      borderRadius: 4,
      paddingHorizontal: 6,
      paddingVertical: 2,
    },
    draftTagText: {
      fontSize: 9.5,
      fontWeight: "800",
      textTransform: "uppercase",
      letterSpacing: 0.3,
    },
  }));

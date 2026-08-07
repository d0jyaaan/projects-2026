import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { useTheme, ThemeColors } from "../context/ThemeContext";
import { withFontFamily } from "../theme/typography";
import PressScale from "./PressScale";
import { Subject } from "../types";

export type { Subject };

// English first (default/primary), BM second -- matches the app-wide
// English-first ordering used elsewhere in this picker and on Home.
const SUBJECT_ORDER: Subject[] = ["english", "bm"];

interface SubjectCardCopy {
  header: string;
  paperCode: string;
  fullName: string;
  paperType: string;
  flag: string;
}

const SUBJECT_CARDS: Record<Subject, SubjectCardCopy> = {
  bm: { header: "BM", paperCode: "1103/1", fullName: "Bahasa Melayu", paperType: "Karangan", flag: "🇲🇾" },
  english: { header: "English", paperCode: "1119/2", fullName: "English", paperType: "Essay Writing", flag: "🇬🇧" },
};

const PICKER_LABELS: Record<Subject, { subject: string; bahagian: string }> = {
  bm: { subject: "Subjek", bahagian: "Bahagian" },
  english: { subject: "Subject", bahagian: "Section" },
};

interface SectionOption {
  value: string;
  label: string;
  desc: string;
  draft?: boolean;
}

const SECTIONS: Record<Subject, SectionOption[]> = {
  bm: [
    { value: "A", label: "Bahagian A", desc: "Respons Terhad" },
    { value: "B", label: "Bahagian B", desc: "Respons Terbuka" },
  ],
  english: [
    { value: "A", label: "Section A", desc: "Short Communicative Message", draft: true },
    { value: "B", label: "Section B", desc: "Guided Writing", draft: true },
    { value: "C", label: "Section C", desc: "Extended Writing", draft: true },
  ],
};

export function sectionsFor(subject: Subject): SectionOption[] {
  return SECTIONS[subject];
}

/** Collapsed-pill summary for a given subject+section, e.g. for the
 * GradeEssayScreen header once the picker is collapsed. */
export function summaryFor(subject: Subject, sectionValue: string) {
  const card = SUBJECT_CARDS[subject];
  const opt = SECTIONS[subject].find((o) => o.value === sectionValue) ?? SECTIONS[subject][0];
  return {
    flag: card.flag,
    title: `${card.fullName} · ${opt.label}`,
    sub: opt.desc,
  };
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
 * options are still placeholders pending the real rubric. The picker's
 * own labels (Subjek/Bahagian vs Subject/Section) follow whichever
 * subject is currently selected too. */
export default function SubjectSectionPicker({
  subject,
  onSubjectChange,
  section,
  onSectionChange,
}: SubjectSectionPickerProps) {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const sections = SECTIONS[subject];
  const labels = PICKER_LABELS[subject];

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{labels.subject}</Text>
      <View style={styles.subjectRow}>
        {SUBJECT_ORDER.map((s) => {
          const card = SUBJECT_CARDS[s];
          const active = subject === s;
          return (
            <View key={s} style={styles.subjectSlot}>
              <PressScale
                style={[
                  styles.subjectCard,
                  { borderColor: active ? colors.gradB : colors.border },
                  active && { backgroundColor: `${colors.gradA}14` },
                ]}
                onPress={() => onSubjectChange(s)}
              >
                <View style={styles.subjectHeaderRow}>
                  <Text style={styles.subjectFlag}>{card.flag}</Text>
                  <Text style={styles.subjectHeader}>{card.header}</Text>
                </View>
                <Text style={styles.subjectPaperCode}>{card.paperCode}</Text>
                <Text style={styles.subjectName}>{card.fullName}</Text>
                <Text style={styles.subjectSub}>{card.paperType}</Text>
              </PressScale>
            </View>
          );
        })}
      </View>

      <Text style={[styles.label, { marginTop: 16 }]}>{labels.bahagian}</Text>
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
              <Text style={styles.sectionName}>
                {opt.label}
                {opt.desc ? ` : ${opt.desc}` : ""}
              </Text>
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
    subjectHeaderRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      marginBottom: 6,
    },
    subjectFlag: {
      fontSize: 16,
    },
    subjectHeader: {
      fontSize: 13,
      fontWeight: "800",
      color: colors.text,
    },
    subjectPaperCode: {
      fontSize: 11,
      fontWeight: "600",
      color: colors.subtleText,
      marginBottom: 4,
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

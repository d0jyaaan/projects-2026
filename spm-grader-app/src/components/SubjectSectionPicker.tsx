import React, { useMemo } from "react";
import { View, Text, StyleSheet } from "react-native";
import { Feather, Ionicons } from "@expo/vector-icons";
import { useTheme, ThemeColors } from "../context/ThemeContext";
import { withFontFamily, fontFamily } from "../theme/typography";
import PressScale from "./PressScale";
import { Subject } from "../types";

export type { Subject };

// English first (default/primary), BM second -- matches the app-wide
// English-first ordering used elsewhere in this picker and on Home.
const SUBJECT_ORDER: Subject[] = ["english", "bm"];

interface SubjectCardCopy {
  code: string;
  paperCode: string;
  fullName: string;
  paperType: string;
}

const SUBJECT_CARDS: Record<Subject, SubjectCardCopy> = {
  bm: { code: "BM", paperCode: "1103/1", fullName: "Bahasa Melayu", paperType: "Karangan" },
  english: { code: "EN", paperCode: "1119/2", fullName: "English", paperType: "Essay Writing" },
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
    code: card.code,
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
  const styles = useMemo(() => createStyles(colors), [colors]);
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
                  { borderColor: active ? colors.mintRing : colors.border },
                  active && { borderWidth: 2, backgroundColor: colors.mintBg },
                ]}
                onPress={() => onSubjectChange(s)}
                accessibilityRole="radio"
                accessibilityLabel={`${card.fullName}, ${card.paperCode}, ${card.paperType}`}
                accessibilityState={{ selected: active }}
              >
                {active && (
                  <View style={[styles.subjectCheck, { backgroundColor: colors.mintRing }]}>
                    <Feather name="check" size={11} color={colors.surface} />
                  </View>
                )}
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
              { borderColor: active ? colors.heroRing : colors.border },
              active && { borderWidth: 2, backgroundColor: colors.panel },
            ]}
            onPress={() => onSectionChange(opt.value)}
            accessibilityRole="radio"
            accessibilityLabel={opt.desc ? `${opt.label}: ${opt.desc}` : opt.label}
            accessibilityState={{ selected: active }}
          >
            <View style={[styles.radio, { borderColor: active ? colors.heroRing : colors.border }]}>
              {active && <View style={[styles.radioDot, { backgroundColor: colors.heroRing }]} />}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.sectionName}>
                {opt.label}
                {opt.desc ? ` : ${opt.desc}` : ""}
              </Text>
            </View>
            {opt.draft && (
              <View style={[styles.draftTag, { backgroundColor: colors.butterBg }]}>
                <Text style={[styles.draftTagText, { color: colors.butterRing }]}>Draf</Text>
              </View>
            )}
            <Ionicons name="document-text-outline" size={16} color={active ? colors.heroRing : colors.subtleText} />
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
      fontSize: 11,
      fontWeight: "600",
      letterSpacing: 0.6,
      textTransform: "uppercase",
      color: colors.subtleText,
      marginBottom: 8,
      fontFamily: fontFamily.quicksand.semibold,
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
      padding: 12,
      backgroundColor: colors.surface,
      position: "relative",
    },
    subjectCheck: {
      position: "absolute",
      top: 10,
      right: 10,
      width: 18,
      height: 18,
      borderRadius: 9,
      alignItems: "center",
      justifyContent: "center",
    },
    subjectPaperCode: {
      fontSize: 10.5,
      color: colors.subtleText,
      marginTop: 2,
      marginBottom: 4,
      letterSpacing: 0.3,
    },
    subjectName: {
      fontSize: 13.5,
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

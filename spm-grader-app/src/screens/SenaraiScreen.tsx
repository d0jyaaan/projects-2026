import React, { useCallback, useMemo, useState } from "react";
import {
  SafeAreaView,
  StyleSheet,
  Text,
  View,
  FlatList,
  TouchableOpacity,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { Feather } from "@expo/vector-icons";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useLanguage } from "../context/LanguageContext";
import { useTheme, ThemeColors } from "../context/ThemeContext";
import { useAppAlert } from "../context/AppAlertContext";
import { RootStackParamList } from "../navigation/types";
import { HistoryItem, loadHistory, deleteHistoryItem } from "../../services/historyStorage";
import { withFontFamily, fontFamily } from "../theme/typography";
import { essayTitle } from "../utils/text";
import { itemSubject, summarize } from "../utils/historyStats";
import { sectionsFor } from "../components/SubjectSectionPicker";
import { Subject } from "../types";

const SUBJECT_TAG: Record<Subject, string> = { bm: "BM", english: "English" };

function sectionLabelFor(subject: Subject, sectionCode: string): string {
  return sectionsFor(subject).find((o) => o.value === sectionCode)?.label ?? sectionCode;
}

/** Score badge tint by cross-subject tier: mint for a strong pass (tier 2),
 * sky for a mid pass (tier 1), danger for the bottom band (tier 0) --
 * matching the mockup's `.hist-badge` variants. */
function bandBadgeColors(tier: number, colors: ThemeColors): { bg: string; fg: string } {
  if (tier === 2) return { bg: colors.mintBg, fg: colors.mintDeep };
  if (tier === 0) return { bg: colors.dangerBg, fg: colors.dangerDeep };
  return { bg: colors.skyBg, fg: colors.skyDeep };
}

/** Subject tag chip tint, matching the mockup's `.hist-tag`: sky for BM,
 * pink for English. */
function subjectTagColors(subject: Subject, colors: ThemeColors): { bg: string; fg: string } {
  return subject === "english"
    ? { bg: colors.pinkBg, fg: colors.pinkDeep }
    : { bg: colors.skyBg, fg: colors.skyDeep };
}

/** Plain flat list of every graded essay, pushed from Home's "Lihat semua
 * esei" link -- the chart/pie/calendar breakdown lives on Home instead. */
export default function SenaraiScreen() {
  const { lang } = useLanguage();
  const { colors, isDark } = useTheme();
  const { showAlert } = useAppAlert();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [items, setItems] = useState<HistoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const refresh = useCallback(() => {
    setIsLoading(true);
    loadHistory()
      .then(setItems)
      .finally(() => setIsLoading(false));
  }, []);

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh])
  );

  const handleDelete = (id: string) => {
    showAlert("Delete this essay?", "This can't be undone.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          await deleteHistoryItem(id);
          refresh();
        },
      },
    ]);
  };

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
        <Text style={styles.headerTitle}>{lang === "ms" ? "Senarai Esei" : "All essays"}</Text>
        <View style={styles.headerSpacer} />
      </View>

      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          !isLoading ? (
            <View style={styles.emptyState}>
              <View style={styles.emptyIcon}>
                <Feather name="clock" size={26} color={colors.subtleText} />
              </View>
              <Text style={styles.emptyTitle}>No marked essays yet</Text>
              <Text style={styles.emptySubtext}>
                Essays you've had marked are kept here.
              </Text>
            </View>
          ) : null
        }
        renderItem={({ item }) => {
          const subj = itemSubject(item);
          const summary = summarize(item);
          const percent = Math.round(summary.percent);
          const badge = bandBadgeColors(summary.tier, colors);
          const tag = subjectTagColors(subj, colors);
          return (
          <View style={styles.row}>
            <TouchableOpacity
              style={styles.rowMain}
              activeOpacity={0.85}
              onPress={() => navigation.navigate("Results", { item })}
              accessibilityRole="button"
              accessibilityLabel={`${essayTitle(item)}, ${summary.finalScore} out of ${summary.fullMarks}, ${summary.band}`}
            >
              <View style={[styles.scoreBadge, { backgroundColor: badge.bg }]}>
                <Text style={[styles.scoreBadgeText, { color: badge.fg }]}>{percent}%</Text>
              </View>
              <View style={styles.rowTextGroup}>
                <View style={styles.rowTitleRow}>
                  <View style={[styles.subjectTag, { backgroundColor: tag.bg }]}>
                    <Text style={[styles.subjectTagText, { color: tag.fg }]}>{SUBJECT_TAG[subj]}</Text>
                  </View>
                  <Text style={styles.rowTitle} numberOfLines={1}>
                    {essayTitle(item)}
                  </Text>
                </View>
                <Text style={styles.rowDate} numberOfLines={1}>
                  {sectionLabelFor(subj, summary.sectionCode)} · {new Date(item.createdAt).toLocaleDateString(lang === "ms" ? "ms-MY" : "en-GB")}
                </Text>
              </View>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => handleDelete(item.id)}
              style={styles.deleteButton}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel={`Delete ${essayTitle(item)}`}
            >
              <Feather name="trash-2" size={18} color={colors.dangerRing} />
            </TouchableOpacity>
          </View>
          );
        }}
      />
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
    list: {
      flexGrow: 1,
      padding: 20,
      gap: 12,
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 20,
      padding: 14,
    },
    rowMain: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
    },
    scoreBadge: {
      width: 44,
      height: 44,
      borderRadius: 14,
      alignItems: "center",
      justifyContent: "center",
      flexShrink: 0,
    },
    scoreBadgeText: {
      fontSize: 12.5,
      fontFamily: fontFamily.quicksand.bold,
    },
    rowTextGroup: {
      flex: 1,
      minWidth: 0,
    },
    rowTitleRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
    },
    subjectTag: {
      borderRadius: 999,
      paddingHorizontal: 7,
      paddingVertical: 2,
      flexShrink: 0,
    },
    subjectTagText: {
      fontSize: 9,
      fontFamily: fontFamily.quicksand.bold,
    },
    rowTitle: {
      flexShrink: 1,
      fontSize: 13.5,
      fontFamily: fontFamily.quicksand.bold,
      color: colors.text,
    },
    rowDate: {
      fontSize: 10.5,
      fontWeight: "700",
      color: colors.subtleText,
      marginTop: 2,
    },
    deleteButton: {
      padding: 6,
    },
    emptyState: {
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
      paddingTop: 80,
      paddingHorizontal: 40,
    },
    emptyIcon: {
      width: 64,
      height: 64,
      borderRadius: 12,
      backgroundColor: colors.surface,
      borderWidth: 1.5,
      borderColor: colors.border,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 6,
    },
    emptyTitle: {
      fontSize: 16,
      fontWeight: "600",
      color: colors.text,
      fontFamily: fontFamily.quicksand.semibold,
    },
    emptySubtext: {
      fontSize: 13.5,
      color: colors.subtleText,
      textAlign: "center",
      maxWidth: 240,
      lineHeight: 19,
    },
  }));

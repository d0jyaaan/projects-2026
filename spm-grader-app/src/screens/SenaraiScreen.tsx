import React, { useCallback, useMemo, useState } from "react";
import {
  SafeAreaView,
  StyleSheet,
  Text,
  View,
  FlatList,
  TouchableOpacity,
  Alert,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { Feather } from "@expo/vector-icons";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useTheme, ThemeColors } from "../context/ThemeContext";
import { RootStackParamList } from "../navigation/types";
import { HistoryItem, loadHistory, deleteHistoryItem } from "../../services/historyStorage";
import { withFontFamily } from "../theme/typography";
import { essayTitle } from "../utils/text";
import { itemSubject } from "../utils/historyStats";
import { sectionsFor } from "../components/SubjectSectionPicker";
import { Subject } from "../types";

const SUBJECT_TAG: Record<Subject, string> = { bm: "BM", english: "English" };

function sectionLabelFor(subject: Subject, bahagian: string): string {
  return sectionsFor(subject).find((o) => o.value === bahagian)?.label ?? bahagian;
}

function bandColor(band: string, colors: ThemeColors): string {
  if (band === "Cemerlang") return colors.success;
  if (band === "Sederhana") return colors.accentText;
  return colors.danger;
}

/** Plain flat list of every graded essay, pushed from Home's "Lihat semua
 * esei" link -- the chart/pie/calendar breakdown lives on Home instead. */
export default function SenaraiScreen() {
  const { colors, isDark } = useTheme();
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
    Alert.alert("Delete this essay?", "This can't be undone.", [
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
        <Text style={styles.headerTitle}>Senarai Esei</Text>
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
              <Text style={styles.emptyTitle}>Nothing graded yet</Text>
              <Text style={styles.emptySubtext}>
                Once you grade an essay, it'll show up here so you can look back on it.
              </Text>
            </View>
          ) : null
        }
        renderItem={({ item }) => {
          const subj = itemSubject(item);
          return (
          <View style={styles.row}>
            <TouchableOpacity
              style={styles.rowMain}
              activeOpacity={0.85}
              onPress={() => navigation.navigate("Results", { item })}
              accessibilityRole="button"
              accessibilityLabel={`${essayTitle(item)}, ${item.result.pemarkahan.markah_akhir} out of ${item.result.pemarkahan.markah_penuh}, ${item.result.pemarkahan.band_prestasi}`}
            >
              <View style={styles.rowTextGroup}>
                <Text style={styles.rowTitle} numberOfLines={1}>
                  {essayTitle(item)}
                </Text>
                <Text style={styles.rowDate} numberOfLines={1}>
                  {SUBJECT_TAG[subj]} · {sectionLabelFor(subj, item.result.soalan.bahagian)} ·{" "}
                  {new Date(item.createdAt).toLocaleDateString()}
                </Text>
              </View>
              <View style={styles.scoreGroup}>
                <Text style={styles.rowScore}>
                  {item.result.pemarkahan.markah_akhir}
                  <Text style={styles.rowScoreOutOf}>/{item.result.pemarkahan.markah_penuh}</Text>
                </Text>
                <Text
                  style={[styles.rowBand, { color: bandColor(item.result.pemarkahan.band_prestasi, colors) }]}
                  numberOfLines={1}
                >
                  {item.result.pemarkahan.band_prestasi}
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
              <Feather name="trash-2" size={18} color={colors.danger} />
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
      fontSize: 16,
      fontWeight: "700",
      color: colors.text,
    },
    list: {
      flexGrow: 1,
      padding: 20,
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.surface,
      borderRadius: 18,
      padding: 16,
      borderWidth: 1.5,
      borderColor: colors.border,
      marginBottom: 12,
    },
    rowMain: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    rowTextGroup: {
      flex: 1,
      marginRight: 12,
    },
    rowTitle: {
      fontSize: 14.5,
      fontWeight: "700",
      color: colors.text,
    },
    scoreGroup: {
      alignItems: "flex-end",
      marginRight: 8,
    },
    rowScore: {
      fontSize: 17,
      fontWeight: "800",
      color: colors.text,
    },
    rowScoreOutOf: {
      fontSize: 12,
      fontWeight: "600",
      color: colors.subtleText,
    },
    rowBand: {
      fontSize: 11,
      fontWeight: "700",
      marginTop: 1,
    },
    rowDate: {
      fontSize: 12,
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
      borderRadius: 20,
      backgroundColor: colors.surface,
      borderWidth: 1.5,
      borderColor: colors.border,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 6,
    },
    emptyTitle: {
      fontSize: 17,
      fontWeight: "700",
      color: colors.text,
    },
    emptySubtext: {
      fontSize: 13.5,
      color: colors.subtleText,
      textAlign: "center",
      maxWidth: 240,
      lineHeight: 19,
    },
  }));

import React, { useCallback, useMemo, useState } from "react";
import { SafeAreaView, ScrollView, StyleSheet, Text, View, TouchableOpacity } from "react-native";
import { StatusBar } from "expo-status-bar";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import Svg, { Polyline } from "react-native-svg";
import { useTheme, ThemeColors } from "../context/ThemeContext";
import { RootStackParamList } from "../navigation/types";
import { HistoryItem, loadHistory } from "../../services/historyStorage";
import { withFontFamily } from "../theme/typography";
import PressScale from "../components/PressScale";
import ScoreLineChart from "../components/ScoreLineChart";
import BandPieChart from "../components/BandPieChart";
import HistoryCalendar from "../components/HistoryCalendar";
import {
  TimeRange,
  BahagianFilter,
  CriteriaKey,
  TIME_RANGE_LABELS,
  CRITERIA_LABELS,
  filterHistory,
  buildChartPoints,
  countByBand,
  groupByDay,
  criteriaPercent,
} from "../utils/historyStats";

const TIME_RANGES: TimeRange[] = ["7d", "30d", "90d", "all"];
const BAHAGIAN_FILTERS: BahagianFilter[] = ["Semua", "A", "B"];
const CRITERIA_KEYS: CriteriaKey[] = ["keseluruhan", "isi_kandungan", "bahasa", "gaya_penulisan", "format_struktur"];

function bandColor(band: string, colors: ThemeColors): string {
  if (band === "Cemerlang") return colors.success;
  if (band === "Sederhana") return colors.accentText;
  return colors.danger;
}

/** Tiny inline trend line for the "Purata Markah" card -- the last few
 * essays' overall percent, oldest to newest, left to right. */
function Sparkline({ values, color }: { values: number[]; color: string }) {
  const width = 84;
  const height = 32;
  if (values.length < 2) return <View style={{ width, height }} />;

  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const points = values
    .map((v, i) => {
      const x = (i / (values.length - 1)) * width;
      const y = height - ((v - min) / span) * height;
      return `${x},${y}`;
    })
    .join(" ");

  return (
    <Svg width={width} height={height}>
      <Polyline points={points} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
    </Svg>
  );
}

export default function HomeScreen() {
  const { colors, isDark } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [items, setItems] = useState<HistoryItem[]>([]);

  const [range, setRange] = useState<TimeRange>("30d");
  const [bahagian, setBahagian] = useState<BahagianFilter>("Semua");
  const [criteria, setCriteria] = useState<CriteriaKey>("keseluruhan");

  useFocusEffect(
    useCallback(() => {
      loadHistory().then(setItems);
    }, [])
  );

  const filteredItems = useMemo(() => filterHistory(items, range, bahagian), [items, range, bahagian]);
  const chartPoints = useMemo(() => buildChartPoints(filteredItems, criteria), [filteredItems, criteria]);
  const bandCounts = useMemo(() => countByBand(filteredItems), [filteredItems]);
  const itemsByDay = useMemo(() => groupByDay(items), [items]);

  const averagePercent = useMemo(() => {
    if (items.length === 0) return 0;
    const sum = items.reduce((acc, item) => acc + criteriaPercent(item, "keseluruhan"), 0);
    return Math.round(sum / items.length);
  }, [items]);

  const sparklineValues = useMemo(
    () =>
      [...items]
        .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
        .slice(-8)
        .map((item) => criteriaPercent(item, "keseluruhan")),
    [items]
  );

  const latestItem = items[0];

  const styles = createStyles(colors);

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style={isDark ? "light" : "dark"} />
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <Text style={styles.eyebrow}>Selamat kembali</Text>
        <Text style={styles.title}>Ringkasan Anda</Text>
        <Text style={styles.subtitle}>Jejak kemajuan penulisan anda dari semasa ke semasa.</Text>

        <View style={styles.heroWrap}>
          <LinearGradient
            colors={[colors.gradA, colors.gradB]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.heroCircle, { shadowColor: colors.gradB }]}
          >
            <Text style={styles.heroValue}>{items.length}</Text>
            <Text style={styles.heroCaption}>Esei Dinilai</Text>
          </LinearGradient>
        </View>

        {items.length === 0 ? (
          <View style={styles.emptyState}>
            <View style={styles.emptyIcon}>
              <Feather name="edit-3" size={26} color={colors.subtleText} />
            </View>
            <Text style={styles.emptyTitle}>Belum ada esei dinilai</Text>
            <Text style={styles.emptySubtext}>
              Nilai esei pertama anda untuk mula melihat statistik di sini.
            </Text>
          </View>
        ) : (
          <>
            <View style={styles.quickStatsRow}>
              <View style={styles.quickStatCard}>
                <View style={styles.quickStatHead}>
                  <Text style={styles.quickStatLabel}>Purata Markah</Text>
                  <Feather name="bar-chart-2" size={13} color={colors.subtleText} />
                </View>
                <Text style={styles.quickStatValue}>{averagePercent}%</Text>
                <Sparkline values={sparklineValues} color={colors.gradB} />
              </View>

              <View style={styles.quickStatCard}>
                <View style={styles.quickStatHead}>
                  <Text style={styles.quickStatLabel}>Band Terkini</Text>
                  <Feather name="award" size={13} color={colors.subtleText} />
                </View>
                <Text
                  style={[styles.quickStatBand, { color: bandColor(latestItem.result.pemarkahan.band_prestasi, colors) }]}
                >
                  {latestItem.result.pemarkahan.band_prestasi}
                </Text>
                <Text style={styles.quickStatSubtext}>
                  {latestItem.result.pemarkahan.markah_akhir}/{latestItem.result.pemarkahan.markah_penuh} markah
                </Text>
              </View>
            </View>

            <TouchableOpacity
              style={styles.senaraiLink}
              activeOpacity={0.85}
              onPress={() => navigation.navigate("Senarai")}
            >
              <View style={styles.senaraiIcon}>
                <Feather name="list" size={16} color={colors.gradB} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.senaraiLinkText}>Lihat semua esei</Text>
                <Text style={styles.senaraiLinkCount}>{items.length} rekod</Text>
              </View>
              <Feather name="chevron-right" size={18} color={colors.subtleText} />
            </TouchableOpacity>

            <View style={styles.filterRow}>
              {TIME_RANGES.map((r) => (
                <TouchableOpacity
                  key={r}
                  style={[styles.chip, range === r && { backgroundColor: colors.gradB, borderColor: colors.gradB }]}
                  onPress={() => setRange(r)}
                  activeOpacity={0.85}
                >
                  <Text style={[styles.chipText, { color: range === r ? "#ffffff" : colors.text }]}>
                    {TIME_RANGE_LABELS[r]}
                  </Text>
                </TouchableOpacity>
              ))}
              <View style={styles.filterSpacer} />
              {BAHAGIAN_FILTERS.map((b) => (
                <TouchableOpacity
                  key={b}
                  style={[styles.chip, bahagian === b && { backgroundColor: colors.gold, borderColor: colors.gold }]}
                  onPress={() => setBahagian(b)}
                  activeOpacity={0.85}
                >
                  <Text style={[styles.chipText, { color: bahagian === b ? "#ffffff" : colors.text }]}>
                    {b === "Semua" ? "Semua" : `Bhg. ${b}`}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.card}>
              <Text style={styles.cardTitle}>Trend markah</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.criteriaRow}>
                {CRITERIA_KEYS.map((c) => (
                  <TouchableOpacity
                    key={c}
                    style={[styles.criteriaChip, criteria === c && { backgroundColor: `${colors.gradA}33` }]}
                    onPress={() => setCriteria(c)}
                    activeOpacity={0.85}
                  >
                    <Text
                      style={[
                        styles.criteriaChipText,
                        { color: criteria === c ? colors.accentText : colors.subtleText },
                      ]}
                    >
                      {CRITERIA_LABELS[c]}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
              <ScoreLineChart points={chartPoints} />
            </View>

            <View style={styles.card}>
              <Text style={styles.cardTitle}>Taburan prestasi</Text>
              <BandPieChart counts={bandCounts} />
            </View>

            <View style={styles.card}>
              <Text style={styles.cardTitle}>Kalendar</Text>
              <HistoryCalendar
                itemsByDay={itemsByDay}
                onSelectItem={(item) => navigation.navigate("Results", { item })}
              />
            </View>
          </>
        )}
      </ScrollView>

      <View style={styles.fabWrap}>
        <PressScale onPress={() => navigation.navigate("GradeEssay")}>
          <LinearGradient
            colors={[colors.gradA, colors.gradB]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.fab, { shadowColor: colors.gradB }]}
          >
            <Feather name="edit-2" size={20} color={colors.onGrad} />
            <Text style={styles.fabText}>Nilai Esei</Text>
          </LinearGradient>
        </PressScale>
      </View>
    </SafeAreaView>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create(withFontFamily({
    safeArea: {
      flex: 1,
      backgroundColor: colors.background,
    },
    scrollContent: {
      padding: 20,
      paddingTop: 20,
      paddingBottom: 140,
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
    heroWrap: {
      alignItems: "center",
      marginBottom: 22,
    },
    heroCircle: {
      width: 172,
      height: 172,
      borderRadius: 86,
      alignItems: "center",
      justifyContent: "center",
      shadowOpacity: 1,
      shadowRadius: 20,
      shadowOffset: { width: 0, height: 10 },
      elevation: 6,
    },
    heroValue: {
      fontSize: 48,
      fontWeight: "800",
      color: "#ffffff",
      letterSpacing: -1,
    },
    heroCaption: {
      fontSize: 13,
      fontWeight: "700",
      color: "rgba(255,255,255,0.9)",
      marginTop: 2,
    },
    quickStatsRow: {
      flexDirection: "row",
      gap: 10,
      marginBottom: 14,
    },
    quickStatCard: {
      flex: 1,
      backgroundColor: colors.surface,
      borderWidth: 1.5,
      borderColor: colors.border,
      borderRadius: 16,
      padding: 14,
    },
    quickStatHead: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 8,
    },
    quickStatLabel: {
      fontSize: 11.5,
      fontWeight: "600",
      color: colors.subtleText,
    },
    quickStatValue: {
      fontSize: 22,
      fontWeight: "800",
      color: colors.text,
      marginBottom: 6,
    },
    quickStatBand: {
      fontSize: 18,
      fontWeight: "800",
    },
    quickStatSubtext: {
      fontSize: 12,
      color: colors.subtleText,
      marginTop: 6,
    },
    senaraiLink: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      backgroundColor: colors.surface,
      borderWidth: 1.5,
      borderColor: colors.border,
      borderRadius: 16,
      padding: 14,
      marginBottom: 18,
    },
    senaraiIcon: {
      width: 34,
      height: 34,
      borderRadius: 12,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: `${colors.gradA}22`,
    },
    senaraiLinkText: {
      fontSize: 14,
      fontWeight: "700",
      color: colors.text,
    },
    senaraiLinkCount: {
      fontSize: 12,
      color: colors.subtleText,
      marginTop: 1,
    },
    filterRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 8,
      marginBottom: 16,
    },
    filterSpacer: {
      width: 8,
    },
    chip: {
      borderWidth: 1.5,
      borderColor: colors.border,
      borderRadius: 999,
      paddingHorizontal: 12,
      paddingVertical: 7,
    },
    chipText: {
      fontSize: 12.5,
      fontWeight: "600",
    },
    card: {
      backgroundColor: colors.surface,
      borderWidth: 1.5,
      borderColor: colors.border,
      borderRadius: 18,
      padding: 16,
      marginBottom: 14,
    },
    cardTitle: {
      fontSize: 14.5,
      fontWeight: "700",
      color: colors.text,
      marginBottom: 10,
    },
    criteriaRow: {
      marginBottom: 10,
    },
    criteriaChip: {
      paddingHorizontal: 11,
      paddingVertical: 6,
      borderRadius: 999,
      marginRight: 6,
    },
    criteriaChipText: {
      fontSize: 12,
      fontWeight: "700",
    },
    emptyState: {
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
      paddingTop: 20,
      paddingBottom: 40,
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
    fabWrap: {
      position: "absolute",
      bottom: 100,
      right: 20,
    },
    fab: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      paddingVertical: 14,
      paddingHorizontal: 18,
      borderRadius: 30,
      shadowOpacity: 1,
      shadowRadius: 14,
      shadowOffset: { width: 0, height: 8 },
      elevation: 6,
    },
    fabText: {
      fontSize: 14,
      fontWeight: "700",
      color: "#ffffff",
    },
  }));

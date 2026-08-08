import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { SafeAreaView, ScrollView, StyleSheet, Text, View, TouchableOpacity, Animated } from "react-native";
import { StatusBar } from "expo-status-bar";
import { Feather, Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import Svg, { Circle } from "react-native-svg";
import { useTheme, ThemeColors } from "../context/ThemeContext";
import { RootStackParamList } from "../navigation/types";
import { HistoryItem, loadHistory } from "../../services/historyStorage";
import { withFontFamily, fontFamily } from "../theme/typography";
import ScoreLineChart from "../components/ScoreLineChart";
import BandPieChart from "../components/BandPieChart";
import HistoryCalendar from "../components/HistoryCalendar";
import {
  TimeRange,
  TIME_RANGE_LABELS,
  filterHistory,
  buildChartPoints,
  countByBand,
  groupByDay,
  computeStreak,
  filterBySubject,
} from "../utils/historyStats";
import { Subject } from "../types";
import useReducedMotion from "../hooks/useReducedMotion";

const TIME_RANGES: TimeRange[] = ["7d", "30d", "90d", "all"];
const RANGE_LABELS_EN: Record<TimeRange, string> = { "7d": "7D", "30d": "30D", "90d": "90D", all: "All" };

const SUBJECT_LABELS: Record<Subject, string> = { bm: "Bahasa Melayu", english: "English" };
// English first, matching the app-wide English-first ordering.
const SUBJECT_ORDER: Subject[] = ["english", "bm"];

const PERF_COPY: Record<Subject, { trendTitle: string; pieTitle: string; latestPrefix: string }> = {
  bm: { trendTitle: "Trend Markah", pieTitle: "Taburan Prestasi", latestPrefix: "Markah terkini —" },
  english: { trendTitle: "Score Trend", pieTitle: "Performance Breakdown", latestPrefix: "Latest score —" },
};

const LOCALE: Record<Subject, string> = { bm: "ms-MY", english: "en-GB" };

// The overall Home screen UI language follows the selected folder tab for
// the trend/donut/calendar cards, but the hero ring + header subtitle are
// a combined, app-wide total -- "essays graded" is one honest number, the
// same regardless of which subject tab is active.
const HOME_COPY: Record<
  Subject,
  {
    heroLabel: string;
    goalLabel: (milestone: number) => string;
    streakUnit: string;
    senaraiLinkText: string;
    senaraiLinkCount: (n: number) => string;
    calendarTitle: string;
  }
> = {
  bm: {
    heroLabel: "Esei disemak",
    goalLabel: (milestone) => `Sasaran seterusnya: ${milestone} esei`,
    streakUnit: "hari",
    senaraiLinkText: "Lihat semua esei",
    senaraiLinkCount: (n) => `${n} rekod`,
    calendarTitle: "Kalendar",
  },
  english: {
    heroLabel: "Essays graded",
    goalLabel: (milestone) => `Next goal: ${milestone} essays`,
    streakUnit: "days",
    senaraiLinkText: "View all essays",
    senaraiLinkCount: (n) => `${n} record${n === 1 ? "" : "s"}`,
    calendarTitle: "Calendar",
  },
};

const SUBTITLE = {
  bm: (count: number, since: string | null) =>
    count === 0 ? "Belum ada skrip disemak." : `${count} skrip disemak · sejak ${since}`,
  english: (count: number, since: string | null) =>
    count === 0 ? "No essays graded yet." : `${count} essays graded · since ${since}`,
};

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const RING_SIZE = 64;
const RING_STROKE = 7;
const RING_RADIUS = (RING_SIZE - RING_STROKE) / 2;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

/** Next round-number-of-5 milestone above `count`, so the hero ring
 * always shows real, honest progress toward a concrete next target
 * instead of an arbitrary/fabricated percentage. */
function nextMilestone(count: number): number {
  return count === 0 ? 5 : Math.ceil((count + 1) / 5) * 5;
}

export default function HomeScreen() {
  const { colors, isDark } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [items, setItems] = useState<HistoryItem[]>([]);
  const [range, setRange] = useState<TimeRange>("30d");

  // The trend/donut/calendar cards scope to whichever folder tab is
  // active; the hero ring, goal, subtitle, and streak stay combined
  // app-wide totals (see HOME_COPY comment above).
  const [perfSubject, setPerfSubject] = useState<Subject>("english");

  useFocusEffect(
    useCallback(() => {
      loadHistory().then(setItems);
    }, [])
  );

  const perfItems = useMemo(() => filterBySubject(items, perfSubject), [items, perfSubject]);
  const rangedItems = useMemo(() => filterHistory(perfItems, range, "Semua"), [perfItems, range]);
  const chartPoints = useMemo(() => buildChartPoints(rangedItems, "keseluruhan"), [rangedItems]);
  const bandCounts = useMemo(() => countByBand(perfItems), [perfItems]);
  const itemsByDay = useMemo(() => groupByDay(perfItems), [perfItems]);

  const latestPoint = chartPoints.length > 0 ? chartPoints[chartPoints.length - 1] : null;
  const trendDelta =
    chartPoints.length > 1 ? Math.round(chartPoints[chartPoints.length - 1].percent - chartPoints[0].percent) : null;

  const overallSince = useMemo(() => {
    if (items.length === 0) return null;
    const earliest = items.reduce((min, item) => (new Date(item.createdAt) < new Date(min.createdAt) ? item : min));
    return new Date(earliest.createdAt).toLocaleDateString(LOCALE[perfSubject], { month: "long", year: "numeric" });
  }, [items, perfSubject]);

  const milestone = nextMilestone(items.length);
  const ringProgress = items.length / milestone;
  const streak = useMemo(() => computeStreak(items), [items]);

  const reduceMotion = useReducedMotion();
  const ringAnim = useRef(new Animated.Value(RING_CIRCUMFERENCE)).current;
  const countAnim = useRef(new Animated.Value(0)).current;
  const [displayCount, setDisplayCount] = useState(0);

  useEffect(() => {
    const ringTarget = RING_CIRCUMFERENCE * (1 - ringProgress);
    if (reduceMotion) {
      ringAnim.setValue(ringTarget);
      setDisplayCount(items.length);
      return;
    }

    Animated.timing(ringAnim, {
      toValue: ringTarget,
      duration: 900,
      useNativeDriver: false,
    }).start();

    countAnim.setValue(0);
    const listenerId = countAnim.addListener(({ value }) => setDisplayCount(Math.round(value)));
    Animated.timing(countAnim, {
      toValue: items.length,
      duration: 700,
      useNativeDriver: false,
    }).start();

    return () => countAnim.removeListener(listenerId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items.length, reduceMotion]);

  const styles = useMemo(() => createStyles(colors), [colors]);
  const homeCopy = HOME_COPY[perfSubject];

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style={isDark ? "light" : "dark"} />
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.folderTabs}>
          {SUBJECT_ORDER.map((s) => {
            const active = perfSubject === s;
            return (
              <TouchableOpacity
                key={s}
                style={[styles.folderTab, active && { backgroundColor: colors.goldTint, borderColor: colors.gold }]}
                onPress={() => setPerfSubject(s)}
                activeOpacity={0.85}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
              >
                <Text style={[styles.folderTabText, { color: active ? colors.gold : colors.subtleText }]}>
                  {SUBJECT_LABELS[s]}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.folderHeader}>
          <Text style={styles.title}>{SUBJECT_LABELS[perfSubject]}</Text>
          <Text style={styles.subtitle}>{SUBTITLE[perfSubject](items.length, overallSince)}</Text>
        </View>

        <View style={styles.hero}>
          <View style={styles.heroRing}>
            <Svg width={RING_SIZE} height={RING_SIZE}>
              <Circle
                cx={RING_SIZE / 2}
                cy={RING_SIZE / 2}
                r={RING_RADIUS}
                stroke={colors.border}
                strokeWidth={RING_STROKE}
                fill="none"
              />
              <AnimatedCircle
                cx={RING_SIZE / 2}
                cy={RING_SIZE / 2}
                r={RING_RADIUS}
                stroke={colors.accentText}
                strokeWidth={RING_STROKE}
                fill="none"
                strokeLinecap="round"
                strokeDasharray={RING_CIRCUMFERENCE}
                strokeDashoffset={ringAnim}
                rotation={-90}
                origin={`${RING_SIZE / 2}, ${RING_SIZE / 2}`}
              />
            </Svg>
            <View style={styles.heroRingCenter}>
              <Text style={styles.heroCount}>{displayCount}</Text>
            </View>
          </View>

          <View style={styles.heroBody}>
            <Text style={styles.heroLabel}>{homeCopy.heroLabel}</Text>
            <Text style={styles.heroGoal}>{homeCopy.goalLabel(milestone)}</Text>
          </View>

          <View style={styles.streakStat}>
            <Ionicons name="flame-outline" size={22} color={colors.gold} />
            <Text style={styles.streakCount}>{streak}</Text>
            <Text style={styles.streakUnit}>{homeCopy.streakUnit}</Text>
          </View>
        </View>

        <View style={styles.card}>
          <View style={styles.cardHeadRow}>
            <Text style={styles.cardTitle}>{PERF_COPY[perfSubject].trendTitle}</Text>
            <View style={styles.rangeRow}>
              {TIME_RANGES.map((r) => (
                <TouchableOpacity
                  key={r}
                  style={[styles.rangeChip, range === r && { backgroundColor: colors.accentText }]}
                  onPress={() => setRange(r)}
                  activeOpacity={0.85}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: range === r }}
                >
                  <Text style={[styles.rangeChipText, { color: range === r ? colors.surface : colors.subtleText }]}>
                    {perfSubject === "bm" ? TIME_RANGE_LABELS[r] : RANGE_LABELS_EN[r]}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <ScoreLineChart points={chartPoints} subject={perfSubject} />

          {latestPoint && (
            <View style={styles.trendLatestRow}>
              <Text style={styles.trendLatest}>
                {PERF_COPY[perfSubject].latestPrefix}{" "}
                <Text style={styles.trendLatestValue}>
                  {latestPoint.item.result.pemarkahan.markah_akhir}/{latestPoint.item.result.pemarkahan.markah_penuh}
                </Text>{" "}
                ·{" "}
                {latestPoint.date.toLocaleDateString(LOCALE[perfSubject], { day: "numeric", month: "short" })}
              </Text>
              {trendDelta !== null && (
                <View
                  style={[
                    styles.trendDeltaBadge,
                    { backgroundColor: trendDelta >= 0 ? `${colors.accentText}22` : `${colors.danger}1a` },
                  ]}
                >
                  <Feather
                    name={trendDelta >= 0 ? "arrow-up" : "arrow-down"}
                    size={10}
                    color={trendDelta >= 0 ? colors.accentText : colors.danger}
                  />
                  <Text
                    style={[
                      styles.trendDeltaText,
                      { color: trendDelta >= 0 ? colors.accentText : colors.danger },
                    ]}
                  >
                    {Math.abs(trendDelta)}%
                  </Text>
                </View>
              )}
            </View>
          )}
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>{PERF_COPY[perfSubject].pieTitle}</Text>
          <BandPieChart counts={bandCounts} subject={perfSubject} />
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>{homeCopy.calendarTitle}</Text>
          <HistoryCalendar
            itemsByDay={itemsByDay}
            onSelectItem={(item) => navigation.navigate("Results", { item })}
          />
        </View>

        <TouchableOpacity
          style={styles.senaraiLink}
          activeOpacity={0.85}
          onPress={() => navigation.navigate("Senarai")}
          accessibilityRole="button"
          accessibilityLabel={`${homeCopy.senaraiLinkText}, ${homeCopy.senaraiLinkCount(items.length)}`}
        >
          <View style={styles.senaraiIcon}>
            <Feather name="list" size={16} color={colors.accentText} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.senaraiLinkText}>{homeCopy.senaraiLinkText}</Text>
            <Text style={styles.senaraiLinkCount}>{homeCopy.senaraiLinkCount(items.length)}</Text>
          </View>
          <Feather name="chevron-right" size={18} color={colors.subtleText} />
        </TouchableOpacity>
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
    scrollContent: {
      padding: 20,
      paddingTop: 20,
      paddingBottom: 110,
    },
    folderTabs: {
      flexDirection: "row",
      gap: 4,
      marginBottom: -1,
    },
    folderTab: {
      backgroundColor: colors.background,
      borderWidth: 1.5,
      borderColor: colors.border,
      borderBottomWidth: 0,
      borderTopLeftRadius: 8,
      borderTopRightRadius: 8,
      paddingHorizontal: 14,
      paddingVertical: 6,
      opacity: 0.7,
    },
    folderTabText: {
      fontSize: 10,
      fontWeight: "600",
      letterSpacing: 0.6,
      textTransform: "uppercase",
      fontFamily: fontFamily.oswald.semibold,
    },
    folderHeader: {
      borderBottomWidth: 1.5,
      borderBottomColor: colors.gold,
      paddingBottom: 12,
      marginBottom: 16,
    },
    title: {
      fontSize: 22,
      fontWeight: "600",
      color: colors.text,
      marginBottom: 4,
      letterSpacing: -0.2,
      fontFamily: fontFamily.oswald.semibold,
    },
    subtitle: {
      fontSize: 12.5,
      color: colors.subtleText,
    },
    hero: {
      flexDirection: "row",
      alignItems: "center",
      gap: 14,
      backgroundColor: colors.chipBg,
      borderWidth: 1.5,
      borderColor: colors.border,
      borderRadius: 10,
      padding: 14,
      marginBottom: 14,
    },
    heroRing: {
      width: RING_SIZE,
      height: RING_SIZE,
      alignItems: "center",
      justifyContent: "center",
    },
    heroRingCenter: {
      position: "absolute",
      alignItems: "center",
      justifyContent: "center",
    },
    heroCount: {
      fontSize: 20,
      fontWeight: "600",
      color: colors.text,
      fontFamily: fontFamily.oswald.semibold,
    },
    heroBody: {
      flex: 1,
    },
    heroLabel: {
      fontSize: 11,
      textTransform: "uppercase",
      letterSpacing: 0.5,
      color: colors.subtleText,
    },
    heroGoal: {
      fontSize: 10,
      color: colors.subtleText,
      marginTop: 3,
    },
    streakStat: {
      alignItems: "center",
      gap: 1,
    },
    streakCount: {
      fontSize: 17,
      color: colors.gold,
      fontFamily: fontFamily.kalam.bold,
      marginTop: -1,
    },
    streakUnit: {
      fontSize: 8,
      letterSpacing: 0.5,
      textTransform: "uppercase",
      color: colors.gold,
      fontFamily: fontFamily.oswald.semibold,
    },
    card: {
      backgroundColor: colors.chipBg,
      borderWidth: 1.5,
      borderColor: colors.border,
      borderRadius: 10,
      padding: 14,
      marginBottom: 12,
    },
    cardHeadRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 10,
    },
    cardTitle: {
      fontSize: 13,
      fontWeight: "600",
      color: colors.text,
      fontFamily: fontFamily.oswald.semibold,
    },
    rangeRow: {
      flexDirection: "row",
      backgroundColor: `${colors.accentText}1a`,
      borderRadius: 9,
      padding: 2,
      gap: 2,
    },
    rangeChip: {
      paddingHorizontal: 8,
      paddingVertical: 5,
      borderRadius: 7,
    },
    rangeChipText: {
      fontSize: 10.5,
      fontWeight: "600",
      letterSpacing: 0.3,
      fontFamily: fontFamily.oswald.semibold,
    },
    trendLatestRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginTop: 8,
    },
    trendLatest: {
      fontSize: 11,
      color: colors.subtleText,
      flex: 1,
    },
    trendLatestValue: {
      fontFamily: fontFamily.oswald.semibold,
      color: colors.accentText,
    },
    trendDeltaBadge: {
      flexDirection: "row",
      alignItems: "center",
      gap: 3,
      borderRadius: 999,
      paddingHorizontal: 7,
      paddingVertical: 3,
      marginLeft: 8,
    },
    trendDeltaText: {
      fontSize: 10.5,
      fontWeight: "700",
    },
    senaraiLink: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      backgroundColor: colors.surface,
      borderWidth: 1.5,
      borderColor: colors.border,
      borderLeftWidth: 5,
      borderLeftColor: colors.gold,
      borderRadius: 8,
      padding: 14,
    },
    senaraiIcon: {
      width: 34,
      height: 34,
      borderRadius: 12,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: `${colors.accentText}22`,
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
  }));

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
  CriteriaKey,
  TIME_RANGE_LABELS,
  CRITERIA_LABELS,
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
const CRITERIA_KEYS: CriteriaKey[] = ["keseluruhan", "isi_kandungan", "bahasa", "gaya_penulisan", "format_struktur"];

const SUBJECT_LABELS: Record<Subject, string> = { bm: "Bahasa Melayu", english: "English" };
// English first, matching the app-wide English-first ordering.
const SUBJECT_ORDER: Subject[] = ["english", "bm"];

const RANGE_LABELS_EN: Record<TimeRange, string> = { "7d": "7D", "30d": "30D", "90d": "90D", all: "All" };

const PERF_COPY: Record<Subject, { trendTitle: string; pieTitle: string; latestPrefix: string }> = {
  bm: { trendTitle: "Trend Markah", pieTitle: "Taburan Prestasi", latestPrefix: "Esei terkini —" },
  english: { trendTitle: "Score Trend", pieTitle: "Performance Breakdown", latestPrefix: "Latest essay —" },
};

// The overall Home screen UI language follows perfSubject too, not just
// which data gets filtered into the charts below.
const HOME_COPY: Record<
  Subject,
  {
    eyebrow: string;
    title: string;
    subtitle: string;
    heroLabel: string;
    headline: (count: number) => string;
    heroSubEmpty: string;
    heroSubProgress: (remaining: number, milestone: number) => string;
    badgeSuffix: string;
    senaraiLinkText: string;
    senaraiLinkCount: (n: number) => string;
    calendarTitle: string;
  }
> = {
  bm: {
    eyebrow: "Selamat kembali",
    title: "Ringkasan Anda",
    subtitle: "Jejak kemajuan penulisan anda dari semasa ke semasa.",
    heroLabel: "Esei Dinilai",
    headline: (count) =>
      count === 0
        ? "Mulakan esei pertama anda"
        : count < 3
        ? "Anda baru bermula!"
        : count < 8
        ? "Anda semakin konsisten!"
        : "Kerja yang hebat, teruskan!",
    heroSubEmpty: "Nilai esei pertama anda untuk mula melihat statistik di sini.",
    heroSubProgress: (remaining, milestone) => `${remaining} esei lagi untuk capai ${milestone} esei dinilai.`,
    badgeSuffix: "berbanding esei lepas",
    senaraiLinkText: "Lihat semua esei",
    senaraiLinkCount: (n) => `${n} rekod`,
    calendarTitle: "Kalendar",
  },
  english: {
    eyebrow: "Welcome back",
    title: "Your Summary",
    subtitle: "Track your writing progress over time.",
    heroLabel: "Essays Graded",
    headline: (count) =>
      count === 0
        ? "Start your first essay"
        : count < 3
        ? "You're just getting started!"
        : count < 8
        ? "You're building consistency!"
        : "Great work, keep it up!",
    heroSubEmpty: "Grade your first essay to start seeing stats here.",
    heroSubProgress: (remaining, milestone) =>
      `${remaining} more essay${remaining === 1 ? "" : "s"} to reach ${milestone} graded.`,
    badgeSuffix: "vs last essay",
    senaraiLinkText: "View all essays",
    senaraiLinkCount: (n) => `${n} record${n === 1 ? "" : "s"}`,
    calendarTitle: "Calendar",
  },
};

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const RING_SIZE = 92;
const RING_STROKE = 8;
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
  const [criteria, setCriteria] = useState<CriteriaKey>("keseluruhan");
  // Scoped to the Trend Markah + Taburan Prestasi cards only -- BM and
  // English don't share a scoring scale or criteria set, so those two
  // sections split by subject while the hero, streak, and calendar above
  // stay combined (they're about practice volume/habit, not performance).
  const [perfSubject, setPerfSubject] = useState<Subject>("english");

  useFocusEffect(
    useCallback(() => {
      loadHistory().then(setItems);
    }, [])
  );

  const handlePerfSubjectChange = (next: Subject) => {
    setPerfSubject(next);
    setCriteria("keseluruhan");
  };

  const perfItems = useMemo(() => filterBySubject(items, perfSubject), [items, perfSubject]);
  const rangedItems = useMemo(() => filterHistory(perfItems, range, "Semua"), [perfItems, range]);
  const chartPoints = useMemo(() => buildChartPoints(rangedItems, criteria), [rangedItems, criteria]);
  const bandCounts = useMemo(() => countByBand(perfItems), [perfItems]);
  const itemsByDay = useMemo(() => groupByDay(items), [items]);

  const trendValue = chartPoints.length > 0 ? Math.round(chartPoints[chartPoints.length - 1].percent) : null;
  const trendDelta =
    chartPoints.length > 1
      ? Math.round(chartPoints[chartPoints.length - 1].percent - chartPoints[0].percent)
      : null;

  // items[0] is the most recent (historyStorage prepends new entries), so
  // items[1] is "the essay before that" -- a genuine, computed comparison
  // rather than a fabricated month-over-month figure.
  const lastVsPreviousDelta =
    items.length > 1
      ? Math.round(
          (items[0].result.pemarkahan.markah_akhir / items[0].result.pemarkahan.markah_penuh) * 100 -
            (items[1].result.pemarkahan.markah_akhir / items[1].result.pemarkahan.markah_penuh) * 100
        )
      : null;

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
        <Text style={styles.eyebrow}>{homeCopy.eyebrow}</Text>
        <Text style={styles.title}>{homeCopy.title}</Text>
        <Text style={styles.subtitle}>{homeCopy.subtitle}</Text>

        <View style={styles.hero}>
          <View style={[styles.heroGlow, { backgroundColor: colors.inkBlueLight }]} />
          {streak > 0 && (
            <View style={[styles.streakChip, { backgroundColor: colors.goldTint }]}>
              <Ionicons name="flame" size={13} color={colors.gold} />
              <Text style={[styles.streakChipText, { color: colors.gold }]}>{streak}</Text>
            </View>
          )}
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
            <Text style={styles.heroHeadline}>{homeCopy.headline(items.length)}</Text>
            <Text style={styles.heroSub}>
              {items.length === 0
                ? homeCopy.heroSubEmpty
                : homeCopy.heroSubProgress(milestone - items.length, milestone)}
            </Text>
            {lastVsPreviousDelta !== null && (
              <View
                style={[
                  styles.heroBadge,
                  { backgroundColor: lastVsPreviousDelta >= 0 ? colors.successTint : `${colors.danger}1a` },
                ]}
              >
                <Feather
                  name={lastVsPreviousDelta >= 0 ? "trending-up" : "trending-down"}
                  size={11}
                  color={lastVsPreviousDelta >= 0 ? colors.success : colors.danger}
                />
                <Text
                  style={[
                    styles.heroBadgeText,
                    { color: lastVsPreviousDelta >= 0 ? colors.success : colors.danger },
                  ]}
                >
                  {Math.abs(lastVsPreviousDelta)}% {homeCopy.badgeSuffix}
                </Text>
              </View>
            )}
          </View>
        </View>

        {items.length > 0 && (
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
        )}

        {items.length > 0 && (
          <>
            <View style={styles.perfSubjectRow}>
              {SUBJECT_ORDER.map((s) => {
                const active = perfSubject === s;
                return (
                  <TouchableOpacity
                    key={s}
                    style={[
                      styles.perfSubjectChip,
                      active
                        ? { backgroundColor: colors.goldTint, borderColor: colors.gold }
                        : { backgroundColor: colors.background, borderColor: colors.border, opacity: 0.75 },
                    ]}
                    onPress={() => handlePerfSubjectChange(s)}
                    activeOpacity={0.85}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: active }}
                  >
                    <Text
                      style={[
                        styles.perfSubjectChipText,
                        { color: active ? colors.gold : colors.subtleText },
                      ]}
                    >
                      {SUBJECT_LABELS[s]}
                    </Text>
                  </TouchableOpacity>
                );
              })}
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

              {trendValue !== null && (
                <>
                  <View style={styles.trendStatRow}>
                    <Text style={styles.trendValue}>{trendValue}%</Text>
                    {trendDelta !== null && (
                      <View
                        style={[
                          styles.trendDeltaBadge,
                          { backgroundColor: trendDelta >= 0 ? colors.successTint : `${colors.danger}1a` },
                        ]}
                      >
                        <Feather
                          name={trendDelta >= 0 ? "arrow-up" : "arrow-down"}
                          size={10}
                          color={trendDelta >= 0 ? colors.success : colors.danger}
                        />
                        <Text
                          style={[
                            styles.trendDeltaText,
                            { color: trendDelta >= 0 ? colors.success : colors.danger },
                          ]}
                        >
                          {Math.abs(trendDelta)}%
                        </Text>
                      </View>
                    )}
                  </View>
                  <Text style={styles.trendCaption}>
                    {PERF_COPY[perfSubject].latestPrefix}{" "}
                    {chartPoints[chartPoints.length - 1].date.toLocaleDateString(
                      perfSubject === "bm" ? "ms-MY" : "en-GB",
                      { day: "numeric", month: "short" }
                    )}
                  </Text>
                </>
              )}

              {perfSubject === "bm" && (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.criteriaRow}>
                  {CRITERIA_KEYS.map((c) => (
                    <TouchableOpacity
                      key={c}
                      style={[styles.criteriaChip, criteria === c && { backgroundColor: `${colors.accentText}33` }]}
                      onPress={() => setCriteria(c)}
                      activeOpacity={0.85}
                      accessibilityRole="tab"
                      accessibilityState={{ selected: criteria === c }}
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
              )}
              <ScoreLineChart points={chartPoints} subject={perfSubject} />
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
          </>
        )}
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
    eyebrow: {
      fontSize: 12,
      fontWeight: "600",
      letterSpacing: 0.6,
      textTransform: "uppercase",
      color: colors.accentText,
      marginBottom: 6,
      fontFamily: fontFamily.oswald.semibold,
    },
    title: {
      fontSize: 28,
      fontWeight: "800",
      color: colors.text,
      marginBottom: 8,
      letterSpacing: -0.3,
      fontFamily: fontFamily.oswald.semibold,
    },
    subtitle: {
      fontSize: 14,
      color: colors.subtleText,
      marginBottom: 22,
    },
    hero: {
      flexDirection: "row",
      alignItems: "center",
      gap: 16,
      backgroundColor: colors.chipBg,
      borderWidth: 1.5,
      borderColor: colors.border,
      borderRadius: 10,
      padding: 18,
      marginBottom: 14,
      overflow: "hidden",
    },
    streakChip: {
      position: "absolute",
      top: 12,
      right: 12,
      flexDirection: "row",
      alignItems: "center",
      gap: 3,
      borderRadius: 999,
      paddingHorizontal: 8,
      paddingVertical: 4,
      zIndex: 1,
    },
    streakChipText: {
      fontSize: 13,
      fontFamily: fontFamily.kalam.bold,
    },
    heroGlow: {
      position: "absolute",
      width: 200,
      height: 200,
      borderRadius: 100,
      opacity: 0.14,
      top: -80,
      right: -60,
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
      fontSize: 22,
      fontWeight: "600",
      color: colors.text,
      fontFamily: fontFamily.oswald.semibold,
    },
    heroBody: {
      flex: 1,
    },
    heroLabel: {
      fontSize: 11.5,
      fontWeight: "700",
      textTransform: "uppercase",
      letterSpacing: 0.4,
      color: colors.subtleText,
      marginBottom: 4,
    },
    heroHeadline: {
      fontSize: 15,
      fontWeight: "700",
      color: colors.text,
      marginBottom: 4,
    },
    heroSub: {
      fontSize: 12,
      color: colors.subtleText,
      lineHeight: 17,
    },
    heroBadge: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      alignSelf: "flex-start",
      borderRadius: 999,
      paddingHorizontal: 8,
      paddingVertical: 4,
      marginTop: 8,
    },
    heroBadgeText: {
      fontSize: 11,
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
      marginBottom: 14,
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
    perfSubjectRow: {
      flexDirection: "row",
      marginBottom: 12,
      gap: 6,
    },
    perfSubjectChip: {
      flex: 1,
      paddingVertical: 8,
      borderRadius: 8,
      borderWidth: 1.5,
      alignItems: "center",
    },
    perfSubjectChipText: {
      fontSize: 11,
      fontWeight: "600",
      letterSpacing: 0.4,
      textTransform: "uppercase",
      fontFamily: fontFamily.oswald.semibold,
    },
    card: {
      backgroundColor: colors.chipBg,
      borderWidth: 1.5,
      borderColor: colors.border,
      borderRadius: 10,
      padding: 16,
      marginBottom: 14,
    },
    cardHeadRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 4,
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
    trendStatRow: {
      flexDirection: "row",
      alignItems: "baseline",
      gap: 8,
    },
    trendValue: {
      fontSize: 28,
      fontWeight: "600",
      color: colors.text,
      letterSpacing: -0.3,
      fontFamily: fontFamily.oswald.semibold,
    },
    trendDeltaBadge: {
      flexDirection: "row",
      alignItems: "center",
      gap: 3,
      borderRadius: 999,
      paddingHorizontal: 8,
      paddingVertical: 3,
    },
    trendDeltaText: {
      fontSize: 12,
      fontWeight: "700",
    },
    trendCaption: {
      fontSize: 12,
      color: colors.subtleText,
      marginBottom: 14,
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
      fontSize: 11,
      fontWeight: "600",
      fontFamily: fontFamily.oswald.semibold,
    },
  }));

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { SafeAreaView, ScrollView, StyleSheet, Text, View, TouchableOpacity, Animated, Modal } from "react-native";
import { StatusBar } from "expo-status-bar";
import { Feather, Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import Svg, { Circle } from "react-native-svg";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useTheme, ThemeColors } from "../context/ThemeContext";
import { useNotifications } from "../context/NotificationContext";
import { RootStackParamList } from "../navigation/types";
import { HistoryItem, loadHistory } from "../../services/historyStorage";
import { withFontFamily, fontFamily } from "../theme/typography";
import ScoreLineChart from "../components/ScoreLineChart";
import Sparkline from "../components/Sparkline";
import BandPieChart from "../components/BandPieChart";
import HistoryCalendar from "../components/HistoryCalendar";
import { essayTitle } from "../utils/text";
import {
  TimeRange,
  TIME_RANGE_LABELS,
  CriteriaKey,
  CRITERIA_LABELS,
  filterHistory,
  buildChartPoints,
  countByBand,
  groupByDay,
  computeStreak,
  filterBySubject,
  criteriaPercent,
  personalBest,
  weakestCriterion,
} from "../utils/historyStats";
import { Subject } from "../types";
import PracticeStats from "../components/PracticeStats";
import { usePractice } from "../practice/PracticeContext";
import { useBank } from "../practice/remote";
import { useSubjectPalette } from "../practice/SubjectArt";
import { isSubjectId, SubjectId, subjectName, SUBJECTS } from "../practice/subjects";
import useReducedMotion from "../hooks/useReducedMotion";

const TIME_RANGES: TimeRange[] = ["7d", "30d", "90d", "all"];
const RANGE_LABELS_EN: Record<TimeRange, string> = { "7d": "7D", "30d": "30D", "90d": "90D", all: "All" };
const CRITERIA_ORDER: CriteriaKey[] = ["keseluruhan", "criterion1", "criterion2", "criterion3", "criterion4"];

// Persisted "last seen streak" value, following historyStorage.ts's
// `spm-grader:` key prefix convention -- lets the streak celebration
// overlay auto-fire only the first time a streak increases, not on
// every screen focus.
const LAST_SEEN_STREAK_KEY = "spm-grader:lastSeenStreak";

// User-set essay goal, overriding nextMilestone()'s automatic "next
// multiple of 5" while it's still ahead of the essay count -- once the
// count catches up to (or passes) it, nextMilestone() takes back over,
// same as if no custom goal had ever been set.
const CUSTOM_GOAL_KEY = "spm-grader:customGoal";
const GOAL_STEP = 5;
const GOAL_MIN = 5;

const SUBJECT_LABELS: Record<Subject, string> = { bm: "Bahasa Melayu", english: "English" };
// English first, matching the app-wide English-first ordering.
const SUBJECT_ORDER: Subject[] = ["english", "bm"];

/** Home covers the graded essays and every open practice subject. */
type HomeTab = Subject | SubjectId;

const PERF_COPY: Record<Subject, { trendTitle: string; pieTitle: string }> = {
  bm: { trendTitle: "Trend Markah", pieTitle: "Taburan Prestasi" },
  english: { trendTitle: "Score Trend", pieTitle: "Performance Breakdown" },
};

const LOCALE: Record<Subject, string> = { bm: "ms-MY", english: "en-GB" };

// The overall Home screen UI language follows the selected folder tab for
// the trend/donut/calendar cards, but the hero ring + header subtitle are
// a combined, app-wide total -- "essays graded" is one honest number, the
// same regardless of which subject tab is active.
const HOME_COPY: Record<
  Subject,
  {
    greetSub: string;
    greetName: string;
    heroLabel: string;
    heroTitle: (count: number, milestone: number) => string;
    streakChip: (streak: number) => string;
    ringDone: string;
    senaraiLinkText: string;
    senaraiLinkCount: (n: number) => string;
    calendarTitle: string;
    celebTitle: string;
    celebBody: (streak: number) => string;
    celebContinue: string;
    goalEditLabel: string;
    goalModalTitle: string;
    goalModalSub: string;
    goalUnit: string;
    goalReset: string;
    goalCancel: string;
    goalSave: string;
  }
> = {
  bm: {
    greetSub: "Selamat kembali",
    greetName: "Hai, Pelajar",
    heroLabel: "Sasaran esei",
    heroTitle: (count, milestone) => `${count} drpd ${milestone} esei`,
    streakChip: (streak) => `🔥 ${streak} hari berturut-turut`,
    ringDone: "selesai",
    senaraiLinkText: "Lihat semua esei",
    senaraiLinkCount: (n) => `${n} rekod`,
    calendarTitle: "Kalendar",
    celebTitle: "Berturut-turut!",
    celebBody: (streak) => `Anda telah menilai esei ${streak} hari berturut-turut. Teruskan!`,
    celebContinue: "Teruskan",
    goalEditLabel: "Tetapkan sasaran esei",
    goalModalTitle: "Tetapkan sasaran esei anda",
    goalModalSub: "Pilih sasaran bilangan esei. Selepas dicapai, sasaran akan meningkat automatik dalam kelipan 5, seperti biasa.",
    goalUnit: "esei · kelipan 5",
    goalReset: "Tetapkan semula automatik",
    goalCancel: "Batal",
    goalSave: "Simpan",
  },
  english: {
    greetSub: "Welcome back",
    greetName: "Hi there",
    heroLabel: "Essay goal",
    heroTitle: (count, milestone) => `${count} of ${milestone} essays`,
    streakChip: (streak) => `🔥 ${streak} day streak`,
    ringDone: "done",
    senaraiLinkText: "View all essays",
    senaraiLinkCount: (n) => `${n} record${n === 1 ? "" : "s"}`,
    calendarTitle: "Calendar",
    celebTitle: "Day Streak!",
    celebBody: (streak) => `You've had an essay marked ${streak} days in a row. Keep it up!`,
    celebContinue: "Continue",
    goalEditLabel: "Set your essay goal",
    goalModalTitle: "Set your essay goal",
    goalModalSub: "Pick a target essay count. Once you pass it, the goal keeps rising in steps of 5, just like today.",
    goalUnit: "essays · steps of 5",
    goalReset: "Reset to automatic",
    goalCancel: "Cancel",
    goalSave: "Save",
  },
};

const STAT_COPY: Record<
  Subject,
  {
    avgLabel: string;
    avgDelta: (d: number) => string;
    avgFlat: string;
    avgEmpty: string;
    bestLabel: string;
    bestEmpty: string;
    weakLabel: string;
    weakSub: (p: number) => string;
    weakEmpty: string;
    upLabel: string;
    upSub: string;
    upEmpty: string;
  }
> = {
  bm: {
    avgLabel: "Skor Purata",
    avgDelta: (d) => `${d >= 0 ? "↑" : "↓"} ${Math.abs(d)}% berbanding sebelumnya`,
    avgFlat: "Purata keseluruhan",
    avgEmpty: "Belum ada data",
    bestLabel: "Skor Tertinggi",
    bestEmpty: "Belum ada data",
    weakLabel: "Bidang Terlemah",
    weakSub: (p) => `purata ${p}%`,
    weakEmpty: "Belum ada data",
    upLabel: "Peningkatan",
    upSub: "sejak esei pertama",
    upEmpty: "Belum ada data",
  },
  english: {
    avgLabel: "Average Score",
    avgDelta: (d) => `${d >= 0 ? "↑" : "↓"} ${Math.abs(d)}% vs earlier essays`,
    avgFlat: "Overall average",
    avgEmpty: "No data yet",
    bestLabel: "Highest Score",
    bestEmpty: "No data yet",
    weakLabel: "Weakest Area",
    weakSub: (p) => `avg ${p}%`,
    weakEmpty: "No data yet",
    upLabel: "Improvement",
    upSub: "since your first essay",
    upEmpty: "No data yet",
  },
};

/** Per-criterion accent color for the Trend Markah tabs/chart, following
 * the mapping set out in the design spec. */
function criteriaColor(key: CriteriaKey, colors: ThemeColors): string {
  switch (key) {
    case "keseluruhan":
      return colors.skyRing;
    case "criterion1":
      return colors.pinkRing;
    case "criterion2":
      return colors.lavRing;
    case "criterion3":
      return colors.mintRing;
    case "criterion4":
      return colors.butterRing;
  }
}

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const RING_SIZE = 76;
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
  const { unreadCount } = useNotifications();
  const [items, setItems] = useState<HistoryItem[]>([]);
  const [range, setRange] = useState<TimeRange>("30d");
  const [trendCriteria, setTrendCriteria] = useState<CriteriaKey>("keseluruhan");

  // The trend/donut/calendar cards scope to whichever folder tab is
  // active; the hero ring, goal, subtitle, and streak stay combined
  // app-wide totals (see HOME_COPY comment above).
  const [tab, setTab] = useState<HomeTab>("english");
  const { counts } = useBank();
  const { lang, progress } = usePractice();
  const practiceSubject = isSubjectId(tab) ? tab : null;
  // Drives the essay cards; on a practice tab only its language matters.
  const perfSubject: Subject = isSubjectId(tab) ? (lang === "ms" ? "bm" : "english") : tab;
  const tabs = useMemo<{ id: HomeTab; label: string }[]>(
    () => [
      ...SUBJECT_ORDER.map((s) => ({ id: s, label: SUBJECT_LABELS[s] })),
      ...SUBJECTS.filter((s) => s.id in counts || Object.keys(progress).some((id) => id.startsWith(s.prefix))).map((s) => ({
        id: s.id,
        label: subjectName(s.id, lang),
      })),
    ],
    [counts, progress, lang]
  );

  const [customGoal, setCustomGoal] = useState<number | null>(null);
  const [goalModalVisible, setGoalModalVisible] = useState(false);
  const [goalDraft, setGoalDraft] = useState(GOAL_MIN);

  useEffect(() => {
    AsyncStorage.getItem(CUSTOM_GOAL_KEY).then((raw) => {
      const parsed = raw ? parseInt(raw, 10) : NaN;
      if (!isNaN(parsed) && parsed > 0) setCustomGoal(parsed);
    });
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadHistory().then(setItems);
    }, [])
  );

  const perfItems = useMemo(() => filterBySubject(items, perfSubject), [items, perfSubject]);
  const rangedItems = useMemo(() => filterHistory(perfItems, range, "Semua"), [perfItems, range]);
  const chartPoints = useMemo(() => buildChartPoints(rangedItems, trendCriteria), [rangedItems, trendCriteria]);
  const bandCounts = useMemo(() => countByBand(perfItems), [perfItems]);
  const itemsByDay = useMemo(() => groupByDay(perfItems), [perfItems]);

  const latestPoint = chartPoints.length > 0 ? chartPoints[chartPoints.length - 1] : null;
  const trendDelta =
    chartPoints.length > 1 ? Math.round(chartPoints[chartPoints.length - 1].percent - chartPoints[0].percent) : null;

  // Chronological (oldest-first) view of every item for this subject --
  // used by the Peningkatan stat, which is a stable app-wide summary
  // independent of whatever range/criteria the trend chart is showing.
  const chronoAll = useMemo(
    () => [...perfItems].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()),
    [perfItems]
  );

  const avgPercent = useMemo(
    () =>
      perfItems.length > 0
        ? Math.round(perfItems.reduce((sum, item) => sum + criteriaPercent(item, "keseluruhan"), 0) / perfItems.length)
        : null,
    [perfItems]
  );

  const avgTrendDelta = useMemo(() => {
    if (chronoAll.length < 4) return null;
    const mid = Math.floor(chronoAll.length / 2);
    const avg = (arr: HistoryItem[]) => arr.reduce((sum, item) => sum + criteriaPercent(item, "keseluruhan"), 0) / arr.length;
    return Math.round(avg(chronoAll.slice(mid)) - avg(chronoAll.slice(0, mid)));
  }, [chronoAll]);

  // Last handful of overall scores, oldest-first, purely for the Skor
  // Purata card's sparkline -- a quiet visual echo, not a substitute for
  // the full Trend Markah chart below.
  const sparklineValues = useMemo(
    () => chronoAll.slice(-8).map((item) => criteriaPercent(item, "keseluruhan")),
    [chronoAll]
  );

  const best = useMemo(() => personalBest(perfItems), [perfItems]);
  const weakest = useMemo(() => weakestCriterion(perfItems), [perfItems]);
  const overallDelta =
    chronoAll.length >= 2
      ? Math.round(criteriaPercent(chronoAll[chronoAll.length - 1], "keseluruhan") - criteriaPercent(chronoAll[0], "keseluruhan"))
      : null;

  const milestone = customGoal && customGoal > items.length ? customGoal : nextMilestone(items.length);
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

  // Streak celebration: auto-shows once the first time `streak` exceeds
  // whatever was last persisted as "seen" -- the hero card stays tappable
  // at any time to reopen it on demand, independent of this check.
  const [celebVisible, setCelebVisible] = useState(false);
  useEffect(() => {
    if (items.length === 0) return;
    let cancelled = false;
    (async () => {
      const raw = await AsyncStorage.getItem(LAST_SEEN_STREAK_KEY);
      const lastSeen = raw ? parseInt(raw, 10) || 0 : 0;
      if (!cancelled && streak > lastSeen && streak > 0) {
        setCelebVisible(true);
        await AsyncStorage.setItem(LAST_SEEN_STREAK_KEY, String(streak));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [streak, items.length]);

  const openGoalModal = () => {
    setGoalDraft(Math.max(milestone, GOAL_MIN));
    setGoalModalVisible(true);
  };

  const handleGoalSave = async () => {
    setCustomGoal(goalDraft);
    await AsyncStorage.setItem(CUSTOM_GOAL_KEY, String(goalDraft));
    setGoalModalVisible(false);
  };

  const handleGoalReset = async () => {
    setCustomGoal(null);
    await AsyncStorage.removeItem(CUSTOM_GOAL_KEY);
    setGoalModalVisible(false);
  };

  const styles = useMemo(() => createStyles(colors, isDark), [colors, isDark]);
  const homeCopy = HOME_COPY[perfSubject];
  const statCopy = STAT_COPY[perfSubject];
  const ringPercent = milestone > 0 ? Math.round((displayCount / milestone) * 100) : 0;

  const rangeChips = (color: string, onColor: string) => (
    <View style={styles.rangeRow}>
      {TIME_RANGES.map((r) => (
        <TouchableOpacity
          key={r}
          style={[styles.rangeChip, range === r && { backgroundColor: color }]}
          onPress={() => setRange(r)}
          activeOpacity={0.85}
          accessibilityRole="tab"
          accessibilityState={{ selected: range === r }}
        >
          <Text style={[styles.rangeChipText, { color: range === r ? onColor : colors.subtleText }]}>
            {perfSubject === "bm" ? TIME_RANGE_LABELS[r] : RANGE_LABELS_EN[r]}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style={isDark ? "light" : "dark"} />
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.topbar}>
          <View style={styles.who}>
            <LinearGradient colors={[colors.heroA, colors.heroB]} style={styles.avatar}>
              <Text style={styles.avatarText}>AZ</Text>
            </LinearGradient>
            <View>
              <Text style={styles.greetSub}>{homeCopy.greetSub}</Text>
              <Text style={styles.greetName}>{homeCopy.greetName}</Text>
            </View>
          </View>
          <TouchableOpacity
            style={styles.bell}
            activeOpacity={0.8}
            onPress={() => navigation.navigate("Notifications")}
            accessibilityRole="button"
            accessibilityLabel={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : "Notifications"}
          >
            <Feather name="bell" size={17} color={colors.subtleText} />
            {unreadCount > 0 && <View style={[styles.bellBadge, { backgroundColor: colors.dangerRing }]} />}
          </TouchableOpacity>
        </View>

        <View style={styles.heroWrap}>
          {/* Plain (non-touchable) gradient container -- the streak tap
              and goal-edit tap are two separate sibling TouchableOpacitys
              below, not nested inside each other or inside this, since a
              Touchable nested inside another Touchable has its press
              silently swallowed by the outer one (see Senarai's delete
              button fix). */}
          <LinearGradient colors={[colors.heroA, colors.heroB]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
            <Ionicons name="flame" size={110} color={colors.heroText} style={styles.heroDecoration} />
            <TouchableOpacity
              style={styles.heroCopy}
              activeOpacity={0.8}
              onPress={() => setCelebVisible(true)}
              accessibilityRole="button"
              accessibilityLabel={homeCopy.streakChip(streak)}
            >
              <Text style={styles.heroLabel}>{homeCopy.heroLabel}</Text>
              <Text style={styles.heroTitle}>{homeCopy.heroTitle(displayCount, milestone)}</Text>
              <View style={styles.streakChip}>
                <Text style={styles.streakChipText}>{homeCopy.streakChip(streak)}</Text>
              </View>
            </TouchableOpacity>

            <View style={styles.ringWrap}>
              <Svg width={RING_SIZE} height={RING_SIZE}>
                <Circle
                  cx={RING_SIZE / 2}
                  cy={RING_SIZE / 2}
                  r={RING_RADIUS}
                  stroke={isDark ? "rgba(0,0,0,0.22)" : "rgba(255,255,255,0.5)"}
                  strokeWidth={RING_STROKE}
                  fill="none"
                />
                <AnimatedCircle
                  cx={RING_SIZE / 2}
                  cy={RING_SIZE / 2}
                  r={RING_RADIUS}
                  stroke={colors.heroRing}
                  strokeWidth={RING_STROKE}
                  fill="none"
                  strokeLinecap="round"
                  strokeDasharray={RING_CIRCUMFERENCE}
                  strokeDashoffset={ringAnim}
                  rotation={-90}
                  origin={`${RING_SIZE / 2}, ${RING_SIZE / 2}`}
                />
              </Svg>
              <View style={styles.ringCenter}>
                <Text style={styles.ringNum}>{ringPercent}%</Text>
                <Text style={styles.ringSub}>{homeCopy.ringDone}</Text>
              </View>
              <TouchableOpacity
                style={[styles.goalEditButton, { borderColor: colors.heroRing }]}
                activeOpacity={0.8}
                onPress={openGoalModal}
                hitSlop={6}
                accessibilityRole="button"
                accessibilityLabel={homeCopy.goalEditLabel}
              >
                <Feather name="target" size={13} color={colors.heroRing} />
              </TouchableOpacity>
            </View>
          </LinearGradient>

          {celebVisible && (
            <StreakCelebrationOverlay
              streak={streak}
              copy={homeCopy}
              reduceMotion={reduceMotion}
              onClose={() => setCelebVisible(false)}
            />
          )}

          {goalModalVisible && (
            <GoalModal
              copy={homeCopy}
              draft={goalDraft}
              hasCustomGoal={customGoal !== null}
              onDecrease={() => setGoalDraft((v) => Math.max(GOAL_MIN, v - GOAL_STEP))}
              onIncrease={() => setGoalDraft((v) => v + GOAL_STEP)}
              onReset={handleGoalReset}
              onCancel={() => setGoalModalVisible(false)}
              onSave={handleGoalSave}
            />
          )}
        </View>

        <SubjectTabs tabs={tabs} value={tab} onChange={setTab} />

        {practiceSubject ? (
          <PracticeStats subject={practiceSubject} range={range} rangeChips={rangeChips} />
        ) : (
          <>
            <View style={styles.statGrid}>
              <View style={[styles.statCard, { backgroundColor: colors.mintBg }]}>
                <View style={styles.statHead}>
                  <Text style={[styles.statName, { color: colors.mintDeep }]}>{statCopy.avgLabel}</Text>
                  <View style={[styles.statIcon, { backgroundColor: isDark ? "rgba(0,0,0,0.2)" : "rgba(255,255,255,0.55)" }]}>
                    <Feather name="trending-up" size={13} color={colors.mintDeep} />
                  </View>
                </View>
                {avgPercent !== null ? (
                  <>
                    <Text style={styles.statValue}>
                      {avgPercent}
                      <Text style={styles.statUnit}>%</Text>
                    </Text>
                    <Text
                      style={[
                        styles.statDelta,
                        { color: avgTrendDelta !== null ? (avgTrendDelta >= 0 ? colors.mintDeep : colors.dangerDeep) : colors.subtleText },
                      ]}
                    >
                      {avgTrendDelta !== null ? statCopy.avgDelta(avgTrendDelta) : statCopy.avgFlat}
                    </Text>
                    {sparklineValues.length >= 2 && (
                      <Sparkline values={sparklineValues} color={colors.mintRing} />
                    )}
                  </>
                ) : (
                  <Text style={styles.statEmpty}>{statCopy.avgEmpty}</Text>
                )}
              </View>

              <View style={[styles.statCard, { backgroundColor: colors.butterBg }]}>
                <View style={styles.statHead}>
                  <Text style={[styles.statName, { color: colors.butterDeep }]}>{statCopy.bestLabel}</Text>
                  <View style={[styles.statIcon, { backgroundColor: isDark ? "rgba(0,0,0,0.2)" : "rgba(255,255,255,0.55)" }]}>
                    <Feather name="award" size={13} color={colors.butterDeep} />
                  </View>
                </View>
                {best ? (
                  <>
                    <Text style={styles.statValue}>
                      {Math.round(best.percent)}
                      <Text style={styles.statUnit}>%</Text>
                    </Text>
                    <View style={styles.statBarTrack}>
                      <View
                        style={[
                          styles.statBarFill,
                          { width: `${Math.min(100, Math.round(best.percent))}%`, backgroundColor: colors.butterRing },
                        ]}
                      />
                    </View>
                    <Text style={styles.statSub} numberOfLines={1}>
                      {essayTitle(best.item)}
                    </Text>
                  </>
                ) : (
                  <Text style={styles.statEmpty}>{statCopy.bestEmpty}</Text>
                )}
              </View>

              <View style={[styles.statCard, { backgroundColor: colors.dangerBg }]}>
                <View style={styles.statHead}>
                  <Text style={[styles.statName, { color: colors.dangerDeep }]}>{statCopy.weakLabel}</Text>
                  <View style={[styles.statIcon, { backgroundColor: isDark ? "rgba(0,0,0,0.2)" : "rgba(255,255,255,0.55)" }]}>
                    <Feather name="alert-circle" size={13} color={colors.dangerDeep} />
                  </View>
                </View>
                {weakest ? (
                  <>
                    <Text style={styles.statValue} numberOfLines={1}>
                      {CRITERIA_LABELS[perfSubject][weakest.criteria]}
                    </Text>
                    <View style={styles.statBarTrack}>
                      <View
                        style={[
                          styles.statBarFill,
                          { width: `${Math.min(100, Math.round(weakest.avgPercent))}%`, backgroundColor: colors.dangerRing },
                        ]}
                      />
                    </View>
                    <Text style={styles.statSub}>{statCopy.weakSub(Math.round(weakest.avgPercent))}</Text>
                  </>
                ) : (
                  <Text style={styles.statEmpty}>{statCopy.weakEmpty}</Text>
                )}
              </View>

              <View style={[styles.statCard, styles.statCardDecorated, { backgroundColor: colors.lavBg }]}>
                <Ionicons
                  name="rocket"
                  size={84}
                  color={colors.lavRing}
                  style={styles.statDecoration}
                />
                <View style={styles.statHead}>
                  <Text style={[styles.statName, { color: colors.lavDeep }]}>{statCopy.upLabel}</Text>
                  <View style={[styles.statIcon, { backgroundColor: isDark ? "rgba(0,0,0,0.2)" : "rgba(255,255,255,0.55)" }]}>
                    <Feather name="bar-chart-2" size={13} color={colors.lavDeep} />
                  </View>
                </View>
                {overallDelta !== null ? (
                  <>
                    <Text style={styles.statValue}>
                      {overallDelta >= 0 ? "+" : ""}
                      {overallDelta}
                      <Text style={styles.statUnit}>%</Text>
                    </Text>
                    <Text style={styles.statSub}>{statCopy.upSub}</Text>
                  </>
                ) : (
                  <Text style={styles.statEmpty}>{statCopy.upEmpty}</Text>
                )}
              </View>
            </View>

            <View style={styles.card}>
              <View style={styles.cardHeadRow}>
                <Text style={styles.cardTitle}>{PERF_COPY[perfSubject].trendTitle}</Text>
                {rangeChips(colors.skyRing, colors.surface)}
              </View>

              <View style={styles.critTabsRow}>
                {CRITERIA_ORDER.map((key) => {
                  const active = trendCriteria === key;
                  const color = criteriaColor(key, colors);
                  return (
                    <TouchableOpacity
                      key={key}
                      style={[styles.critTab, active && { backgroundColor: color }]}
                      onPress={() => setTrendCriteria(key)}
                      activeOpacity={0.85}
                      accessibilityRole="tab"
                      accessibilityState={{ selected: active }}
                    >
                      <View style={[styles.critTabDot, { backgroundColor: active ? colors.surface : color }]} />
                      <Text style={[styles.critTabText, { color: active ? colors.surface : colors.subtleText }]}>
                        {CRITERIA_LABELS[perfSubject][key]}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <ScoreLineChart points={chartPoints} subject={perfSubject} lineColor={criteriaColor(trendCriteria, colors)} />

              {latestPoint && (
                <View style={styles.trendLatestRow}>
                  <Text style={styles.trendLatest}>
                    {Math.round(latestPoint.percent)}% {perfSubject === "bm" ? "terkini" : "latest"} ·{" "}
                    {latestPoint.date.toLocaleDateString(LOCALE[perfSubject], { day: "numeric", month: "short" })}
                  </Text>
                  {trendDelta !== null && (
                    <View
                      style={[
                        styles.trendDeltaBadge,
                        { backgroundColor: trendDelta >= 0 ? colors.mintBg : colors.dangerBg },
                      ]}
                    >
                      <Feather
                        name={trendDelta >= 0 ? "arrow-up" : "arrow-down"}
                        size={10}
                        color={trendDelta >= 0 ? colors.mintDeep : colors.dangerDeep}
                      />
                      <Text
                        style={[
                          styles.trendDeltaText,
                          { color: trendDelta >= 0 ? colors.mintDeep : colors.dangerDeep },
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
                subject={perfSubject}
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
                <Feather name="list" size={16} color={colors.heroRing} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.senaraiLinkText}>{homeCopy.senaraiLinkText}</Text>
                <Text style={styles.senaraiLinkCount}>{homeCopy.senaraiLinkCount(items.length)}</Text>
              </View>
              <Feather name="chevron-right" size={18} color={colors.subtleText} />
            </TouchableOpacity>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

/** Subject tabs in a sideways-scrolling row, edge to edge. The picked tab
 * is kept in view. */
function SubjectTabs({
  tabs,
  value,
  onChange,
}: {
  tabs: { id: HomeTab; label: string }[];
  value: HomeTab;
  onChange: (t: HomeTab) => void;
}) {
  const scroller = useRef<ScrollView>(null);
  const lefts = useRef<Partial<Record<HomeTab, number>>>({});
  return (
    <ScrollView
      ref={scroller}
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{ marginHorizontal: -20, flexGrow: 0 }}
      contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}
      accessibilityRole="tablist"
    >
      {tabs.map((t) => (
        <View key={t.id} onLayout={(e) => (lefts.current[t.id] = e.nativeEvent.layout.x)}>
          <SubjectTab
            tab={t}
            active={t.id === value}
            onPress={() => {
              onChange(t.id);
              scroller.current?.scrollTo({ x: Math.max(0, (lefts.current[t.id] ?? 0) - 60), animated: true });
            }}
          />
        </View>
      ))}
    </ScrollView>
  );
}

function SubjectTab({ tab, active, onPress }: { tab: { id: HomeTab; label: string }; active: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  const palette = useSubjectPalette(isSubjectId(tab.id) ? tab.id : "biologi");
  const bg = isSubjectId(tab.id) ? palette.accent : colors.heroRing;
  const fg = isSubjectId(tab.id) ? palette.onAccent : colors.surface;
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.85}
      accessibilityRole="tab"
      accessibilityState={{ selected: active }}
      style={{
        minHeight: 40,
        justifyContent: "center",
        paddingHorizontal: 16,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: active ? bg : colors.border,
        backgroundColor: active ? bg : colors.surface,
      }}
    >
      <Text style={{ fontSize: 13, fontFamily: fontFamily.quicksand.bold, color: active ? fg : colors.subtleText }}>{tab.label}</Text>
    </TouchableOpacity>
  );
}

/** Duolingo-style streak celebration: pops in over the hero card with a
 * spring scale + rotate on the flame, a handful of falling confetti
 * emoji, and a dismiss button. Animation is skipped entirely under
 * Reduce Motion -- the card just appears/disappears. */
function StreakCelebrationOverlay({
  streak,
  copy,
  reduceMotion,
  onClose,
}: {
  streak: number;
  copy: (typeof HOME_COPY)[Subject];
  reduceMotion: boolean;
  onClose: () => void;
}) {
  const { colors } = useTheme();
  const styles = useMemo(() => createOverlayStyles(colors), [colors]);

  const scale = useRef(new Animated.Value(reduceMotion ? 1 : 0.3)).current;
  const rotate = useRef(new Animated.Value(reduceMotion ? 0 : -8)).current;
  const CONFETTI_COUNT = 8;
  const CONFETTI_EMOJI = ["🎉", "⭐", "🎊", "✨"];
  const confetti = useRef(
    Array.from({ length: CONFETTI_COUNT }, () => ({
      translateY: new Animated.Value(0),
      opacity: new Animated.Value(reduceMotion ? 0 : 1),
    }))
  ).current;

  useEffect(() => {
    if (reduceMotion) return;
    Animated.parallel([
      Animated.spring(scale, { toValue: 1, useNativeDriver: true, friction: 5, tension: 60 }),
      Animated.timing(rotate, { toValue: 0, duration: 500, useNativeDriver: true }),
    ]).start();

    confetti.forEach((c, i) => {
      const duration = 1300 + (i % 4) * 100;
      const delay = i * 60;
      Animated.timing(c.translateY, {
        toValue: 130 + (i % 3) * 20,
        duration,
        delay,
        useNativeDriver: true,
      }).start();
      Animated.timing(c.opacity, {
        toValue: 0,
        duration,
        delay,
        useNativeDriver: true,
      }).start();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduceMotion]);

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.celebCard}>
          {!reduceMotion &&
            confetti.map((c, i) => (
              <Animated.Text
                key={i}
                style={[
                  styles.confetti,
                  {
                    left: 16 + ((i * 41) % 220),
                    opacity: c.opacity,
                    transform: [{ translateY: c.translateY }],
                  },
                ]}
              >
                {CONFETTI_EMOJI[i % CONFETTI_EMOJI.length]}
              </Animated.Text>
            ))}

          <Animated.Text
            style={[
              styles.celebFlame,
              {
                transform: [
                  { scale },
                  { rotate: rotate.interpolate({ inputRange: [-8, 0], outputRange: ["-8deg", "0deg"] }) },
                ],
              },
            ]}
          >
            🔥
          </Animated.Text>
          <Text style={styles.celebCount}>{streak}</Text>
          <Text style={styles.celebTitle}>{copy.celebTitle}</Text>
          <Text style={styles.celebBody}>{copy.celebBody(streak)}</Text>
          <TouchableOpacity style={styles.celebBtn} onPress={onClose} activeOpacity={0.85} accessibilityRole="button">
            <Text style={styles.celebBtnText}>{copy.celebContinue}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

/** Lets the user pick a custom essay-count goal in steps of GOAL_STEP,
 * overriding nextMilestone()'s automatic "next multiple of 5" until the
 * essay count catches up to it (see the milestone calc in HomeScreen). */
function GoalModal({
  copy,
  draft,
  hasCustomGoal,
  onDecrease,
  onIncrease,
  onReset,
  onCancel,
  onSave,
}: {
  copy: (typeof HOME_COPY)[Subject];
  draft: number;
  hasCustomGoal: boolean;
  onDecrease: () => void;
  onIncrease: () => void;
  onReset: () => void;
  onCancel: () => void;
  onSave: () => void;
}) {
  const { colors } = useTheme();
  const styles = useMemo(() => createGoalModalStyles(colors), [colors]);

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.overlay}>
        <View style={styles.card}>
          <View style={[styles.icon, { backgroundColor: colors.mintBg }]}>
            <Feather name="target" size={20} color={colors.mintDeep} />
          </View>
          <Text style={styles.title}>{copy.goalModalTitle}</Text>
          <Text style={styles.sub}>{copy.goalModalSub}</Text>

          <View style={styles.stepperRow}>
            <TouchableOpacity
              style={[styles.stepperBtn, { backgroundColor: colors.panel }]}
              onPress={onDecrease}
              activeOpacity={0.8}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={`-${GOAL_STEP}`}
              disabled={draft <= GOAL_MIN}
            >
              <Feather name="minus" size={16} color={draft <= GOAL_MIN ? colors.faintText : colors.text} />
            </TouchableOpacity>
            <Text style={styles.stepperVal}>{draft}</Text>
            <TouchableOpacity
              style={[styles.stepperBtn, { backgroundColor: colors.panel }]}
              onPress={onIncrease}
              activeOpacity={0.8}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={`+${GOAL_STEP}`}
            >
              <Feather name="plus" size={16} color={colors.text} />
            </TouchableOpacity>
          </View>
          <Text style={styles.stepperCap}>{copy.goalUnit}</Text>

          {hasCustomGoal && (
            <TouchableOpacity onPress={onReset} accessibilityRole="button">
              <Text style={[styles.resetLink, { color: colors.heroRing }]}>{copy.goalReset}</Text>
            </TouchableOpacity>
          )}

          <View style={styles.btnRow}>
            <TouchableOpacity
              style={[styles.btn, { backgroundColor: colors.panel }]}
              onPress={onCancel}
              activeOpacity={0.85}
              accessibilityRole="button"
            >
              <Text style={[styles.btnText, { color: colors.text }]}>{copy.goalCancel}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.btn, { backgroundColor: colors.heroRing }]}
              onPress={onSave}
              activeOpacity={0.85}
              accessibilityRole="button"
            >
              <Text style={[styles.btnText, { color: "#fff" }]}>{copy.goalSave}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const createGoalModalStyles = (colors: ThemeColors) =>
  StyleSheet.create(withFontFamily({
    overlay: {
      flex: 1,
      backgroundColor: "rgba(20, 26, 18, 0.55)",
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 40,
      paddingHorizontal: 20,
    },
    card: {
      backgroundColor: colors.surface,
      borderRadius: 24,
      paddingVertical: 22,
      paddingHorizontal: 20,
      width: "100%",
      maxWidth: 280,
    },
    icon: {
      width: 40,
      height: 40,
      borderRadius: 14,
      alignItems: "center",
      justifyContent: "center",
      alignSelf: "center",
      marginBottom: 10,
    },
    title: {
      fontSize: 15,
      fontFamily: fontFamily.quicksand.bold,
      color: colors.text,
      textAlign: "center",
      marginBottom: 4,
    },
    sub: {
      fontSize: 11,
      color: colors.subtleText,
      textAlign: "center",
      lineHeight: 16,
      marginBottom: 16,
    },
    stepperRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 18,
      marginBottom: 4,
    },
    stepperBtn: {
      width: 38,
      height: 38,
      borderRadius: 13,
      alignItems: "center",
      justifyContent: "center",
    },
    stepperVal: {
      fontSize: 26,
      fontFamily: fontFamily.quicksand.bold,
      color: colors.text,
      minWidth: 64,
      textAlign: "center",
    },
    stepperCap: {
      fontSize: 10,
      fontWeight: "700",
      color: colors.faintText,
      textAlign: "center",
      marginBottom: 16,
    },
    resetLink: {
      fontSize: 11,
      fontWeight: "700",
      textAlign: "center",
      marginBottom: 14,
    },
    btnRow: {
      flexDirection: "row",
      gap: 8,
    },
    btn: {
      flex: 1,
      paddingVertical: 11,
      borderRadius: 14,
      alignItems: "center",
    },
    btnText: {
      fontSize: 12.5,
      fontFamily: fontFamily.quicksand.bold,
    },
  }));

const createOverlayStyles = (colors: ThemeColors) =>
  StyleSheet.create(withFontFamily({
    overlay: {
      // Rendered inside a <Modal>, which paints in its own layer above the
      // whole screen (native: a separate UIWindow/window; web: a portal) --
      // sidesteps the sibling-paint-order clipping that a plain absolutely
      // positioned View scoped to the hero card ran into, where later
      // siblings in the ScrollView (the stat grid) painted over the lower
      // half of the celebration card.
      flex: 1,
      backgroundColor: "rgba(20, 26, 18, 0.55)",
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 40,
      paddingHorizontal: 20,
    },
    celebCard: {
      backgroundColor: colors.surface,
      borderRadius: 24,
      paddingVertical: 24,
      paddingHorizontal: 20,
      alignItems: "center",
      maxWidth: 260,
      width: "100%",
      overflow: "hidden",
      position: "relative",
    },
    confetti: {
      position: "absolute",
      top: -6,
      fontSize: 16,
    },
    celebFlame: {
      fontSize: 48,
      lineHeight: 54,
    },
    celebCount: {
      fontSize: 30,
      fontFamily: fontFamily.quicksand.bold,
      color: colors.butterDeep,
      marginTop: 4,
    },
    celebTitle: {
      fontSize: 16,
      fontFamily: fontFamily.quicksand.bold,
      color: colors.text,
      marginTop: 2,
      marginBottom: 6,
    },
    celebBody: {
      fontSize: 12.5,
      color: colors.subtleText,
      textAlign: "center",
      lineHeight: 18,
      marginBottom: 16,
    },
    celebBtn: {
      backgroundColor: colors.heroRing,
      borderRadius: 14,
      paddingVertical: 12,
      alignItems: "center",
      width: "100%",
    },
    celebBtnText: {
      fontSize: 13.5,
      fontFamily: fontFamily.quicksand.bold,
      color: "#fff",
    },
  }));

const createStyles = (colors: ThemeColors, isDark: boolean) =>
  StyleSheet.create(withFontFamily({
    safeArea: {
      flex: 1,
      backgroundColor: colors.background,
    },
    scrollContent: {
      padding: 20,
      paddingTop: 16,
      paddingBottom: 110,
      gap: 14,
    },
    topbar: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    who: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
    },
    avatar: {
      width: 40,
      height: 40,
      borderRadius: 14,
      alignItems: "center",
      justifyContent: "center",
    },
    avatarText: {
      fontSize: 15,
      fontFamily: fontFamily.quicksand.bold,
      color: colors.heroText,
    },
    greetSub: {
      fontSize: 11.5,
      fontWeight: "600",
      color: colors.subtleText,
    },
    greetName: {
      fontSize: 15.5,
      fontFamily: fontFamily.quicksand.bold,
      color: colors.text,
    },
    bell: {
      width: 38,
      height: 38,
      borderRadius: 13,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: "center",
      justifyContent: "center",
    },
    bellBadge: {
      position: "absolute",
      top: 7,
      right: 8,
      width: 8,
      height: 8,
      borderRadius: 4,
      borderWidth: 1.5,
      borderColor: colors.surface,
    },
    heroWrap: {
      position: "relative",
    },
    hero: {
      flexDirection: "row",
      alignItems: "center",
      gap: 16,
      borderRadius: 26,
      padding: 18,
      overflow: "hidden",
      position: "relative",
    },
    heroDecoration: {
      position: "absolute",
      right: -14,
      bottom: -16,
      opacity: 0.14,
    },
    heroCopy: {
      flex: 1,
    },
    heroLabel: {
      fontSize: 11.5,
      fontWeight: "700",
      color: colors.heroText,
      opacity: 0.75,
      textTransform: "uppercase",
      letterSpacing: 0.6,
    },
    heroTitle: {
      fontSize: 18,
      fontFamily: fontFamily.quicksand.bold,
      color: colors.heroText,
      marginTop: 4,
      marginBottom: 10,
    },
    streakChip: {
      alignSelf: "flex-start",
      backgroundColor: isDark ? "rgba(0,0,0,0.22)" : "rgba(255,255,255,0.5)",
      borderRadius: 999,
      paddingHorizontal: 12,
      paddingVertical: 6,
    },
    streakChipText: {
      fontSize: 12,
      fontFamily: fontFamily.quicksand.bold,
      color: colors.heroText,
    },
    ringWrap: {
      width: RING_SIZE,
      height: RING_SIZE,
      alignItems: "center",
      justifyContent: "center",
    },
    ringCenter: {
      position: "absolute",
      alignItems: "center",
      justifyContent: "center",
    },
    ringNum: {
      fontSize: 18,
      fontFamily: fontFamily.quicksand.bold,
      color: colors.heroText,
    },
    ringSub: {
      fontSize: 9,
      fontWeight: "700",
      color: colors.heroText,
      opacity: 0.7,
    },
    goalEditButton: {
      position: "absolute",
      top: -8,
      right: -8,
      width: 24,
      height: 24,
      borderRadius: 9,
      backgroundColor: colors.surface,
      borderWidth: 1.5,
      alignItems: "center",
      justifyContent: "center",
      shadowColor: "#000",
      shadowOpacity: 0.18,
      shadowRadius: 5,
      shadowOffset: { width: 0, height: 2 },
      elevation: 3,
    },
    statGrid: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 12,
    },
    statCard: {
      flexBasis: "47%",
      flexGrow: 1,
      borderRadius: 22,
      padding: 15,
      minHeight: 100,
      gap: 8,
    },
    statCardDecorated: {
      overflow: "hidden",
      position: "relative",
    },
    statDecoration: {
      position: "absolute",
      right: -10,
      bottom: -12,
      opacity: 0.18,
    },
    statBarTrack: {
      height: 6,
      borderRadius: 999,
      backgroundColor: isDark ? "rgba(0,0,0,0.22)" : "rgba(255,255,255,0.6)",
      overflow: "hidden",
    },
    statBarFill: {
      height: "100%",
      borderRadius: 999,
    },
    statHead: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    statName: {
      fontSize: 11,
      fontFamily: fontFamily.quicksand.bold,
      flexShrink: 1,
    },
    statIcon: {
      width: 26,
      height: 26,
      borderRadius: 9,
      alignItems: "center",
      justifyContent: "center",
      marginLeft: 6,
    },
    statValue: {
      fontSize: 20,
      fontFamily: fontFamily.quicksand.bold,
      color: colors.text,
    },
    statUnit: {
      fontSize: 11,
      fontWeight: "600",
      color: colors.subtleText,
    },
    statDelta: {
      fontSize: 10.5,
      fontWeight: "700",
    },
    statSub: {
      fontSize: 10.5,
      fontWeight: "700",
      color: colors.subtleText,
    },
    statEmpty: {
      fontSize: 12,
      color: colors.subtleText,
      fontStyle: "italic",
    },
    card: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 24,
      padding: 16,
    },
    cardHeadRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      flexWrap: "wrap",
      gap: 8,
      marginBottom: 10,
    },
    cardTitle: {
      fontSize: 14.5,
      fontFamily: fontFamily.quicksand.bold,
      color: colors.text,
    },
    rangeRow: {
      flexDirection: "row",
      gap: 6,
    },
    rangeChip: {
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 999,
      backgroundColor: colors.panel,
    },
    rangeChipText: {
      fontSize: 10.5,
      fontWeight: "700",
    },
    critTabsRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 6,
      marginBottom: 10,
    },
    critTab: {
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
      backgroundColor: colors.panel,
      borderRadius: 999,
      paddingHorizontal: 11,
      paddingVertical: 6,
    },
    critTabDot: {
      width: 7,
      height: 7,
      borderRadius: 4,
    },
    critTabText: {
      fontSize: 10.5,
      fontFamily: fontFamily.quicksand.bold,
    },
    trendLatestRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginTop: 8,
    },
    trendLatest: {
      fontSize: 12.5,
      fontFamily: fontFamily.quicksand.bold,
      color: colors.text,
      flex: 1,
    },
    trendDeltaBadge: {
      flexDirection: "row",
      alignItems: "center",
      gap: 3,
      borderRadius: 999,
      paddingHorizontal: 9,
      paddingVertical: 3,
      marginLeft: 8,
    },
    trendDeltaText: {
      fontSize: 11,
      fontWeight: "700",
    },
    senaraiLink: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 20,
      padding: 14,
    },
    senaraiIcon: {
      width: 34,
      height: 34,
      borderRadius: 12,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.panel,
    },
    senaraiLinkText: {
      fontSize: 14,
      fontFamily: fontFamily.quicksand.bold,
      color: colors.text,
    },
    senaraiLinkCount: {
      fontSize: 12,
      color: colors.subtleText,
      marginTop: 1,
    },
  }));

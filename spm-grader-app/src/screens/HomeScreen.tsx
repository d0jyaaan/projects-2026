/** Home: this week, what to do next, then stats for each subject. */
import React, { useEffect, useMemo, useRef, useState } from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, useWindowDimensions, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Feather, Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import AsyncStorage from "@react-native-async-storage/async-storage";
import PracticeStats from "../components/PracticeStats";
import StreakCelebration from "../components/StreakCelebration";
import { useAuth } from "../context/AuthContext";
import { useNotifications } from "../context/NotificationContext";
import { SkeletonHandoff, SkeletonLine } from "../components/motion";
import { useTheme, ThemeColors } from "../context/ThemeContext";
import EssayStats from "../essays/EssayStats";
import { ESSAY_NAME, ESSAY_SUBJECTS } from "../essays/subjects";
import { useEssays } from "../essays/useEssays";
import useNextSteps from "../hooks/useNextSteps";
import useReducedMotion from "../hooks/useReducedMotion";
import { RootStackParamList } from "../navigation/types";
import { usePractice } from "../practice/PracticeContext";
import { PlantPicture } from "../practice/Plant";
import { useBank } from "../practice/remote";
import useShelf from "../practice/useShelf";
import { BookId, useSubjectPalette } from "../practice/SubjectArt";
import { isSubjectId, subjectName, subjectOf, SUBJECTS } from "../practice/subjects";
import { withFontFamily, fontFamily } from "../theme/typography";
import { computeStreak, dateKey, filterBySubject, itemSubject, TimeRange, TIME_RANGE_LABELS } from "../utils/historyStats";

const TIME_RANGES: TimeRange[] = ["7d", "30d", "90d", "all"];
const RANGE_LABELS_EN: Record<TimeRange, string> = { "7d": "7D", "30d": "30D", "90d": "90D", all: "All" };

// The streak last celebrated, so the overlay opens once per new streak.
const LAST_SEEN_STREAK_KEY = "spm-grader:lastSeenStreak";

const WEEKDAYS = { en: ["M", "T", "W", "T", "F", "S", "S"], ms: ["I", "S", "R", "K", "J", "S", "A"] };

/** Monday to Sunday of the current week. */
function thisWeek(): Date[] {
  const monday = new Date();
  monday.setHours(0, 0, 0, 0);
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i));
}

export default function HomeScreen() {
  const { colors, isDark } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { unreadCount } = useNotifications();
  const { user } = useAuth();
  const { counts } = useBank();
  const { lang, progress, log, ready } = usePractice();
  const { items, loaded } = useEssays();
  const reduceMotion = useReducedMotion();
  const wide = useWindowDimensions().width >= 860;
  const styles = useMemo(() => createStyles(colors, isDark), [colors, isDark]);
  const t = (en: string, ms: string) => (lang === "ms" ? ms : en);
  const [range, setRange] = useState<TimeRange>("30d");
  const [picked, setPicked] = useState<BookId | null>(null);
  const steps = useNextSteps(items);
  const plant = useShelf().plants[0];

  const tabs = useMemo<{ id: BookId; label: string }[]>(
    () => [
      ...ESSAY_SUBJECTS.map((s) => ({ id: s, label: ESSAY_NAME[s] })),
      ...SUBJECTS.filter((s) => s.id in counts || Object.keys(progress).some((id) => id.startsWith(s.prefix))).map((s) => ({
        id: s.id,
        label: subjectName(s.id, lang),
      })),
    ],
    [counts, progress, lang]
  );

  // Until a tab is tapped, show the subject worked on last.
  const lastAnswer = log[log.length - 1];
  const latest: BookId =
    lastAnswer && (!items[0] || lastAnswer.at > new Date(items[0].createdAt).getTime())
      ? (subjectOf(lastAnswer.id) ?? "english")
      : items[0]
        ? itemSubject(items[0])
        : "english";
  const tab = picked ?? latest;

  const activeDays = useMemo(
    () => new Set([...items.map((i) => dateKey(new Date(i.createdAt))), ...log.map((a) => dateKey(new Date(a.at)))]),
    [items, log]
  );
  const streak = computeStreak(activeDays);
  const week = thisWeek();
  const today = dateKey(new Date());
  const weekStart = week[0].getTime();
  const answered = log.filter((a) => a.at >= weekStart).length;
  const marked = items.filter((i) => new Date(i.createdAt).getTime() >= weekStart).length;

  const [celebrating, setCelebrating] = useState(false);
  useEffect(() => {
    if (!loaded || !ready || streak < 1) return;
    let alive = true;
    AsyncStorage.getItem(LAST_SEEN_STREAK_KEY).then((raw) => {
      if (!alive) return;
      const seen = parseInt(raw ?? "", 10) || 0;
      if (streak > seen) setCelebrating(true);
      if (streak !== seen) AsyncStorage.setItem(LAST_SEEN_STREAK_KEY, String(streak));
    });
    return () => {
      alive = false;
    };
  }, [streak, loaded, ready]);

  const firstName = user?.displayName?.trim().split(/\s+/)[0];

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
            {lang === "ms" ? TIME_RANGE_LABELS[r] : RANGE_LABELS_EN[r]}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <StatusBar style={isDark ? "light" : "dark"} />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.topbar}>
          <Text style={styles.greeting} numberOfLines={1}>
            {firstName ? t(`Hi, ${firstName}`, `Hai, ${firstName}`) : t("Home", "Utama")}
          </Text>
          <TouchableOpacity
            style={styles.bell}
            activeOpacity={0.8}
            onPress={() => navigation.navigate("Profile")}
            accessibilityRole="button"
            accessibilityLabel={t("Profile", "Profil")}
          >
            {plant ? <PlantPicture subject={plant.subject} id={plant.id} growth={plant.growth} size={34} close /> : <Feather name="user" size={18} color={colors.subtleText} />}
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.bell}
            activeOpacity={0.8}
            onPress={() => navigation.navigate("Notifications")}
            accessibilityRole="button"
            accessibilityLabel={
              unreadCount > 0 ? t(`Notifications, ${unreadCount} unread`, `Pemberitahuan, ${unreadCount} belum dibaca`) : t("Notifications", "Pemberitahuan")
            }
          >
            <Feather name="bell" size={18} color={colors.subtleText} />
            {unreadCount > 0 && <View style={styles.bellBadge} />}
          </TouchableOpacity>
        </View>

        <View style={[styles.top, wide && styles.topWide]}>
          <LinearGradient
            colors={[colors.heroA, colors.heroB]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.hero, wide && { flex: 1 }]}
          >
            <Ionicons name="flame" size={110} color={colors.heroText} style={styles.heroFlame} />
            <Text style={styles.heroTitle}>
              {streak > 0 ? t(`${streak} day streak`, `${streak} hari berturut-turut`) : t("This week", "Minggu ini")}
            </Text>
            <View style={styles.week}>
              {week.map((d, i) => {
                const key = dateKey(d);
                const on = activeDays.has(key);
                return (
                  <View
                    key={key}
                    style={styles.day}
                    accessible
                    accessibilityLabel={`${d.toLocaleDateString(lang === "ms" ? "ms-MY" : "en-GB", { weekday: "long" })}${on ? t(", practised", ", berlatih") : ""}`}
                  >
                    <View style={[styles.dot, on && styles.dotOn, key === today && !on && styles.dotToday]}>
                      {on && <Feather name="check" size={15} color={colors.surface} />}
                    </View>
                    <Text style={[styles.dayText, key === today && { opacity: 1 }]}>{WEEKDAYS[lang][i]}</Text>
                  </View>
                );
              })}
            </View>
            <View style={styles.weekNumbers}>
              <WeekNumber n={answered} label={t(answered === 1 ? "question answered" : "questions answered", "soalan dijawab")} color={colors.heroText} />
              <WeekNumber n={marked} label={t(marked === 1 ? "essay marked" : "essays marked", "esei dinilai")} color={colors.heroText} />
            </View>
          </LinearGradient>

          {(!loaded || !ready || steps.length > 0) && (
            <SkeletonHandoff
              ready={loaded && ready}
              label={t("Loading", "Memuatkan")}
              style={wide && { flex: 1 }}
              skeleton={
                <View style={styles.next}>
                  <SkeletonLine width={64} height={16} style={{ marginBottom: 10 }} />
                  {[0, 1, 2].map((i) => (
                    <View key={i} style={[styles.step, i > 0 && styles.divider]}>
                      <SkeletonLine width={38} height={38} order={i * 2 + 1} style={{ borderRadius: 12 }} />
                      <SkeletonLine width={i % 2 ? "52%" : "66%"} order={i * 2 + 2} />
                    </View>
                  ))}
                </View>
              }
            >
            <View style={styles.next}>
              <Text style={styles.nextTitle}>{t("Next", "Seterusnya")}</Text>
              {steps.map((s, i) => (
                <TouchableOpacity
                  key={s.id}
                  style={[styles.step, i > 0 && styles.divider]}
                  activeOpacity={0.8}
                  onPress={s.onPress}
                  accessibilityRole="button"
                >
                  <StepIcon subject={s.subject} icon={s.icon} />
                  <Text style={styles.stepText} numberOfLines={2}>
                    {s.text}
                  </Text>
                  <Feather name="chevron-right" size={18} color={colors.subtleText} />
                </TouchableOpacity>
              ))}
            </View>
            </SkeletonHandoff>
          )}
        </View>

        <SubjectTabs tabs={tabs} value={tab} onChange={setPicked} />

        {isSubjectId(tab) ? (
          <PracticeStats subject={tab} range={range} rangeChips={rangeChips} />
        ) : (
          <EssayStats key={tab} subject={tab} items={filterBySubject(items, tab)} range={range} rangeChips={rangeChips} />
        )}
      </ScrollView>
      {celebrating && <StreakCelebration streak={streak} reduceMotion={reduceMotion} onClose={() => setCelebrating(false)} />}
    </SafeAreaView>
  );
}

function WeekNumber({ n, label, color }: { n: number; label: string; color: string }) {
  return (
    <Text style={{ color, fontSize: 13, fontFamily: fontFamily.nunito.bold }}>
      <Text style={{ fontSize: 20, fontFamily: fontFamily.quicksand.bold }}>{n}</Text> {label}
    </Text>
  );
}

function StepIcon({ subject, icon }: { subject: BookId; icon: keyof typeof Feather.glyphMap }) {
  const p = useSubjectPalette(subject);
  return (
    <View style={{ width: 38, height: 38, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: p.tint }}>
      <Feather name={icon} size={17} color={p.accent} />
    </View>
  );
}

/** Subject tabs in a sideways-scrolling row, edge to edge. The picked tab
 * is kept in view. */
function SubjectTabs({
  tabs,
  value,
  onChange,
}: {
  tabs: { id: BookId; label: string }[];
  value: BookId;
  onChange: (t: BookId) => void;
}) {
  const scroller = useRef<ScrollView>(null);
  const lefts = useRef<Partial<Record<BookId, number>>>({});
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

function SubjectTab({ tab, active, onPress }: { tab: { id: BookId; label: string }; active: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  const { accent: bg, onAccent: fg } = useSubjectPalette(tab.id);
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

const createStyles = (colors: ThemeColors, isDark: boolean) =>
  StyleSheet.create(
    withFontFamily({
      safeArea: { flex: 1, backgroundColor: colors.background },
      scroll: { padding: 20, paddingTop: 16, paddingBottom: 120, gap: 14, width: "100%", maxWidth: 1080, alignSelf: "center" },
      topbar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
      greeting: { flex: 1, fontSize: 28, lineHeight: 34, color: colors.text, fontFamily: fontFamily.quicksand.bold },
      bell: {
        width: 42,
        height: 42,
        borderRadius: 14,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        alignItems: "center",
        justifyContent: "center",
      },
      bellBadge: { position: "absolute", top: 9, right: 10, width: 8, height: 8, borderRadius: 4, borderWidth: 1.5, borderColor: colors.surface, backgroundColor: colors.dangerRing },
      top: { gap: 14 },
      topWide: { flexDirection: "row", alignItems: "stretch" },
      hero: { borderRadius: 26, padding: 18, gap: 16, overflow: "hidden", justifyContent: "space-between" },
      heroFlame: { position: "absolute", right: -14, top: -20, opacity: 0.12 },
      heroTitle: { fontSize: 22, color: colors.heroText, fontFamily: fontFamily.quicksand.bold },
      week: { flexDirection: "row", justifyContent: "space-between", maxWidth: 420 },
      day: { alignItems: "center", gap: 5 },
      dot: {
        width: 32,
        height: 32,
        borderRadius: 16,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: isDark ? "rgba(0,0,0,0.22)" : "rgba(255,255,255,0.5)",
      },
      dotOn: { backgroundColor: colors.heroRing },
      dotToday: { borderWidth: 2, borderColor: colors.heroRing },
      dayText: { fontSize: 12, color: colors.heroText, opacity: 0.7, fontWeight: "800" },
      weekNumbers: { flexDirection: "row", flexWrap: "wrap", columnGap: 22, rowGap: 2 },
      next: { backgroundColor: colors.surface, borderRadius: 24, paddingHorizontal: 16, paddingTop: 16, paddingBottom: 4 },
      nextTitle: { fontSize: 18, color: colors.text, fontFamily: fontFamily.quicksand.bold, marginBottom: 4 },
      step: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 11 },
      stepText: { flex: 1, fontSize: 15, lineHeight: 20, color: colors.text, fontWeight: "700" },
      divider: { borderTopWidth: 1, borderTopColor: colors.border },
      rangeRow: { flexDirection: "row", gap: 6 },
      rangeChip: { paddingHorizontal: 11, paddingVertical: 6, borderRadius: 999, backgroundColor: colors.panel },
      rangeChipText: { fontSize: 12, fontWeight: "700" },
    })
  );

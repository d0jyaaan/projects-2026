import React, { useMemo, useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, LayoutAnimation, Platform, UIManager } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useTheme, ThemeColors } from "../context/ThemeContext";
import { withFontFamily, fontFamily } from "../theme/typography";
import { HistoryItem } from "../../services/historyStorage";
import { dateKey, summarize } from "../utils/historyStats";
import { essayTitle } from "../utils/text";
import useReducedMotion from "../hooks/useReducedMotion";
import { Subject } from "../types";

interface HistoryCalendarProps {
  subject: Subject;
  itemsByDay: Map<string, HistoryItem[]>;
  onSelectItem: (item: HistoryItem) => void;
}

const LOCALE: Record<Subject, string> = { bm: "ms-MY", english: "en-GB" };

const WEEKDAY_LABELS: Record<Subject, string[]> = {
  bm: ["A", "I", "S", "R", "K", "J", "S"],
  english: ["S", "M", "T", "W", "T", "F", "S"],
};

const COPY: Record<
  Subject,
  {
    prevMonth: string;
    nextMonth: string;
    essaysGraded: (n: number) => string;
    essay: string;
    average: string;
    bestBand: string;
  }
> = {
  bm: {
    prevMonth: "Bulan sebelumnya",
    nextMonth: "Bulan seterusnya",
    essaysGraded: (n) => `${n} esei dinilai`,
    essay: "Esei",
    average: "Purata",
    bestBand: "Band terbaik",
  },
  english: {
    prevMonth: "Previous month",
    nextMonth: "Next month",
    essaysGraded: (n) => `${n} ${n === 1 ? "essay" : "essays"} graded`,
    essay: "Essays",
    average: "Average",
    bestBand: "Best band",
  },
};

if (Platform.OS === "android" && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

/** Two-color band identity, matching the verdict used on Results/History:
 * heroRing (primary accent) for a passing band (tier 1-2), dangerRing for
 * the bottom band (tier 0) -- not the 3-color mint/sky/danger breakdown
 * used by BandPieChart. */
function bandColor(tier: number, colors: ThemeColors): string {
  return tier === 0 ? colors.dangerRing : colors.heroRing;
}

/** Renders a month grid rather than pulling in a calendar library, since
 * all that's needed is "which days have a graded essay" plus tap-through.
 * Tapping a day with essays expands a panel below the grid showing that
 * day's stats and essay list, instead of a native Alert. */
export default function HistoryCalendar({ subject, itemsByDay, onSelectItem }: HistoryCalendarProps) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const reduceMotion = useReducedMotion();
  const copy = COPY[subject];
  const [monthCursor, setMonthCursor] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  const todayKey = dateKey(new Date());
  const year = monthCursor.getFullYear();
  const month = monthCursor.getMonth();
  const firstWeekday = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells: (Date | null)[] = [
    ...Array(firstWeekday).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => new Date(year, month, i + 1)),
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  const monthLabel = monthCursor
    .toLocaleDateString(LOCALE[subject], { month: "long", year: "numeric" })
    .replace(/^./, (c) => c.toUpperCase());

  const animate = () => {
    if (!reduceMotion) LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
  };

  const goToMonth = (delta: number) => {
    animate();
    setSelectedKey(null);
    setMonthCursor(new Date(year, month + delta, 1));
  };

  const handleDayPress = (date: Date) => {
    const key = dateKey(date);
    if (!itemsByDay.get(key)) return;
    animate();
    setSelectedKey((prev) => (prev === key ? null : key));
  };

  const selectedItems = selectedKey ? itemsByDay.get(selectedKey) ?? [] : [];
  const selectedDate = selectedKey ? new Date(selectedKey) : null;
  const averagePercent =
    selectedItems.length > 0
      ? Math.round(selectedItems.reduce((acc, item) => acc + summarize(item).percent, 0) / selectedItems.length)
      : 0;
  const bestSummary = selectedItems.reduce<ReturnType<typeof summarize> | null>((best, item) => {
    const s = summarize(item);
    if (!best || s.tier > best.tier) return s;
    return best;
  }, null);

  return (
    <View>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => goToMonth(-1)}
          hitSlop={10}
          style={styles.navButton}
          accessibilityRole="button"
          accessibilityLabel={copy.prevMonth}
        >
          <Feather name="chevron-left" size={18} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.monthLabel}>{monthLabel}</Text>
        <TouchableOpacity
          onPress={() => goToMonth(1)}
          hitSlop={10}
          style={styles.navButton}
          accessibilityRole="button"
          accessibilityLabel={copy.nextMonth}
        >
          <Feather name="chevron-right" size={18} color={colors.text} />
        </TouchableOpacity>
      </View>

      <View style={styles.weekdayRow}>
        {WEEKDAY_LABELS[subject].map((label, i) => (
          <View key={i} style={styles.cell}>
            <Text style={styles.weekdayLabel}>{label}</Text>
          </View>
        ))}
      </View>

      {Array.from({ length: cells.length / 7 }, (_, week) => (
        <View key={week} style={styles.weekRow}>
          {cells.slice(week * 7, week * 7 + 7).map((date, i) => {
            if (!date) return <View key={i} style={styles.cell} />;
            const key = dateKey(date);
            const items = itemsByDay.get(key);
            const isToday = key === todayKey;
            const isSelected = key === selectedKey;
            return (
              <TouchableOpacity
                key={i}
                style={styles.cell}
                activeOpacity={items ? 0.6 : 1}
                onPress={() => handleDayPress(date)}
                accessibilityRole={items ? "button" : undefined}
                accessibilityLabel={
                  items
                    ? `${date.toLocaleDateString(LOCALE[subject], { day: "numeric", month: "long" })}, ${copy.essaysGraded(items.length)}`
                    : undefined
                }
              >
                <View
                  style={[
                    styles.dayCircle,
                    isToday && !isSelected && { borderColor: colors.heroRing, borderWidth: 1.5 },
                    isSelected && { backgroundColor: colors.heroRing },
                  ]}
                >
                  <Text
                    style={[
                      styles.dayNumber,
                      isToday && !isSelected && { color: colors.heroRing, fontWeight: "800" },
                      isSelected && { color: colors.surface, fontWeight: "800" },
                    ]}
                  >
                    {date.getDate()}
                  </Text>
                </View>
                {items && items.length > 0 && (
                  <View
                    style={[
                      styles.dot,
                      { backgroundColor: bandColor(summarize(items[0]).tier, colors) },
                    ]}
                  />
                )}
              </TouchableOpacity>
            );
          })}
        </View>
      ))}

      {selectedDate && selectedItems.length > 0 && (
        <View style={[styles.dayPanel, { borderColor: colors.border }]}>
          <Text style={styles.dayPanelHead}>
            {selectedDate.toLocaleDateString(LOCALE[subject], { day: "numeric", month: "long" })}
          </Text>
          <View style={styles.dayStatsRow}>
            <View style={styles.dayStat}>
              <Text style={styles.dayStatValue}>{selectedItems.length}</Text>
              <Text style={styles.dayStatLabel}>{copy.essay}</Text>
            </View>
            <View style={styles.dayStat}>
              <Text style={styles.dayStatValue}>{averagePercent}%</Text>
              <Text style={styles.dayStatLabel}>{copy.average}</Text>
            </View>
            <View style={styles.dayStat}>
              <Text style={[styles.dayStatValue, { fontSize: 14, color: bestSummary ? bandColor(bestSummary.tier, colors) : colors.text }]}>
                {bestSummary?.band}
              </Text>
              <Text style={styles.dayStatLabel}>{copy.bestBand}</Text>
            </View>
          </View>

          {selectedItems.map((item) => {
            const s = summarize(item);
            return (
              <TouchableOpacity
                key={item.id}
                style={[styles.dayEssayRow, { borderColor: colors.border }]}
                activeOpacity={0.7}
                onPress={() => onSelectItem(item)}
                accessibilityRole="button"
                accessibilityLabel={`${essayTitle(item)}, ${s.finalScore} out of ${s.fullMarks}`}
              >
                <Text style={styles.dayEssayTitle} numberOfLines={1}>
                  {essayTitle(item)}
                </Text>
                <Text style={[styles.dayEssayScore, { color: bandColor(s.tier, colors) }]}>
                  {s.finalScore}/{s.fullMarks}
                </Text>
                <Feather name="chevron-right" size={16} color={colors.subtleText} />
              </TouchableOpacity>
            );
          })}
        </View>
      )}
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create(withFontFamily({
    header: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 12,
    },
    navButton: {
      padding: 6,
    },
    monthLabel: {
      fontSize: 13.5,
      fontWeight: "600",
      color: colors.text,
      fontFamily: fontFamily.quicksand.semibold,
    },
    weekdayRow: {
      flexDirection: "row",
    },
    weekRow: {
      flexDirection: "row",
    },
    cell: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 4,
    },
    weekdayLabel: {
      fontSize: 11,
      fontWeight: "700",
      color: colors.subtleText,
    },
    dayCircle: {
      width: 28,
      height: 28,
      borderRadius: 14,
      alignItems: "center",
      justifyContent: "center",
    },
    dayNumber: {
      fontSize: 12.5,
      color: colors.text,
    },
    dot: {
      width: 5,
      height: 5,
      borderRadius: 2.5,
      marginTop: 2,
    },
    dayPanel: {
      marginTop: 14,
      borderTopWidth: 1.5,
      paddingTop: 14,
    },
    dayPanelHead: {
      fontSize: 13,
      fontWeight: "700",
      color: colors.text,
      marginBottom: 10,
    },
    dayStatsRow: {
      flexDirection: "row",
      gap: 8,
      marginBottom: 10,
    },
    dayStat: {
      flex: 1,
      backgroundColor: colors.panel,
      borderRadius: 8,
      paddingVertical: 9,
      paddingHorizontal: 10,
    },
    dayStatValue: {
      fontSize: 16,
      fontWeight: "800",
      color: colors.text,
    },
    dayStatLabel: {
      fontSize: 10.5,
      fontWeight: "600",
      color: colors.subtleText,
      marginTop: 1,
    },
    dayEssayRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      paddingVertical: 9,
      borderTopWidth: 1,
    },
    dayEssayTitle: {
      flex: 1,
      fontSize: 13.5,
      fontWeight: "600",
      color: colors.text,
    },
    dayEssayScore: {
      fontSize: 13,
      fontWeight: "800",
    },
  }));

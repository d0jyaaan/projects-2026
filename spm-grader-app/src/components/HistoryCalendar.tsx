import React, { useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, Alert } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useTheme, ThemeColors } from "../context/ThemeContext";
import { withFontFamily } from "../theme/typography";
import { HistoryItem } from "../../services/historyStorage";
import { dateKey } from "../utils/historyStats";

interface HistoryCalendarProps {
  itemsByDay: Map<string, HistoryItem[]>;
  onSelectItem: (item: HistoryItem) => void;
}

const WEEKDAY_LABELS = ["A", "I", "S", "R", "K", "J", "S"];

function bandColor(band: string, colors: ThemeColors): string {
  if (band === "Cemerlang") return colors.success;
  if (band === "Sederhana") return colors.accentText;
  return colors.danger;
}

/** Renders a month grid rather than pulling in a calendar library, since
 * all that's needed is "which days have a graded essay" plus tap-through
 * -- a fixed 6-week grid keeps cell layout stable across months. */
export default function HistoryCalendar({ itemsByDay, onSelectItem }: HistoryCalendarProps) {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const [monthCursor, setMonthCursor] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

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
    .toLocaleDateString("ms-MY", { month: "long", year: "numeric" })
    .replace(/^./, (c) => c.toUpperCase());

  const goToMonth = (delta: number) => setMonthCursor(new Date(year, month + delta, 1));

  const handleDayPress = (date: Date) => {
    const items = itemsByDay.get(dateKey(date));
    if (!items || items.length === 0) return;
    if (items.length === 1) {
      onSelectItem(items[0]);
      return;
    }
    Alert.alert(
      date.toLocaleDateString("ms-MY", { day: "numeric", month: "long" }),
      `${items.length} esei pada hari ini`,
      [
        ...items.slice(0, 4).map((item, i) => ({
          text: `${i + 1}. ${item.result.pemarkahan.markah_akhir}/${item.result.pemarkahan.markah_penuh} — ${item.result.pemarkahan.band_prestasi}`,
          onPress: () => onSelectItem(item),
        })),
        { text: "Batal", style: "cancel" as const },
      ]
    );
  };

  return (
    <View>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => goToMonth(-1)} hitSlop={10} style={styles.navButton}>
          <Feather name="chevron-left" size={18} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.monthLabel}>{monthLabel}</Text>
        <TouchableOpacity onPress={() => goToMonth(1)} hitSlop={10} style={styles.navButton}>
          <Feather name="chevron-right" size={18} color={colors.text} />
        </TouchableOpacity>
      </View>

      <View style={styles.weekdayRow}>
        {WEEKDAY_LABELS.map((label, i) => (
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
            return (
              <TouchableOpacity
                key={i}
                style={styles.cell}
                activeOpacity={items ? 0.6 : 1}
                onPress={() => handleDayPress(date)}
              >
                <View style={[styles.dayCircle, isToday && { borderColor: colors.gradB, borderWidth: 1.5 }]}>
                  <Text style={[styles.dayNumber, isToday && { color: colors.gradB, fontWeight: "800" }]}>
                    {date.getDate()}
                  </Text>
                </View>
                {items && items.length > 0 && (
                  <View
                    style={[
                      styles.dot,
                      { backgroundColor: bandColor(items[0].result.pemarkahan.band_prestasi, colors) },
                    ]}
                  />
                )}
              </TouchableOpacity>
            );
          })}
        </View>
      ))}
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
      fontSize: 14.5,
      fontWeight: "700",
      color: colors.text,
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
  }));

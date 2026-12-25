/** One essay subject: its sections, skills and marked essays. */
import React, { useMemo } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, useWindowDimensions, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Feather } from "@expo/vector-icons";
import { RouteProp, useNavigation, useRoute } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import BandPieChart from "../../components/BandPieChart";
import HistoryCalendar from "../../components/HistoryCalendar";
import { useLanguage } from "../../context/LanguageContext";
import { useNotifications } from "../../context/NotificationContext";
import { useTheme, ThemeColors } from "../../context/ThemeContext";
import EssayRow from "../../essays/EssayRow";
import { ESSAY_NAME, sectionsFor } from "../../essays/subjects";
import { useEssays } from "../../essays/useEssays";
import { RootStackParamList } from "../../navigation/types";
import { Cover, SubjectDrawing, useSubjectPalette } from "../../practice/SubjectArt";
import { Header } from "../../practice/ui";
import { fontFamily, withFontFamily } from "../../theme/typography";
import {
  averagePercent,
  countByBand,
  CRITERIA_LABELS,
  criteriaAverages,
  filterBySubject,
  groupByDay,
  personalBest,
  summarize,
} from "../../utils/historyStats";

const RECENT = 5;

export default function EssaySubjectScreen() {
  const { subject } = useRoute<RouteProp<RootStackParamList, "EssaySubject">>().params;
  const { colors, isDark } = useTheme();
  const { lang, t } = useLanguage();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const insets = useSafeAreaInsets();
  const wide = useWindowDimensions().width >= 860;
  const p = useSubjectPalette(subject);
  const { pendingJobs } = useNotifications();
  const { items: all } = useEssays();

  const items = useMemo(() => filterBySubject(all, subject), [all, subject]);
  const average = useMemo(() => averagePercent(items), [items]);
  const best = useMemo(() => personalBest(items), [items]);
  const skills = useMemo(() => criteriaAverages(items), [items]);
  const bands = useMemo(() => countByBand(items), [items]);
  const days = useMemo(() => groupByDay(items), [items]);
  const pending = pendingJobs.filter((j) => j.subject === subject).length;

  const sections = (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{t("Sections", "Bahagian")}</Text>
      <View style={styles.list}>
        {sectionsFor(subject).map((s, i) => {
          const mine = items.filter((item) => summarize(item).sectionCode === s.value);
          return (
            <TouchableOpacity
              key={s.value}
              style={[styles.row, i > 0 && styles.divider]}
              onPress={() => navigation.navigate("MarkEssay", { subject, section: s.value })}
              accessibilityRole="button"
              accessibilityLabel={`${s.label}, ${s.desc}`}
            >
              <View style={[styles.badge, { backgroundColor: p.tint }]}>
                <Text style={[styles.badgeText, { color: p.ink }]}>{s.value}</Text>
              </View>
              <Text style={[styles.rowTitle, { flex: 1 }]}>{s.desc}</Text>
              {mine.length > 0 && <Text style={styles.count}>{averagePercent(mine)}%</Text>}
              <Feather name="chevron-right" size={18} color={colors.subtleText} />
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );

  const skillBars = skills.length > 0 && (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{t("Skills", "Kemahiran")}</Text>
      <View style={[styles.list, styles.bars]}>
        {skills.map((s) => (
          <View key={s.criteria} style={{ gap: 7 }} accessible accessibilityLabel={`${CRITERIA_LABELS[subject][s.criteria]}, ${s.percent}%`}>
            <View style={styles.barHead}>
              <Text style={styles.rowTitle}>{CRITERIA_LABELS[subject][s.criteria]}</Text>
              <Text style={styles.count}>{s.percent}%</Text>
            </View>
            <View style={[styles.bar, { backgroundColor: p.tint }]}>
              <View style={[styles.barFill, { width: `${s.percent}%`, backgroundColor: p.accent }]} />
            </View>
          </View>
        ))}
      </View>
    </View>
  );

  const essays = items.length > 0 && (
    <View style={styles.section}>
      <View style={styles.sectionHead}>
        <Text style={styles.sectionTitle}>{t("Marked essays", "Esei dinilai")}</Text>
        {items.length > RECENT && (
          <TouchableOpacity onPress={() => navigation.navigate("Senarai", { subject })} hitSlop={10} accessibilityRole="button">
            <Text style={[styles.link, { color: p.accent }]}>{t(`See all ${items.length}`, `Lihat semua ${items.length}`)}</Text>
          </TouchableOpacity>
        )}
      </View>
      <View style={styles.list}>
        {items.slice(0, RECENT).map((item, i) => (
          <EssayRow key={item.id} item={item} divider={i > 0} />
        ))}
      </View>
    </View>
  );

  const bandCard = items.length > 0 && (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{t("Bands", "Band")}</Text>
      <View style={[styles.list, { padding: 16 }]}>
        <BandPieChart counts={bands} subject={subject} />
      </View>
    </View>
  );

  const calendar = items.length > 0 && (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{t("Calendar", "Kalendar")}</Text>
      <View style={[styles.list, { padding: 16 }]}>
        <HistoryCalendar
          subject={lang === "ms" ? "bm" : "english"}
          itemsByDay={days}
          onSelectItem={(item) => navigation.navigate("Results", { item })}
        />
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <StatusBar style={isDark ? "light" : "dark"} />
      <Header title={t("Essays", "Esei")} maxWidth={1080} />
      <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 32 }]}>
        <Cover subject={subject}>
          <View style={styles.coverArt} pointerEvents="none">
            <SubjectDrawing subject={subject} width={wide ? 220 : 168} height={wide ? 138 : 105} />
          </View>
          <View style={styles.cover}>
            <Text style={[styles.title, { color: p.ink }]}>{ESSAY_NAME[subject]}</Text>
            <View style={styles.numbers}>
              <Num color={p.ink} label={t("Marked", "Dinilai")} value={String(items.length)} />
              <Num color={p.ink} label={t("Average", "Purata")} value={average == null ? "–" : `${average}%`} />
              <Num color={p.ink} label={t("Best", "Terbaik")} value={best ? `${Math.round(best.percent)}%` : "–"} />
            </View>
          </View>
        </Cover>

        <TouchableOpacity
          style={[styles.primary, { backgroundColor: p.accent }]}
          onPress={() => navigation.navigate("MarkEssay", { subject })}
          accessibilityRole="button"
        >
          <Feather name="edit-2" size={18} color={p.onAccent} />
          <Text style={[styles.primaryText, { color: p.onAccent }]}>{t("Mark an essay", "Nilai esei")}</Text>
        </TouchableOpacity>

        {pending > 0 && (
          <View style={[styles.banner, { backgroundColor: colors.butterBg }]}>
            <ActivityIndicator size="small" color={colors.butterDeep} />
            <Text style={[styles.bannerText, { color: colors.butterDeep }]}>
              {t(`Marking ${pending} ${pending === 1 ? "essay" : "essays"}`, `Sedang menilai ${pending} esei`)}
            </Text>
          </View>
        )}

        {wide && items.length > 0 ? (
          <View style={styles.columns}>
            <View style={{ flex: 1 }}>
              {sections}
              {essays}
            </View>
            <View style={{ flex: 1 }}>
              {skillBars}
              {bandCard}
              {calendar}
            </View>
          </View>
        ) : (
          <>
            {sections}
            {skillBars}
            {essays}
            {bandCard}
            {calendar}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function Num({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <View>
      <Text style={{ fontSize: 20, color, fontFamily: fontFamily.quicksand.bold }}>{value}</Text>
      <Text style={{ fontSize: 12.5, color, fontFamily: fontFamily.nunito.bold }}>{label}</Text>
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create(
    withFontFamily({
      safeArea: { flex: 1, backgroundColor: colors.background },
      scroll: { padding: 20, paddingTop: 6, width: "100%", maxWidth: 1080, alignSelf: "center" },
      cover: { padding: 18, minHeight: 176, justifyContent: "space-between", gap: 34 },
      coverArt: { position: "absolute", right: 10, top: 10 },
      title: { fontSize: 28, lineHeight: 34, fontFamily: fontFamily.quicksand.bold, maxWidth: "56%" },
      numbers: { flexDirection: "row", gap: 28 },
      primary: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, borderRadius: 18, minHeight: 56, paddingHorizontal: 16, marginTop: 14 },
      primaryText: { fontSize: 16, fontFamily: fontFamily.quicksand.bold },
      banner: { flexDirection: "row", alignItems: "center", gap: 10, borderRadius: 18, padding: 15, marginTop: 10 },
      bannerText: { flex: 1, fontSize: 14, fontWeight: "800" },
      columns: { flexDirection: "row", gap: 20, alignItems: "flex-start" },
      section: { marginTop: 28 },
      sectionHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline" },
      sectionTitle: { fontSize: 18, color: colors.text, fontFamily: fontFamily.quicksand.bold, marginBottom: 12 },
      link: { fontSize: 14, fontWeight: "800" },
      list: { backgroundColor: colors.surface, borderRadius: 22, paddingHorizontal: 14 },
      row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 14 },
      divider: { borderTopWidth: 1, borderTopColor: colors.border },
      rowTitle: { fontSize: 15, color: colors.text, fontWeight: "700" },
      count: { fontSize: 13, color: colors.subtleText, fontWeight: "700", fontVariant: ["tabular-nums"] },
      badge: { width: 38, height: 38, borderRadius: 12, alignItems: "center", justifyContent: "center" },
      badgeText: { fontSize: 15, fontFamily: fontFamily.quicksand.bold },
      bars: { gap: 16, paddingVertical: 16 },
      barHead: { flexDirection: "row", justifyContent: "space-between", gap: 10 },
      bar: { height: 5, borderRadius: 3, overflow: "hidden" },
      barFill: { height: 5, borderRadius: 3 },
    })
  );

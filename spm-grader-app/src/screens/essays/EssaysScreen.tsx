/** Essays: pick a language, or open an essay marked earlier. */
import React, { useMemo } from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, useWindowDimensions, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useLanguage } from "../../context/LanguageContext";
import { SkeletonHandoff, SkeletonLine, SkeletonRows } from "../../components/motion";
import { NoEssaysScene } from "../../components/Scenes";
import { useTheme, ThemeColors } from "../../context/ThemeContext";
import EssayGoal from "../../essays/EssayGoal";
import EssayRow from "../../essays/EssayRow";
import { ESSAY_NAME, ESSAY_SUBJECTS } from "../../essays/subjects";
import { useEssays } from "../../essays/useEssays";
import { RootStackParamList } from "../../navigation/types";
import { Cover, SubjectDrawing } from "../../practice/SubjectArt";
import { fontFamily, withFontFamily } from "../../theme/typography";
import { averagePercent, filterBySubject } from "../../utils/historyStats";

const GAP = 14;
const MAX_WIDTH = 1080;
const RECENT = 4;

export default function EssaysScreen() {
  const { colors, isDark } = useTheme();
  const { t } = useLanguage();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const insets = useSafeAreaInsets();
  const wide = useWindowDimensions().width >= 760;
  const { items, loaded } = useEssays();

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <StatusBar style={isDark ? "light" : "dark"} />
      <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 120 }]}>
        <Text style={styles.title}>{t("Essays", "Esei")}</Text>
        <View style={styles.shelf}>
          {ESSAY_SUBJECTS.map((s) => {
            const mine = filterBySubject(items, s);
            const average = averagePercent(mine);
            const count = t(`${mine.length} ${mine.length === 1 ? "essay" : "essays"}`, `${mine.length} esei`);
            return (
              <TouchableOpacity
                key={s}
                style={{ flex: 1 }}
                activeOpacity={0.85}
                onPress={() => navigation.navigate("EssaySubject", { subject: s })}
                accessibilityRole="button"
                accessibilityLabel={`${ESSAY_NAME[s]}, ${count}`}
              >
                <Cover subject={s} style={[styles.book, wide && { height: 250 }]}>
                  <View style={styles.art}>
                    <SubjectDrawing subject={s} width="100%" pop height={wide ? 118 : 92} />
                  </View>
                  <View style={styles.label}>
                    <Text style={styles.name} numberOfLines={2}>
                      {ESSAY_NAME[s]}
                    </Text>
                    <View style={styles.numbers}>
                      {loaded ? <Text style={styles.count}>{count}</Text> : <SkeletonLine width={52} height={10} style={{ marginVertical: 4 }} />}
                      {average != null && <Text style={styles.count}>{average}%</Text>}
                    </View>
                  </View>
                </Cover>
              </TouchableOpacity>
            );
          })}
        </View>

        <SkeletonHandoff
          ready={loaded}
          label={t("Loading essays", "Memuatkan esei")}
          skeleton={
            <View style={{ marginTop: GAP }}>
              <View style={[styles.list, { paddingVertical: 20, gap: 14 }]}>
                <SkeletonLine width="42%" height={14} />
                <SkeletonLine height={10} order={1} />
              </View>
              <View style={styles.section}>
                <SkeletonLine width={130} height={16} order={2} style={{ marginBottom: 16 }} />
                <SkeletonRows badge={58} />
              </View>
            </View>
          }
        >
          <View style={{ marginTop: GAP }}>
            <EssayGoal count={items.length} />
          </View>

        {items.length === 0 && (
          <View style={styles.empty}>
            <NoEssaysScene />
            <Text style={styles.emptyText}>{t("No essays marked yet.", "Belum ada esei dinilai.")}</Text>
          </View>
        )}

        {items.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHead}>
              <Text style={styles.sectionTitle}>{t("Marked essays", "Esei dinilai")}</Text>
              {items.length > RECENT && (
                <TouchableOpacity onPress={() => navigation.navigate("Senarai")} hitSlop={10} accessibilityRole="button">
                  <Text style={styles.link}>{t(`See all ${items.length}`, `Lihat semua ${items.length}`)}</Text>
                </TouchableOpacity>
              )}
            </View>
            <View style={styles.list}>
              {items.slice(0, RECENT).map((item, i) => (
                <EssayRow key={item.id} item={item} divider={i > 0} showSubject />
              ))}
            </View>
          </View>
        )}
        </SkeletonHandoff>
      </ScrollView>
    </SafeAreaView>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create(
    withFontFamily({
      safeArea: { flex: 1, backgroundColor: colors.background },
      scroll: { padding: 20, paddingTop: 16, width: "100%", maxWidth: MAX_WIDTH, alignSelf: "center" },
      title: { fontSize: 28, lineHeight: 34, color: colors.text, fontFamily: fontFamily.quicksand.bold, marginBottom: 18 },
      shelf: { flexDirection: "row", gap: GAP },
      book: { height: 214 },
      art: { flex: 1, justifyContent: "center", paddingHorizontal: 8, paddingTop: 10 },
      label: { backgroundColor: colors.surface, borderRadius: 8, margin: 10, marginTop: 6, padding: 12, minHeight: 64, justifyContent: "space-between", gap: 4 },
      name: { fontSize: 16, lineHeight: 20, color: colors.text, fontFamily: fontFamily.quicksand.bold },
      numbers: { flexDirection: "row", justifyContent: "space-between", gap: 8 },
      count: { fontSize: 13, color: colors.subtleText, fontWeight: "700" },
      empty: { alignItems: "center", gap: 10, marginTop: 32 },
      emptyText: { fontSize: 15, color: colors.subtleText },
      section: { marginTop: 28 },
      sectionHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline" },
      sectionTitle: { fontSize: 18, color: colors.text, fontFamily: fontFamily.quicksand.bold, marginBottom: 12 },
      link: { fontSize: 14, color: colors.heroRing, fontWeight: "800" },
      list: { backgroundColor: colors.surface, borderRadius: 22, paddingHorizontal: 14, paddingVertical: 2 },
    })
  );

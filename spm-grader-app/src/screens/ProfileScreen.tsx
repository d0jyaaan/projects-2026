/** Profile: the plants a student chose to display. Their whole garden, one
 * plant per chapter started, opens underneath. */
import React, { useMemo, useState } from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, useWindowDimensions, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Feather } from "@expo/vector-icons";
import { useAuth } from "../context/AuthContext";
import { useTheme, ThemeColors } from "../context/ThemeContext";
import { englishName } from "../practice/bank";
import { PlantPicture } from "../practice/Plant";
import { usePractice } from "../practice/PracticeContext";
import { subjectLog } from "../practice/practiceStats";
import { useTags } from "../practice/remote";
import { chapterMastery, chapterScores } from "../practice/skill";
import { useSubjectPalette } from "../practice/SubjectArt";
import { SubjectId, subjectName, subjectOf, SUBJECTS } from "../practice/subjects";
import { levelOf, PopIn } from "../practice/TopicLevel";
import { Chip, Header } from "../practice/ui";
import useShelf, { SHELF_SIZE, ShelfPlant } from "../practice/useShelf";
import { withFontFamily, fontFamily } from "../theme/typography";

const MAX_WIDTH = 760;
const GAP = 10;

export default function ProfileScreen() {
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { user } = useAuth();
  const { log, lang } = usePractice();
  const { plants: shelf, has, toggle } = useShelf();
  const t = (en: string, ms: string) => (lang === "ms" ? ms : en);

  const started = SUBJECTS.filter((s) => log.some((a) => a.id.startsWith(s.prefix)));
  const lastAnswer = log[log.length - 1];
  const [chosen, setChosen] = useState<SubjectId>();
  const subject = chosen ?? (lastAnswer && subjectOf(lastAnswer.id)) ?? "fizik";
  const p = useSubjectPalette(subject);
  const tags = useTags(subject);
  const [garden, setGarden] = useState(false);
  const [open, setOpen] = useState<string>();

  const width = Math.min(useWindowDimensions().width, MAX_WIDTH) - 40;
  const columns = width >= 600 ? 5 : 3;
  const cell = Math.floor((width - GAP * (columns - 1)) / columns);

  const plants = useMemo(() => {
    if (!tags) return [];
    const byId = new Map(tags.map((x) => [x.id, x]));
    return chapterScores(subjectLog(log, subject))
      .filter((s) => byId.has(s.id))
      .map((s) => ({
        subject,
        id: s.id,
        en: englishName(byId.get(s.id)!),
        ms: byId.get(s.id)!.name,
        growth: chapterMastery(s),
      }))
      .sort((a, b) => b.growth - a.growth);
  }, [tags, log, subject]);

  const name = user?.displayName?.trim() || user?.email?.split("@")[0] || t("Profile", "Profil");
  const level = (growth: number) => `${t("Level", "Tahap")} ${levelOf(growth)}`;
  const pick = ({ growth: _, ...plant }: ShelfPlant & { growth: number }) => toggle(plant);

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <StatusBar style={isDark ? "light" : "dark"} />
      <Header title={t("Profile", "Profil")} maxWidth={MAX_WIDTH} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.card}>
          <Text style={styles.name} numberOfLines={1}>
            {name}
          </Text>
          <View style={styles.shelf}>
            {Array.from({ length: SHELF_SIZE }, (_, i) => {
              const x = shelf[i];
              return (
                <View key={x ? `${x.subject}-${x.id}` : i} style={styles.spot}>
                  {x ? (
                    <PopIn>
                      <PlantPicture subject={x.subject} id={x.id} growth={x.growth} size={72} moving />
                    </PopIn>
                  ) : (
                    <TouchableOpacity
                      style={styles.empty}
                      onPress={() => setGarden(true)}
                      hitSlop={16}
                      accessibilityRole="button"
                      accessibilityLabel={t("Choose a plant", "Pilih pokok")}
                    >
                      <Feather name="plus" size={16} color={colors.subtleText} />
                    </TouchableOpacity>
                  )}
                </View>
              );
            })}
          </View>
          <View style={styles.board} />
          <View style={styles.labels}>
            {Array.from({ length: SHELF_SIZE }, (_, i) => (
              <Text key={i} style={styles.label} numberOfLines={2}>
                {shelf[i]?.[lang] ?? ""}
              </Text>
            ))}
          </View>
        </View>

        <TouchableOpacity style={styles.open} onPress={() => setGarden(!garden)} activeOpacity={0.85} accessibilityRole="button" accessibilityState={{ expanded: garden }}>
          <Text style={styles.openText}>{t("My garden", "Taman saya")}</Text>
          <Feather name={garden ? "chevron-up" : "chevron-down"} size={20} color={colors.subtleText} />
        </TouchableOpacity>
        {garden && started.length > 1 && (
          <View style={styles.chips}>
            {started.map((s) => (
              <Chip
                key={s.id}
                label={subjectName(s.id, lang)}
                active={s.id === subject}
                onPress={() => {
                  setChosen(s.id);
                  setOpen(undefined);
                }}
              />
            ))}
          </View>
        )}
        {garden && log.length === 0 && <Text style={styles.none}>{t("No plants yet", "Belum ada pokok")}</Text>}
        {garden && (
          <PopIn style={styles.grid}>
            {plants.map((x) => {
              const on = has(x);
              const isOpen = open === x.id;
              return (
                <TouchableOpacity
                  key={`${subject}-${x.id}`}
                  style={[styles.cell, { width: cell }, on && { borderColor: p.accent }]}
                  onPress={() => setOpen(isOpen ? undefined : x.id)}
                  activeOpacity={0.85}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on, expanded: isOpen }}
                  accessibilityLabel={`${x[lang]}, ${level(x.growth)}`}
                >
                  <PlantPicture subject={subject} id={x.id} growth={x.growth} size={Math.min(84, cell - 16)} moving={isOpen} />
                  <Text style={styles.topic} numberOfLines={2}>
                    {x[lang]}
                  </Text>
                  {isOpen ? (
                    <TouchableOpacity style={[styles.show, { backgroundColor: p.accent }]} onPress={() => pick(x)} hitSlop={6} accessibilityRole="button">
                      <Text style={[styles.showText, { color: p.onAccent }]}>{on ? t("Remove", "Buang") : t("Display", "Pamer")}</Text>
                    </TouchableOpacity>
                  ) : (
                    <Text style={styles.level}>{level(x.growth)}</Text>
                  )}
                </TouchableOpacity>
              );
            })}
          </PopIn>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create(
    withFontFamily({
      safeArea: { flex: 1, backgroundColor: colors.background },
      scroll: { padding: 20, paddingTop: 6, paddingBottom: 40, width: "100%", maxWidth: MAX_WIDTH, alignSelf: "center" },
      card: { backgroundColor: colors.surface, borderRadius: 22, padding: 18 },
      name: { fontSize: 22, color: colors.text, fontFamily: fontFamily.quicksand.bold, marginBottom: 14 },
      shelf: { flexDirection: "row" },
      spot: { flex: 1, alignItems: "center", justifyContent: "flex-end", minHeight: 72 },
      empty: { width: 34, height: 34, borderRadius: 17, borderWidth: 2, borderStyle: "dashed", borderColor: colors.faintText, alignItems: "center", justifyContent: "center", marginBottom: 12 },
      board: { height: 8, borderRadius: 4, backgroundColor: "#b98a5e" },
      labels: { flexDirection: "row", marginTop: 8 },
      label: { flex: 1, fontSize: 12, lineHeight: 16, color: colors.subtleText, fontWeight: "700", textAlign: "center", paddingHorizontal: 3 },
      open: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", backgroundColor: colors.surface, borderRadius: 18, paddingHorizontal: 18, minHeight: 56, marginTop: 14, marginBottom: 14 },
      openText: { fontSize: 16, color: colors.text, fontFamily: fontFamily.quicksand.bold },
      chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 14 },
      none: { fontSize: 15, lineHeight: 22, color: colors.subtleText },
      grid: { flexDirection: "row", flexWrap: "wrap", gap: GAP },
      cell: { alignItems: "center", backgroundColor: colors.surface, borderRadius: 18, borderWidth: 2, borderColor: "transparent", paddingHorizontal: 6, paddingVertical: 10 },
      topic: { fontSize: 13, lineHeight: 17, minHeight: 34, color: colors.text, fontWeight: "700", textAlign: "center", marginTop: 6 },
      level: { fontSize: 12.5, lineHeight: 26, color: colors.subtleText, fontWeight: "800" },
      show: { borderRadius: 999, paddingHorizontal: 12, height: 26, justifyContent: "center" },
      showText: { fontSize: 12.5, fontWeight: "800" },
    })
  );

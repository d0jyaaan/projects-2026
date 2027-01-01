/** Practice: pick a subject. */
import React, { useMemo } from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, useWindowDimensions, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useTheme, ThemeColors } from "../../context/ThemeContext";
import { RootStackParamList } from "../../navigation/types";
import { withFontFamily, fontFamily } from "../../theme/typography";
import { usePractice } from "../../practice/PracticeContext";
import { subjectSummary } from "../../practice/practiceStats";
import { useBank } from "../../practice/remote";
import { Cover, SubjectDrawing, useSubjectPalette } from "../../practice/SubjectArt";
import { SubjectId, subjectName, SUBJECTS } from "../../practice/subjects";

type Nav = NativeStackNavigationProp<RootStackParamList>;

const GAP = 14;
const MAX_WIDTH = 1080;

export default function PracticeScreen() {
  const { counts, setSubject } = useBank();
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const navigation = useNavigation<Nav>();
  const insets = useSafeAreaInsets();
  const { progress, lang } = usePractice();
  const t = (en: string, ms: string) => (lang === "ms" ? ms : en);

  const width = Math.min(useWindowDimensions().width, MAX_WIDTH) - 40;
  const columns = width >= 720 ? 4 : 2;
  const cardWidth = Math.floor((width - GAP * (columns - 1)) / columns);

  const open = (subject: SubjectId) => {
    setSubject(subject);
    navigation.navigate("PracticeSubject", { subject });
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <StatusBar style={isDark ? "light" : "dark"} />
      <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 120 }]}>
        <Text style={styles.title}>{t("Practice", "Latihan")}</Text>
        <View style={styles.shelf}>
          {SUBJECTS.map((s) => (
            <SubjectBook
              key={s.id}
              subject={s.id}
              name={subjectName(s.id, lang)}
              width={cardWidth}
              total={counts[s.id]}
              available={s.id in counts}
              answered={subjectSummary(progress, s.id).answered}
              soon={t("Coming soon", "Akan datang")}
              answeredLabel={t("answered", "dijawab")}
              onPress={() => open(s.id)}
            />
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function SubjectBook({
  subject,
  name,
  width,
  total,
  available,
  answered,
  soon,
  answeredLabel,
  onPress,
}: {
  subject: SubjectId;
  name: string;
  width: number;
  total?: number;
  available: boolean;
  answered: number;
  soon: string;
  answeredLabel: string;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const p = useSubjectPalette(subject);
  const pct = total ? Math.min(100, (100 * answered) / total) : 0;
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={!available}
      activeOpacity={0.85}
      accessibilityRole="button"
      accessibilityState={{ disabled: !available }}
      accessibilityLabel={available ? `${name}, ${answered}${total ? `/${total}` : ""} ${answeredLabel}` : `${name}, ${soon}`}
      style={{ width }}
    >
      <Cover subject={subject} style={[styles.book, width > 220 && { height: 250 }, !available && { opacity: 0.5 }]}>
        <View style={styles.art}>
          <SubjectDrawing subject={subject} width="100%" pop height={width > 220 ? 118 : 92} />
        </View>
        <View style={styles.label}>
          <Text style={styles.name} numberOfLines={2}>
            {name}
          </Text>
          {available ? (
            <View style={[styles.track, { backgroundColor: p.tint }]}>
              <View style={[styles.fill, { width: `${pct}%`, minWidth: answered ? 6 : 0, backgroundColor: p.accent }]} />
            </View>
          ) : (
            <Text style={styles.soon}>{soon}</Text>
          )}
        </View>
      </Cover>
    </TouchableOpacity>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create(
    withFontFamily({
      safeArea: { flex: 1, backgroundColor: colors.background },
      scroll: { padding: 20, paddingTop: 16, width: "100%", maxWidth: MAX_WIDTH, alignSelf: "center" },
      title: { fontSize: 28, lineHeight: 34, color: colors.text, fontFamily: fontFamily.quicksand.bold, marginBottom: 18 },
      shelf: { flexDirection: "row", flexWrap: "wrap", gap: GAP },
      book: { height: 214 },
      art: { flex: 1, justifyContent: "center", paddingHorizontal: 8, paddingTop: 10 },
      // The white name label stuck on the front of an exercise book.
      label: { backgroundColor: colors.surface, borderRadius: 8, margin: 10, marginTop: 6, padding: 12, minHeight: 64, justifyContent: "space-between", gap: 8 },
      name: { fontSize: 16, lineHeight: 20, color: colors.text, fontFamily: fontFamily.quicksand.bold },
      track: { height: 6, borderRadius: 3, overflow: "hidden" },
      fill: { height: 6, borderRadius: 3 },
      soon: { fontSize: 12.5, color: colors.subtleText, fontWeight: "700" },
    })
  );

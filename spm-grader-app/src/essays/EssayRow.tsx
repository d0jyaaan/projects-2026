/** One marked essay in a list: score, title, section and date. */
import React, { useMemo } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { HistoryItem } from "../../services/historyStorage";
import { useLanguage } from "../context/LanguageContext";
import { useTheme, ThemeColors } from "../context/ThemeContext";
import { RootStackParamList } from "../navigation/types";
import { fontFamily, withFontFamily } from "../theme/typography";
import { itemSubject, summarize } from "../utils/historyStats";
import { essayTitle } from "../utils/text";
import { ESSAY_NAME, sectionsFor } from "./subjects";

export default function EssayRow({
  item,
  divider,
  showSubject,
  right,
}: {
  item: HistoryItem;
  divider?: boolean;
  /** Name the language, for lists that mix both. */
  showSubject?: boolean;
  right?: React.ReactNode;
}) {
  const { colors } = useTheme();
  const { lang } = useLanguage();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const subject = itemSubject(item);
  const sum = summarize(item);
  const [bg, fg] =
    sum.tier === 2 ? [colors.mintBg, colors.mintDeep] : sum.tier === 1 ? [colors.skyBg, colors.skyDeep] : [colors.dangerBg, colors.dangerDeep];
  const section = sectionsFor(subject).find((s) => s.value === sum.sectionCode)?.label;
  const at = new Date(item.createdAt);
  const date = at.toLocaleDateString(lang === "ms" ? "ms-MY" : "en-GB", {
    day: "numeric",
    month: "short",
    year: at.getFullYear() === new Date().getFullYear() ? undefined : "numeric",
  });
  return (
    <View style={[styles.row, divider && styles.divider]}>
      <TouchableOpacity
        style={styles.main}
        activeOpacity={0.8}
        onPress={() => navigation.navigate("Results", { item })}
        accessibilityRole="button"
        accessibilityLabel={`${essayTitle(item)}, ${sum.finalScore}/${sum.fullMarks}, ${sum.band}`}
      >
        <View style={[styles.score, { backgroundColor: bg }]}>
          <Text style={[styles.scoreText, { color: fg }]}>
            {sum.finalScore}
            <Text style={styles.scoreOf}>/{sum.fullMarks}</Text>
          </Text>
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={styles.title} numberOfLines={1}>
            {essayTitle(item)}
          </Text>
          <Text style={styles.meta} numberOfLines={1}>
            {[showSubject && ESSAY_NAME[subject], section, date].filter(Boolean).join(", ")}
          </Text>
        </View>
      </TouchableOpacity>
      {right}
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create(
    withFontFamily({
      row: { flexDirection: "row", alignItems: "center", gap: 10 },
      divider: { borderTopWidth: 1, borderTopColor: colors.border },
      main: { flex: 1, minWidth: 0, flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12 },
      score: { minWidth: 58, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center", paddingHorizontal: 8 },
      scoreText: { fontSize: 15, fontFamily: fontFamily.quicksand.bold },
      scoreOf: { fontSize: 11.5 },
      title: { fontSize: 15, color: colors.text, fontWeight: "700" },
      meta: { fontSize: 13, color: colors.subtleText, marginTop: 2 },
    })
  );

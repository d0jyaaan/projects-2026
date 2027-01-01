/** The essay goal: a progress bar, and the sheet that changes it. */
import React, { useEffect, useMemo, useState } from "react";
import { Modal, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Feather } from "@expo/vector-icons";
import { useLanguage } from "../context/LanguageContext";
import { useTheme, ThemeColors } from "../context/ThemeContext";
import { withFontFamily, fontFamily } from "../theme/typography";

const CUSTOM_GOAL_KEY = "spm-grader:customGoal";
const GOAL_STEP = 5;
const GOAL_MIN = 5;

/** The next multiple of 5 above `count`. */
const nextMilestone = (count: number) => (Math.floor(count / GOAL_STEP) + 1) * GOAL_STEP;

export default function EssayGoal({ count }: { count: number }) {
  const { colors } = useTheme();
  const { t } = useLanguage();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [custom, setCustom] = useState<number | null>(null);
  const [draft, setDraft] = useState<number | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(CUSTOM_GOAL_KEY).then((raw) => {
      const n = raw ? parseInt(raw, 10) : NaN;
      if (n > 0) setCustom(n);
    });
  }, []);

  // A goal the user set holds until the essay count reaches it.
  const goal = custom && custom > count ? custom : nextMilestone(count);
  const save = (n: number | null) => {
    setCustom(n);
    setDraft(null);
    if (n) AsyncStorage.setItem(CUSTOM_GOAL_KEY, String(n));
    else AsyncStorage.removeItem(CUSTOM_GOAL_KEY);
  };

  return (
    <>
      <TouchableOpacity
        style={styles.goal}
        activeOpacity={0.85}
        onPress={() => setDraft(Math.max(goal, GOAL_MIN))}
        accessibilityRole="button"
        accessibilityLabel={t(`Essay goal, ${count} of ${goal}. Change goal`, `Sasaran esei, ${count} daripada ${goal}. Tukar sasaran`)}
      >
        <Feather name="target" size={18} color={colors.heroRing} />
        <Text style={styles.goalText}>{t("Essay goal", "Sasaran esei")}</Text>
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${(100 * count) / goal}%` }]} />
        </View>
        <Text style={styles.goalCount}>
          {count}/{goal}
        </Text>
      </TouchableOpacity>
      {draft !== null && (
        <GoalModal
          draft={draft}
          hasCustomGoal={custom !== null}
          onDecrease={() => setDraft(Math.max(GOAL_MIN, draft - GOAL_STEP))}
          onIncrease={() => setDraft(draft + GOAL_STEP)}
          onReset={() => save(null)}
          onCancel={() => setDraft(null)}
          onSave={() => save(draft)}
        />
      )}
    </>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create(
    withFontFamily({
      goal: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: colors.surface, borderRadius: 18, paddingHorizontal: 16, minHeight: 54 },
      goalText: { fontSize: 14, color: colors.text, fontWeight: "800" },
      goalCount: { fontSize: 14, color: colors.subtleText, fontWeight: "800" },
      track: { flex: 1, height: 6, borderRadius: 3, backgroundColor: colors.panel, overflow: "hidden" },
      fill: { height: 6, borderRadius: 3, backgroundColor: colors.heroRing },
    })
  );

/** Lets the user pick a custom essay-count goal in steps of GOAL_STEP,
 * overriding nextMilestone()'s automatic "next multiple of 5" until the
 * essay count catches up to it (see useEssayGoal). */
function GoalModal({
  draft,
  hasCustomGoal,
  onDecrease,
  onIncrease,
  onReset,
  onCancel,
  onSave,
}: {
  draft: number;
  hasCustomGoal: boolean;
  onDecrease: () => void;
  onIncrease: () => void;
  onReset: () => void;
  onCancel: () => void;
  onSave: () => void;
}) {
  const { colors } = useTheme();
  const { t } = useLanguage();
  const styles = useMemo(() => createGoalModalStyles(colors), [colors]);

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.overlay}>
        <View style={styles.card}>
          <View style={[styles.icon, { backgroundColor: colors.mintBg }]}>
            <Feather name="target" size={20} color={colors.mintDeep} />
          </View>
          <Text style={styles.title}>{t("Essay goal", "Sasaran esei")}</Text>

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
          <Text style={styles.stepperCap}>{t("essays", "esei")}</Text>

          {hasCustomGoal && (
            <TouchableOpacity onPress={onReset} accessibilityRole="button">
              <Text style={[styles.resetLink, { color: colors.heroRing }]}>{t("Reset to automatic", "Tetapkan semula automatik")}</Text>
            </TouchableOpacity>
          )}

          <View style={styles.btnRow}>
            <TouchableOpacity
              style={[styles.btn, { backgroundColor: colors.panel }]}
              onPress={onCancel}
              activeOpacity={0.85}
              accessibilityRole="button"
            >
              <Text style={[styles.btnText, { color: colors.text }]}>{t("Cancel", "Batal")}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.btn, { backgroundColor: colors.heroRing }]}
              onPress={onSave}
              activeOpacity={0.85}
              accessibilityRole="button"
            >
              <Text style={[styles.btnText, { color: "#fff" }]}>{t("Save", "Simpan")}</Text>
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
      fontSize: 12.5,
      fontWeight: "700",
      color: colors.subtleText,
      textAlign: "center",
      marginBottom: 16,
    },
    resetLink: {
      fontSize: 13,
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

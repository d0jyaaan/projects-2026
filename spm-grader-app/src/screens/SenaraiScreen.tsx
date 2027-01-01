/** Every marked essay, newest first; one subject's when asked for. */
import React, { useMemo } from "react";
import { FlatList, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Feather } from "@expo/vector-icons";
import { RouteProp, useRoute } from "@react-navigation/native";
import { HoldButton, SkeletonHandoff, SkeletonRows } from "../components/motion";
import { NoEssaysScene } from "../components/Scenes";
import { useAppAlert } from "../context/AppAlertContext";
import { useLanguage } from "../context/LanguageContext";
import { useTheme, ThemeColors } from "../context/ThemeContext";
import EssayRow from "../essays/EssayRow";
import { ESSAY_NAME } from "../essays/subjects";
import { useEssays } from "../essays/useEssays";
import { RootStackParamList } from "../navigation/types";
import { Header } from "../practice/ui";
import { withFontFamily } from "../theme/typography";
import { filterBySubject } from "../utils/historyStats";
import { essayTitle } from "../utils/text";
import { deleteHistoryItem } from "../../services/historyStorage";

export default function SenaraiScreen() {
  const subject = useRoute<RouteProp<RootStackParamList, "Senarai">>().params?.subject;
  const { t } = useLanguage();
  const { colors, isDark } = useTheme();
  const { showAlert } = useAppAlert();
  const { items: all, loaded, reload } = useEssays();
  const items = useMemo(() => (subject ? filterBySubject(all, subject) : all), [all, subject]);
  const styles = useMemo(() => createStyles(colors), [colors]);

  const remove = (id: string) =>
    deleteHistoryItem(id)
      .then(reload)
      .catch(() =>
        showAlert(
          t("Couldn't delete this essay", "Esei ini tidak dapat dipadam"),
          t("Something went wrong. Please try again.", "Ada masalah. Sila cuba lagi."),
          undefined,
          "error"
        )
      );
  // Holding the bin deletes straight away; a tap asks first.
  const confirmDelete = (id: string) =>
    showAlert(t("Delete this essay?", "Padam esei ini?"), t("This can't be undone.", "Tindakan ini tidak boleh dibatalkan."), [
      { text: t("Cancel", "Batal"), style: "cancel" },
      { text: t("Hold to delete", "Tahan untuk padam"), style: "destructive", hold: true, onPress: () => remove(id) },
    ]);

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <StatusBar style={isDark ? "light" : "dark"} />
      <Header
        title={subject ? t(`${ESSAY_NAME[subject]} essays`, `Esei ${ESSAY_NAME[subject]}`) : t("Marked essays", "Esei dinilai")}
        maxWidth={760}
      />
      <SkeletonHandoff
        fill
        ready={loaded}
        label={t("Loading essays", "Memuatkan esei")}
        skeleton={
          <View style={styles.scroll}>
            <SkeletonRows rows={6} badge={58} />
          </View>
        }
      >
      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.scroll}
        ListEmptyComponent={
          <View style={styles.emptyWrap}>
            <NoEssaysScene />
            <Text style={styles.empty}>{t("No essays marked yet.", "Belum ada esei dinilai.")}</Text>
          </View>
        }
        renderItem={({ item, index }) => (
          <View style={[styles.item, index === 0 && styles.first, index === items.length - 1 && styles.last]}>
            <EssayRow
              item={item}
              divider={index > 0}
              showSubject={!subject}
              right={
                <HoldButton
                  onHold={() => remove(item.id)}
                  onTap={() => confirmDelete(item.id)}
                  fill={`${colors.dangerRing}99`}
                  style={styles.delete}
                  accessibilityLabel={`${t("Delete", "Padam")} ${essayTitle(item)}`}
                >
                  <Feather name="trash-2" size={18} color={colors.subtleText} />
                </HoldButton>
              }
            />
          </View>
        )}
      />
      </SkeletonHandoff>
    </SafeAreaView>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create(
    withFontFamily({
      safeArea: { flex: 1, backgroundColor: colors.background },
      scroll: { padding: 20, paddingTop: 6, width: "100%", maxWidth: 760, alignSelf: "center" },
      item: { backgroundColor: colors.surface, paddingHorizontal: 14 },
      first: { borderTopLeftRadius: 22, borderTopRightRadius: 22 },
      last: { borderBottomLeftRadius: 22, borderBottomRightRadius: 22 },
      delete: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center" },
      empty: { fontSize: 15, color: colors.subtleText, textAlign: "center" },
      emptyWrap: { alignItems: "center", gap: 10, marginTop: 40 },
    })
  );

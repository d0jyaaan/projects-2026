import React, { useEffect, useMemo, useState } from "react";
import { SafeAreaView, ScrollView, StyleSheet, Text, TouchableOpacity, View, Share } from "react-native";
import { StatusBar } from "expo-status-bar";
import { Feather } from "@expo/vector-icons";
import Constants from "expo-constants";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useTheme, ThemeColors } from "../context/ThemeContext";
import { useAppAlert } from "../context/AppAlertContext";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { SwitchButton } from "../components/motion";
import useStudyMotion from "../hooks/useStudyMotion";
import { Segmented } from "../practice/ui";
import { RootStackParamList } from "../navigation/types";
import { addHistoryItem, clearHistory, loadHistory } from "../../services/historyStorage";
import { getMe, MeResponse } from "../../services/billingApi";
import {
  sampleQuestionText,
  sampleEssayText,
  sampleResult,
  buildSampleHistoryItem,
  sampleQuestionTextEnglish,
  sampleEssayTextEnglish,
  sampleResultEnglish,
  buildSampleHistoryItemEnglish,
} from "../sampleData";
import { withFontFamily, fontFamily } from "../theme/typography";

const APP_VERSION = Constants.expoConfig?.version ?? "1.0.0";

export default function SettingsScreen() {
  const { colors, isDark, toggleDarkMode } = useTheme();
  const { showAlert } = useAppAlert();
  const { user, signOut } = useAuth();
  const { lang, setLang } = useLanguage();
  const motion = useStudyMotion();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [me, setMe] = useState<MeResponse | null>(null);

  useEffect(() => {
    getMe()
      .then(setMe)
      .catch((error) => console.error(error));
  }, []);

  const subscriptionSubtext = !me
    ? "Loading…"
    : me.subscription_status === "active"
      ? "Pro — unlimited marking"
      : `Free — ${me.grades_used_this_period}/${me.free_limit} used this month`;

  const handleSignOut = () => {
    showAlert("Sign out?", "You can sign back in with Google anytime.", [
      { text: "Cancel", style: "cancel" },
      { text: "Sign out", style: "destructive", onPress: signOut },
    ]);
  };

  const handlePreviewSample = () => {
    navigation.navigate("Results", { item: buildSampleHistoryItem() });
  };

  const handleAddSampleToHistory = async () => {
    await addHistoryItem({
      subject: "bm",
      questionText: sampleQuestionText,
      essayText: sampleEssayText,
      result: sampleResult,
    });
    showAlert("Added", "Sample result added to History — no API call made.", undefined, "success");
  };

  const handlePreviewSampleEnglish = () => {
    navigation.navigate("Results", { item: buildSampleHistoryItemEnglish() });
  };

  const handleAddSampleToHistoryEnglish = async () => {
    await addHistoryItem({
      subject: "english",
      questionText: sampleQuestionTextEnglish,
      essayText: sampleEssayTextEnglish,
      result: sampleResultEnglish,
    });
    showAlert("Added", "Sample result added to History — no API call made.", undefined, "success");
  };

  const handleExportHistory = async () => {
    const history = await loadHistory();
    if (history.length === 0) {
      showAlert("Nothing to export", "You don't have any marked essays yet.");
      return;
    }
    try {
      await Share.share({
        title: "SPM Essay Grader History",
        message: JSON.stringify(history, null, 2),
      });
    } catch (error) {
      showAlert("Export failed", error instanceof Error ? error.message : "Something went wrong.", undefined, "error");
    }
  };

  const handleClearHistory = () => {
    showAlert("Clear all history?", "This deletes every marked essay. This can't be undone.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Clear",
        style: "destructive",
        onPress: async () => {
          await clearHistory();
          showAlert("Cleared", "Your history has been cleared.", undefined, "success");
        },
      },
    ]);
  };

  const handleAbout = () => {
    showAlert(
      "SPM Essay Grader",
      `Version ${APP_VERSION}\n\nAI-assisted essay marking for SPM Bahasa Melayu and English.`
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style={isDark ? "light" : "dark"} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.eyebrow}>You</Text>
        <Text style={styles.title}>Settings</Text>
        <Text style={styles.subtitle}>A couple of things you can tune.</Text>

        <Text style={styles.sectionLabel}>Account</Text>

        <View style={styles.row}>
          <View style={[styles.setIcon, { backgroundColor: colors.skyBg }]}>
            <Feather name="user" size={15} color={colors.skyDeep} />
          </View>
          <View style={styles.rowTextGroup}>
            <Text style={styles.rowLabel}>{user?.email ?? "Signed in"}</Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.row}
          onPress={() => navigation.navigate("Upgrade")}
          activeOpacity={0.85}
        >
          <View style={[styles.setIcon, { backgroundColor: colors.mintBg }]}>
            <Feather name="zap" size={15} color={colors.mintDeep} />
          </View>
          <View style={styles.rowTextGroup}>
            <Text style={styles.rowLabel}>Subscription</Text>
            <Text style={styles.rowSubtext}>{subscriptionSubtext}</Text>
          </View>
          <Feather name="chevron-right" size={16} color={colors.faintText} />
        </TouchableOpacity>

        <TouchableOpacity style={styles.row} onPress={handleSignOut} activeOpacity={0.85}>
          <View style={[styles.setIcon, { backgroundColor: colors.dangerBg }]}>
            <Feather name="log-out" size={15} color={colors.dangerDeep} />
          </View>
          <View style={styles.rowTextGroup}>
            <Text style={[styles.rowLabel, { color: colors.dangerDeep }]}>Sign Out</Text>
          </View>
        </TouchableOpacity>

        <Text style={styles.sectionLabel}>Preferences</Text>

        <View style={styles.row}>
          <View style={[styles.setIcon, { backgroundColor: colors.lavBg }]}>
            <Feather name="moon" size={15} color={colors.lavDeep} />
          </View>
          <View style={styles.rowTextGroup}>
            <Text style={styles.rowLabel}>Dark mode</Text>
            <Text style={styles.rowSubtext}>Easier on the eyes at night.</Text>
          </View>

          <TouchableOpacity
            onPress={toggleDarkMode}
            activeOpacity={0.85}
            accessibilityRole="switch"
            accessibilityLabel="Dark mode"
            accessibilityState={{ checked: isDark }}
          >
            {isDark ? (
              <View style={[styles.switchTrack, { backgroundColor: colors.heroRing }]}>
                <View style={[styles.switchThumb, styles.switchThumbOn]} />
              </View>
            ) : (
              <View style={[styles.switchTrack, { backgroundColor: colors.border }]}>
                <View style={styles.switchThumb} />
              </View>
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.row}>
          <View style={[styles.setIcon, { backgroundColor: colors.butterBg }]}>
            <Feather name="zap" size={15} color={colors.butterDeep} />
          </View>
          <View style={styles.rowTextGroup}>
            <Text style={styles.rowLabel}>Study animations</Text>
          </View>
          <SwitchButton value={motion.on} onChange={motion.setOn} label="Study animations" />
        </View>

        <View style={styles.row}>
          <View style={[styles.setIcon, { backgroundColor: colors.skyBg }]}>
            <Feather name="globe" size={15} color={colors.skyDeep} />
          </View>
          <View style={styles.rowTextGroup}>
            <Text style={styles.rowLabel}>Language</Text>
            <Text style={styles.rowSubtext}>Questions and topics show in this language first.</Text>
          </View>
          <View style={{ width: 132 }}>
            <Segmented
              options={[
                { value: "en" as const, label: "English" },
                { value: "ms" as const, label: "BM" },
              ]}
              value={lang}
              onChange={setLang}
            />
          </View>
        </View>

        <Text style={styles.sectionLabel}>Data</Text>

        <TouchableOpacity style={styles.row} onPress={handleExportHistory} activeOpacity={0.85}>
          <View style={[styles.setIcon, { backgroundColor: colors.skyBg }]}>
            <Feather name="download" size={15} color={colors.skyDeep} />
          </View>
          <View style={styles.rowTextGroup}>
            <Text style={styles.rowLabel}>Export History</Text>
            <Text style={styles.rowSubtext}>Share your marked essays as a file.</Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity style={styles.row} onPress={handleClearHistory} activeOpacity={0.85}>
          <View style={[styles.setIcon, { backgroundColor: colors.dangerBg }]}>
            <Feather name="trash-2" size={15} color={colors.dangerDeep} />
          </View>
          <View style={styles.rowTextGroup}>
            <Text style={[styles.rowLabel, { color: colors.dangerDeep }]}>Clear History</Text>
            <Text style={styles.rowSubtext}>Deletes every marked essay. Can't be undone.</Text>
          </View>
        </TouchableOpacity>

        <Text style={styles.sectionLabel}>About</Text>

        <TouchableOpacity style={styles.row} onPress={handleAbout} activeOpacity={0.85}>
          <View style={[styles.setIcon, { backgroundColor: colors.panel }]}>
            <Feather name="info" size={15} color={colors.subtleText} />
          </View>
          <View style={styles.rowTextGroup}>
            <Text style={styles.rowLabel}>SPM Essay Grader</Text>
          </View>
          <Text style={styles.versionText}>v{APP_VERSION}</Text>
        </TouchableOpacity>

        <View style={styles.devSection}>
          <Text style={styles.devLabel}>Developer</Text>
          <Text style={styles.devSubtext}>
            Preview UI changes using a fixed sample result — no API calls, no cost.
          </Text>

          <Text style={styles.devSubLabel}>Bahasa Melayu</Text>

          <TouchableOpacity
            style={styles.devButton}
            onPress={handlePreviewSample}
            activeOpacity={0.85}
          >
            <View style={[styles.setIcon, { backgroundColor: colors.mintBg }]}>
              <Feather name="eye" size={15} color={colors.mintDeep} />
            </View>
            <Text style={styles.devButtonText}>
              Preview sample result
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.devButton}
            onPress={handleAddSampleToHistory}
            activeOpacity={0.85}
          >
            <View style={[styles.setIcon, { backgroundColor: colors.skyBg }]}>
              <Feather name="package" size={15} color={colors.skyDeep} />
            </View>
            <Text style={styles.devButtonText}>
              Add sample to History
            </Text>
          </TouchableOpacity>

          <Text style={[styles.devSubLabel, { marginTop: 6 }]}>English</Text>

          <TouchableOpacity
            style={styles.devButton}
            onPress={handlePreviewSampleEnglish}
            activeOpacity={0.85}
          >
            <View style={[styles.setIcon, { backgroundColor: colors.mintBg }]}>
              <Feather name="eye" size={15} color={colors.mintDeep} />
            </View>
            <Text style={styles.devButtonText}>
              Preview sample result
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.devButton}
            onPress={handleAddSampleToHistoryEnglish}
            activeOpacity={0.85}
          >
            <View style={[styles.setIcon, { backgroundColor: colors.skyBg }]}>
              <Feather name="package" size={15} color={colors.skyDeep} />
            </View>
            <Text style={styles.devButtonText}>
              Add sample to History
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create(withFontFamily({
    safeArea: {
      flex: 1,
      backgroundColor: colors.background,
    },
    content: {
      padding: 20,
      paddingBottom: 110,
    },
    eyebrow: {
      fontSize: 12,
      fontWeight: "700",
      letterSpacing: 0.6,
      textTransform: "uppercase",
      color: colors.heroRing,
      marginBottom: 6,
    },
    title: {
      fontSize: 26,
      fontFamily: fontFamily.quicksand.bold,
      color: colors.text,
      marginBottom: 8,
      letterSpacing: -0.3,
    },
    subtitle: {
      fontSize: 14,
      color: colors.subtleText,
      marginBottom: 22,
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      backgroundColor: colors.surface,
      borderRadius: 18,
      padding: 14,
      borderWidth: 1,
      borderColor: colors.border,
      marginBottom: 10,
    },
    setIcon: {
      width: 34,
      height: 34,
      borderRadius: 11,
      alignItems: "center",
      justifyContent: "center",
      flexShrink: 0,
    },
    rowTextGroup: {
      flex: 1,
      marginRight: 12,
    },
    rowLabel: {
      fontSize: 14.5,
      fontFamily: fontFamily.quicksand.bold,
      color: colors.text,
    },
    rowSubtext: {
      fontSize: 12,
      color: colors.subtleText,
      marginTop: 2,
    },
    versionText: {
      fontSize: 12,
      fontWeight: "700",
      color: colors.faintText,
    },
    sectionLabel: {
      fontSize: 12,
      fontWeight: "700",
      letterSpacing: 0.6,
      textTransform: "uppercase",
      color: colors.subtleText,
      marginTop: 10,
      marginBottom: 8,
    },
    devSection: {
      marginTop: 14,
      gap: 10,
    },
    devLabel: {
      fontSize: 12,
      fontWeight: "700",
      letterSpacing: 0.6,
      textTransform: "uppercase",
      color: colors.subtleText,
      marginBottom: 4,
    },
    devSubtext: {
      fontSize: 12.5,
      color: colors.subtleText,
      marginBottom: 2,
    },
    devSubLabel: {
      fontSize: 11,
      fontFamily: fontFamily.quicksand.bold,
      color: colors.faintText,
      marginTop: 2,
    },
    devButton: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      backgroundColor: colors.surface,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: colors.border,
      paddingVertical: 12,
      paddingHorizontal: 14,
    },
    devButtonText: {
      fontSize: 13,
      fontFamily: fontFamily.quicksand.bold,
      color: colors.text,
    },
    switchTrack: {
      width: 46,
      height: 27,
      borderRadius: 20,
      padding: 2.5,
      justifyContent: "center",
    },
    switchThumb: {
      width: 22,
      height: 22,
      borderRadius: 11,
      backgroundColor: colors.surface,
      alignSelf: "flex-start",
    },
    switchThumbOn: {
      alignSelf: "flex-end",
    },
  }));

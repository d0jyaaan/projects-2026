import React, { useMemo } from "react";
import { SafeAreaView, StyleSheet, Text, TouchableOpacity, View, Alert } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useTheme, ThemeColors } from "../context/ThemeContext";
import { RootStackParamList } from "../navigation/types";
import { addHistoryItem } from "../../services/historyStorage";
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

export default function SettingsScreen() {
  const { colors, isDark, toggleDarkMode } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const styles = useMemo(() => createStyles(colors), [colors]);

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
    Alert.alert("Added", "Sample result added to History — no API call made.");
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
    Alert.alert("Added", "Sample result added to History — no API call made.");
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style={isDark ? "light" : "dark"} />
      <View style={styles.content}>
        <Text style={styles.eyebrow}>You</Text>
        <Text style={styles.title}>Settings</Text>
        <Text style={styles.subtitle}>A couple of things you can tune.</Text>

        <View style={styles.row}>
          <View style={[styles.setIcon, { backgroundColor: colors.lavBg }]}>
            <Text style={styles.setIconEmoji}>🌙</Text>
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
              <Text style={styles.setIconEmoji}>👁️</Text>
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
              <Text style={styles.setIconEmoji}>📦</Text>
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
              <Text style={styles.setIconEmoji}>👁️</Text>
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
              <Text style={styles.setIconEmoji}>📦</Text>
            </View>
            <Text style={styles.devButtonText}>
              Add sample to History
            </Text>
          </TouchableOpacity>
        </View>
      </View>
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
    },
    setIcon: {
      width: 34,
      height: 34,
      borderRadius: 11,
      alignItems: "center",
      justifyContent: "center",
      flexShrink: 0,
    },
    setIconEmoji: {
      fontSize: 15,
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
    devSection: {
      marginTop: 24,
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

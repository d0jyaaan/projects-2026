import React, { useMemo } from "react";
import { SafeAreaView, StyleSheet, Text, TouchableOpacity, View, Alert } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useTheme } from "../context/ThemeContext";
import { RootStackParamList } from "../navigation/types";
import { addHistoryItem } from "../../services/historyStorage";
import { sampleQuestionText, sampleEssayText, sampleResult, buildSampleHistoryItem } from "../sampleData";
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

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style={isDark ? "light" : "dark"} />
      <View style={styles.content}>
        <Text style={styles.eyebrow}>You</Text>
        <Text style={styles.title}>Settings</Text>
        <Text style={styles.subtitle}>A couple of things you can tune.</Text>

        <View style={styles.row}>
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
              <View style={[styles.switchTrack, { backgroundColor: colors.accentText }]}>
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

          <TouchableOpacity
            style={[styles.devButton, { borderColor: colors.border }]}
            onPress={handlePreviewSample}
            activeOpacity={0.85}
          >
            <Text style={[styles.devButtonText, { color: colors.text }]}>
              Preview sample result
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.devButton, { borderColor: colors.border }]}
            onPress={handleAddSampleToHistory}
            activeOpacity={0.85}
          >
            <Text style={[styles.devButtonText, { color: colors.text }]}>
              Add sample to History
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

const createStyles = (colors: ReturnType<typeof useTheme>["colors"]) =>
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
      fontWeight: "600",
      letterSpacing: 0.6,
      textTransform: "uppercase",
      color: colors.accentText,
      marginBottom: 6,
      fontFamily: fontFamily.oswald.semibold,
    },
    title: {
      fontSize: 28,
      fontWeight: "800",
      color: colors.text,
      marginBottom: 8,
      letterSpacing: -0.3,
      fontFamily: fontFamily.oswald.semibold,
    },
    subtitle: {
      fontSize: 14,
      color: colors.subtleText,
      marginBottom: 22,
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      backgroundColor: colors.surface,
      borderRadius: 8,
      padding: 16,
      borderWidth: 1.5,
      borderColor: colors.border,
    },
    rowTextGroup: {
      flex: 1,
      marginRight: 12,
    },
    rowLabel: {
      fontSize: 15,
      fontWeight: "600",
      color: colors.text,
    },
    rowSubtext: {
      fontSize: 12.5,
      color: colors.subtleText,
      marginTop: 2,
    },
    devSection: {
      marginTop: 24,
    },
    devLabel: {
      fontSize: 12,
      fontWeight: "600",
      letterSpacing: 0.6,
      textTransform: "uppercase",
      color: colors.subtleText,
      marginBottom: 4,
      fontFamily: fontFamily.oswald.semibold,
    },
    devSubtext: {
      fontSize: 12.5,
      color: colors.subtleText,
      marginBottom: 12,
    },
    devButton: {
      backgroundColor: colors.surface,
      borderRadius: 8,
      borderWidth: 1.5,
      borderStyle: "dashed",
      paddingVertical: 12,
      alignItems: "center",
      marginBottom: 10,
    },
    devButtonText: {
      fontSize: 12.5,
      fontWeight: "600",
      letterSpacing: 0.4,
      textTransform: "uppercase",
      fontFamily: fontFamily.oswald.semibold,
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

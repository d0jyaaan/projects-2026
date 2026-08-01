import React from "react";
import { SafeAreaView, StyleSheet, Text, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { Feather } from "@expo/vector-icons";
import { useTheme } from "../context/ThemeContext";

export default function HistoryScreen() {
  const { colors, isDark } = useTheme();
  const styles = createStyles(colors);

  // Placeholder — once grading is wired up, past graded submissions
  // will be listed here (e.g. loaded from local storage or a backend).
  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style={isDark ? "light" : "dark"} />
      <View style={styles.content}>
        <Text style={styles.eyebrow}>Past work</Text>
        <Text style={styles.title}>History</Text>
        <Text style={styles.subtitle}>Every essay you've graded, in one place.</Text>

        <View style={styles.emptyState}>
          <View style={styles.emptyIcon}>
            <Feather name="clock" size={26} color={colors.subtleText} />
          </View>
          <Text style={styles.emptyTitle}>Nothing graded yet</Text>
          <Text style={styles.emptySubtext}>
            Once you grade an essay, it'll show up here so you can look back on it.
          </Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const createStyles = (colors: ReturnType<typeof useTheme>["colors"]) =>
  StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: colors.background,
    },
    content: {
      flex: 1,
      padding: 20,
    },
    eyebrow: {
      fontSize: 12,
      fontWeight: "600",
      letterSpacing: 0.6,
      textTransform: "uppercase",
      color: colors.gradB,
      marginBottom: 6,
    },
    title: {
      fontSize: 28,
      fontWeight: "800",
      color: colors.text,
      marginBottom: 8,
      letterSpacing: -0.3,
    },
    subtitle: {
      fontSize: 14,
      color: colors.subtleText,
    },
    emptyState: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
    },
    emptyIcon: {
      width: 64,
      height: 64,
      borderRadius: 20,
      backgroundColor: colors.surface,
      borderWidth: 1.5,
      borderColor: colors.border,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 6,
    },
    emptyTitle: {
      fontSize: 17,
      fontWeight: "700",
      color: colors.text,
    },
    emptySubtext: {
      fontSize: 13.5,
      color: colors.subtleText,
      textAlign: "center",
      maxWidth: 240,
      lineHeight: 19,
    },
  });

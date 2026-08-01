import React from "react";
import { SafeAreaView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { LinearGradient } from "expo-linear-gradient";
import { useTheme } from "../context/ThemeContext";

export default function SettingsScreen() {
  const { colors, isDark, toggleDarkMode } = useTheme();
  const styles = createStyles(colors);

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

          <TouchableOpacity onPress={toggleDarkMode} activeOpacity={0.85}>
            {isDark ? (
              <LinearGradient
                colors={[colors.gradA, colors.gradB]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.switchTrack}
              >
                <View style={[styles.switchThumb, styles.switchThumbOn]} />
              </LinearGradient>
            ) : (
              <View style={[styles.switchTrack, { backgroundColor: colors.border }]}>
                <View style={styles.switchThumb} />
              </View>
            )}
          </TouchableOpacity>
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
      marginBottom: 22,
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      backgroundColor: colors.surface,
      borderRadius: 18,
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
      backgroundColor: "#ffffff",
      alignSelf: "flex-start",
    },
    switchThumbOn: {
      alignSelf: "flex-end",
    },
  });

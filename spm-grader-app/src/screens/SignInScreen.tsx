import React, { useMemo, useState } from "react";
import { ActivityIndicator, SafeAreaView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { AntDesign, Feather } from "@expo/vector-icons";
import { useTheme, ThemeColors } from "../context/ThemeContext";
import { useAuth } from "../context/AuthContext";
import { withFontFamily, fontFamily } from "../theme/typography";

export default function SignInScreen() {
  const { colors, isDark } = useTheme();
  const { signInWithGoogle, continueAsGuest } = useAuth();
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const styles = useMemo(() => createStyles(colors), [colors]);

  const handleGoogleSignIn = async () => {
    setError(null);
    setIsSigningIn(true);
    try {
      await signInWithGoogle();
    } catch (e) {
      console.error(e);
      // The real reason names setup steps (Firebase, .env), so only show it in development.
      setError(
        __DEV__ && e instanceof Error ? e.message : "Couldn't sign in. Check your connection and try again."
      );
    } finally {
      setIsSigningIn(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style={isDark ? "light" : "dark"} />
      <View style={styles.content}>
        <View style={[styles.icon, { backgroundColor: colors.mintBg }]}>
          <Feather name="edit-2" size={28} color={colors.mintDeep} />
        </View>
        <Text style={styles.title}>SPM Grader</Text>
        <Text style={styles.subtitle}>
          Sign in to save your marked essays and track your progress across devices.
        </Text>

        <TouchableOpacity
          style={styles.googleButton}
          onPress={handleGoogleSignIn}
          activeOpacity={0.85}
          disabled={isSigningIn}
          accessibilityRole="button"
          accessibilityLabel="Sign in with Google"
        >
          {isSigningIn ? (
            <ActivityIndicator color={colors.text} />
          ) : (
            <>
              <AntDesign name="google" size={18} color={colors.text} />
              <Text style={styles.googleButtonText}>Continue with Google</Text>
            </>
          )}
        </TouchableOpacity>

        {error && <Text style={styles.errorText}>{error}</Text>}

        {__DEV__ && (
          <TouchableOpacity onPress={continueAsGuest} style={{ marginTop: 18, padding: 10 }} accessibilityRole="button">
            <Text style={{ color: colors.subtleText, fontSize: 14, textDecorationLine: "underline" }}>
              Try without signing in (dev only)
            </Text>
          </TouchableOpacity>
        )}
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
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: 32,
    },
    icon: {
      width: 64,
      height: 64,
      borderRadius: 20,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 20,
    },
    title: {
      fontSize: 24,
      fontFamily: fontFamily.quicksand.bold,
      color: colors.text,
      marginBottom: 8,
    },
    subtitle: {
      fontSize: 14,
      color: colors.subtleText,
      textAlign: "center",
      lineHeight: 20,
      marginBottom: 32,
      maxWidth: 280,
    },
    googleButton: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 10,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 16,
      paddingVertical: 14,
      paddingHorizontal: 24,
      width: "100%",
      minHeight: 50,
    },
    googleButtonText: {
      fontSize: 14.5,
      fontFamily: fontFamily.quicksand.bold,
      color: colors.text,
    },
    errorText: {
      fontSize: 12.5,
      color: colors.dangerDeep,
      textAlign: "center",
      marginTop: 16,
      lineHeight: 18,
    },
  }));

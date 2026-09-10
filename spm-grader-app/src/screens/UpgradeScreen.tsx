import React, { useCallback, useEffect, useMemo, useState } from "react";
import { ActivityIndicator, SafeAreaView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import * as WebBrowser from "expo-web-browser";
import { Feather } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useTheme, ThemeColors } from "../context/ThemeContext";
import { useAppAlert } from "../context/AppAlertContext";
import { RootStackParamList } from "../navigation/types";
import { createCheckoutSession, createPortalSession, getMe, MeResponse } from "../../services/billingApi";
import { withFontFamily, fontFamily } from "../theme/typography";

const CHECKOUT_REDIRECT_URL = "spmgrader://billing-return";

export default function UpgradeScreen() {
  const { colors, isDark } = useTheme();
  const { showAlert } = useAppAlert();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [me, setMe] = useState<MeResponse | null>(null);
  const [isLoadingMe, setIsLoadingMe] = useState(true);
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [isOpeningPortal, setIsOpeningPortal] = useState(false);
  const styles = useMemo(() => createStyles(colors), [colors]);

  const refreshMe = useCallback(async () => {
    try {
      setMe(await getMe());
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoadingMe(false);
    }
  }, []);

  useEffect(() => {
    refreshMe();
  }, [refreshMe]);

  const handleSubscribe = async () => {
    setIsCheckingOut(true);
    try {
      const url = await createCheckoutSession();
      const result = await WebBrowser.openAuthSessionAsync(url, CHECKOUT_REDIRECT_URL);
      // The Stripe webhook that flips subscription_status can land a beat
      // after the redirect fires, so give it one short retry before
      // settling on whatever GET /me returns.
      if (result.type === "success") {
        await refreshMe();
        await new Promise((resolve) => setTimeout(resolve, 1500));
      }
      await refreshMe();
    } catch (error) {
      showAlert(
        "Checkout failed",
        error instanceof Error ? error.message : "Something went wrong. Try again.",
        undefined,
        "error"
      );
    } finally {
      setIsCheckingOut(false);
    }
  };

  const handleManageSubscription = async () => {
    setIsOpeningPortal(true);
    try {
      const url = await createPortalSession();
      const result = await WebBrowser.openAuthSessionAsync(url, CHECKOUT_REDIRECT_URL);
      // Cancellations made in the portal are also delivered via the Stripe
      // webhook, which can land a beat after the browser closes -- same
      // short-retry pattern as handleSubscribe below.
      if (result.type === "success") {
        await refreshMe();
        await new Promise((resolve) => setTimeout(resolve, 1500));
      }
      await refreshMe();
    } catch (error) {
      showAlert(
        "Couldn't open subscription management",
        error instanceof Error ? error.message : "Something went wrong. Try again.",
        undefined,
        "error"
      );
    } finally {
      setIsOpeningPortal(false);
    }
  };

  const isSubscribed = me?.subscription_status === "active";

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style={isDark ? "light" : "dark"} />
      <View style={styles.headerRow}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backButton}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Feather name="chevron-left" size={22} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Upgrade</Text>
        <View style={{ width: 22 }} />
      </View>

      {isLoadingMe ? (
        <View style={styles.loadingWrap}>
          <ActivityIndicator color={colors.heroRing} />
        </View>
      ) : (
        <View style={styles.content}>
          <View style={[styles.icon, { backgroundColor: colors.mintBg }]}>
            <Feather name={isSubscribed ? "check" : "zap"} size={26} color={colors.mintDeep} />
          </View>

          {isSubscribed ? (
            <>
              <Text style={styles.title}>You're on Pro</Text>
              <Text style={styles.subtitle}>Unlimited essay grading, no monthly cap.</Text>

              <TouchableOpacity
                style={[styles.subscribeButton, styles.manageButton, { borderColor: colors.border }]}
                onPress={handleManageSubscription}
                activeOpacity={0.85}
                disabled={isOpeningPortal}
                accessibilityRole="button"
                accessibilityLabel="Manage subscription"
              >
                {isOpeningPortal ? (
                  <ActivityIndicator color={colors.text} />
                ) : (
                  <Text style={[styles.subscribeButtonText, { color: colors.text }]}>Manage subscription</Text>
                )}
              </TouchableOpacity>
            </>
          ) : (
            <>
              <Text style={styles.title}>SPM Grader Pro</Text>
              <Text style={styles.subtitle}>
                {me
                  ? `${me.grades_used_this_period} of ${me.free_limit} free grades used this month.`
                  : "Unlock unlimited essay grading."}
              </Text>

              <View style={styles.card}>
                <View style={styles.cardRow}>
                  <Feather name="check-circle" size={16} color={colors.mintDeep} />
                  <Text style={styles.cardRowText}>Unlimited essay grading</Text>
                </View>
                <View style={styles.cardRow}>
                  <Feather name="check-circle" size={16} color={colors.mintDeep} />
                  <Text style={styles.cardRowText}>Bahasa Melayu and English, both papers</Text>
                </View>
                <View style={styles.cardRow}>
                  <Feather name="check-circle" size={16} color={colors.mintDeep} />
                  <Text style={styles.cardRowText}>Priority grading queue</Text>
                </View>
              </View>

              <TouchableOpacity
                style={[styles.subscribeButton, { backgroundColor: colors.heroRing }]}
                onPress={handleSubscribe}
                activeOpacity={0.85}
                disabled={isCheckingOut}
                accessibilityRole="button"
                accessibilityLabel="Subscribe to SPM Grader Pro"
              >
                {isCheckingOut ? (
                  <ActivityIndicator color={colors.surface} />
                ) : (
                  <Text style={[styles.subscribeButtonText, { color: colors.surface }]}>Subscribe</Text>
                )}
              </TouchableOpacity>
            </>
          )}
        </View>
      )}
    </SafeAreaView>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create(withFontFamily({
    safeArea: {
      flex: 1,
      backgroundColor: colors.background,
    },
    headerRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingHorizontal: 20,
      paddingTop: 20,
    },
    backButton: {
      padding: 4,
    },
    headerTitle: {
      fontSize: 14,
      letterSpacing: 0.4,
      color: colors.text,
      fontFamily: fontFamily.quicksand.bold,
    },
    loadingWrap: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
    },
    content: {
      flex: 1,
      alignItems: "center",
      paddingHorizontal: 28,
      paddingTop: 24,
    },
    icon: {
      width: 60,
      height: 60,
      borderRadius: 18,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 18,
    },
    title: {
      fontSize: 22,
      fontFamily: fontFamily.quicksand.bold,
      color: colors.text,
      marginBottom: 8,
    },
    subtitle: {
      fontSize: 13.5,
      color: colors.subtleText,
      textAlign: "center",
      lineHeight: 19,
      marginBottom: 24,
      maxWidth: 280,
    },
    card: {
      width: "100%",
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 18,
      padding: 16,
      gap: 12,
      marginBottom: 24,
    },
    cardRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
    },
    cardRowText: {
      fontSize: 13,
      color: colors.text,
      flex: 1,
    },
    subscribeButton: {
      width: "100%",
      paddingVertical: 15,
      borderRadius: 16,
      alignItems: "center",
    },
    subscribeButtonText: {
      fontSize: 14.5,
      fontFamily: fontFamily.quicksand.bold,
    },
    manageButton: {
      backgroundColor: "transparent",
      borderWidth: 1,
      marginTop: 4,
    },
  }));

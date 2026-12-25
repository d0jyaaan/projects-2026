import React, { useEffect, useMemo, useRef } from "react";
import { Animated, Modal, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useLanguage } from "../context/LanguageContext";
import { useTheme, ThemeColors } from "../context/ThemeContext";
import { withFontFamily, fontFamily } from "../theme/typography";

/** Streak celebration: pops in over the page with a
 * spring scale + rotate on the flame, a handful of falling confetti
 * emoji, and a dismiss button. Animation is skipped entirely under
 * Reduce Motion -- the card just appears/disappears. */
export default function StreakCelebration({
  streak,
  reduceMotion,
  onClose,
}: {
  streak: number;
  reduceMotion: boolean;
  onClose: () => void;
}) {
  const { colors } = useTheme();
  const { t } = useLanguage();
  const styles = useMemo(() => createOverlayStyles(colors), [colors]);

  const scale = useRef(new Animated.Value(reduceMotion ? 1 : 0.3)).current;
  const rotate = useRef(new Animated.Value(reduceMotion ? 0 : -8)).current;
  const CONFETTI_COUNT = 8;
  const CONFETTI_EMOJI = ["🎉", "⭐", "🎊", "✨"];
  const confetti = useRef(
    Array.from({ length: CONFETTI_COUNT }, () => ({
      translateY: new Animated.Value(0),
      opacity: new Animated.Value(reduceMotion ? 0 : 1),
    }))
  ).current;

  useEffect(() => {
    if (reduceMotion) return;
    Animated.parallel([
      Animated.spring(scale, { toValue: 1, useNativeDriver: true, friction: 5, tension: 60 }),
      Animated.timing(rotate, { toValue: 0, duration: 500, useNativeDriver: true }),
    ]).start();

    confetti.forEach((c, i) => {
      const duration = 1300 + (i % 4) * 100;
      const delay = i * 60;
      Animated.timing(c.translateY, {
        toValue: 130 + (i % 3) * 20,
        duration,
        delay,
        useNativeDriver: true,
      }).start();
      Animated.timing(c.opacity, {
        toValue: 0,
        duration,
        delay,
        useNativeDriver: true,
      }).start();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduceMotion]);

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.celebCard}>
          {!reduceMotion &&
            confetti.map((c, i) => (
              <Animated.Text
                key={i}
                style={[
                  styles.confetti,
                  {
                    left: 16 + ((i * 41) % 220),
                    opacity: c.opacity,
                    transform: [{ translateY: c.translateY }],
                  },
                ]}
              >
                {CONFETTI_EMOJI[i % CONFETTI_EMOJI.length]}
              </Animated.Text>
            ))}

          <Animated.Text
            style={[
              styles.celebFlame,
              {
                transform: [
                  { scale },
                  { rotate: rotate.interpolate({ inputRange: [-8, 0], outputRange: ["-8deg", "0deg"] }) },
                ],
              },
            ]}
          >
            🔥
          </Animated.Text>
          <Text style={styles.celebCount}>{streak}</Text>
          <Text style={styles.celebTitle}>{t(streak === 1 ? "day streak" : "days in a row", "hari berturut-turut")}</Text>
          <TouchableOpacity style={styles.celebBtn} onPress={onClose} activeOpacity={0.85} accessibilityRole="button">
            <Text style={styles.celebBtnText}>{t("Continue", "Teruskan")}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const createOverlayStyles = (colors: ThemeColors) =>
  StyleSheet.create(withFontFamily({
    overlay: {
      // Rendered inside a <Modal>, which paints in its own layer above the
      // whole screen (native: a separate UIWindow/window; web: a portal) --
      // sidesteps the sibling-paint-order clipping that a plain absolutely
      // positioned View scoped to the hero card ran into, where later
      // siblings in the ScrollView (the stat grid) painted over the lower
      // half of the celebration card.
      flex: 1,
      backgroundColor: "rgba(20, 26, 18, 0.55)",
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 40,
      paddingHorizontal: 20,
    },
    celebCard: {
      backgroundColor: colors.surface,
      borderRadius: 24,
      paddingVertical: 24,
      paddingHorizontal: 20,
      alignItems: "center",
      maxWidth: 260,
      width: "100%",
      overflow: "hidden",
      position: "relative",
    },
    confetti: {
      position: "absolute",
      top: -6,
      fontSize: 16,
    },
    celebFlame: {
      fontSize: 48,
      lineHeight: 54,
    },
    celebCount: {
      fontSize: 30,
      fontFamily: fontFamily.quicksand.bold,
      color: colors.butterDeep,
      marginTop: 4,
    },
    celebTitle: {
      fontSize: 16,
      fontFamily: fontFamily.quicksand.bold,
      color: colors.text,
      marginTop: 2,
      marginBottom: 16,
    },
    celebBtn: {
      backgroundColor: colors.heroRing,
      borderRadius: 14,
      paddingVertical: 12,
      alignItems: "center",
      width: "100%",
    },
    celebBtnText: {
      fontSize: 13.5,
      fontFamily: fontFamily.quicksand.bold,
      color: "#fff",
    },
  }));

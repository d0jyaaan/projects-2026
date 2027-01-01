import React, { useEffect, useRef } from "react";
import { Animated, View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BlurView } from "expo-blur";
import { Feather } from "@expo/vector-icons";
import { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { useLanguage } from "../context/LanguageContext";
import { useTheme } from "../context/ThemeContext";
import { withFontFamily, fontFamily } from "../theme/typography";
import useReducedMotion from "../hooks/useReducedMotion";

const ICONS: Record<string, keyof typeof Feather.glyphMap> = {
  Home: "home",
  "Nilai Esei": "edit-2",
  Practice: "book-open",
  Settings: "settings",
};

const LABELS: Record<string, { en: string; ms: string }> = {
  Home: { en: "Home", ms: "Utama" },
  "Nilai Esei": { en: "Essays", ms: "Nilai Esei" },
  Practice: { en: "Practice", ms: "Latihan" },
  Settings: { en: "Settings", ms: "Tetapan" },
};

/** A single tab -- its own small press-in bounce, gated behind Reduce
 * Motion, rather than one shared sliding indicator across the bar. Tabs
 * are label+icon pairs of unequal natural width now (unlike the old
 * icon-only circular bubbles), so a single translating indicator would
 * need per-tab width measurement to track correctly; a per-tab
 * background/scale is simpler and just as readable. */
function TabButton({
  route,
  isFocused,
  onPress,
}: {
  route: { key: string; name: string };
  isFocused: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const reduceMotion = useReducedMotion();
  const scale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (reduceMotion) return;
    Animated.sequence([
      Animated.timing(scale, { toValue: isFocused ? 1.06 : 1, duration: 160, useNativeDriver: true }),
      Animated.spring(scale, { toValue: 1, useNativeDriver: true, friction: 6, tension: 80 }),
    ]).start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isFocused]);

  const { lang } = useLanguage();
  const label = LABELS[route.name]?.[lang] ?? route.name;
  const iconName = ICONS[route.name] ?? "circle";
  const styles = createStyles(colors);

  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.8}
      style={styles.tab}
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: isFocused }}
    >
      <Animated.View
        style={[
          styles.tabInner,
          isFocused && { backgroundColor: colors.heroRing },
          !reduceMotion && { transform: [{ scale }] },
        ]}
      >
        <Feather name={iconName} size={18} color={isFocused ? colors.surface : colors.subtleText} />
        <Text style={[styles.tabLabel, { color: isFocused ? colors.surface : colors.subtleText }]} numberOfLines={1}>
          {label}
        </Text>
      </Animated.View>
    </TouchableOpacity>
  );
}

export default function BubbleTabBar({ state, navigation }: BottomTabBarProps) {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const styles = createStyles(colors);

  return (
    <View style={[styles.wrapper, { bottom: insets.bottom + 18 }]} pointerEvents="box-none">
      <View style={[styles.barContainer, { borderColor: colors.tabBarBorder }]}>
        <BlurView
          intensity={40}
          tint={isDark ? "dark" : "light"}
          style={[styles.blurLayer, { backgroundColor: colors.tabBarOverlay }]}
        />

        <View style={styles.row}>
          {state.routes.map((route, index) => {
            const isFocused = state.index === index;

            const handlePress = () => {
              const event = navigation.emit({
                type: "tabPress",
                target: route.key,
                canPreventDefault: true,
              });
              if (!isFocused && !event.defaultPrevented) {
                navigation.navigate(route.name);
              }
            };

            return <TabButton key={route.key} route={route} isFocused={isFocused} onPress={handlePress} />;
          })}
        </View>
      </View>
    </View>
  );
}

const createStyles = (colors: ReturnType<typeof useTheme>["colors"]) =>
  StyleSheet.create(withFontFamily({
    wrapper: {
      position: "absolute",
      left: 20,
      right: 20,
      alignItems: "stretch",
    },
    barContainer: {
      borderWidth: 1.5,
      borderRadius: 28,
    },
    blurLayer: {
      ...StyleSheet.absoluteFillObject,
      borderRadius: 28,
      overflow: "hidden",
    },
    row: {
      flexDirection: "row",
      gap: 6,
      padding: 6,
    },
    tab: {
      flex: 1,
    },
    tabInner: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
      paddingVertical: 11,
      borderRadius: 20,
    },
    tabLabel: {
      fontSize: 11.5,
      fontFamily: fontFamily.quicksand.semibold,
    },
  }));

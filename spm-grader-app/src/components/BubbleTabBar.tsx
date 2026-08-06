import React, { useEffect, useRef } from "react";
import { Animated, View, TouchableOpacity, StyleSheet } from "react-native";
import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import { Feather } from "@expo/vector-icons";
import { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { useTheme } from "../context/ThemeContext";
import { withFontFamily } from "../theme/typography";

const ICONS: Record<string, keyof typeof Feather.glyphMap> = {
  Home: "home",
  "Nilai Esei": "edit-2",
  Settings: "settings",
};

// This tab always renders as a filled gradient bubble regardless of
// focus state -- a persistent action slot (like a camera app's shutter
// button) rather than one more destination that highlights when active.
const ACTION_TAB = "Nilai Esei";

const BUBBLE_SIZE = 52;
const GAP = 14;

export default function BubbleTabBar({ state, navigation }: BottomTabBarProps) {
  const { colors, isDark } = useTheme();

  // One shared indicator that slides to whichever tab is active, rather
  // than each bubble owning its own independent background fill.
  const indicatorX = useRef(new Animated.Value(state.index * (BUBBLE_SIZE + GAP))).current;

  useEffect(() => {
    Animated.spring(indicatorX, {
      toValue: state.index * (BUBBLE_SIZE + GAP),
      useNativeDriver: true,
      friction: 8,
      tension: 60,
    }).start();
  }, [state.index, indicatorX]);

  return (
    <View style={styles.wrapper} pointerEvents="box-none">
      <View style={[styles.barContainer, { borderColor: colors.tabBarBorder }]}>
        <BlurView
          intensity={40}
          tint={isDark ? "dark" : "light"}
          style={[styles.blurLayer, { backgroundColor: colors.tabBarOverlay }]}
        />

        <Animated.View
          style={[
            styles.indicator,
            { shadowColor: colors.gradB, transform: [{ translateX: indicatorX }] },
          ]}
        >
          <LinearGradient
            colors={[colors.gradA, colors.gradB]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.indicatorFill}
          />
        </Animated.View>

        <View style={styles.row}>
          {state.routes.map((route, index) => {
            const isFocused = state.index === index;
            const iconName = ICONS[route.name] ?? "circle";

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

            if (route.name === ACTION_TAB) {
              return (
                <TouchableOpacity
                  key={route.key}
                  onPress={handlePress}
                  activeOpacity={0.85}
                  style={styles.bubble}
                >
                  <LinearGradient
                    colors={[colors.gradA, colors.gradB]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={[styles.actionFill, { shadowColor: colors.gradB }]}
                  >
                    <Feather name={iconName} size={19} color={colors.onGrad} style={styles.icon} />
                  </LinearGradient>
                </TouchableOpacity>
              );
            }

            return (
              <TouchableOpacity
                key={route.key}
                onPress={handlePress}
                activeOpacity={0.7}
                style={styles.bubble}
              >
                <Feather
                  name={iconName}
                  size={20}
                  color={isFocused ? colors.onGrad : colors.subtleText}
                  style={styles.icon}
                />
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create(withFontFamily({
  wrapper: {
    position: "absolute",
    bottom: 22,
    left: 0,
    right: 0,
    alignItems: "center",
  },
  barContainer: {
    borderWidth: 1.5,
    borderRadius: 40,
    // No overflow: 'hidden' here — reserved for the blur layer only, so
    // the indicator's shadow isn't clipped.
  },
  blurLayer: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 40,
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    gap: GAP,
    padding: 8,
  },
  bubble: {
    width: BUBBLE_SIZE,
    height: BUBBLE_SIZE,
    borderRadius: BUBBLE_SIZE / 2,
    alignItems: "center",
    justifyContent: "center",
  },
  indicator: {
    position: "absolute",
    top: 8,
    left: 8,
    width: BUBBLE_SIZE,
    height: BUBBLE_SIZE,
    borderRadius: BUBBLE_SIZE / 2,
    shadowOpacity: 0.4,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  indicatorFill: {
    width: "100%",
    height: "100%",
    borderRadius: BUBBLE_SIZE / 2,
  },
  actionFill: {
    width: "100%",
    height: "100%",
    borderRadius: BUBBLE_SIZE / 2,
    alignItems: "center",
    justifyContent: "center",
    shadowOpacity: 0.4,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  icon: {
    includeFontPadding: false,
    textAlignVertical: "center",
  },
}));

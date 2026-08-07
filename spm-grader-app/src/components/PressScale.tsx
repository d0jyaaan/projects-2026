import React, { useRef } from "react";
import { Animated, Pressable, PressableProps, StyleProp, ViewStyle } from "react-native";
import useReducedMotion from "../hooks/useReducedMotion";

interface PressScaleProps {
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
  accessibilityRole?: PressableProps["accessibilityRole"];
  accessibilityLabel?: string;
  accessibilityState?: PressableProps["accessibilityState"];
}

/** Wraps a tappable card with a brief scale-down on press, replacing plain
 * TouchableOpacity dimming with a slightly more tactile response. Skips
 * the scale animation under Reduce Motion, since it's decorative rather
 * than functional. Forwards accessibility props to the real Pressable --
 * every card using this component (kekuatan/kelemahan cards, subject
 * pickers, idea cards) gets a real accessibility role for free by
 * passing one through, instead of the wrapper silently swallowing it. */
export default function PressScale({
  onPress,
  style,
  children,
  accessibilityRole,
  accessibilityLabel,
  accessibilityState,
}: PressScaleProps) {
  const scale = useRef(new Animated.Value(1)).current;
  const reduceMotion = useReducedMotion();

  const animateTo = (toValue: number) => {
    if (reduceMotion) return;
    Animated.spring(scale, {
      toValue,
      useNativeDriver: true,
      friction: 8,
      tension: 120,
    }).start();
  };

  return (
    <Pressable
      onPress={onPress}
      onPressIn={() => animateTo(0.97)}
      onPressOut={() => animateTo(1)}
      accessibilityRole={accessibilityRole ?? (onPress ? "button" : undefined)}
      accessibilityLabel={accessibilityLabel}
      accessibilityState={accessibilityState}
    >
      <Animated.View style={[style, { transform: [{ scale }] }]}>{children}</Animated.View>
    </Pressable>
  );
}

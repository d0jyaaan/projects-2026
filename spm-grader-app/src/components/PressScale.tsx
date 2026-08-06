import React, { useRef } from "react";
import { Animated, Pressable, StyleProp, ViewStyle } from "react-native";

interface PressScaleProps {
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

/** Wraps a tappable card with a brief scale-down on press, replacing plain
 * TouchableOpacity dimming with a slightly more tactile response. */
export default function PressScale({ onPress, style, children }: PressScaleProps) {
  const scale = useRef(new Animated.Value(1)).current;

  const animateTo = (toValue: number) => {
    Animated.spring(scale, {
      toValue,
      useNativeDriver: true,
      friction: 8,
      tension: 120,
    }).start();
  };

  return (
    <Pressable onPress={onPress} onPressIn={() => animateTo(0.97)} onPressOut={() => animateTo(1)}>
      <Animated.View style={[style, { transform: [{ scale }] }]}>{children}</Animated.View>
    </Pressable>
  );
}

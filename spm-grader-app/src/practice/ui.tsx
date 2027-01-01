/** Small building blocks shared by the Practice screens. */
import React, { useEffect, useRef, useState } from "react";
import { Animated, Image, Pressable, StyleSheet, Text, TouchableOpacity, View, ViewStyle, StyleProp } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { useTheme, ThemeColors } from "../context/ThemeContext";
import { SquashSwitch, useSquash } from "../components/motion";
import useReducedMotion from "../hooks/useReducedMotion";
import { fontFamily } from "../theme/typography";
import { figureAsset } from "./bank";

export function Header({ title, right, maxWidth }: { title: string; right?: React.ReactNode; maxWidth?: number }) {
  const { colors } = useTheme();
  const navigation = useNavigation();
  return (
    <View style={[s.header, maxWidth ? { width: "100%", maxWidth, alignSelf: "center" } : null]}>
      <TouchableOpacity
        onPress={() => navigation.goBack()}
        hitSlop={10}
        style={s.headerBtn}
        accessibilityRole="button"
        accessibilityLabel="Go back"
      >
        <Feather name="chevron-left" size={24} color={colors.text} />
      </TouchableOpacity>
      <Text style={[s.headerTitle, { color: colors.text }]} numberOfLines={1}>
        {title}
      </Text>
      <View style={s.headerRight}>{right}</View>
    </View>
  );
}

export function Chip({
  label,
  active,
  onPress,
  tone = "mint",
  small,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
  tone?: "mint" | "lav" | "sky";
  small?: boolean;
}) {
  const { colors } = useTheme();
  const on = tone === "lav" ? colors.lavRing : tone === "sky" ? colors.skyRing : colors.heroRing;
  const squash = useSquash();
  return (
    <Pressable
      onPress={onPress}
      onPressIn={squash.onPressIn}
      onPressOut={squash.onPressOut}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
    >
      <Animated.View
        style={[
          s.chip,
          small && s.chipSmall,
          { backgroundColor: active ? on : colors.surface, borderColor: active ? on : colors.border },
          squash.style,
        ]}
      >
        <Text style={[s.chipText, small && { fontSize: 12.5 }, { color: active ? colors.surface : colors.text }]}>{label}</Text>
      </Animated.View>
    </Pressable>
  );
}

export function Segmented<T extends string | number>({
  options,
  value,
  onChange,
  style,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  const reduce = useReducedMotion();
  const [width, setWidth] = useState(0);
  const index = options.findIndex((o) => o.value === value);
  const pos = useRef(new Animated.Value(index)).current;
  const squash = useRef(new Animated.Value(0)).current;
  const last = useRef(index);
  // The pill slides to the new choice, flattening on the way.
  useEffect(() => {
    if (last.current === index) return;
    const from = last.current;
    last.current = index;
    if (reduce || index < 0 || from < 0) {
      pos.setValue(index);
      return;
    }
    Animated.spring(pos, { toValue: index, friction: 8, tension: 110, useNativeDriver: true }).start();
    Animated.sequence([
      Animated.timing(squash, { toValue: 1, duration: 90, useNativeDriver: true }),
      Animated.spring(squash, { toValue: 0, friction: 4, tension: 140, useNativeDriver: true }),
    ]).start();
  }, [index, reduce, pos, squash]);
  const step = Math.max(0, width - 6) / options.length;
  return (
    <View style={[s.seg, { backgroundColor: colors.panel }, style]} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {step > 0 && index >= 0 && (
        <Animated.View
          style={[
            s.segPill,
            {
              width: step,
              backgroundColor: colors.surface,
              transform: [
                { translateX: Animated.multiply(pos, step) },
                { scaleX: squash.interpolate({ inputRange: [-1, 0, 1], outputRange: [0.96, 1, 1.05] }) },
                { scaleY: squash.interpolate({ inputRange: [-1, 0, 1], outputRange: [1.08, 1, 0.8] }) },
              ],
            },
          ]}
        />
      )}
      {options.map((o) => {
        const on = o.value === value;
        return (
          <TouchableOpacity
            key={String(o.value)}
            onPress={() => onChange(o.value)}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            style={s.segItem}
          >
            <Text style={[s.segText, { color: on ? colors.text : colors.subtleText }]}>{o.label}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

export function Toggle({
  label,
  hint,
  value,
  onChange,
}: {
  label: string;
  hint?: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  const { colors } = useTheme();
  const [pressed, setPressed] = useState(false);
  return (
    <Pressable
      onPress={() => onChange(!value)}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      style={s.toggleRow}
    >
      <View style={{ flex: 1 }}>
        <Text style={[s.toggleLabel, { color: colors.text }]}>{label}</Text>
        {hint ? <Text style={[s.toggleHint, { color: colors.subtleText }]}>{hint}</Text> : null}
      </View>
      <SquashSwitch value={value} pressed={pressed} />
    </Pressable>
  );
}

/** With `width` the figure sits straight on the paper, like the PDF: no
 * frame, and it shrinks when its row is narrower than that. */
export function Figure({ figKey, maxHeight = 260, width }: { figKey?: string; maxHeight?: number; width?: number }) {
  const { colors, isDark } = useTheme();
  const fig = figureAsset(figKey);
  if (!fig) return null;
  const ratio = fig.w / fig.h;
  if (width) {
    return (
      <View style={[{ width, flexShrink: 1, minWidth: 0 }, isDark && { backgroundColor: "#ffffff", borderRadius: 8, padding: 10 }]}>
        <Image
          source={{ uri: fig.uri }}
          style={{ width: "100%", aspectRatio: ratio }}
          resizeMode="contain"
          accessibilityLabel="Question diagram"
        />
      </View>
    );
  }
  return (
    <View style={[s.figure, { backgroundColor: "#ffffff", borderColor: colors.border }]}>
      <Image
        source={{ uri: fig.uri }}
        style={{ width: "100%", aspectRatio: ratio, maxHeight }}
        resizeMode="contain"
        accessibilityLabel="Question diagram"
      />
    </View>
  );
}

export function StatusDot({ state }: { state: "new" | "right" | "wrong" | "done" }) {
  const { colors } = useTheme();
  const color =
    state === "right" ? colors.mintRing : state === "wrong" ? colors.dangerRing : state === "done" ? colors.skyRing : colors.border;
  return <View style={[s.dot, { backgroundColor: color }]} />;
}

export function Card({ children, style, colors }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; colors: ThemeColors }) {
  return <View style={[s.card, { backgroundColor: colors.surface }, style]}>{children}</View>;
}

const s = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingTop: 8, paddingBottom: 6, gap: 8 },
  headerBtn: { width: 36, height: 44, alignItems: "flex-start", justifyContent: "center" },
  headerTitle: { flex: 1, fontSize: 17, fontFamily: fontFamily.quicksand.bold },
  headerRight: { minWidth: 36, flexDirection: "row", alignItems: "center", justifyContent: "flex-end", gap: 6 },
  chip: { minHeight: 36, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, justifyContent: "center" },
  chipSmall: { minHeight: 32, paddingHorizontal: 11 },
  chipText: { fontSize: 13.5, fontFamily: fontFamily.nunito.bold },
  seg: { flexDirection: "row", borderRadius: 12, padding: 3 },
  segPill: { position: "absolute", top: 3, bottom: 3, left: 3, borderRadius: 9 },
  segItem: { flex: 1, minHeight: 34, borderRadius: 9, alignItems: "center", justifyContent: "center", paddingHorizontal: 10 },
  segText: { fontSize: 13, fontFamily: fontFamily.nunito.extrabold },
  toggleRow: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 54, paddingVertical: 6 },
  toggleLabel: { fontSize: 15, fontFamily: fontFamily.nunito.bold },
  toggleHint: { fontSize: 12.5, marginTop: 1 },
  figure: { borderRadius: 14, borderWidth: 1, padding: 8, marginTop: 12, alignItems: "center", overflow: "hidden" },
  dot: { width: 9, height: 9, borderRadius: 5 },
  card: { borderRadius: 20, padding: 16 },
});

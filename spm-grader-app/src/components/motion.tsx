/** Touch and motion shared by the whole app: the squashing switch, hold to
 * delete, buttons that fill while they work, and skeletons that hand over
 * to the real content. All of it goes still under Reduce Motion. */
import React, { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Animated, Easing, Pressable, StyleProp, StyleSheet, Text, TextStyle, View, ViewStyle } from "react-native";
import { Feather } from "@expo/vector-icons";
import useReducedMotion from "../hooks/useReducedMotion";
import { useTheme } from "../context/ThemeContext";

const KNOB = 22;
const TRAVEL = 18;

/** The switch itself. The row around it handles the tap and says when it is
 * being pressed, so the knob can stretch under the finger. */
export function SquashSwitch({ value, pressed = false }: { value: boolean; pressed?: boolean }) {
  const { colors } = useTheme();
  const reduce = useReducedMotion();
  const pos = useRef(new Animated.Value(value ? 1 : 0)).current;
  const squash = useRef(new Animated.Value(0)).current;
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const toValue = value ? 1 : 0;
    if (reduce) {
      pos.setValue(toValue);
      return;
    }
    Animated.spring(pos, { toValue, friction: 7, tension: 110, useNativeDriver: true }).start();
    // Flat as it leaves, then a wobble back to round as it lands.
    Animated.sequence([
      Animated.timing(squash, { toValue: 1, duration: 90, useNativeDriver: true }),
      Animated.spring(squash, { toValue: 0, friction: 3.5, tension: 140, useNativeDriver: true }),
    ]).start();
  }, [value, reduce, pos, squash]);

  useEffect(() => {
    if (reduce) return;
    if (pressed) Animated.spring(squash, { toValue: 0.7, friction: 7, tension: 160, useNativeDriver: true }).start();
    else Animated.spring(squash, { toValue: 0, friction: 4, tension: 140, useNativeDriver: true }).start();
  }, [pressed, reduce, squash]);

  return (
    <View style={[s.track, { backgroundColor: colors.border }]}>
      <Animated.View
        style={[StyleSheet.absoluteFill, s.trackOn, { backgroundColor: colors.heroRing, opacity: pos.interpolate({ inputRange: [0, 1], outputRange: [0, 1], extrapolate: "clamp" }) }]}
      />
      <Animated.View
        style={[
          s.knob,
          {
            transform: [
              { translateX: pos.interpolate({ inputRange: [0, 1], outputRange: [0, TRAVEL] }) },
              { scaleX: squash.interpolate({ inputRange: [-1, 0, 1], outputRange: [0.75, 1, 1.32] }) },
              { scaleY: squash.interpolate({ inputRange: [-1, 0, 1], outputRange: [1.12, 1, 0.76] }) },
            ],
          },
        ]}
      />
    </View>
  );
}

/** A switch on its own, for rows that aren't tappable as a whole. */
export function SwitchButton({ value, onChange, label }: { value: boolean; onChange: (v: boolean) => void; label: string }) {
  const [pressed, setPressed] = useState(false);
  return (
    <Pressable
      onPress={() => onChange(!value)}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      hitSlop={10}
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value }}
    >
      <SquashSwitch value={value} pressed={pressed} />
    </Pressable>
  );
}

/** Squashes a chip or tab when it is tapped, then lets it wobble back. */
export function useSquash() {
  const reduce = useReducedMotion();
  const v = useRef(new Animated.Value(0)).current;
  const to = (toValue: number, friction: number) => {
    if (!reduce) Animated.spring(v, { toValue, friction, tension: 170, useNativeDriver: true }).start();
  };
  return {
    onPressIn: () => to(1, 8),
    onPressOut: () => to(0, 3.5),
    style: {
      transform: [
        { scaleX: v.interpolate({ inputRange: [-1, 0, 1], outputRange: [0.96, 1, 1.04] }) },
        { scaleY: v.interpolate({ inputRange: [-1, 0, 1], outputRange: [1.1, 1, 0.88] }) },
      ],
    },
  };
}

/** Fills while it is held and only acts once full; letting go early drains
 * it. `onTap` runs on a short tap, for a button that also explains itself. */
export function HoldButton({
  onHold,
  onTap,
  duration = 900,
  fill,
  style,
  accessibilityLabel,
  children,
}: {
  onHold: () => void;
  onTap?: () => void;
  duration?: number;
  /** Colour that rises behind the content. */
  fill: string;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel: string;
  children: React.ReactNode;
}) {
  const p = useRef(new Animated.Value(0)).current;
  const shrink = useRef(new Animated.Value(1)).current;
  const reduce = useReducedMotion();
  const fired = useRef(false);
  const startedAt = useRef(0);
  const latest = useRef(onHold);
  latest.current = onHold;

  useEffect(() => () => p.stopAnimation(), [p]);

  const start = () => {
    fired.current = false;
    startedAt.current = Date.now();
    if (!reduce) Animated.spring(shrink, { toValue: 0.96, friction: 8, tension: 120, useNativeDriver: true }).start();
    Animated.timing(p, { toValue: 1, duration, easing: Easing.linear, useNativeDriver: true }).start(({ finished }) => {
      if (!finished) return;
      fired.current = true;
      latest.current();
    });
  };
  const stop = () => {
    Animated.spring(shrink, { toValue: 1, friction: 4, tension: 140, useNativeDriver: true }).start();
    Animated.timing(p, { toValue: 0, duration: 220, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
  };

  return (
    <Pressable
      onPressIn={start}
      onPressOut={stop}
      onPress={() => {
        if (!fired.current && Date.now() - startedAt.current < 300) onTap?.();
      }}
      // A finger that drifts while holding shouldn't cancel the hold.
      pressRetentionOffset={30}
      // Screen readers can't hold, so their "activate" does it straight away.
      onAccessibilityTap={onTap ?? onHold}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={[flexOf(style), s.noSelect]}
    >
      <Animated.View style={[style, s.clip, { transform: [{ scale: shrink }] }]}>
        <Animated.View
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, { backgroundColor: fill, transformOrigin: "left", transform: [{ scaleX: p }] }]}
        />
        {children}
      </Animated.View>
    </Pressable>
  );
}

/** A button that fills from the left while its work runs. How long the work
 * takes isn't known, so the fill slows down as it goes and only reaches the
 * end when the work does. `onPress` resolves to false when it didn't work:
 * the fill then drains instead of ending in a tick. */
export function ProgressButton({
  label,
  icon,
  onPress,
  color,
  onColor,
  expect = 4000,
  disabled = false,
  dimmed = false,
  style,
  textStyle,
  accessibilityLabel,
}: {
  label: string;
  icon?: React.ReactNode;
  onPress: () => unknown;
  color: string;
  onColor: string;
  /** Roughly how long the work takes, in ms. */
  expect?: number;
  disabled?: boolean;
  dimmed?: boolean;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  accessibilityLabel?: string;
}) {
  const reduce = useReducedMotion();
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const p = useRef(new Animated.Value(0)).current;
  const show = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(1)).current;
  const alive = useRef(true);
  const running = useRef(false);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const press = async () => {
    if (running.current) return;
    const work = onPress();
    if (!(work instanceof Promise)) return;
    running.current = true;
    setState("busy");
    p.setValue(0);
    show.setValue(1);
    Animated.timing(p, { toValue: 0.9, duration: expect * 2.5, easing: Easing.out(Easing.poly(4)), useNativeDriver: true }).start();
    let ok = true;
    try {
      ok = (await work) !== false;
    } catch (e) {
      ok = false;
      console.error(e);
    }
    running.current = false;
    if (!alive.current) return;
    if (!ok) {
      setState("idle");
      Animated.timing(p, { toValue: 0, duration: 260, useNativeDriver: true }).start();
      return;
    }
    setState("done");
    Animated.sequence([
      Animated.timing(p, { toValue: 1, duration: 200, useNativeDriver: true }),
      Animated.delay(650),
      Animated.timing(show, { toValue: 0, duration: 220, useNativeDriver: true }),
    ]).start(() => alive.current && !running.current && setState("idle"));
  };

  const to = (toValue: number, friction: number) => {
    if (!reduce) Animated.spring(scale, { toValue, friction, tension: 140, useNativeDriver: true }).start();
  };
  const busy = state === "busy";
  return (
    <Pressable
      onPress={press}
      onPressIn={() => to(0.97, 8)}
      onPressOut={() => to(1, 4)}
      disabled={disabled || busy}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: disabled || busy, busy }}
      style={flexOf(style)}
    >
      <Animated.View style={[s.button, { backgroundColor: color }, style, s.clip, dimmed && { opacity: 0.5 }, { transform: [{ scale }] }]}>
        <Animated.View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: onColor, opacity: Animated.multiply(show, 0.24), transformOrigin: "left", transform: [{ scaleX: p }] },
          ]}
        />
        {state === "done" ? <Feather name="check" size={18} color={onColor} /> : icon}
        <Text style={[textStyle, { color: onColor }]}>{label}</Text>
      </Animated.View>
    </Pressable>
  );
}

/** Set by SkeletonHandoff's `still`, for its skeleton lines. */
const Still = createContext(false);

/** One line of a skeleton. A darker stroke is written across it from left
 * to right, like a line in an exercise book. */
export function SkeletonLine({
  width = "100%",
  height = 12,
  order = 0,
  color,
  style,
}: {
  width?: number | `${number}%`;
  height?: number;
  /** Lines with a higher number are written later. */
  order?: number;
  color?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  const still = useContext(Still);
  const reduce = useReducedMotion() || still;
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduce) return;
    const loop = Animated.sequence([
      Animated.delay(order * 130),
      Animated.loop(
        Animated.sequence([
          Animated.timing(v, { toValue: 1, duration: 650, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
          Animated.timing(v, { toValue: 2, duration: 450, useNativeDriver: true }),
          Animated.delay(500),
          Animated.timing(v, { toValue: 0, duration: 0, useNativeDriver: true }),
        ])
      ),
    ]);
    loop.start();
    return () => loop.stop();
  }, [reduce, order, v]);
  const tone = color ?? colors.heroRing;
  return (
    <View style={[{ width, height, borderRadius: height / 2, overflow: "hidden" }, style]}>
      <View style={[StyleSheet.absoluteFill, { backgroundColor: tone, opacity: 0.16 }]} />
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          {
            backgroundColor: tone,
            transformOrigin: "left",
            opacity: v.interpolate({ inputRange: [0, 1, 2], outputRange: [0.26, 0.26, 0] }),
            transform: [{ scaleX: v.interpolate({ inputRange: [0, 1, 2], outputRange: [0, 1, 1] }) }],
          },
        ]}
      />
    </View>
  );
}

/** A list card of rows, the shape of the essay and topic lists. */
export function SkeletonRows({ rows = 3, color, badge = 44 }: { rows?: number; color?: string; badge?: number }) {
  const { colors } = useTheme();
  return (
    <View style={[s.rows, { backgroundColor: colors.surface }]}>
      {Array.from({ length: rows }, (_, i) => (
        <View key={i} style={[s.row, i > 0 && { borderTopWidth: 1, borderTopColor: colors.border }]}>
          {badge > 0 && <SkeletonLine width={badge} height={38} order={i * 2} color={color} style={{ borderRadius: 12 }} />}
          <View style={{ flex: 1, gap: 8 }}>
            <SkeletonLine width={i % 2 ? "58%" : "74%"} order={i * 2} color={color} />
            <SkeletonLine width={i % 2 ? "36%" : "28%"} height={9} order={i * 2 + 1} color={color} />
          </View>
        </View>
      ))}
    </View>
  );
}

/** Shows `skeleton` until `ready`, then fades it into the content in the
 * same place. Loads that finish almost at once never show the skeleton. */
export function SkeletonHandoff({
  ready,
  skeleton,
  label,
  fill = false,
  still = false,
  style,
  children,
}: {
  ready: boolean;
  skeleton: React.ReactNode;
  /** What a screen reader says while it loads. */
  label: string;
  /** For content that takes the whole screen. */
  fill?: boolean;
  /** Swap without movement, for when study animations are off. */
  still?: boolean;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}) {
  const reduce = useReducedMotion() || still;
  const [visible, setVisible] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const shown = useRef(false);
  const v = useRef(new Animated.Value(ready ? 1 : 0)).current;

  // Before paint, so content that is ready at once never flickers.
  useLayoutEffect(() => {
    if (!ready) {
      v.setValue(0);
      setLeaving(false);
      const id = setTimeout(() => {
        shown.current = true;
        setVisible(true);
      }, 120);
      return () => clearTimeout(id);
    }
    if (!shown.current || reduce) {
      shown.current = false;
      setVisible(false);
      v.setValue(1);
      return;
    }
    shown.current = false;
    setLeaving(true);
    Animated.timing(v, { toValue: 1, duration: 340, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(({ finished }) => {
      if (!finished) return;
      setVisible(false);
      setLeaving(false);
    });
  }, [ready, reduce, v]);

  const size = fill ? s.fill : undefined;
  return (
    <View style={[size, style]}>
      {ready && (
        <Animated.View style={[size, { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }] }]}>
          {children}
        </Animated.View>
      )}
      {visible && (!ready || leaving) && (
        <Animated.View
          // A page that is still loading keeps its back button.
          pointerEvents={ready ? "none" : "auto"}
          accessible={!fill}
          accessibilityLabel={label}
          style={[ready ? s.over : size, { opacity: v.interpolate({ inputRange: [0, 0.7, 1], outputRange: [1, 0, 0] }) }]}
        >
          <Still.Provider value={still}>{skeleton}</Still.Provider>
        </Animated.View>
      )}
    </View>
  );
}

/** The Pressable has to share the row the way its inner view asks to. */
function flexOf(style: StyleProp<ViewStyle>): ViewStyle | undefined {
  const flex = StyleSheet.flatten(style)?.flex;
  return flex ? { flex } : undefined;
}

const s = StyleSheet.create({
  track: { width: 46, height: 28, borderRadius: 14 },
  trackOn: { borderRadius: 14 },
  knob: { position: "absolute", top: 3, left: 3, width: KNOB, height: KNOB, borderRadius: KNOB / 2, backgroundColor: "#ffffff" },
  clip: { overflow: "hidden" },
  // A long press in a browser would select the label.
  noSelect: { userSelect: "none" } as ViewStyle,
  button: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  rows: { borderRadius: 22, paddingHorizontal: 14, paddingVertical: 2 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 13 },
  fill: { flex: 1 },
  over: { position: "absolute", top: 0, left: 0, right: 0 },
});

/** A chapter's level, drawn as a plant in a ring, and the small animations
 * around answering a question. Nothing moves when Study animations is off
 * or the phone is set to reduce motion. */
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Animated, Easing, Platform, StyleProp, StyleSheet, View, ViewStyle } from "react-native";
import Svg, { Circle } from "react-native-svg";
import { useTheme } from "../context/ThemeContext";
import { useStill } from "../hooks/useStudyMotion";
import { PlantPicture } from "./Plant";
import { MAX_LEVEL } from "./skill";
import { SubjectId } from "./subjects";

const native = Platform.OS !== "web";

/** Counts from `from` to `to`, slowing down at the end. */
export function useTween(from: number, to: number, delay = 0, ms = 800): number {
  const still = useStill();
  const [value, setValue] = useState(from);
  useEffect(() => {
    if (still || from === to) {
      setValue(to);
      return;
    }
    setValue(from);
    let frame = 0;
    const start = Date.now() + delay;
    const step = () => {
      const x = Math.min(1, Math.max(0, (Date.now() - start) / ms));
      setValue(from + (to - from) * (1 - Math.pow(1 - x, 3)));
      if (x < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [from, to, delay, ms, still]);
  return value;
}

/** Whole levels in a mastery value. */
export const levelOf = (value: number) => Math.min(MAX_LEVEL, Math.floor(value + 1e-6));

/** The chapter's plant and a ring that fills towards the next level. With
 * `from`, it grows from there to `value`. */
export function ChapterBadge({ id, subject, value, from = value, size = 48, delay = 0 }: { id: string; subject: SubjectId; value: number; from?: number; size?: number; delay?: number }) {
  const { colors } = useTheme();
  const still = useStill();
  const now = useTween(from, value, delay, 1100);
  const level = levelOf(now);
  const full = level >= MAX_LEVEL;
  const swell = useRef(new Animated.Value(0)).current;
  const shown = useRef(level);
  const [bursts, setBursts] = useState(0);
  useEffect(() => {
    const up = level > shown.current;
    shown.current = level;
    if (!up || still) return;
    setBursts((n) => n + 1);
    swell.setValue(0);
    Animated.timing(swell, { toValue: 1, duration: 700, easing: Easing.inOut(Easing.ease), useNativeDriver: native }).start();
  }, [level, still, swell]);
  const round = 2 * Math.PI * 21.5;
  const part = full ? 1 : Math.max(0, now - level);
  return (
    <View style={{ width: size, height: size }} accessible={false}>
      {bursts > 0 && <Burst key={bursts} spread={size * 0.8} count={8} />}
      <Animated.View style={{ transform: [{ scale: swell.interpolate({ inputRange: [0, 0.4, 1], outputRange: [1, 1.1, 1] }) }] }}>
        <Svg width={size} height={size} viewBox="0 0 48 48">
          <Circle cx={24} cy={24} r={21.5} fill={full ? colors.butterBg : colors.surface} stroke={colors.panel} strokeWidth={3.6} />
          {part > 0.01 && (
            <Circle
              cx={24}
              cy={24}
              r={21.5}
              fill="none"
              stroke={full ? colors.butterRing : colors.heroRing}
              strokeWidth={3.6}
              strokeLinecap="round"
              strokeDasharray={`${round * part} ${round}`}
              transform="rotate(-90 24 24)"
            />
          )}
        </Svg>
        <View style={[StyleSheet.absoluteFill, { alignItems: "center", justifyContent: "center" }]}>
          <PlantPicture subject={subject} id={id} growth={now} size={size * 0.74} close />
        </View>
      </Animated.View>
    </View>
  );
}

/** Coloured bits flying out from the middle of the parent, once. */
export function Burst({ spread, count = 10 }: { spread: number; count?: number }) {
  const { colors } = useTheme();
  const still = useStill();
  const x = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const run = Animated.timing(x, { toValue: 1, duration: 900, easing: Easing.out(Easing.cubic), useNativeDriver: native });
    run.start();
    return () => run.stop();
  }, [x]);
  if (still) return null;
  const tints = [colors.skyRing, colors.butterRing, colors.lavRing, colors.pinkRing];
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { alignItems: "center", justifyContent: "center" }]}>
      {Array.from({ length: count }, (_, i) => {
        const a = (2 * Math.PI * (i + 0.5)) / count;
        const far = spread * (i % 2 ? 1 : 0.8);
        return (
          <Animated.View
            key={i}
            style={{
              position: "absolute",
              width: 7,
              height: 7,
              borderRadius: i % 2 ? 4 : 1.5,
              backgroundColor: tints[i % tints.length],
              opacity: x.interpolate({ inputRange: [0, 0.6, 1], outputRange: [1, 1, 0] }),
              transform: [
                { translateX: x.interpolate({ inputRange: [0, 1], outputRange: [0, far * Math.cos(a)] }) },
                { translateY: x.interpolate({ inputRange: [0, 1], outputRange: [0, far * Math.sin(a) + 8] }) },
                { rotate: x.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "160deg"] }) },
              ],
            }}
          />
        );
      })}
    </View>
  );
}

/** An answer option: the right one bounces and a wrong pick shakes. */
export function OptionMotion({ state, picked, style, children }: { state?: "right" | "wrong"; picked: boolean; style?: StyleProp<ViewStyle>; children: React.ReactNode }) {
  const still = useStill();
  const x = useRef(new Animated.Value(0)).current;
  const was = useRef(state);
  const [burst, setBurst] = useState(false);
  useEffect(() => {
    // Only when the answer is given, not when the question is opened again.
    if (was.current === state) return;
    was.current = state;
    if (!state || still) return;
    if (state === "right" && picked) setBurst(true);
    x.setValue(0);
    Animated.timing(x, { toValue: 1, duration: state === "right" ? 450 : 400, useNativeDriver: native }).start();
  }, [state, picked, still, x]);
  const move =
    state === "wrong"
      ? { translateX: x.interpolate({ inputRange: [0, 0.2, 0.4, 0.6, 0.8, 1], outputRange: [0, -4, 4, -3, 2, 0] }) }
      : { scale: x.interpolate({ inputRange: [0, 0.35, 0.7, 1], outputRange: [1, 1.03, 0.995, 1] }) };
  return (
    <Animated.View style={[style, { transform: [move] }]}>
      {children}
      {burst && <Burst spread={56} count={10} />}
    </Animated.View>
  );
}

/** Fades up into place when it appears, after `delay`. */
export function PopIn({ delay = 0, style, children }: { delay?: number; style?: StyleProp<ViewStyle>; children: React.ReactNode }) {
  const still = useStill();
  const x = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (still) {
      x.setValue(1);
      return;
    }
    const run = Animated.timing(x, { toValue: 1, delay, duration: 320, easing: Easing.out(Easing.cubic), useNativeDriver: native });
    run.start();
    return () => run.stop();
  }, [x, delay, still]);
  return <Animated.View style={[style, { opacity: x, transform: [{ translateY: x.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }] }]}>{children}</Animated.View>;
}

/** Slides a new question in from the side. */
export function QuestionEnter({ id, children }: { id: string; children: React.ReactNode }) {
  const still = useStill();
  const x = useRef(new Animated.Value(1)).current;
  const was = useRef(id);
  useLayoutEffect(() => {
    if (was.current === id) return;
    was.current = id;
    if (still) return;
    x.setValue(0);
    const run = Animated.timing(x, { toValue: 1, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: native });
    run.start();
    return () => {
      run.stop();
      x.setValue(1);
    };
  }, [id, still, x]);
  return <Animated.View style={{ opacity: x, transform: [{ translateX: x.interpolate({ inputRange: [0, 1], outputRange: [28, 0] }) }] }}>{children}</Animated.View>;
}

/** How far through a drill, 0-1. */
export function DrillBar({ value, hot }: { value: number; hot: boolean }) {
  const { colors } = useTheme();
  const last = useRef(value);
  const from = last.current;
  useEffect(() => {
    last.current = value;
  }, [value]);
  const now = useTween(from, value, 0, 450);
  return (
    <View style={{ flex: 1, height: 10, borderRadius: 5, backgroundColor: colors.panel, overflow: "hidden" }}>
      <View style={{ height: 10, borderRadius: 5, width: `${100 * now}%`, backgroundColor: hot ? colors.butterRing : colors.heroRing }} />
    </View>
  );
}

/** A topic's progress, moving from where it was to where it is. */
export function TopicBar({ from, to, delay = 0 }: { from: number; to: number; delay?: number }) {
  const { colors } = useTheme();
  const now = useTween(from, to, delay, 900);
  return (
    <View style={{ height: 8, borderRadius: 4, backgroundColor: colors.panel, overflow: "hidden" }}>
      <View style={{ height: 8, borderRadius: 4, width: `${(100 * now) / MAX_LEVEL}%`, backgroundColor: colors.heroRing }} />
    </View>
  );
}

/** A big ring for a finished drill's marks. `children` gets the count so far. */
export function ScoreRing({ got, outOf, size = 156, children }: { got: number; outOf: number; size?: number; children: (count: number) => React.ReactNode }) {
  const { colors } = useTheme();
  const now = useTween(0, got, 200, 1000);
  const [done, setDone] = useState(false);
  const all = got === outOf && outOf > 0;
  useEffect(() => {
    if (got > 0 && now >= got) setDone(true);
  }, [now, got]);
  const round = 2 * Math.PI * 43;
  return (
    <View style={{ width: size, height: size, alignSelf: "center", alignItems: "center", justifyContent: "center" }}>
      {done && got / outOf >= 0.6 && <Burst spread={size * 0.75} count={all ? 24 : 14} />}
      <Svg width={size} height={size} viewBox="0 0 100 100" style={StyleSheet.absoluteFill}>
        <Circle cx={50} cy={50} r={43} fill={colors.surface} stroke={colors.panel} strokeWidth={9} />
        {now > 0 && (
          <Circle
            cx={50}
            cy={50}
            r={43}
            fill="none"
            stroke={all ? colors.butterRing : colors.heroRing}
            strokeWidth={9}
            strokeLinecap="round"
            strokeDasharray={`${(round * now) / outOf} ${round}`}
            transform="rotate(-90 50 50)"
          />
        )}
      </Svg>
      {children(Math.round(now))}
    </View>
  );
}

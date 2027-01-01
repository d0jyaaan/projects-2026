/** Small animated pictures for waiting, finishing and empty pages. Each is
 * drawn on a 200 x 160 grid in layers, and only the layers move, so they run
 * smoothly on a phone. Under Reduce Motion they stand still. */
import React, { useEffect, useRef } from "react";
import { Animated, Easing, StyleProp, View, ViewStyle } from "react-native";
import Svg, { Circle, G, Path, Rect } from "react-native-svg";
import useReducedMotion from "../hooks/useReducedMotion";
import { ThemeColors, useTheme } from "../context/ThemeContext";

interface SceneProps {
  /** Width; the height is four fifths of it. */
  size?: number;
  /** Stand still, for when study animations are off. */
  still?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** Runs 0 to 1 over `ms`, again and again unless `once`. While still, it
 * stays at `rest`, the moment that reads best as a picture. */
function useClock(ms: number, rest: number, still = false, once = false) {
  const reduce = useReducedMotion() || still;
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduce) {
      t.setValue(rest);
      return;
    }
    t.setValue(0);
    const run = Animated.timing(t, { toValue: 1, duration: ms, easing: Easing.linear, useNativeDriver: true });
    const anim = once ? run : Animated.loop(run);
    anim.start();
    return () => anim.stop();
  }, [reduce, ms, rest, once, t]);
  return t;
}

const smooth = (x: number) => x * x * (3 - 2 * x);

/** Eased keyframes: pairs of [time, value]. */
function keys(t: Animated.Value, frames: [number, number][], unit = "") {
  const at: number[] = [];
  const to: number[] = [];
  frames.forEach(([time, value], i) => {
    if (i > 0) {
      const [t0, v0] = frames[i - 1];
      if (value !== v0) {
        for (let k = 1; k < 6; k++) {
          at.push(t0 + ((time - t0) * k) / 6);
          to.push(v0 + (value - v0) * smooth(k / 6));
        }
      }
    }
    at.push(time);
    to.push(value);
  });
  return unit
    ? t.interpolate({ inputRange: at, outputRange: to.map((v) => `${v}${unit}`), extrapolate: "clamp" })
    : (t.interpolate({ inputRange: at, outputRange: to, extrapolate: "clamp" }) as unknown as string);
}

function Stage({ size, style, children }: { size: number; style?: StyleProp<ViewStyle>; children: React.ReactNode }) {
  return (
    <View
      style={[{ width: size, height: size * 0.8 }, style]}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {children}
    </View>
  );
}

/** One layer. `origin` is the point it turns and grows around, on the grid. */
function Layer({ style, origin = [100, 80], children }: { style?: object; origin?: [number, number]; children: React.ReactNode }) {
  return (
    <Animated.View style={[{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, transformOrigin: `${origin[0] / 2}% ${origin[1] / 1.6}%` }, style]}>
      <Svg width="100%" height="100%" viewBox="0 0 200 160">
        {children}
      </Svg>
    </Animated.View>
  );
}

const look = (c: ThemeColors) => ({
  paper: { fill: c.surface, stroke: c.heroRing, strokeWidth: 3, strokeLinejoin: "round" as const },
  rule: { stroke: c.border, strokeWidth: 4, strokeLinecap: "round" as const, fill: "none" },
  line: { stroke: c.heroRing, strokeWidth: 5, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, fill: "none" },
});

function Pencil({ x, y }: { x: number; y: number }) {
  const { colors } = useTheme();
  return (
    <G transform={`translate(${x} ${y})`}>
      <Path d="M0 0 L5 -15 L37 -47 L47 -37 L15 -5 Z" fill={colors.butterRing} stroke={colors.heroRing} strokeWidth={3} strokeLinejoin="round" />
      <Path d="M29 -39 L39 -29" stroke={colors.heroRing} strokeWidth={3} />
    </G>
  );
}

/** A pencil writes three lines, then the sheet gets its tick. */
export function MarkingScene({ size = 160, still, style }: SceneProps) {
  const { colors } = useTheme();
  const t = useClock(4500, 0.8, still);
  const k = size / 200;
  const l = look(colors);
  const gone: [number, number][] = [[0, 1], [0.92, 1], [1, 0]];
  const written = (from: number, to: number) => ({
    opacity: keys(t, gone),
    transform: [{ scaleX: keys(t, from ? [[0, 0], [from, 0], [to, 1]] : [[0, 0], [to, 1]]) }],
  });
  return (
    <Stage size={size} style={style}>
      <Layer>
        <Rect x={56} y={16} width={88} height={124} rx={10} {...l.paper} />
      </Layer>
      <Layer origin={[70, 44]} style={written(0, 0.12)}>
        <Path d="M72 44H128" {...l.rule} />
      </Layer>
      <Layer origin={[70, 62]} style={written(0.17, 0.29)}>
        <Path d="M72 62H128" {...l.rule} />
      </Layer>
      <Layer origin={[70, 80]} style={written(0.34, 0.44)}>
        <Path d="M72 80H106" {...l.rule} />
      </Layer>
      <Layer origin={[122, 114]} style={{ opacity: keys(t, gone), transform: [{ scale: keys(t, [[0, 0], [0.56, 0], [0.64, 1.2], [0.69, 1]]) }] }}>
        <Circle cx={122} cy={114} r={15} fill={colors.heroRing} />
        <Path d="M115 114l5 6 9-11" fill="none" stroke={colors.surface} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
      </Layer>
      <Layer
        style={{
          transform: [
            { translateX: Animated.multiply(keys(t, [[0, 0], [0.12, 56], [0.17, 0], [0.29, 56], [0.34, 0], [0.44, 34], [0.56, 66], [0.9, 66], [1, 0]]) as never, k) },
            { translateY: Animated.multiply(keys(t, [[0, 0], [0.12, 0], [0.17, 18], [0.29, 18], [0.34, 36], [0.44, 36], [0.56, 44], [0.9, 44], [1, 0]]) as never, k) },
          ],
        }}
      >
        <Pencil x={72} y={44} />
      </Layer>
    </Stage>
  );
}

/** A tick stamps down and confetti bursts out, once. */
export function FinishedScene({ size = 160, still, style }: SceneProps) {
  const { colors } = useTheme();
  const t = useClock(2600, 0.5, still, true);
  const k = size / 200;
  const bits: [number, number, string][] = [
    [38, 40, colors.skyRing], [62, 18, colors.butterRing], [100, 8, colors.lavRing], [140, 18, colors.pinkRing], [164, 42, colors.skyRing],
    [30, 84, colors.lavRing], [170, 86, colors.butterRing], [48, 122, colors.pinkRing], [154, 124, colors.lavRing],
  ];
  return (
    <Stage size={size} style={style}>
      {bits.map(([x, y, color], i) => (
        <Layer
          key={i}
          origin={[x, y]}
          style={{
            opacity: keys(t, [[0, 1], [0.6, 1], [0.95, 0]]),
            transform: [
              { translateX: Animated.multiply(keys(t, [[0, 100 - x], [0.12, 100 - x], [0.42, 0]]) as never, k) },
              { translateY: Animated.multiply(keys(t, [[0, 76 - y], [0.12, 76 - y], [0.42, 0], [0.6, 4], [0.95, 26]]) as never, k) },
              { rotate: keys(t, [[0, 0], [0.42, 0], [0.95, 140]], "deg") },
              { scale: keys(t, [[0, 0], [0.12, 0], [0.42, 1]]) },
            ],
          }}
        >
          <Rect x={x - 4.5} y={y - 4.5} width={9} height={9} rx={i % 2 ? 4.5 : 2} fill={color} />
        </Layer>
      ))}
      <Layer origin={[100, 76]} style={{ transform: [{ scale: keys(t, [[0, 0], [0.16, 1.15], [0.24, 1]]) }] }}>
        <Circle cx={100} cy={76} r={42} fill={colors.heroRing} />
      </Layer>
      <Layer origin={[82, 92]} style={{ opacity: keys(t, [[0, 0], [0.16, 0], [0.22, 1]]), transform: [{ scale: keys(t, [[0, 0.2], [0.16, 0.2], [0.3, 1.08], [0.36, 1]]) }] }}>
        <Path d="M81 77l13 14 26-29" fill="none" stroke={colors.surface} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" />
      </Layer>
    </Stage>
  );
}

/** A ruled sheet waiting to be written on. */
export function NoEssaysScene({ size = 160, still, style }: SceneProps) {
  const { colors } = useTheme();
  const t = useClock(3600, 0, still);
  const l = look(colors);
  return (
    <Stage size={size} style={style}>
      <Layer style={{ transform: [{ translateY: Animated.multiply(keys(t, [[0, 0], [0.5, -6], [1, 0]]) as never, size / 200) }] }}>
        <Rect x={54} y={18} width={88} height={118} rx={10} {...l.paper} />
        <Path d="M70 46H126M70 66H126M70 86H126M70 106H104" {...l.rule} />
      </Layer>
      <Layer origin={[141, 109]} style={{ transform: [{ rotate: keys(t, [[0, 0], [0.5, -7], [1, 0]], "deg") }] }}>
        <Pencil x={118} y={132} />
      </Layer>
    </Stage>
  );
}

/** A magnifying glass searches a question card. */
export function NoQuestionsScene({ size = 160, still, style }: SceneProps) {
  const { colors } = useTheme();
  const t = useClock(4500, 0.65, still);
  const k = size / 200;
  const l = look(colors);
  return (
    <Stage size={size} style={style}>
      <Layer>
        <Rect x={40} y={34} width={120} height={84} rx={14} {...l.paper} />
        <Path d="M58 58H112M58 78H140M58 98H92" {...l.rule} />
      </Layer>
      <Layer
        style={{
          transform: [
            { translateX: Animated.multiply(keys(t, [[0, -22], [0.3, 24], [0.65, 12], [1, -22]]) as never, k) },
            { translateY: Animated.multiply(keys(t, [[0, -8], [0.3, -12], [0.65, 16], [1, -8]]) as never, k) },
          ],
        }}
      >
        <Circle cx={104} cy={78} r={24} fill={colors.mintBg} fillOpacity={0.8} stroke={colors.heroRing} strokeWidth={5} />
        <Path d="M122 96L140 114" {...l.line} strokeWidth={8} />
      </Layer>
    </Stage>
  );
}

/** A plug and socket that nearly meet. */
export function OfflineScene({ size = 160, still, style }: SceneProps) {
  const { colors } = useTheme();
  const t = useClock(3200, 0, still);
  const k = size / 200;
  const l = look(colors);
  const box = { fill: colors.mintBg, stroke: colors.heroRing, strokeWidth: 4, strokeLinejoin: "round" as const };
  const reach = (way: 1 | -1) => ({
    transform: [{ translateX: Animated.multiply(keys(t, [[0, 0], [0.3, 0], [0.55, 10 * way], [0.7, 10 * way], [0.78, 6 * way], [0.86, 10 * way], [1, 0]]) as never, k) }],
  });
  return (
    <Stage size={size} style={style}>
      <Layer style={reach(1)}>
        <Path d="M8 112C28 112 26 80 50 80" {...l.line} />
        <Path d="M50 62H72a8 8 0 0 1 8 8V90a8 8 0 0 1-8 8H50Z" {...box} />
        <Path d="M81 72H91M81 88H91" {...l.line} />
      </Layer>
      <Layer style={reach(-1)}>
        <Path d="M192 48C172 48 174 80 150 80" {...l.line} />
        <Path d="M150 62H124a8 8 0 0 0-8 8V90a8 8 0 0 0 8 8H150Z" {...box} />
      </Layer>
      <Layer style={{ opacity: keys(t, [[0, 0], [0.5, 0], [0.58, 1], [0.86, 1], [0.95, 0]]) }}>
        <Path d="M103 48V36M88 52L80 42M118 52L126 42" stroke={colors.butterRing} strokeWidth={5} strokeLinecap="round" />
      </Layer>
    </Stage>
  );
}

/** A book whose page turns over and back. */
export function LoadingScene({ size = 160, still, style }: SceneProps) {
  const { colors } = useTheme();
  const t = useClock(2600, 0, still);
  const l = look(colors);
  return (
    <Stage size={size} style={style}>
      <Layer>
        <Path d="M100 44Q72 28 38 36V118Q72 110 100 126Q128 110 162 118V36Q128 28 100 44Z" {...l.paper} />
        <Path d="M54 58Q70 55 86 62M54 76Q70 73 86 80M114 62Q130 55 146 58M114 80Q130 73 146 76" {...l.rule} />
      </Layer>
      <Layer origin={[100, 80]} style={{ transform: [{ scaleX: keys(t, [[0, 1], [0.5, -1], [1, 1]]) }] }}>
        <Path d="M100 44Q128 28 162 36V118Q128 110 100 126Z" fill={colors.mintBg} stroke={colors.heroRing} strokeWidth={3} strokeLinejoin="round" />
      </Layer>
      <Layer>
        <Path d="M100 44V126" {...l.line} />
      </Layer>
    </Stage>
  );
}

/** The day streak's flame. */
export function FlameScene({ size = 120, still, style }: SceneProps) {
  const { colors } = useTheme();
  const t = useClock(1300, 0, still);
  return (
    <Stage size={size} style={style}>
      <Layer
        origin={[100, 136]}
        style={{ transform: [{ scaleX: keys(t, [[0, 1], [0.3, 0.95], [0.6, 1.04], [1, 1]]) }, { scaleY: keys(t, [[0, 1], [0.3, 1.06], [0.6, 0.96], [1, 1]]) }] }}
      >
        <Path d="M104 14C110 40 142 56 142 94A42 42 0 0 1 58 94C58 76 68 66 74 54C80 62 84 66 88 68C92 50 92 32 104 14Z" fill={colors.butterRing} />
      </Layer>
      <Layer
        origin={[100, 130]}
        style={{ transform: [{ scaleX: keys(t, [[0, 1], [0.4, 1.06], [0.7, 0.94], [1, 1]]) }, { scaleY: keys(t, [[0, 1], [0.4, 0.92], [0.7, 1.08], [1, 1]]) }] }}
      >
        <Path d="M102 74C106 88 120 94 120 110A20 20 0 0 1 80 110C80 98 88 94 90 86C94 90 96 92 98 92C100 86 100 80 102 74Z" fill={colors.dangerRing} />
      </Layer>
    </Stage>
  );
}

/** Shown over a finished drill when chapters levelled up. All of them share
 * one scene and grow one after another; a tap skips to the end. */
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Animated, Easing, Modal, Platform, Pressable, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useTheme, ThemeColors } from "../context/ThemeContext";
import { withFontFamily, fontFamily } from "../theme/typography";
import { PlantPicture } from "./Plant";
import { SubjectId } from "./subjects";
import { levelOf, PopIn, useTween } from "./TopicLevel";

export interface Growth {
  id: string;
  name: string;
  from: number;
  to: number;
}

const native = Platform.OS !== "web";

export default function GrowthPopup({ subject, plants, lang, onClose }: { subject: SubjectId; plants: Growth[]; lang: "en" | "ms"; onClose: () => void }) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const t = (en: string, ms: string) => (lang === "ms" ? ms : en);
  const n = plants.length;
  /** The plant growing now; n once they all have. */
  const [turn, setTurn] = useState(0);
  const growMs = n > 2 ? 1000 : 1500;
  const finished = turn >= n;

  useEffect(() => {
    if (finished) return;
    const timer = setTimeout(() => setTurn((x) => x + 1), growMs + (turn === 0 ? 1100 : 700));
    return () => clearTimeout(timer);
  }, [turn, finished, growMs]);

  const size = n === 1 ? 190 : n === 2 ? 132 : n <= 4 ? 118 : 88;
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.overlay} onPress={() => setTurn(n)} accessibilityLabel={finished ? undefined : t("Skip", "Langkau")}>
        <PopIn style={styles.card}>
          <Text style={styles.title}>{n === 1 ? t("Level up", "Naik tahap") : t(`${n} level ups`, `${n} naik tahap`)}</Text>
          <View style={styles.scene}>
            {plants.map((p, i) => (
              <GrowingPlant
                key={p.id}
                plant={p}
                subject={subject}
                size={size}
                state={i < turn ? "done" : i === turn ? "grow" : "wait"}
                delay={i === 0 ? 600 : 250}
                ms={growMs}
                levelLabel={t("Level", "Tahap")}
                styles={styles}
              />
            ))}
          </View>
          <TouchableOpacity style={[styles.button, finished && { backgroundColor: colors.heroRing }]} onPress={() => (finished ? onClose() : setTurn(n))} accessibilityRole="button">
            <Text style={[styles.buttonText, finished && { color: colors.surface }]}>{finished ? t("Continue", "Teruskan") : t("Skip", "Langkau")}</Text>
          </TouchableOpacity>
        </PopIn>
      </Pressable>
    </Modal>
  );
}

function GrowingPlant({
  plant,
  subject,
  size,
  state,
  delay,
  ms,
  levelLabel,
  styles,
}: {
  plant: Growth;
  subject: SubjectId;
  size: number;
  state: "wait" | "grow" | "done";
  delay: number;
  ms: number;
  levelLabel: string;
  styles: ReturnType<typeof createStyles>;
}) {
  const { colors } = useTheme();
  const tween = useTween(plant.from, state === "wait" ? plant.from : plant.to, delay, ms);
  const now = state === "done" ? plant.to : tween;
  const level = levelOf(now);
  /** The plant hops as it starts and throws petals once it has grown. */
  const part = plant.to > plant.from ? 1 - Math.cbrt(1 - (now - plant.from) / (plant.to - plant.from)) : 1;
  const squash = part > 0 && part < 0.4 ? 1 - part / 0.4 : 0;
  const burst = useTween(0, now >= plant.to ? 1 : 0, 0, 1100);
  const up = level > levelOf(plant.from);
  /** 0 waiting, 1 growing, back to 0 afterwards. */
  const lift = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const run = Animated.timing(lift, { toValue: state === "grow" ? 1 : 0, duration: 420, easing: Easing.inOut(Easing.ease), useNativeDriver: native });
    run.start();
    return () => run.stop();
  }, [state, lift]);
  return (
    <View style={[styles.plant, { width: size + 14 }, state === "wait" && { opacity: 0.55 }]} accessible accessibilityLabel={`${plant.name}, ${levelLabel} ${levelOf(plant.to)}`}>
      <View style={{ width: size, height: size }}>
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            { borderRadius: size / 2, backgroundColor: colors.butterBg, opacity: lift, transform: [{ scale: lift.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) }] },
          ]}
        />
        <Animated.View style={{ transform: [{ scale: lift.interpolate({ inputRange: [0, 1], outputRange: [1, 1.06] }) }] }}>
          <PlantPicture subject={subject} id={plant.id} growth={now} size={size} squash={squash} burst={burst} moving />
        </Animated.View>
      </View>
      <Text style={styles.name} numberOfLines={2}>
        {plant.name}
      </Text>
      <View style={[styles.level, up && { backgroundColor: colors.butterBg }]}>
        <Text style={[styles.levelText, up && { color: colors.butterDeep }]}>
          {levelLabel} {level}
        </Text>
      </View>
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create(
    withFontFamily({
      overlay: { flex: 1, backgroundColor: "rgba(20, 30, 22, 0.55)", alignItems: "center", justifyContent: "center", padding: 20 },
      card: { width: "100%", maxWidth: 420, backgroundColor: colors.surface, borderRadius: 28, padding: 22, overflow: "hidden" },
      title: { fontSize: 24, color: colors.text, fontFamily: fontFamily.quicksand.bold, textAlign: "center" },
      scene: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 12, marginTop: 20, marginBottom: 22 },
      plant: { alignItems: "center" },
      name: { fontSize: 15, lineHeight: 20, color: colors.text, fontWeight: "700", textAlign: "center", marginTop: 10 },
      level: { borderRadius: 999, paddingHorizontal: 11, paddingVertical: 2, marginTop: 5 },
      levelText: { fontSize: 14, color: colors.subtleText, fontWeight: "800" },
      button: { minHeight: 52, borderRadius: 16, alignItems: "center", justifyContent: "center", backgroundColor: colors.panel },
      buttonText: { fontSize: 16, color: colors.text, fontWeight: "800" },
    })
  );

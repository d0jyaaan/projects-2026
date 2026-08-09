import React, { useState, useRef, useEffect, useMemo } from "react";
import { SafeAreaView, ScrollView, StyleSheet, Text, View, TouchableOpacity, Alert, Animated } from "react-native";
import { StatusBar } from "expo-status-bar";
import { Feather } from "@expo/vector-icons";
type FeatherIconName = keyof typeof Feather.glyphMap;
import { LinearGradient } from "expo-linear-gradient";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { useTheme, ThemeColors } from "../context/ThemeContext";
import { fontFamily, withFontFamily } from "../theme/typography";
import { RootStackParamList } from "../navigation/types";
import KesalahanItem from "../components/KesalahanItem";
import HighlightedEssay from "../components/HighlightedEssay";
import StrukturItem from "../components/StrukturItem";
import IdeaCard from "../components/IdeaCard";
import ParagraphView from "../components/ParagraphView";
import PressScale from "../components/PressScale";
import useReducedMotion from "../hooks/useReducedMotion";
import { itemSubject } from "../utils/historyStats";
import { essayTitle } from "../utils/text";

type ResultsRouteProp = RouteProp<RootStackParamList, "Results">;

const SUBJECT_TAG: Record<string, string> = { bm: "BAHASA MELAYU", english: "ENGLISH" };

/** Two-color band identity: heroRing (primary accent) for a passing band
 * (Cemerlang/Sederhana), dangerRing for Lemah. */
function bandColor(band: string, colors: ThemeColors): string {
  if (band === "Lemah") return colors.dangerRing;
  return colors.heroRing;
}

/** Short encouraging line under the score hero, tied to the performance
 * band -- framed as progress towards Cemerlang rather than a bare
 * verdict. */
function bandTagline(band: string): string {
  if (band === "Cemerlang") return "Hebat! Anda cemerlang — kekalkan momentum ini.";
  if (band === "Sederhana") return "Bagus! Sikit lagi ke Cemerlang.";
  return "Setiap percubaan membawa anda lebih dekat — teruskan!";
}

interface GroupTint {
  bg: string;
  ring: string;
  deep: string;
}

/** Colour family per criteria group, matching the app-wide functional
 * token families -- content issues read as pink, language as mint,
 * writing-style as sky, structure as amber. Kekuatan (strengths) always
 * stays mint regardless of criteria, since "strength" is inherently
 * positive -- only the icon varies there. */
function groupTint(label: string, colors: ThemeColors): GroupTint {
  switch (label) {
    case "Isi Kandungan":
      return { bg: colors.pinkBg, ring: colors.pinkRing, deep: colors.pinkDeep };
    case "Bahasa":
      return { bg: colors.mintBg, ring: colors.mintRing, deep: colors.mintDeep };
    case "Gaya Penulisan":
      return { bg: colors.skyBg, ring: colors.skyRing, deep: colors.skyDeep };
    case "Format & Struktur":
      return { bg: colors.butterBg, ring: colors.butterRing, deep: colors.butterDeep };
    default:
      return { bg: colors.mintBg, ring: colors.mintRing, deep: colors.mintDeep };
  }
}

/** The group's own default icon, refined by a few well-known `fokus`
 * keywords within Bahasa/Gaya Penulisan for a more specific glyph --
 * `fokus` is AI-generated free text, not a fixed enum, so this only
 * covers the recurring terms and falls back to the group default
 * otherwise. */
function groupIcon(label: string): FeatherIconName {
  switch (label) {
    case "Isi Kandungan":
      return "alert-triangle";
    case "Bahasa":
      return "book-open";
    case "Gaya Penulisan":
      return "shuffle";
    case "Format & Struktur":
      return "layout";
    default:
      return "info";
  }
}

function iconForFokus(label: string, fokus: string | undefined): FeatherIconName {
  const f = (fokus ?? "").toLowerCase();
  if (label === "Bahasa") {
    if (f.includes("ejaan")) return "book-open";
    if (f.includes("pilihan kata")) return "edit-2";
    if (f.includes("tatabahasa")) return "check-square";
  }
  if (label === "Gaya Penulisan") {
    if (f.includes("kepelbagaian")) return "shuffle";
    if (f.includes("penanda wacana")) return "link-2";
  }
  return groupIcon(label);
}

/** Fixed, positive icon per criteria for Kekuatan cards -- strengths
 * don't carry a `fokus` tag (just plain sentences), so the icon is
 * chosen by criteria alone rather than keyword-matched. */
function strengthIcon(label: string): FeatherIconName {
  switch (label) {
    case "Isi Kandungan":
      return "check-circle";
    case "Bahasa":
      return "book-open";
    case "Gaya Penulisan":
      return "feather";
    case "Format & Struktur":
      return "layout";
    default:
      return "check-circle";
  }
}

/** Splits text into plain/bold segments around the first occurrence of
 * `term` (case-insensitive, since the model's fokus casing and the
 * sentence's own casing won't always agree). Falls back to plain text
 * if `term` isn't found at all -- graceful, matches the same tolerance
 * used for essay-error highlighting. */
function renderWithEmphasis(text: string, term: string | undefined, colors: ThemeColors) {
  if (!term) return text;
  const start = text.toLowerCase().indexOf(term.toLowerCase());
  if (start === -1) return text;
  const end = start + term.length;
  return (
    <>
      {text.slice(0, start)}
      <Text style={{ fontWeight: "800", color: colors.heroRing }}>{text.slice(start, end)}</Text>
      {text.slice(end)}
    </>
  );
}

/** A single boxed point, used for boleh_ditambah_baik lists instead of a
 * plain "• text" line. Tinted and iconed per criteria group (and, within
 * Bahasa/Gaya Penulisan, per specific `fokus` keyword) rather than a
 * uniform red-warning look -- so a scan of the tab reads content vs.
 * language vs. style issues at a glance. An optional `fokus` category
 * renders as a small tag above the text, with that same term bolded
 * inline wherever it appears in the text. */
function PointRow({
  text,
  fokus,
  groupLabel,
  colors,
}: {
  text: string;
  fokus?: string;
  groupLabel: string;
  colors: ThemeColors;
}) {
  const tint = groupTint(groupLabel, colors);
  const icon = iconForFokus(groupLabel, fokus);
  return (
    <View style={[pointRowStyles.row, { backgroundColor: tint.bg, borderLeftColor: tint.ring }]}>
      <View style={[pointRowStyles.iconWrap, { backgroundColor: `${colors.surface}8c` }]}>
        <Feather name={icon} size={16} color={tint.deep} />
      </View>
      <View style={{ flex: 1 }}>
        {fokus && (
          <Text style={[pointRowStyles.fokusTag, { color: tint.deep }]}>{fokus.toUpperCase()}</Text>
        )}
        <Text style={[pointRowStyles.text, { color: tint.deep }]}>
          {renderWithEmphasis(text, fokus, colors)}
        </Text>
      </View>
    </View>
  );
}

const pointRowStyles = StyleSheet.create(withFontFamily({
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    borderRadius: 18,
    borderLeftWidth: 4,
    padding: 13,
    marginBottom: 10,
  },
  iconWrap: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 1,
  },
  text: {
    flex: 1,
    fontSize: 13.5,
    lineHeight: 20,
  },
  fokusTag: {
    alignSelf: "flex-start",
    fontSize: 10.5,
    fontWeight: "800",
    letterSpacing: 0.3,
    marginBottom: 4,
  },
}));

export default function ResultsScreen() {
  const { colors, isDark } = useTheme();
  const navigation = useNavigation();
  const route = useRoute<ResultsRouteProp>();
  const { result, questionText, essayText } = route.params.item;
  const [activeTab, setActiveTab] = useState<"kekuatan" | "kelemahan" | "cadangan">("kekuatan");
  const [showSoalan, setShowSoalan] = useState(false);
  const [showEssay, setShowEssay] = useState(false);
  const [weaknessView, setWeaknessView] = useState<"keseluruhan" | "perenggan">("keseluruhan");

  const reduceMotion = useReducedMotion();
  const heroAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduceMotion) {
      heroAnim.setValue(1);
      return;
    }
    Animated.timing(heroAnim, {
      toValue: 1,
      duration: 420,
      useNativeDriver: true,
    }).start();
  }, [heroAnim, reduceMotion]);
  const heroAnimatedStyle = {
    opacity: heroAnim,
    transform: [{ scale: heroAnim.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1] }) }],
  };

  const styles = useMemo(() => createStyles(colors), [colors]);
  const { pemarkahan } = result;

  const strengths = [
    { label: "Isi Kandungan", points: pemarkahan.kriteria.isi_kandungan.kekuatan },
    { label: "Bahasa", points: pemarkahan.kriteria.bahasa.kekuatan },
    { label: "Gaya Penulisan", points: pemarkahan.kriteria.gaya_penulisan.kekuatan },
    { label: "Format & Struktur", points: pemarkahan.kriteria.format_struktur.kekuatan },
  ];

  const weaknessGroups = [
    { label: "Isi Kandungan", items: pemarkahan.kriteria.isi_kandungan.boleh_ditambah_baik },
    { label: "Bahasa", items: pemarkahan.kriteria.bahasa.boleh_ditambah_baik },
    { label: "Gaya Penulisan", items: pemarkahan.kriteria.gaya_penulisan.boleh_ditambah_baik },
    { label: "Format & Struktur", items: pemarkahan.kriteria.format_struktur.boleh_ditambah_baik },
  ].filter((group) => group.items.length > 0);

  const critBars = [
    { label: "Isi Kandungan", score: pemarkahan.kriteria.isi_kandungan.markah, color: colors.pinkRing },
    { label: "Bahasa", score: pemarkahan.kriteria.bahasa.markah, color: colors.lavRing },
    { label: "Gaya Penulisan", score: pemarkahan.kriteria.gaya_penulisan.markah, color: colors.mintRing },
    { label: "Format & Struktur", score: pemarkahan.kriteria.format_struktur.markah, color: colors.butterRing },
  ];

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style={isDark ? "light" : "dark"} />
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.headerRow}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.backButton}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <Feather name="chevron-left" size={22} color={colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Keputusan</Text>
          <View style={styles.headerSpacer} />
        </View>

        <TouchableOpacity
          style={styles.feedbackCard}
          activeOpacity={0.85}
          onPress={() => setShowSoalan((s) => !s)}
          accessibilityRole="button"
          accessibilityState={{ expanded: showSoalan }}
        >
          <View style={styles.essayToggleRow}>
            <Text style={[styles.feedbackLabel, { color: colors.text, marginBottom: 0 }]}>Soalan</Text>
            <Feather
              name={showSoalan ? "chevron-up" : "chevron-down"}
              size={18}
              color={colors.subtleText}
            />
          </View>

          {showSoalan && (
            <View style={styles.essayContent}>
              <Text style={styles.feedbackText}>{questionText}</Text>
            </View>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.feedbackCard}
          activeOpacity={0.85}
          onPress={() => setShowEssay((s) => !s)}
          accessibilityRole="button"
          accessibilityState={{ expanded: showEssay }}
        >
          <View style={styles.essayToggleRow}>
            <Text style={[styles.feedbackLabel, { color: colors.text, marginBottom: 0 }]}>Esei anda</Text>
            <Feather
              name={showEssay ? "chevron-up" : "chevron-down"}
              size={18}
              color={colors.subtleText}
            />
          </View>

          {showEssay && (
            <View style={styles.essayContent}>
              {(result.kesalahan_ejaan.length > 0 || result.kesalahan_struktur.length > 0) && (
                <View style={styles.legendRow}>
                  {result.kesalahan_ejaan.length > 0 && (
                    <View style={styles.legendItem}>
                      <View style={[styles.legendDot, { backgroundColor: colors.dangerRing }]} />
                      <Text style={[styles.legendText, { color: colors.subtleText }]}>Bahasa</Text>
                    </View>
                  )}
                  {result.kesalahan_struktur.length > 0 && (
                    <View style={styles.legendItem}>
                      <View style={[styles.legendDot, { backgroundColor: colors.butterRing }]} />
                      <Text style={[styles.legendText, { color: colors.subtleText }]}>Struktur</Text>
                    </View>
                  )}
                  <Text style={[styles.essayHint, { color: colors.subtleText }]}>
                    — sentuh untuk butiran
                  </Text>
                </View>
              )}
              <HighlightedEssay
                text={essayText}
                kesalahanList={result.kesalahan_ejaan}
                strukturList={result.kesalahan_struktur}
                textStyle={styles.feedbackText}
              />
            </View>
          )}
        </TouchableOpacity>

        <Text style={styles.paperCode}>
          {SUBJECT_TAG[itemSubject(route.params.item)]} · KARANGAN
        </Text>

        <Animated.View style={heroAnimatedStyle}>
          <LinearGradient
            colors={[colors.mintBg, colors.skyBg]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.scoreHero}
          >
            <Text style={[styles.scoreBand, { color: bandColor(pemarkahan.band_prestasi, colors) }]}>
              {pemarkahan.band_prestasi}
            </Text>
            <Text style={styles.scoreValue}>
              {pemarkahan.markah_akhir}
              <Text style={styles.scoreOutOf}>/{pemarkahan.markah_penuh}</Text>
            </Text>
            <Text style={styles.scoreTitle} numberOfLines={2}>
              {essayTitle(route.params.item)}
            </Text>
          </LinearGradient>
        </Animated.View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Pecahan Kriteria</Text>
          <View style={styles.critBars}>
            {critBars.map((c) => (
              <View key={c.label} style={styles.critBarRow}>
                <View style={styles.critBarHead}>
                  <Text style={styles.critBarLabel}>{c.label}</Text>
                  <Text style={styles.critBarLabel}>{c.score * 10}%</Text>
                </View>
                <View style={styles.critBarTrack}>
                  <View style={[styles.critBarFill, { width: `${c.score * 10}%`, backgroundColor: c.color }]} />
                </View>
              </View>
            ))}
          </View>
        </View>

        <Text style={[styles.marginNote, { color: bandColor(pemarkahan.band_prestasi, colors) }]}>
          {bandTagline(pemarkahan.band_prestasi)}
        </Text>

        <View style={styles.pillTabs}>
          <TouchableOpacity
            style={[styles.pillTabButton, activeTab === "kekuatan" && styles.pillTabButtonActive]}
            onPress={() => setActiveTab("kekuatan")}
            activeOpacity={0.85}
            accessibilityRole="tab"
            accessibilityState={{ selected: activeTab === "kekuatan" }}
          >
            <Text
              style={[
                styles.pillTabText,
                { color: activeTab === "kekuatan" ? colors.text : colors.subtleText },
              ]}
            >
              Kekuatan
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.pillTabButton, activeTab === "kelemahan" && styles.pillTabButtonActive]}
            onPress={() => setActiveTab("kelemahan")}
            activeOpacity={0.85}
            accessibilityRole="tab"
            accessibilityState={{ selected: activeTab === "kelemahan" }}
          >
            <Text
              style={[
                styles.pillTabText,
                { color: activeTab === "kelemahan" ? colors.text : colors.subtleText },
              ]}
            >
              Kelemahan
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.pillTabButton, activeTab === "cadangan" && styles.pillTabButtonActive]}
            onPress={() => setActiveTab("cadangan")}
            activeOpacity={0.85}
            accessibilityRole="tab"
            accessibilityState={{ selected: activeTab === "cadangan" }}
          >
            <Text
              style={[
                styles.pillTabText,
                { color: activeTab === "cadangan" ? colors.text : colors.subtleText },
              ]}
            >
              Cadangan
            </Text>
          </TouchableOpacity>
        </View>

        {activeTab === "kekuatan" ? (
          <View>
            {strengths.map((s) => (
              <View key={s.label} style={styles.groupWrap}>
                <View style={styles.groupHead}>
                  <View style={[styles.groupIcon, { backgroundColor: colors.mintBg }]}>
                    <Feather name={strengthIcon(s.label)} size={13} color={colors.mintDeep} />
                  </View>
                  <Text style={[styles.groupLabel, { color: colors.mintDeep }]}>{s.label}</Text>
                </View>
                {s.points.map((point, i) => (
                  <View key={i} style={[styles.pointCard, { backgroundColor: colors.mintBg }]}>
                    <View style={[pointRowStyles.iconWrap, { backgroundColor: `${colors.surface}8c` }]}>
                      <Feather name={strengthIcon(s.label)} size={16} color={colors.mintDeep} />
                    </View>
                    <Text style={[styles.pointText, { color: colors.mintDeep }]}>{point}</Text>
                  </View>
                ))}
              </View>
            ))}
          </View>
        ) : activeTab === "kelemahan" ? (
          <View>
            <View style={styles.viewToggleRow}>
              <TouchableOpacity
                style={[
                  styles.viewToggleButton,
                  weaknessView === "keseluruhan" && { backgroundColor: colors.dangerRing },
                ]}
                onPress={() => setWeaknessView("keseluruhan")}
                activeOpacity={0.85}
                accessibilityRole="tab"
                accessibilityState={{ selected: weaknessView === "keseluruhan" }}
              >
                <Text
                  style={[
                    styles.viewToggleText,
                    { color: weaknessView === "keseluruhan" ? "#fff" : colors.subtleText },
                  ]}
                >
                  Keseluruhan
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.viewToggleButton,
                  weaknessView === "perenggan" && { backgroundColor: colors.dangerRing },
                ]}
                onPress={() => setWeaknessView("perenggan")}
                activeOpacity={0.85}
                accessibilityRole="tab"
                accessibilityState={{ selected: weaknessView === "perenggan" }}
              >
                <Text
                  style={[
                    styles.viewToggleText,
                    { color: weaknessView === "perenggan" ? "#fff" : colors.subtleText },
                  ]}
                >
                  Ikut Perenggan
                </Text>
              </TouchableOpacity>
            </View>

            {weaknessView === "keseluruhan" ? (
              <View>
                {weaknessGroups.map((group) => {
                  const tint = groupTint(group.label, colors);
                  return (
                    <View key={group.label} style={styles.groupWrap}>
                      <View style={styles.groupHead}>
                        <View style={[styles.groupIcon, { backgroundColor: tint.bg }]}>
                          <Feather name={groupIcon(group.label)} size={13} color={tint.deep} />
                        </View>
                        <Text style={[styles.groupLabel, { color: tint.deep }]}>{group.label}</Text>
                      </View>
                      {group.items.map((item, i) => (
                        <PointRow key={i} text={item.cadangan} fokus={item.fokus} groupLabel={group.label} colors={colors} />
                      ))}
                    </View>
                  );
                })}

                {result.kesalahan_ejaan.length > 0 && (
                  <View style={styles.groupWrap}>
                    <View style={styles.groupHead}>
                      <View style={[styles.groupIcon, { backgroundColor: colors.dangerBg }]}>
                        <Feather name="alert-circle" size={13} color={colors.dangerDeep} />
                      </View>
                      <Text style={[styles.groupLabel, { color: colors.dangerDeep }]}>Kesalahan Bahasa</Text>
                    </View>
                    <View style={styles.detailListCard}>
                      {result.kesalahan_ejaan.map((k, i) => (
                        <KesalahanItem key={i} item={k} />
                      ))}
                    </View>
                  </View>
                )}

                {result.kesalahan_struktur.length > 0 && (
                  <View style={styles.groupWrap}>
                    <View style={styles.groupHead}>
                      <View style={[styles.groupIcon, { backgroundColor: colors.butterBg }]}>
                        <Feather name="layout" size={13} color={colors.butterDeep} />
                      </View>
                      <Text style={[styles.groupLabel, { color: colors.butterDeep }]}>Struktur</Text>
                    </View>
                    <View style={styles.detailListCard}>
                      {result.kesalahan_struktur.map((k, i) => (
                        <StrukturItem key={i} item={k} />
                      ))}
                    </View>
                  </View>
                )}
              </View>
            ) : (
              <ParagraphView
                essayText={essayText}
                kesalahanList={result.kesalahan_ejaan}
                strukturList={result.kesalahan_struktur}
              />
            )}
          </View>
        ) : (
          <View>
            {result.kosa_kata_cadangan.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Naikkan tahap kosa kata</Text>
                <View style={styles.vocabPillRow}>
                  {result.kosa_kata_cadangan.map((v, i) => (
                    <TouchableOpacity
                      key={i}
                      style={styles.vocabPill}
                      activeOpacity={0.8}
                      onPress={() =>
                        Alert.alert(`"${v.asal}" → "${v.cadangan}"`, v.konteks)
                      }
                    >
                      <Text style={[styles.vocabOld, { color: colors.subtleText }]}>{v.asal}</Text>
                      <Feather name="arrow-right" size={12} color={colors.butterDeep} />
                      <Text style={[styles.vocabNew, { color: colors.butterDeep }]}>{v.cadangan}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}

            {result.peribahasa_cadangan.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Cadangan peribahasa</Text>
                {result.peribahasa_cadangan.map((p, i) => (
                  <PressScale
                    key={i}
                    style={[styles.pointCard, { backgroundColor: colors.butterBg }]}
                    onPress={() => Alert.alert(p.cadangan, p.penerangan)}
                  >
                    <Text style={[styles.pointText, { color: colors.butterDeep }]}>{p.cadangan}</Text>
                  </PressScale>
                ))}
              </View>
            )}

            {result.idea_tambahan.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Idea tambahan</Text>
                {result.idea_tambahan.map((idea, i) => (
                  <IdeaCard key={i} item={idea} />
                ))}
              </View>
            )}

            {result.langkah_seterusnya.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Langkah seterusnya</Text>
                {result.langkah_seterusnya.map((step, i) => (
                  <View key={i} style={styles.stepRow}>
                    <View style={[styles.stepBadge, { backgroundColor: colors.heroRing }]}>
                      <Text style={styles.stepBadgeText}>{i + 1}</Text>
                    </View>
                    <Text style={styles.stepText}>{step}</Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create(withFontFamily({
    safeArea: {
      flex: 1,
      backgroundColor: colors.background,
    },
    scrollContent: {
      padding: 20,
      paddingBottom: 60,
      gap: 12,
    },
    headerRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    backButton: {
      padding: 4,
    },
    headerSpacer: {
      width: 22,
    },
    headerTitle: {
      fontSize: 14,
      fontFamily: fontFamily.quicksand.bold,
      letterSpacing: 0.4,
      color: colors.text,
    },
    paperCode: {
      alignSelf: "flex-start",
      fontSize: 10.5,
      fontWeight: "700",
      letterSpacing: 0.4,
      color: colors.subtleText,
      marginTop: -4,
    },
    scoreHero: {
      alignItems: "center",
      borderRadius: 26,
      paddingVertical: 22,
      paddingHorizontal: 20,
    },
    scoreBand: {
      fontSize: 12.5,
      fontWeight: "800",
      textTransform: "uppercase",
      letterSpacing: 1,
    },
    scoreValue: {
      fontSize: 42,
      fontFamily: fontFamily.quicksand.bold,
      color: colors.text,
      marginTop: 4,
    },
    scoreOutOf: {
      fontSize: 18,
      color: colors.subtleText,
      fontFamily: fontFamily.quicksand.semibold,
    },
    scoreTitle: {
      fontSize: 13,
      fontWeight: "700",
      color: colors.subtleText,
      marginTop: 4,
      textAlign: "center",
    },
    marginNote: {
      fontSize: 13,
      fontWeight: "700",
      textAlign: "center",
    },
    card: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 24,
      padding: 16,
    },
    cardTitle: {
      fontSize: 14.5,
      fontFamily: fontFamily.quicksand.bold,
      color: colors.text,
      marginBottom: 10,
    },
    critBars: {
      gap: 12,
    },
    critBarRow: {
      gap: 5,
    },
    critBarHead: {
      flexDirection: "row",
      justifyContent: "space-between",
    },
    critBarLabel: {
      fontSize: 12,
      fontWeight: "700",
      color: colors.text,
    },
    critBarTrack: {
      height: 9,
      borderRadius: 999,
      backgroundColor: colors.panel,
      overflow: "hidden",
    },
    critBarFill: {
      height: "100%",
      borderRadius: 999,
    },
    pillTabs: {
      flexDirection: "row",
      backgroundColor: colors.panel,
      borderRadius: 16,
      padding: 4,
      gap: 4,
    },
    pillTabButton: {
      flex: 1,
      paddingVertical: 10,
      borderRadius: 12,
      alignItems: "center",
    },
    pillTabButtonActive: {
      backgroundColor: colors.surface,
      shadowColor: "#000",
      shadowOpacity: 0.08,
      shadowRadius: 6,
      shadowOffset: { width: 0, height: 3 },
      elevation: 2,
    },
    pillTabText: {
      fontSize: 12.5,
      fontFamily: fontFamily.quicksand.bold,
    },
    viewToggleRow: {
      flexDirection: "row",
      backgroundColor: colors.panel,
      borderRadius: 14,
      padding: 3,
      marginBottom: 10,
      gap: 3,
    },
    viewToggleButton: {
      flex: 1,
      paddingVertical: 8,
      borderRadius: 11,
      alignItems: "center",
    },
    viewToggleText: {
      fontSize: 11,
      fontFamily: fontFamily.quicksand.semibold,
    },
    groupWrap: {
      marginBottom: 26,
    },
    groupHead: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      marginBottom: 10,
    },
    groupIcon: {
      width: 26,
      height: 26,
      borderRadius: 9,
      alignItems: "center",
      justifyContent: "center",
    },
    groupLabel: {
      fontSize: 12,
      fontFamily: fontFamily.quicksand.bold,
      textTransform: "uppercase",
      letterSpacing: 0.4,
    },
    pointCard: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 12,
      borderRadius: 18,
      padding: 13,
      marginBottom: 10,
    },
    pointText: {
      flex: 1,
      fontSize: 13.5,
      lineHeight: 20,
      fontWeight: "600",
      marginTop: 6,
    },
    detailListCard: {
      backgroundColor: colors.dangerBg,
      borderRadius: 16,
      padding: 12,
    },
    feedbackCard: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 20,
      padding: 16,
    },
    feedbackLabel: {
      fontSize: 12.5,
      fontFamily: fontFamily.quicksand.bold,
      textTransform: "uppercase",
      letterSpacing: 0.4,
    },
    feedbackText: {
      fontSize: 14.5,
      color: colors.text,
      lineHeight: 22,
      textAlign: "justify",
    },
    essayToggleRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    essayContent: {
      marginTop: 12,
    },
    legendRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      marginBottom: 10,
    },
    legendItem: {
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
    },
    legendDot: {
      width: 8,
      height: 8,
      borderRadius: 4,
    },
    legendText: {
      fontSize: 11.5,
      fontWeight: "600",
    },
    essayHint: {
      fontSize: 11.5,
      fontStyle: "italic",
    },
    section: {
      gap: 4,
    },
    sectionTitle: {
      fontSize: 13,
      fontFamily: fontFamily.quicksand.bold,
      color: colors.text,
      marginBottom: 6,
    },
    stepRow: {
      flexDirection: "row",
      alignItems: "flex-start",
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 18,
      padding: 14,
      marginBottom: 10,
      gap: 12,
    },
    stepBadge: {
      width: 24,
      height: 24,
      borderRadius: 12,
      alignItems: "center",
      justifyContent: "center",
      marginTop: 1,
    },
    stepBadgeText: {
      fontSize: 12,
      fontWeight: "700",
      color: "#fff",
    },
    stepText: {
      flex: 1,
      fontSize: 14.5,
      color: colors.text,
      lineHeight: 21,
    },
    vocabPillRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 8,
    },
    vocabPill: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 999,
      paddingHorizontal: 13,
      paddingVertical: 9,
    },
    vocabOld: {
      fontSize: 13,
      textDecorationLine: "line-through",
    },
    vocabNew: {
      fontSize: 14,
      fontWeight: "800",
    },
  }));

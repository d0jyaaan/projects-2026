import React, { useState, useRef, useEffect, useMemo } from "react";
import { SafeAreaView, ScrollView, StyleSheet, Text, View, TouchableOpacity, Alert, Animated } from "react-native";
import { StatusBar } from "expo-status-bar";
import { Feather } from "@expo/vector-icons";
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
import DotTexture from "../components/DotTexture";
import useReducedMotion from "../hooks/useReducedMotion";

type ResultsRouteProp = RouteProp<RootStackParamList, "Results">;

function bandColor(band: string, colors: ThemeColors): string {
  if (band === "Cemerlang") return colors.success;
  if (band === "Sederhana") return colors.gradB;
  return colors.danger;
}

function bandGradient(band: string, colors: ThemeColors): [string, string] {
  if (band === "Cemerlang") return colors.bandGradients.cemerlang;
  if (band === "Sederhana") return colors.bandGradients.sederhana;
  return colors.bandGradients.lemah;
}

/** Short encouraging line under the score, tied to the performance band --
 * framed as progress towards Cemerlang rather than a bare verdict. */
function bandTagline(band: string): string {
  if (band === "Cemerlang") return "Hebat! Anda cemerlang — kekalkan momentum ini.";
  if (band === "Sederhana") return "Bagus! Sikit lagi ke Cemerlang.";
  return "Setiap percubaan membawa anda lebih dekat — teruskan!";
}

const CRITERION_ICONS: Record<string, keyof typeof Feather.glyphMap> = {
  "Isi Kandungan": "book-open",
  Bahasa: "message-circle",
  "Gaya Penulisan": "edit-3",
  "Format & Struktur": "grid",
};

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
      <Text style={{ fontWeight: "800", color: colors.accentText }}>{text.slice(start, end)}</Text>
      {text.slice(end)}
    </>
  );
}

/** A single boxed point, used for boleh_ditambah_baik and kesalahan_struktur
 * lists instead of a plain "• text" line. An optional `fokus` category
 * renders as a small tag above the text, with that same term bolded
 * inline wherever it appears in the text. */
function PointRow({ text, fokus, colors }: { text: string; fokus?: string; colors: ThemeColors }) {
  return (
    <View style={[pointRowStyles.row, { borderColor: colors.border }]}>
      <View style={[pointRowStyles.chip, { backgroundColor: `${colors.gradA}33` }]}>
        <Feather name="arrow-up" size={11} color={colors.accentText} />
      </View>
      <View style={{ flex: 1 }}>
        {fokus && (
          <Text style={[pointRowStyles.fokusTag, { color: colors.accentText, backgroundColor: `${colors.gradA}22` }]}>
            {fokus.toUpperCase()}
          </Text>
        )}
        <Text style={[pointRowStyles.text, { color: colors.text }]}>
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
    gap: 10,
    borderWidth: 1,
    borderRadius: 12,
    padding: 10,
    marginBottom: 8,
  },
  chip: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 1,
  },
  text: {
    flex: 1,
    fontSize: 15,
    lineHeight: 22,
  },
  fokusTag: {
    alignSelf: "flex-start",
    fontSize: 10.5,
    fontWeight: "700",
    letterSpacing: 0.3,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
    marginBottom: 6,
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
          <Text style={styles.headerTitle}>Analysis</Text>
          <View style={styles.headerSpacer} />
        </View>

        <TouchableOpacity
          style={[styles.feedbackCard, { borderColor: colors.border }]}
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
          style={[styles.feedbackCard, { borderColor: colors.border }]}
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
                      <View style={[styles.legendDot, { backgroundColor: colors.danger }]} />
                      <Text style={[styles.legendText, { color: colors.subtleText }]}>Bahasa</Text>
                    </View>
                  )}
                  {result.kesalahan_struktur.length > 0 && (
                    <View style={styles.legendItem}>
                      <View style={[styles.legendDot, { backgroundColor: colors.gold }]} />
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

        <Animated.View style={heroAnimatedStyle}>
          <LinearGradient
            colors={bandGradient(pemarkahan.band_prestasi, colors)}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.heroCard}
          >
            <DotTexture spacing={16} radius={1.3} opacity={0.35} />
            <View style={styles.heroTaglineBadge}>
              <Text style={styles.heroTaglineText}>{bandTagline(pemarkahan.band_prestasi)}</Text>
            </View>
            <Text style={styles.scoreValue}>
              {pemarkahan.markah_akhir}
              <Text style={styles.scoreOutOf}>/{pemarkahan.markah_penuh}</Text>
            </Text>
            <View style={styles.heroBarTrack}>
              <View
                style={[
                  styles.heroBarFill,
                  { width: `${Math.round((pemarkahan.markah_akhir / pemarkahan.markah_penuh) * 100)}%` },
                ]}
              />
            </View>
            <View style={[styles.bandBadge, { backgroundColor: "rgba(255,255,255,0.94)" }]}>
              <Text style={[styles.bandBadgeText, { color: bandColor(pemarkahan.band_prestasi, colors) }]}>
                {pemarkahan.band_prestasi}
              </Text>
            </View>
          </LinearGradient>
        </Animated.View>

        <View style={styles.componentGrid}>
          {[
            { label: "Isi Kandungan", score: pemarkahan.kriteria.isi_kandungan.markah },
            { label: "Bahasa", score: pemarkahan.kriteria.bahasa.markah },
            { label: "Gaya Penulisan", score: pemarkahan.kriteria.gaya_penulisan.markah },
            { label: "Format & Struktur", score: pemarkahan.kriteria.format_struktur.markah },
          ].map((c) => (
            <View key={c.label} style={styles.componentCard}>
              <View style={styles.componentHead}>
                <View style={[styles.componentIcon, { backgroundColor: colors.goldTint }]}>
                  <Feather name={CRITERION_ICONS[c.label]} size={14} color={colors.gold} />
                </View>
                <Text style={styles.componentLabel}>{c.label}</Text>
              </View>
              <Text style={styles.componentScore}>
                {c.score}
                <Text style={styles.componentScoreOutOf}>/10</Text>
              </Text>
              <View style={styles.componentBarTrack}>
                <View
                  style={[
                    styles.componentBarFill,
                    { width: `${c.score * 10}%`, backgroundColor: colors.gradB },
                  ]}
                />
              </View>
            </View>
          ))}
        </View>

        <View style={styles.tabRow}>
          <TouchableOpacity
            style={[
              styles.tabButton,
              activeTab === "kekuatan" && { backgroundColor: colors.success },
            ]}
            onPress={() => setActiveTab("kekuatan")}
            activeOpacity={0.85}
            accessibilityRole="tab"
            accessibilityState={{ selected: activeTab === "kekuatan" }}
          >
            <Text
              style={[
                styles.tabButtonText,
                { color: activeTab === "kekuatan" ? colors.onGrad : colors.subtleText },
              ]}
            >
              Kekuatan
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.tabButton,
              activeTab === "kelemahan" && { backgroundColor: colors.danger },
            ]}
            onPress={() => setActiveTab("kelemahan")}
            activeOpacity={0.85}
            accessibilityRole="tab"
            accessibilityState={{ selected: activeTab === "kelemahan" }}
          >
            <Text
              style={[
                styles.tabButtonText,
                { color: activeTab === "kelemahan" ? colors.onGrad : colors.subtleText },
              ]}
            >
              Kelemahan
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.tabButton,
              activeTab === "cadangan" && { backgroundColor: colors.gradB },
            ]}
            onPress={() => setActiveTab("cadangan")}
            activeOpacity={0.85}
            accessibilityRole="tab"
            accessibilityState={{ selected: activeTab === "cadangan" }}
          >
            <Text
              style={[
                styles.tabButtonText,
                { color: activeTab === "cadangan" ? colors.onGrad : colors.subtleText },
              ]}
            >
              Cadangan
            </Text>
          </TouchableOpacity>
        </View>

        {activeTab === "kekuatan" ? (
          <View>
            {strengths.map((s) => (
              <View key={s.label} style={[styles.feedbackCard, { borderColor: colors.success }]}>
                <Text style={[styles.feedbackLabel, { color: colors.success }]}>{s.label}</Text>
                {s.points.map((point, i) => (
                  <View key={i} style={styles.strengthRow}>
                    <Feather name="check-circle" size={14} color={colors.success} style={styles.strengthIcon} />
                    <Text style={styles.strengthText}>{point}</Text>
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
                  weaknessView === "keseluruhan" && { backgroundColor: colors.danger },
                ]}
                onPress={() => setWeaknessView("keseluruhan")}
                activeOpacity={0.85}
                accessibilityRole="tab"
                accessibilityState={{ selected: weaknessView === "keseluruhan" }}
              >
                <Text
                  style={[
                    styles.viewToggleText,
                    { color: weaknessView === "keseluruhan" ? colors.onGrad : colors.subtleText },
                  ]}
                >
                  Keseluruhan
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.viewToggleButton,
                  weaknessView === "perenggan" && { backgroundColor: colors.danger },
                ]}
                onPress={() => setWeaknessView("perenggan")}
                activeOpacity={0.85}
                accessibilityRole="tab"
                accessibilityState={{ selected: weaknessView === "perenggan" }}
              >
                <Text
                  style={[
                    styles.viewToggleText,
                    { color: weaknessView === "perenggan" ? colors.onGrad : colors.subtleText },
                  ]}
                >
                  Ikut Perenggan
                </Text>
              </TouchableOpacity>
            </View>

            {weaknessView === "keseluruhan" ? (
              <View>
                {weaknessGroups.map((group) => (
                  <View key={group.label} style={[styles.feedbackCard, { borderColor: colors.danger }]}>
                    <Text style={[styles.feedbackLabel, { color: colors.danger }]}>{group.label}</Text>
                    {group.items.map((item, i) => (
                      <PointRow key={i} text={item.cadangan} fokus={item.fokus} colors={colors} />
                    ))}
                  </View>
                ))}

                {result.kesalahan_ejaan.length > 0 && (
                  <View style={[styles.feedbackCard, { borderColor: colors.danger }]}>
                    <Text style={[styles.feedbackLabel, { color: colors.danger }]}>Kesalahan Bahasa</Text>
                    {result.kesalahan_ejaan.map((k, i) => (
                      <KesalahanItem key={i} item={k} />
                    ))}
                  </View>
                )}

                {result.kesalahan_struktur.length > 0 && (
                  <View style={[styles.feedbackCard, { borderColor: colors.danger }]}>
                    <Text style={[styles.feedbackLabel, { color: colors.danger }]}>Struktur</Text>
                    {result.kesalahan_struktur.map((k, i) => (
                      <StrukturItem key={i} item={k} />
                    ))}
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
                      style={[styles.vocabPill, { borderColor: colors.border }]}
                      activeOpacity={0.8}
                      onPress={() =>
                        Alert.alert(`"${v.asal}" → "${v.cadangan}"`, v.konteks)
                      }
                    >
                      <Text style={[styles.vocabOld, { color: colors.subtleText }]}>{v.asal}</Text>
                      <Feather name="arrow-right" size={12} color={colors.gold} />
                      <Text style={[styles.vocabNew, { color: colors.gold }]}>{v.cadangan}</Text>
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
                    style={[styles.ideaCard, { borderWidth: 1.5, borderColor: colors.border }]}
                    onPress={() => Alert.alert(p.cadangan, p.penerangan)}
                  >
                    <Text style={styles.feedbackText}>{p.cadangan}</Text>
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
                    <View style={[styles.stepBadge, { backgroundColor: colors.gradB }]}>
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
    },
    headerRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 18,
    },
    backButton: {
      padding: 4,
    },
    headerSpacer: {
      width: 22,
    },
    headerTitle: {
      fontSize: 16,
      fontWeight: "700",
      color: colors.text,
    },
    heroCard: {
      alignItems: "center",
      borderRadius: 26,
      paddingVertical: 24,
      paddingHorizontal: 20,
      marginBottom: 16,
      overflow: "hidden",
    },
    heroTaglineBadge: {
      backgroundColor: "rgba(255,255,255,0.18)",
      borderRadius: 999,
      paddingHorizontal: 14,
      paddingVertical: 7,
      marginBottom: 16,
    },
    heroTaglineText: {
      fontSize: 13,
      fontWeight: "700",
      color: colors.onGrad,
    },
    scoreValue: {
      fontSize: 46,
      fontWeight: "800",
      color: colors.onGrad,
      letterSpacing: -1,
    },
    scoreOutOf: {
      fontSize: 20,
      fontWeight: "600",
      color: "rgba(255,255,255,0.85)",
    },
    heroBarTrack: {
      width: "100%",
      height: 8,
      borderRadius: 4,
      backgroundColor: "rgba(255,255,255,0.25)",
      marginTop: 16,
      marginBottom: 14,
      overflow: "hidden",
    },
    heroBarFill: {
      height: "100%",
      borderRadius: 4,
      backgroundColor: colors.onGrad,
    },
    bandBadge: {
      paddingHorizontal: 16,
      paddingVertical: 7,
      borderRadius: 20,
    },
    bandBadgeText: {
      fontSize: 13.5,
      fontWeight: "800",
    },
    componentGrid: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 10,
      marginBottom: 20,
    },
    componentCard: {
      flexBasis: "47%",
      flexGrow: 1,
      backgroundColor: colors.surface,
      borderWidth: 1.5,
      borderColor: colors.border,
      borderRadius: 16,
      paddingVertical: 14,
      paddingHorizontal: 14,
    },
    componentHead: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      marginBottom: 9,
    },
    componentIcon: {
      width: 26,
      height: 26,
      borderRadius: 9,
      alignItems: "center",
      justifyContent: "center",
    },
    componentScore: {
      fontSize: 22,
      fontWeight: "800",
      color: colors.text,
      marginBottom: 8,
    },
    componentScoreOutOf: {
      fontSize: 13,
      fontWeight: "600",
      color: colors.subtleText,
    },
    componentLabel: {
      fontSize: 12.5,
      fontWeight: "700",
      color: colors.text,
      flexShrink: 1,
    },
    componentBarTrack: {
      height: 6,
      borderRadius: 3,
      backgroundColor: colors.border,
      overflow: "hidden",
    },
    componentBarFill: {
      height: "100%",
      borderRadius: 3,
    },
    tabRow: {
      flexDirection: "row",
      backgroundColor: colors.surface,
      borderWidth: 1.5,
      borderColor: colors.border,
      borderRadius: 14,
      padding: 4,
      marginBottom: 16,
      gap: 4,
    },
    tabButton: {
      flex: 1,
      paddingVertical: 10,
      borderRadius: 10,
      alignItems: "center",
    },
    tabButtonText: {
      fontSize: 13.5,
      fontWeight: "700",
    },
    viewToggleRow: {
      flexDirection: "row",
      backgroundColor: colors.surface,
      borderWidth: 1.5,
      borderColor: colors.border,
      borderRadius: 12,
      padding: 3,
      marginBottom: 14,
      gap: 3,
    },
    viewToggleButton: {
      flex: 1,
      paddingVertical: 8,
      borderRadius: 9,
      alignItems: "center",
    },
    viewToggleText: {
      fontSize: 12.5,
      fontWeight: "700",
    },
    feedbackCard: {
      backgroundColor: colors.surface,
      borderWidth: 1.5,
      borderRadius: 18,
      padding: 16,
      marginBottom: 12,
    },
    feedbackLabel: {
      fontSize: 12.5,
      fontWeight: "700",
      textTransform: "uppercase",
      letterSpacing: 0.4,
      marginBottom: 8,
    },
    feedbackText: {
      fontSize: 15,
      color: colors.text,
      lineHeight: 22,
      marginBottom: 4,
      textAlign: "justify",
    },
    strengthRow: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 8,
      marginBottom: 6,
    },
    strengthIcon: {
      marginTop: 3,
    },
    strengthText: {
      flex: 1,
      fontSize: 15,
      color: colors.text,
      lineHeight: 22,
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
      marginTop: 8,
      marginBottom: 12,
    },
    sectionTitle: {
      fontSize: 15,
      fontWeight: "700",
      color: colors.text,
      marginBottom: 10,
    },
    ideaCard: {
      backgroundColor: colors.surface,
      borderWidth: 1.5,
      borderColor: colors.border,
      borderRadius: 16,
      padding: 14,
      marginBottom: 10,
    },
    stepRow: {
      flexDirection: "row",
      alignItems: "flex-start",
      backgroundColor: colors.surface,
      borderWidth: 1.5,
      borderColor: colors.border,
      borderRadius: 16,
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
      color: colors.onGrad,
    },
    stepText: {
      flex: 1,
      fontSize: 15,
      color: colors.text,
      lineHeight: 22,
    },
    ideaUsage: {
      fontSize: 12,
      color: colors.subtleText,
      marginTop: 4,
      fontStyle: "italic",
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
      borderWidth: 1.5,
      borderRadius: 999,
      paddingHorizontal: 13,
      paddingVertical: 9,
    },
    vocabOld: {
      fontSize: 13.5,
      textDecorationLine: "line-through",
    },
    vocabNew: {
      fontSize: 14.5,
      fontWeight: "800",
    },
  }));

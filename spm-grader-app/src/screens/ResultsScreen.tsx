import React, { useState } from "react";
import { SafeAreaView, ScrollView, StyleSheet, Text, View, TouchableOpacity } from "react-native";
import { StatusBar } from "expo-status-bar";
import { Feather } from "@expo/vector-icons";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { useTheme, ThemeColors } from "../context/ThemeContext";
import { RootStackParamList } from "../navigation/types";
import KesalahanItem from "../components/KesalahanItem";
import HighlightedEssay from "../components/HighlightedEssay";

type ResultsRouteProp = RouteProp<RootStackParamList, "Results">;

function bandColor(band: string, colors: ThemeColors): string {
  if (band === "Cemerlang") return colors.success;
  if (band === "Sederhana") return colors.gradB;
  return colors.danger;
}

/** A single boxed point, used for boleh_ditambah_baik and kesalahan_struktur
 * lists instead of a plain "• text" line. */
function PointRow({ text, colors }: { text: string; colors: ThemeColors }) {
  return (
    <View style={[pointRowStyles.row, { borderColor: colors.border }]}>
      <View style={[pointRowStyles.chip, { backgroundColor: `${colors.gradA}33` }]}>
        <Feather name="arrow-up" size={11} color={colors.gradB} />
      </View>
      <Text style={[pointRowStyles.text, { color: colors.text }]}>{text}</Text>
    </View>
  );
}

const pointRowStyles = StyleSheet.create({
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
    fontSize: 13.5,
    lineHeight: 19,
  },
});

export default function ResultsScreen() {
  const { colors, isDark } = useTheme();
  const navigation = useNavigation();
  const route = useRoute<ResultsRouteProp>();
  const { result, questionText, essayText } = route.params.item;
  const [activeTab, setActiveTab] = useState<"kekuatan" | "kelemahan" | "cadangan">("kekuatan");
  const [showEssay, setShowEssay] = useState(false);

  const styles = createStyles(colors);
  const { pemarkahan } = result;

  const strengths = [
    { label: "Isi Kandungan", text: pemarkahan.kriteria.isi_kandungan.kekuatan },
    { label: "Bahasa", text: pemarkahan.kriteria.bahasa.kekuatan },
    { label: "Gaya Penulisan", text: pemarkahan.kriteria.gaya_penulisan.kekuatan },
    { label: "Format & Struktur", text: pemarkahan.kriteria.format_struktur.kekuatan },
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
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton} hitSlop={10}>
            <Feather name="chevron-left" size={22} color={colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Analysis</Text>
          <View style={styles.headerSpacer} />
        </View>

        <TouchableOpacity
          style={[styles.feedbackCard, { borderColor: colors.border }]}
          activeOpacity={0.85}
          onPress={() => setShowEssay((s) => !s)}
        >
          <View style={styles.essayToggleRow}>
            <Text style={[styles.feedbackLabel, { color: colors.text, marginBottom: 0 }]}>
              Soalan &amp; esei asal
            </Text>
            <Feather
              name={showEssay ? "chevron-up" : "chevron-down"}
              size={18}
              color={colors.subtleText}
            />
          </View>

          {showEssay && (
            <View style={styles.essayContent}>
              <Text style={[styles.essaySubLabel, { color: colors.subtleText }]}>Soalan</Text>
              <Text style={styles.feedbackText}>{questionText}</Text>
              <Text
                style={[styles.essaySubLabel, { color: colors.subtleText, marginTop: 12 }]}
              >
                Esei anda
              </Text>
              {result.kesalahan_ejaan.length > 0 && (
                <Text style={[styles.essayHint, { color: colors.subtleText }]}>
                  Sentuh perkataan bergaris untuk penjelasan kesalahan.
                </Text>
              )}
              <HighlightedEssay
                text={essayText}
                kesalahanList={result.kesalahan_ejaan}
                textStyle={styles.feedbackText}
              />
            </View>
          )}
        </TouchableOpacity>

        <View style={styles.scoreCard}>
          <Text style={styles.scoreValue}>
            {pemarkahan.markah_akhir}
            <Text style={styles.scoreOutOf}>/{pemarkahan.markah_penuh}</Text>
          </Text>
          <View style={[styles.bandBadge, { backgroundColor: bandColor(pemarkahan.band_prestasi, colors) }]}>
            <Text style={styles.bandBadgeText}>{pemarkahan.band_prestasi}</Text>
          </View>
        </View>

        <View style={styles.componentGrid}>
          {[
            { label: "Isi Kandungan", score: pemarkahan.kriteria.isi_kandungan.markah },
            { label: "Bahasa", score: pemarkahan.kriteria.bahasa.markah },
            { label: "Gaya Penulisan", score: pemarkahan.kriteria.gaya_penulisan.markah },
            { label: "Format & Struktur", score: pemarkahan.kriteria.format_struktur.markah },
          ].map((c) => (
            <View key={c.label} style={styles.componentCard}>
              <Text style={styles.componentScore}>
                {c.score}
                <Text style={styles.componentScoreOutOf}>/10</Text>
              </Text>
              <Text style={styles.componentLabel}>{c.label}</Text>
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
          >
            <Text
              style={[
                styles.tabButtonText,
                { color: activeTab === "kekuatan" ? "#ffffff" : colors.subtleText },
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
          >
            <Text
              style={[
                styles.tabButtonText,
                { color: activeTab === "kelemahan" ? "#ffffff" : colors.subtleText },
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
          >
            <Text
              style={[
                styles.tabButtonText,
                { color: activeTab === "cadangan" ? "#ffffff" : colors.subtleText },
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
                <Text style={styles.feedbackText}>{s.text}</Text>
              </View>
            ))}
          </View>
        ) : activeTab === "kelemahan" ? (
          <View>
            {weaknessGroups.map((group) => (
              <View key={group.label} style={[styles.feedbackCard, { borderColor: colors.danger }]}>
                <Text style={[styles.feedbackLabel, { color: colors.danger }]}>{group.label}</Text>
                {group.items.map((text, i) => (
                  <PointRow key={i} text={text} colors={colors} />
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
                  <PointRow
                    key={i}
                    text={`${k.lokasi}: ${k.penerangan} — ${k.cadangan}`}
                    colors={colors}
                  />
                ))}
              </View>
            )}
          </View>
        ) : (
          <View>
            {result.idea_tambahan.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Idea tambahan</Text>
                {result.idea_tambahan.map((idea, i) => (
                  <View key={i} style={styles.ideaCard}>
                    <Text style={styles.feedbackText}>{idea.cadangan}</Text>
                    <Text style={styles.ideaUsage}>{idea.kegunaan}</Text>
                  </View>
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
  StyleSheet.create({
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
    scoreCard: {
      alignItems: "center",
      backgroundColor: colors.surface,
      borderWidth: 1.5,
      borderColor: colors.border,
      borderRadius: 24,
      paddingVertical: 26,
      marginBottom: 16,
    },
    scoreValue: {
      fontSize: 44,
      fontWeight: "800",
      color: colors.text,
      letterSpacing: -1,
    },
    scoreOutOf: {
      fontSize: 20,
      fontWeight: "600",
      color: colors.subtleText,
    },
    bandBadge: {
      marginTop: 10,
      paddingHorizontal: 14,
      paddingVertical: 6,
      borderRadius: 20,
    },
    bandBadgeText: {
      fontSize: 13,
      fontWeight: "700",
      color: "#ffffff",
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
    componentScore: {
      fontSize: 22,
      fontWeight: "800",
      color: colors.text,
    },
    componentScoreOutOf: {
      fontSize: 13,
      fontWeight: "600",
      color: colors.subtleText,
    },
    componentLabel: {
      fontSize: 12,
      color: colors.subtleText,
      marginTop: 2,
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
      fontSize: 13.5,
      color: colors.text,
      lineHeight: 19,
      marginBottom: 4,
    },
    essayToggleRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    essayContent: {
      marginTop: 12,
    },
    essaySubLabel: {
      fontSize: 11.5,
      fontWeight: "700",
      textTransform: "uppercase",
      letterSpacing: 0.4,
      marginBottom: 6,
    },
    essayHint: {
      fontSize: 11.5,
      fontStyle: "italic",
      marginBottom: 8,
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
      color: "#ffffff",
    },
    stepText: {
      flex: 1,
      fontSize: 13.5,
      color: colors.text,
      lineHeight: 19,
    },
    ideaUsage: {
      fontSize: 12,
      color: colors.subtleText,
      marginTop: 4,
      fontStyle: "italic",
    },
  });

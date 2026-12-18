import React, { useMemo, useState } from "react";
import { FlatList, Modal, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Feather } from "@expo/vector-icons";
import { RouteProp, useNavigation, useRoute } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useTheme, ThemeColors } from "../../context/ThemeContext";
import { RootStackParamList } from "../../navigation/types";
import { withFontFamily, fontFamily } from "../../theme/typography";
import { usePractice } from "../../practice/PracticeContext";
import {
  CHAPTERS,
  conceptsOf,
  PAPER_CODES,
  Question,
  REGIONS,
  sourceLabel,
  sourceName,
  tagName,
  YEARS,
} from "../../practice/bank";
import {
  activeCount,
  applyFilter,
  EMPTY_FILTER,
  QuestionFilter,
  SORT_LABEL,
  SortKey,
  STATUS_LABEL,
  StatusFilter,
} from "../../practice/filters";
import { Chip, Header, Segmented, StatusDot } from "../../practice/ui";

type Nav = NativeStackNavigationProp<RootStackParamList>;

const QUICK_STATUS: StatusFilter[] = ["all", "new", "wrong", "due", "bookmarked", "done"];

function toggle<T>(xs: T[], x: T): T[] {
  return xs.includes(x) ? xs.filter((y) => y !== x) : [...xs, x];
}

export default function QuestionBrowserScreen() {
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const navigation = useNavigation<Nav>();
  const route = useRoute<RouteProp<RootStackParamList, "QuestionBrowser">>();
  const { progress, paper, togglePaper, addToPaper, lang } = usePractice();
  const [filter, setFilter] = useState<QuestionFilter>({ ...EMPTY_FILTER, ...(route.params?.filter ?? {}) });
  const [sheet, setSheet] = useState(false);

  const results = useMemo(() => applyFilter(filter, progress), [filter, progress]);
  const inPaper = useMemo(() => new Set(paper.ids), [paper.ids]);
  const set = (patch: Partial<QuestionFilter>) => setFilter((f) => ({ ...f, ...patch }));
  const n = activeCount(filter);
  const mcqIds = results.filter((q) => q.type === "mcq").map((q) => q.id);
  const notInPaper = results.filter((q) => !inPaper.has(q.id)).map((q) => q.id);

  const renderItem = ({ item, index }: { item: Question; index: number }) => {
    const p = progress[item.id];
    const state = p?.attempts ? (p.lastCorrect ? "right" : "wrong") : p?.done ? "done" : "new";
    const added = inPaper.has(item.id);
    return (
      <View style={styles.row}>
        <TouchableOpacity
          style={{ flex: 1, gap: 5 }}
          onPress={() =>
            navigation.navigate("Question", { ids: results.map((q) => q.id), index, mode: "browse", title: route.params?.title })
          }
          accessibilityRole="button"
        >
          <View style={styles.rowMeta}>
            <StatusDot state={state} />
            <Text style={styles.src}>{sourceLabel(item)}</Text>
            {item.figures.length > 0 && <Feather name="image" size={13} color={colors.subtleText} />}
            {p?.bookmarked && <Feather name="bookmark" size={13} color={colors.lavRing} />}
          </View>
          <Text style={styles.stem} numberOfLines={2}>
            {item.stem[lang]}
          </Text>
          <Text style={styles.tags} numberOfLines={1}>
            {[item.topic, ...item.tags].map(tagName).join(" · ")}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => togglePaper(item.id)}
          style={[styles.add, { backgroundColor: added ? colors.heroRing : colors.mintBg }]}
          accessibilityRole="button"
          accessibilityLabel={added ? "Remove from paper" : "Add to paper"}
        >
          <Feather name={added ? "check" : "plus"} size={18} color={added ? colors.surface : colors.mintDeep} />
        </TouchableOpacity>
      </View>
    );
  };

  const concepts = (filter.chapters.length ? filter.chapters : CHAPTERS.map((c) => c.id)).flatMap((c) => conceptsOf(c));

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <StatusBar style={isDark ? "light" : "dark"} />
      <Header title={route.params?.title ?? "Questions"} />

      <View style={styles.searchRow}>
        <View style={styles.search}>
          <Feather name="search" size={17} color={colors.subtleText} />
          <TextInput
            value={filter.text}
            onChangeText={(text) => set({ text })}
            placeholder="Search words, e.g. momentum, kanta"
            placeholderTextColor={colors.faintText}
            style={styles.searchInput}
            returnKeyType="search"
            accessibilityLabel="Search questions"
          />
        </View>
        <TouchableOpacity style={styles.filterBtn} onPress={() => setSheet(true)} accessibilityRole="button" accessibilityLabel="Filters">
          <Feather name="sliders" size={18} color={colors.text} />
          {n > 0 && (
            <View style={styles.filterBadge}>
              <Text style={styles.filterBadgeText}>{n}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.quick} style={{ flexGrow: 0, flexShrink: 0 }}>
        {QUICK_STATUS.map((s) => (
          <Chip key={s} small label={STATUS_LABEL[s]} active={filter.status === s} onPress={() => set({ status: s })} />
        ))}
      </ScrollView>

      <View style={styles.countRow}>
        <Text style={styles.count}>
          {results.length} {results.length === 1 ? "question" : "questions"} · {SORT_LABEL[filter.sort]}
        </Text>
        <View style={{ flexDirection: "row", gap: 14 }}>
          <TouchableOpacity
            disabled={!mcqIds.length}
            onPress={() => navigation.navigate("Question", { ids: mcqIds, index: 0, mode: "drill", title: route.params?.title })}
            hitSlop={8}
          >
            <Text style={[styles.link, !mcqIds.length && { opacity: 0.4 }]}>Practise</Text>
          </TouchableOpacity>
          <TouchableOpacity disabled={!notInPaper.length} onPress={() => addToPaper(notInPaper)} hitSlop={8}>
            <Text style={[styles.link, !notInPaper.length && { opacity: 0.4 }]}>
              {notInPaper.length ? `Add ${notInPaper.length} to paper` : "All in paper"}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <FlatList
        data={results}
        keyExtractor={(q) => q.id}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>Nothing matches</Text>
            <Text style={styles.emptySub}>Loosen a filter or clear the search.</Text>
            <TouchableOpacity onPress={() => setFilter({ ...EMPTY_FILTER })} style={{ marginTop: 10 }}>
              <Text style={styles.link}>Clear filters</Text>
            </TouchableOpacity>
          </View>
        }
      />

      {paper.ids.length > 0 && (
        <TouchableOpacity style={styles.basket} onPress={() => navigation.navigate("PaperBuilder")} accessibilityRole="button">
          <Feather name="file-text" size={18} color={colors.surface} />
          <Text style={[styles.basketText, { flex: 1 }]}>Paper · {paper.ids.length} questions</Text>
          <Text style={styles.basketText}>Build</Text>
          <Feather name="chevron-right" size={18} color={colors.surface} />
        </TouchableOpacity>
      )}

      <Modal visible={sheet} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setSheet(false)}>
        <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]} edges={["top", "bottom"]}>
          <View style={styles.sheetHead}>
            <TouchableOpacity onPress={() => setFilter({ ...EMPTY_FILTER, text: filter.text })} hitSlop={8}>
              <Text style={styles.link}>Reset</Text>
            </TouchableOpacity>
            <Text style={styles.sheetTitle}>Filters</Text>
            <TouchableOpacity onPress={() => setSheet(false)} hitSlop={8}>
              <Text style={styles.link}>Show {results.length}</Text>
            </TouchableOpacity>
          </View>
          <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40, gap: 22 }}>
            <Group title="Sort by" styles={styles}>
              {(Object.keys(SORT_LABEL) as SortKey[]).map((k) => (
                <Chip key={k} small label={SORT_LABEL[k]} active={filter.sort === k} onPress={() => set({ sort: k })} />
              ))}
            </Group>
            <Group title="Progress" styles={styles}>
              {(Object.keys(STATUS_LABEL) as StatusFilter[]).map((k) => (
                <Chip key={k} small label={STATUS_LABEL[k]} active={filter.status === k} onPress={() => set({ status: k })} />
              ))}
            </Group>
            <View>
              <Text style={styles.groupTitle}>Form</Text>
              <Segmented
                options={[
                  { value: 0 as const, label: "Both" },
                  { value: 4 as const, label: "Tingkatan 4" },
                  { value: 5 as const, label: "Tingkatan 5" },
                ]}
                value={filter.form}
                onChange={(form) => set({ form, chapters: [], concepts: [] })}
              />
            </View>
            <Group title="Chapter" styles={styles}>
              {CHAPTERS.filter((c) => !filter.form || c.form === filter.form).map((c) => (
                <Chip
                  key={c.id}
                  small
                  label={c.name}
                  active={filter.chapters.includes(c.id)}
                  onPress={() => set({ chapters: toggle(filter.chapters, c.id), concepts: [] })}
                />
              ))}
            </Group>
            <Group title="Concept" styles={styles}>
              {concepts
                .filter((t) => !filter.form || t.form === filter.form)
                .map((t) => (
                  <Chip
                    key={t.id}
                    small
                    tone="lav"
                    label={t.name}
                    active={filter.concepts.includes(t.id)}
                    onPress={() => set({ concepts: toggle(filter.concepts, t.id) })}
                  />
                ))}
            </Group>
            <Group title="Year" styles={styles}>
              {YEARS.map((y) => (
                <Chip key={y} small tone="sky" label={String(y)} active={filter.years.includes(y)} onPress={() => set({ years: toggle(filter.years, y) })} />
              ))}
            </Group>
            <Group title="State / source" styles={styles}>
              {REGIONS.map((r) => (
                <Chip key={r} small tone="sky" label={sourceName(r)} active={filter.regions.includes(r)} onPress={() => set({ regions: toggle(filter.regions, r) })} />
              ))}
            </Group>
            <Group title="Paper" styles={styles}>
              {PAPER_CODES.map((p) => (
                <Chip key={p} small tone="sky" label={p === "K1" ? "Kertas 1" : p === "K2" ? "Kertas 2" : p} active={filter.papers.includes(p)} onPress={() => set({ papers: toggle(filter.papers, p) })} />
              ))}
            </Group>
            <View>
              <Text style={styles.groupTitle}>Type</Text>
              <Segmented
                options={[
                  { value: "all" as const, label: "All" },
                  { value: "mcq" as const, label: "Objektif" },
                  { value: "structured" as const, label: "Struktur" },
                ]}
                value={filter.type}
                onChange={(type) => set({ type })}
              />
            </View>
            <View>
              <Text style={styles.groupTitle}>Diagram</Text>
              <Segmented
                options={[
                  { value: "any" as const, label: "Any" },
                  { value: "with" as const, label: "With diagram" },
                  { value: "without" as const, label: "Text only" },
                ]}
                value={filter.diagram}
                onChange={(diagram) => set({ diagram })}
              />
            </View>
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

function Group({ title, children, styles }: { title: string; children: React.ReactNode; styles: ReturnType<typeof createStyles> }) {
  return (
    <View>
      <Text style={styles.groupTitle}>{title}</Text>
      <View style={styles.chips}>{children}</View>
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create(
    withFontFamily({
      safeArea: { flex: 1, backgroundColor: colors.background },
      searchRow: { flexDirection: "row", gap: 10, paddingHorizontal: 20, marginTop: 4 },
      search: {
        flex: 1,
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        backgroundColor: colors.surface,
        borderRadius: 14,
        paddingHorizontal: 12,
        minHeight: 46,
      },
      searchInput: { flex: 1, fontSize: 15, color: colors.text, paddingVertical: 10 },
      filterBtn: {
        width: 46,
        height: 46,
        borderRadius: 14,
        backgroundColor: colors.surface,
        alignItems: "center",
        justifyContent: "center",
      },
      filterBadge: {
        position: "absolute",
        top: 5,
        right: 5,
        minWidth: 17,
        height: 17,
        borderRadius: 9,
        backgroundColor: colors.heroRing,
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: 4,
      },
      filterBadgeText: { color: colors.surface, fontSize: 10.5, fontWeight: "800" },
      quick: { gap: 8, paddingHorizontal: 20, paddingVertical: 12, alignItems: "center", minHeight: 60 },
      countRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 20, paddingBottom: 6, gap: 8 },
      count: { fontSize: 13, color: colors.subtleText, flexShrink: 1 },
      link: { fontSize: 14, color: colors.mintDeep, fontWeight: "800" },
      list: { padding: 20, paddingTop: 6, gap: 10, paddingBottom: 120 },
      row: { flexDirection: "row", gap: 12, backgroundColor: colors.surface, borderRadius: 18, padding: 14, alignItems: "center" },
      rowMeta: { flexDirection: "row", alignItems: "center", gap: 7 },
      src: { fontSize: 12, color: colors.subtleText, fontWeight: "800" },
      stem: { fontSize: 15, lineHeight: 21, color: colors.text },
      tags: { fontSize: 12, color: colors.subtleText },
      add: { width: 44, height: 44, borderRadius: 14, alignItems: "center", justifyContent: "center" },
      empty: { alignItems: "center", paddingVertical: 40 },
      emptyTitle: { fontSize: 16, color: colors.text, fontWeight: "800" },
      emptySub: { fontSize: 14, color: colors.subtleText, marginTop: 4 },
      basket: {
        position: "absolute",
        left: 20,
        right: 20,
        bottom: 30,
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        backgroundColor: colors.text,
        borderRadius: 18,
        paddingHorizontal: 16,
        minHeight: 54,
      },
      basketText: { color: colors.surface, fontSize: 15, fontWeight: "800" },
      sheetHead: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        paddingHorizontal: 20,
        paddingVertical: 14,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
      },
      sheetTitle: { fontSize: 17, color: colors.text, fontFamily: fontFamily.quicksand.bold },
      groupTitle: { fontSize: 12.5, color: colors.subtleText, fontWeight: "800", letterSpacing: 0.5, textTransform: "uppercase", marginBottom: 8 },
      chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    })
  );

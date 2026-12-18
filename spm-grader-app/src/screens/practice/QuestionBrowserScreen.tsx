import React, { useEffect, useMemo, useState } from "react";
import { FlatList, Modal, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View, useWindowDimensions } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Feather } from "@expo/vector-icons";
import { RouteProp, useNavigation, useRoute } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useTheme, ThemeColors } from "../../context/ThemeContext";
import { RootStackParamList } from "../../navigation/types";
import { withFontFamily, fontFamily } from "../../theme/typography";
import { usePractice } from "../../practice/PracticeContext";
import {
  chapterLabel,
  CHAPTERS,
  conceptsOf,
  getTag,
  PAPER_CODES,
  paperTag,
  Question,
  REGIONS,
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
import { Chip, Header, Segmented } from "../../practice/ui";
import QuestionPanel from "../../practice/QuestionPanel";

type Nav = NativeStackNavigationProp<RootStackParamList>;

const QUICK_STATUS: StatusFilter[] = ["all", "new", "wrong", "due", "bookmarked", "done"];
const PAGE_SIZE = 10;
/** At or above this width the list and the question sit side by side. */
const SPLIT_AT = 860;

function toggle<T>(xs: T[], x: T): T[] {
  return xs.includes(x) ? xs.filter((y) => y !== x) : [...xs, x];
}

/** "Fizik · T4 · Daya dan Gerakan I · All years" */
function summary(f: QuestionFilter): string {
  const parts = ["Fizik"];
  if (f.form) parts.push(`Tingkatan ${f.form}`);
  if (f.chapters.length === 1) parts.push(tagName(f.chapters[0]));
  else if (f.chapters.length) parts.push(`${f.chapters.length} chapters`);
  if (f.concepts.length) parts.push(`${f.concepts.length} ${f.concepts.length === 1 ? "concept" : "concepts"}`);
  parts.push(f.years.length ? f.years.join(", ") : "All years");
  if (f.regions.length) parts.push(f.regions.map(sourceName).join(", "));
  if (f.papers.length) parts.push(f.papers.join(", "));
  if (f.type !== "all") parts.push(f.type === "mcq" ? "Objektif" : "Struktur");
  if (f.diagram !== "any") parts.push(f.diagram === "with" ? "With diagram" : "Text only");
  if (f.text.trim()) parts.push(`“${f.text.trim()}”`);
  return parts.join(" · ");
}

export default function QuestionBrowserScreen() {
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const navigation = useNavigation<Nav>();
  const route = useRoute<RouteProp<RootStackParamList, "QuestionBrowser">>();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const split = width >= SPLIT_AT;
  const { progress, paper, togglePaper, addToPaper, recordAttempt } = usePractice();
  const [filter, setFilter] = useState<QuestionFilter>({ ...EMPTY_FILTER, ...(route.params?.filter ?? {}) });
  const [sheet, setSheet] = useState(false);
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [chosen, setChosen] = useState<Record<string, string>>({});
  const [fullScreen, setFullScreen] = useState(false);
  const [openedAt, setOpenedAt] = useState(Date.now());

  const results = useMemo(() => applyFilter(filter, progress), [filter, progress]);
  const inPaper = useMemo(() => new Set(paper.ids), [paper.ids]);
  const set = (patch: Partial<QuestionFilter>) => {
    setFilter((f) => ({ ...f, ...patch }));
    setPage(0);
  };
  const n = activeCount(filter) + (filter.text.trim() ? 1 : 0);
  const mcqIds = results.filter((q) => q.type === "mcq").map((q) => q.id);
  const notInPaper = results.filter((q) => !inPaper.has(q.id)).map((q) => q.id);
  const pages = Math.max(1, Math.ceil(results.length / PAGE_SIZE));
  const pageItems = results.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE);

  // Split view: keep a question open, defaulting to the first result.
  useEffect(() => {
    if (!split) return;
    if (!selected || !results.some((q) => q.id === selected)) setSelected(results[0]?.id ?? null);
  }, [split, results, selected]);
  useEffect(() => {
    if (page > pages - 1) setPage(pages - 1);
  }, [page, pages]);

  const current = split && selected ? results.find((q) => q.id === selected) : undefined;
  const currentIndex = current ? results.indexOf(current) : -1;

  const open = (q: Question, index: number) => {
    if (split) {
      setSelected(q.id);
      setOpenedAt(Date.now());
    } else {
      navigation.navigate("Question", { ids: results.map((x) => x.id), index, mode: "browse", title: route.params?.title });
    }
  };

  const pick = (k: string) => {
    if (!current || chosen[current.id] || !current.answer) return;
    setChosen((c) => ({ ...c, [current.id]: k }));
    recordAttempt(current.id, k, Date.now() - openedAt);
  };

  const step = (d: number) => {
    const next = results[currentIndex + d];
    if (!next) return;
    setSelected(next.id);
    setOpenedAt(Date.now());
    setPage(Math.floor((currentIndex + d) / PAGE_SIZE));
  };

  const renderItem = ({ item, index }: { item: Question; index: number }) => {
    const p = progress[item.id];
    const accent = p?.done
      ? colors.skyRing
      : p?.attempts
        ? p.lastCorrect
          ? colors.mintRing
          : colors.dangerRing
        : colors.border;
    const added = inPaper.has(item.id);
    const active = split && item.id === selected;
    const form = getTag(item.topic)?.form;
    return (
      <View style={[styles.card, active && { borderColor: colors.heroRing, backgroundColor: colors.mintBg }]}>
        <View style={[styles.accent, { backgroundColor: accent }]} />
        <TouchableOpacity
          style={styles.cardBody}
          onPress={() => open(item, page * PAGE_SIZE + index)}
          accessibilityRole="button"
          accessibilityLabel={`Question ${item.source.number}, ${paperTag(item)}, ${tagName(item.topic)}`}
        >
          <View style={styles.cardTop}>
            <Text style={styles.qno}>S{item.source.number}</Text>
            <View style={{ flexDirection: "row", gap: 6, alignItems: "center" }}>
              {item.figures.length > 0 && <Feather name="image" size={13} color={colors.subtleText} />}
              {p?.bookmarked && <Feather name="flag" size={13} color={colors.lavRing} />}
              {p?.done && <Feather name="check-circle" size={13} color={colors.skyRing} />}
            </View>
            <View style={{ flex: 1 }} />
            <Text style={styles.code}>{paperTag(item)}</Text>
          </View>
          <View style={styles.pills}>
            <View style={[styles.pill, { borderColor: colors.mintRing }]}>
              <Text style={[styles.pillText, { color: colors.mintDeep }]} numberOfLines={1}>
                {chapterLabel(item.topic)}
              </Text>
            </View>
            {item.tags.map((t) => (
              <View key={t} style={[styles.pill, { borderColor: colors.lavRing }]}>
                <Text style={[styles.pillText, { color: colors.lavDeep }]} numberOfLines={1}>
                  {tagName(t)}
                </Text>
              </View>
            ))}
          </View>
          <Text style={styles.cardMeta}>
            {item.type === "mcq" ? "Objektif" : "Struktur"}
            {form ? ` · T${form}` : ""}
            {p?.attempts ? ` · ${p.correct}/${p.attempts} right` : ""}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => togglePaper(item.id)}
          style={[styles.add, { backgroundColor: added ? colors.heroRing : active ? colors.surface : colors.mintBg }]}
          accessibilityRole="button"
          accessibilityLabel={added ? "Remove from paper" : "Add to paper"}
        >
          <Feather name={added ? "check" : "plus"} size={17} color={added ? colors.surface : colors.mintDeep} />
        </TouchableOpacity>
      </View>
    );
  };

  const concepts = (filter.chapters.length ? filter.chapters : CHAPTERS.map((c) => c.id)).flatMap((c) => conceptsOf(c));

  const list = (
    <View style={split ? styles.listPaneSplit : styles.listPane}>
      <TouchableOpacity style={styles.filterBar} onPress={() => setSheet(true)} accessibilityRole="button" accessibilityLabel="Filters">
        <Feather name="sliders" size={17} color={colors.text} />
        <Text style={styles.filterText} numberOfLines={1}>
          {summary(filter)}
        </Text>
        {n > 0 && (
          <View style={styles.filterBadge}>
            <Text style={styles.filterBadgeText}>{n}</Text>
          </View>
        )}
        <Feather name="chevron-down" size={17} color={colors.subtleText} />
      </TouchableOpacity>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.quick} style={{ flexGrow: 0, flexShrink: 0 }}>
        {QUICK_STATUS.map((s) => (
          <Chip key={s} small label={STATUS_LABEL[s]} active={filter.status === s} onPress={() => set({ status: s })} />
        ))}
      </ScrollView>

      <View style={styles.countRow}>
        <Text style={styles.count}>{results.length} questions</Text>
        <View style={{ flexDirection: "row", gap: 14 }}>
          <TouchableOpacity
            disabled={!mcqIds.length}
            onPress={() => navigation.navigate("Question", { ids: mcqIds, index: 0, mode: "drill", title: route.params?.title ?? "Practice" })}
            hitSlop={8}
          >
            <Text style={[styles.link, !mcqIds.length && { opacity: 0.4 }]}>Practise all</Text>
          </TouchableOpacity>
          <TouchableOpacity disabled={!notInPaper.length} onPress={() => addToPaper(notInPaper)} hitSlop={8}>
            <Text style={[styles.link, !notInPaper.length && { opacity: 0.4 }]}>
              {notInPaper.length ? `Add ${notInPaper.length} to paper` : "All in paper"}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <FlatList
        data={pageItems}
        keyExtractor={(q) => q.id}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        style={{ flex: 1 }}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>Nothing matches</Text>
            <Text style={styles.emptySub}>Loosen a filter or clear the search.</Text>
            <TouchableOpacity onPress={() => set({ ...EMPTY_FILTER })} style={{ marginTop: 10 }}>
              <Text style={styles.link}>Clear filters</Text>
            </TouchableOpacity>
          </View>
        }
      />

      <View style={[styles.pager, { paddingBottom: (split ? 0 : insets.bottom) + 10 }]}>
        <TouchableOpacity
          onPress={() => setPage((x) => Math.max(0, x - 1))}
          disabled={page === 0}
          style={[styles.pageBtn, page === 0 && { opacity: 0.35 }]}
          accessibilityLabel="Previous page"
        >
          <Feather name="chevron-left" size={18} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.pageText}>
          Page {page + 1} of {pages}
        </Text>
        <TouchableOpacity
          onPress={() => setPage((x) => Math.min(pages - 1, x + 1))}
          disabled={page >= pages - 1}
          style={[styles.pageBtn, page >= pages - 1 && { opacity: 0.35 }]}
          accessibilityLabel="Next page"
        >
          <Feather name="chevron-right" size={18} color={colors.text} />
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <StatusBar style={isDark ? "light" : "dark"} />
      <Header
        title={route.params?.title ?? "Questions"}
        right={
          <TouchableOpacity style={styles.paperBtn} onPress={() => navigation.navigate("PaperBuilder")} accessibilityRole="button">
            <Feather name="file-text" size={15} color={colors.surface} />
            <Text style={styles.paperBtnText}>Paper · {paper.ids.length}</Text>
          </TouchableOpacity>
        }
      />

      {split ? (
        <View style={styles.splitRow}>
          {!fullScreen && list}
          <View style={styles.detailPane}>
            {current ? (
              <>
                <QuestionPanel
                  q={current}
                  choice={chosen[current.id]}
                  onPick={pick}
                  position={`${currentIndex + 1} / ${results.length}`}
                  wide
                  fullScreen={fullScreen}
                  onToggleFullScreen={() => setFullScreen((x) => !x)}
                  bottomInset={70}
                />
                <View style={styles.detailNav}>
                  <TouchableOpacity
                    onPress={() => step(-1)}
                    disabled={currentIndex <= 0}
                    style={[styles.navBtn, currentIndex <= 0 && { opacity: 0.35 }]}
                    accessibilityLabel="Previous question"
                  >
                    <Feather name="chevron-left" size={20} color={colors.text} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => togglePaper(current.id)}
                    style={[styles.navAdd, { backgroundColor: inPaper.has(current.id) ? colors.mintBg : colors.surface }]}
                  >
                    <Feather name={inPaper.has(current.id) ? "check" : "plus"} size={16} color={colors.mintDeep} />
                    <Text style={styles.navAddText}>{inPaper.has(current.id) ? "In paper" : "Add to paper"}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => step(1)}
                    disabled={currentIndex >= results.length - 1}
                    style={[styles.navBtn, { backgroundColor: colors.heroRing }, currentIndex >= results.length - 1 && { opacity: 0.35 }]}
                    accessibilityLabel="Next question"
                  >
                    <Feather name="chevron-right" size={20} color={colors.surface} />
                  </TouchableOpacity>
                </View>
              </>
            ) : (
              <View style={styles.empty}>
                <Text style={styles.emptyTitle}>Pick a question</Text>
              </View>
            )}
          </View>
        </View>
      ) : (
        list
      )}

      <Modal visible={sheet} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setSheet(false)}>
        <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]} edges={["top", "bottom"]}>
          <View style={styles.sheetHead}>
            <TouchableOpacity onPress={() => set({ ...EMPTY_FILTER })} hitSlop={8}>
              <Text style={styles.link}>Reset</Text>
            </TouchableOpacity>
            <Text style={styles.sheetTitle}>Filters</Text>
            <TouchableOpacity onPress={() => setSheet(false)} hitSlop={8}>
              <Text style={styles.link}>Show {results.length}</Text>
            </TouchableOpacity>
          </View>
          <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40, gap: 22 }} keyboardShouldPersistTaps="handled">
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
      splitRow: { flex: 1, flexDirection: "row" },
      listPane: { flex: 1 },
      listPaneSplit: { width: 420, flexShrink: 0, borderRightWidth: 1, borderRightColor: colors.border },
      detailPane: { flex: 1, paddingTop: 4 },
      filterBar: {
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
        marginHorizontal: 16,
        marginTop: 4,
        backgroundColor: colors.surface,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: colors.border,
        paddingHorizontal: 14,
        minHeight: 48,
      },
      filterText: { flex: 1, fontSize: 14, color: colors.text, fontWeight: "800" },
      filterBadge: {
        minWidth: 20,
        height: 20,
        borderRadius: 10,
        backgroundColor: colors.heroRing,
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: 5,
      },
      filterBadgeText: { color: colors.surface, fontSize: 11, fontWeight: "800" },
      search: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        backgroundColor: colors.surface,
        borderRadius: 14,
        paddingHorizontal: 12,
        minHeight: 46,
      },
      searchInput: { flex: 1, fontSize: 15, color: colors.text, paddingVertical: 10 },
      quick: { gap: 8, paddingHorizontal: 16, paddingVertical: 10, alignItems: "center", minHeight: 56 },
      countRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 16, paddingBottom: 4, gap: 8 },
      count: { fontSize: 13, color: colors.subtleText, flexShrink: 1 },
      link: { fontSize: 14, color: colors.mintDeep, fontWeight: "800" },
      list: { padding: 16, paddingTop: 6, gap: 10 },
      card: {
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
        backgroundColor: colors.surface,
        borderRadius: 16,
        borderWidth: 1.5,
        borderColor: colors.surface,
        paddingRight: 10,
        overflow: "hidden",
      },
      accent: { width: 5, alignSelf: "stretch" },
      cardBody: { flex: 1, paddingVertical: 12, paddingLeft: 6, gap: 8 },
      cardTop: { flexDirection: "row", alignItems: "center", gap: 8 },
      qno: { fontSize: 16, color: colors.text, fontFamily: fontFamily.quicksand.bold },
      code: { fontSize: 12, color: colors.subtleText, fontWeight: "800" },
      pills: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
      pill: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 9, paddingVertical: 3, maxWidth: "100%" },
      pillText: { fontSize: 12, fontWeight: "800" },
      cardMeta: { fontSize: 12, color: colors.subtleText },
      add: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center" },
      pager: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingHorizontal: 16,
        paddingTop: 10,
        borderTopWidth: 1,
        borderTopColor: colors.border,
      },
      pageBtn: {
        width: 44,
        height: 44,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.surface,
        alignItems: "center",
        justifyContent: "center",
      },
      pageText: { fontSize: 14, color: colors.text, fontWeight: "700" },
      empty: { alignItems: "center", paddingVertical: 40 },
      emptyTitle: { fontSize: 16, color: colors.text, fontWeight: "800" },
      emptySub: { fontSize: 14, color: colors.subtleText, marginTop: 4 },
      paperBtn: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        backgroundColor: colors.text,
        borderRadius: 12,
        paddingHorizontal: 12,
        minHeight: 36,
      },
      paperBtnText: { color: colors.surface, fontSize: 13.5, fontWeight: "800" },
      detailNav: {
        position: "absolute",
        left: 16,
        right: 16,
        bottom: 12,
        flexDirection: "row",
        gap: 10,
      },
      navBtn: { width: 48, height: 48, borderRadius: 14, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.border },
      navAdd: { flex: 1, height: 48, borderRadius: 14, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, borderWidth: 1, borderColor: colors.border },
      navAddText: { fontSize: 14.5, color: colors.mintDeep, fontWeight: "800" },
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

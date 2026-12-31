import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { useEffect, useMemo, useState } from "react";
import {
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Feather } from "@expo/vector-icons";
import { RouteProp, useNavigation, useRoute } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { NoQuestionsScene } from "../../components/Scenes";
import { useTheme, ThemeColors } from "../../context/ThemeContext";
import { RootStackParamList } from "../../navigation/types";
import { withFontFamily, fontFamily } from "../../theme/typography";
import { usePractice } from "../../practice/PracticeContext";
import {
  chapterLabel,
  CHAPTERS,
  conceptsOf,
  getTag,
  questionMeta,
  PAPER_CODES,
  paperTag,
  QuestionMeta,
  REGIONS,
  sourceName,
  tagName,
  YEARS,
} from "../../practice/bank";
import {
  applyFilter,
  EMPTY_FILTER,
  QuestionFilter,
  SORT_LABEL,
  SortKey,
  STATUS_LABEL,
  StatusFilter,
} from "../../practice/filters";
import { canScore } from "../../practice/skill";
import { Header, Segmented } from "../../practice/ui";
import FilterPanel from "../../practice/FilterPanel";
import QuestionPanel, { PAGE_WIDTH } from "../../practice/QuestionPanel";
import { searchText, useBank } from "../../practice/remote";

type Nav = NativeStackNavigationProp<RootStackParamList>;

const PAGE_SIZE = 10;
/** At or above this width the list and the question sit side by side. */
const SPLIT_AT = 860;
/** Remembers whether the list beside the question is hidden. */
const LIST_KEY = "practice.listOpen";

export default function QuestionBrowserScreen() {
  const { version: bankVersion } = useBank(); // re-render when a new copy of the bank arrives
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const navigation = useNavigation<Nav>();
  const route = useRoute<RouteProp<RootStackParamList, "QuestionBrowser">>();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const split = width >= SPLIT_AT;
  const { progress, paper, togglePaper, addToPaper, recordAttempt, recordMarks, lang } =
    usePractice();
  const [filtersOpen, setFiltersOpen] = useState(true);
  const [filter, setFilter] = useState<QuestionFilter>({
    ...EMPTY_FILTER,
    ...(route.params?.filter ?? {}),
  });
  // The dropdowns edit a draft; Get Questions applies it.
  const [draft, setDraft] = useState<QuestionFilter>(filter);
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [chosen, setChosen] = useState<Record<string, string>>({});
  const [marked, setMarked] = useState<Record<string, { got: number; outOf: number }>>({});
  const [fullScreen, setFullScreen] = useState(false);
  const [listOpen, setListOpen] = useState(true);
  useEffect(() => {
    AsyncStorage.getItem(LIST_KEY)
      .then((v) => v === "0" && setListOpen(false))
      .catch(() => {});
  }, []);
  const toggleList = () => {
    AsyncStorage.setItem(LIST_KEY, listOpen ? "0" : "1").catch(() => {});
    setListOpen(!listOpen);
  };
  const [openedAt, setOpenedAt] = useState(Date.now());

  // Question text isn't on the phone, so text search runs on Supabase.
  const [textIds, setTextIds] = useState<Set<string>>();
  useEffect(() => {
    let alive = true;
    setTextIds(undefined);
    if (filter.text.trim())
      searchText(filter.text)
        .then((ids) => alive && setTextIds(ids))
        .catch(() => {}); // offline: falls back to id/tag matches
    return () => {
      alive = false;
    };
  }, [filter.text, bankVersion]); // the search covers the loaded subject only
  const results = useMemo(
    () => applyFilter(filter, progress, Date.now(), textIds),
    [filter, progress, bankVersion, textIds],
  );
  const inPaper = useMemo(() => new Set(paper.ids), [paper.ids]);
  const edit = (patch: Partial<QuestionFilter>) =>
    setDraft((f) => ({ ...f, ...patch }));
  const apply = (f: QuestionFilter = draft) => {
    setFilter(f);
    setDraft(f);
    setPage(0);
  };
  const dirty = JSON.stringify(draft) !== JSON.stringify(filter);
  const drillIds = results.filter(canScore).map((q) => q.id);
  const notInPaper = results.filter((q) => !inPaper.has(q.id)).map((q) => q.id);
  const pages = Math.max(1, Math.ceil(results.length / PAGE_SIZE));
  const pageItems = results.slice(
    page * PAGE_SIZE,
    page * PAGE_SIZE + PAGE_SIZE,
  );

  // Split view: keep a question open, defaulting to the first result.
  useEffect(() => {
    if (!split) return;
    if (!selected || !results.some((q) => q.id === selected)) {
      setSelected(results[0]?.id ?? null);
      // Start the answer timer when the question is shown, not on mount.
      setOpenedAt(Date.now());
    }
  }, [split, results, selected]);
  useEffect(() => {
    if (page > pages - 1) setPage(pages - 1);
  }, [page, pages]);

  const current =
    split && selected ? results.find((q) => q.id === selected) : undefined;
  const currentIndex = current ? results.indexOf(current) : -1;

  const open = (q: QuestionMeta, index: number) => {
    if (split) {
      setSelected(q.id);
      setOpenedAt(Date.now());
    } else {
      navigation.navigate("Question", {
        ids: results.map((x) => x.id),
        index,
        mode: "browse",
        title: route.params?.title,
      });
    }
  };

  const pick = (k: string) => {
    if (!current || chosen[current.id] || !current.answer) return;
    setChosen((c) => ({ ...c, [current.id]: k }));
    recordAttempt(current.id, k, Date.now() - openedAt);
  };

  const mark = (got: number, outOf: number) => {
    if (!current || marked[current.id]) return;
    setMarked((m) => ({ ...m, [current.id]: { got, outOf } }));
    recordMarks(current.id, got, outOf, Date.now() - openedAt);
  };

  const step = (d: number) => {
    const next = results[currentIndex + d];
    if (!next) return;
    setSelected(next.id);
    setOpenedAt(Date.now());
    setPage(Math.floor((currentIndex + d) / PAGE_SIZE));
  };

  const renderItem = ({ item, index }: { item: QuestionMeta; index: number }) => {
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
    return (
      <View
        style={[
          styles.card,
          active && {
            borderColor: colors.heroRing,
            backgroundColor: colors.mintBg,
          },
        ]}
      >
        <View style={[styles.accent, { backgroundColor: accent }]} />
        <TouchableOpacity
          style={styles.cardBody}
          onPress={() => open(item, page * PAGE_SIZE + index)}
          accessibilityRole="button"
          accessibilityLabel={`${cardMeta(item, lang)}, ${tagName(item.topic, lang)}`}
        >
          <Text style={styles.cardTitle} numberOfLines={1}>
            {chapterLabel(item.topic, lang)}
          </Text>
          <View style={styles.cardTop}>
            <Text style={styles.cardMeta} numberOfLines={1}>
              {cardMeta(item, lang)}
              {p?.attempts
                ? ` · ${p.correct}/${p.attempts} ${lang === "ms" ? "betul" : "correct"}`
                : ""}
            </Text>
            {item.has_figure && (
              <Feather name="image" size={13} color={colors.subtleText} />
            )}
            {p?.bookmarked && (
              <Feather name="flag" size={13} color={colors.lavRing} />
            )}
            {p?.done && (
              <Feather name="check-circle" size={13} color={colors.skyRing} />
            )}
          </View>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => togglePaper(item.id)}
          style={[
            styles.add,
            {
              backgroundColor: added
                ? colors.heroRing
                : active
                  ? colors.surface
                  : colors.mintBg,
            },
          ]}
          accessibilityRole="button"
          accessibilityLabel={added ? "Remove from paper" : "Add to paper"}
        >
          <Feather
            name={added ? "check" : "plus"}
            size={17}
            color={added ? colors.surface : colors.mintDeep}
          />
        </TouchableOpacity>
      </View>
    );
  };

  const filters = (
    <FilterPanel
      draft={draft}
      applied={filter}
      lang={lang}
      open={filtersOpen}
      onToggle={() => setFiltersOpen((x) => !x)}
      edit={edit}
      onApply={() => apply()}
      dirty={dirty}
      wide={split}
    />
  );

  const list = (
    <View style={split ? styles.listPaneSplit : styles.listPane}>
      {!split && filters}
      <View style={styles.countRow}>
        <Text style={styles.count}>
          {results.length} {lang === "ms" ? "soalan" : "questions"}
        </Text>
        <View style={{ flexDirection: "row", gap: 14 }}>
          <TouchableOpacity
            disabled={!drillIds.length}
            onPress={() =>
              navigation.navigate("Question", {
                ids: drillIds,
                index: 0,
                mode: "drill",
                title: route.params?.title ?? "Practice",
              })
            }
            hitSlop={8}
          >
            <Text style={[styles.link, !drillIds.length && { opacity: 0.4 }]}>
              {lang === "ms" ? "Latih semua" : "Practise all"}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            disabled={!notInPaper.length}
            onPress={() => addToPaper(notInPaper)}
            hitSlop={8}
          >
            <Text style={[styles.link, !notInPaper.length && { opacity: 0.4 }]}>
              {notInPaper.length
                ? lang === "ms"
                  ? `Tambah ${notInPaper.length} ke kertas`
                  : `Add ${notInPaper.length} to paper`
                : lang === "ms"
                  ? "Semua dalam kertas"
                  : "All in paper"}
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
            <NoQuestionsScene />
            <Text style={styles.emptyTitle}>
              {lang === "ms" ? "Tiada padanan" : "Nothing matches"}
            </Text>
            <Text style={styles.emptySub}>
              {lang === "ms" ? "Longgarkan penapis." : "Loosen a filter."}
            </Text>
            <TouchableOpacity
              onPress={() => apply({ ...EMPTY_FILTER })}
              style={{ marginTop: 10 }}
            >
              <Text style={styles.link}>
                {lang === "ms" ? "Kosongkan penapis" : "Clear filters"}
              </Text>
            </TouchableOpacity>
          </View>
        }
      />

      <View
        style={[
          styles.pager,
          { paddingBottom: (split ? 0 : insets.bottom) + 10 },
        ]}
      >
        <TouchableOpacity
          onPress={() => setPage((x) => Math.max(0, x - 1))}
          disabled={page === 0}
          style={[styles.pageBtn, page === 0 && { opacity: 0.35 }]}
          accessibilityLabel="Previous page"
        >
          <Feather name="chevron-left" size={18} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.pageText}>
          {lang === "ms"
            ? `Halaman ${page + 1} / ${pages}`
            : `Page ${page + 1} of ${pages}`}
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
        title={route.params?.title ?? (lang === "ms" ? "Soalan" : "Questions")}
        right={
          <TouchableOpacity
            style={styles.paperBtn}
            onPress={() => navigation.navigate("PaperBuilder")}
            accessibilityRole="button"
          >
            <Feather name="file-text" size={15} color={colors.surface} />
            <Text style={styles.paperBtnText}>
              {lang === "ms" ? "Kertas" : "Paper"} · {paper.ids.length}
            </Text>
          </TouchableOpacity>
        }
      />

      {split && !fullScreen && filters}
      {split ? (
        <View style={styles.splitRow}>
          {!fullScreen && (listOpen || !current) && list}
          <View style={styles.detailPane}>
            {current ? (
              <>
                <QuestionPanel
                  q={current}
                  choice={chosen[current.id]}
                  onPick={pick}
                  marked={marked[current.id]}
                  onMark={mark}
                  position={`${currentIndex + 1} / ${results.length}`}
                  wide
                  fullScreen={fullScreen}
                  onToggleFullScreen={() => setFullScreen((x) => !x)}
                  listOpen={listOpen}
                  onToggleList={toggleList}
                />
                <View style={styles.detailNav}>
                  <TouchableOpacity
                    onPress={() => step(-1)}
                    disabled={currentIndex <= 0}
                    style={[
                      styles.navBtn,
                      currentIndex <= 0 && { opacity: 0.35 },
                    ]}
                    accessibilityLabel="Previous question"
                  >
                    <Feather
                      name="chevron-left"
                      size={20}
                      color={colors.text}
                    />
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => togglePaper(current.id)}
                    style={[
                      styles.navAdd,
                      {
                        backgroundColor: inPaper.has(current.id)
                          ? colors.mintBg
                          : colors.surface,
                      },
                    ]}
                  >
                    <Feather
                      name={inPaper.has(current.id) ? "check" : "plus"}
                      size={16}
                      color={colors.mintDeep}
                    />
                    <Text style={styles.navAddText}>
                      {inPaper.has(current.id)
                        ? lang === "ms"
                          ? "Dalam kertas"
                          : "In paper"
                        : lang === "ms"
                          ? "Tambah ke kertas"
                          : "Add to paper"}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => step(1)}
                    disabled={currentIndex >= results.length - 1}
                    style={[
                      styles.navBtn,
                      { backgroundColor: colors.heroRing },
                      currentIndex >= results.length - 1 && { opacity: 0.35 },
                    ]}
                    accessibilityLabel="Next question"
                  >
                    <Feather
                      name="chevron-right"
                      size={20}
                      color={colors.surface}
                    />
                  </TouchableOpacity>
                </View>
              </>
            ) : (
              <View style={styles.empty}>
                <Text style={styles.emptyTitle}>
                  {lang === "ms" ? "Pilih soalan" : "Pick a question"}
                </Text>
              </View>
            )}
          </View>
        </View>
      ) : (
        list
      )}
    </SafeAreaView>
  );
}

type L = "ms" | "en";
const cardMeta = (q: QuestionMeta, lang: L) => questionMeta(q, lang);

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create(
    withFontFamily({
      safeArea: { flex: 1, backgroundColor: colors.background },
      splitRow: { flex: 1, flexDirection: "row" },
      listPane: { flex: 1 },
      listPaneSplit: {
        width: 420,
        flexShrink: 0,
        borderRightWidth: 1,
        borderRightColor: colors.border,
      },
      detailPane: { flex: 1, minWidth: 0, paddingTop: 4 },
      cardTitle: { fontSize: 15, color: colors.text, fontFamily: fontFamily.quicksand.bold },
      countRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        paddingHorizontal: 16,
        paddingBottom: 4,
        gap: 8,
      },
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
      qno: {
        fontSize: 16,
        color: colors.text,
        fontFamily: fontFamily.quicksand.bold,
      },
      code: { fontSize: 12, color: colors.subtleText, fontWeight: "800" },
      pills: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
      pill: {
        borderWidth: 1,
        borderRadius: 999,
        paddingHorizontal: 9,
        paddingVertical: 3,
        maxWidth: "100%",
      },
      pillText: { fontSize: 12, fontWeight: "800" },
      cardMeta: { flexShrink: 1, fontSize: 13, color: colors.subtleText },
      add: {
        width: 40,
        height: 40,
        borderRadius: 12,
        alignItems: "center",
        justifyContent: "center",
      },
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
      paperBtnText: {
        color: colors.surface,
        fontSize: 13.5,
        fontWeight: "800",
      },
      detailNav: {
        width: "100%",
        maxWidth: PAGE_WIDTH + 32,
        alignSelf: "center",
        paddingHorizontal: 16,
        paddingVertical: 10,
        flexDirection: "row",
        gap: 10,
      },
      navBtn: {
        width: 48,
        height: 48,
        borderRadius: 14,
        backgroundColor: colors.surface,
        alignItems: "center",
        justifyContent: "center",
        borderWidth: 1,
        borderColor: colors.border,
      },
      navAdd: {
        flex: 1,
        height: 48,
        borderRadius: 14,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        borderWidth: 1,
        borderColor: colors.border,
      },
      navAddText: { fontSize: 14.5, color: colors.mintDeep, fontWeight: "800" },
    }),
  );

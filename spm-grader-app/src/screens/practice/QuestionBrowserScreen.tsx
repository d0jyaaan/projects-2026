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
  applyFilter,
  EMPTY_FILTER,
  QuestionFilter,
  SORT_LABEL,
  SortKey,
  STATUS_LABEL,
  StatusFilter,
} from "../../practice/filters";
import { Header, Segmented } from "../../practice/ui";
import { Dropdown, DropdownOption } from "../../practice/Dropdown";
import QuestionPanel from "../../practice/QuestionPanel";

type Nav = NativeStackNavigationProp<RootStackParamList>;

const PAGE_SIZE = 10;
/** At or above this width the list and the question sit side by side. */
const SPLIT_AT = 860;

export default function QuestionBrowserScreen() {
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const navigation = useNavigation<Nav>();
  const route = useRoute<RouteProp<RootStackParamList, "QuestionBrowser">>();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const split = width >= SPLIT_AT;
  const { progress, paper, togglePaper, addToPaper, recordAttempt } =
    usePractice();
  const [filter, setFilter] = useState<QuestionFilter>({
    ...EMPTY_FILTER,
    ...(route.params?.filter ?? {}),
  });
  // The dropdowns edit a draft; Get Questions applies it.
  const [draft, setDraft] = useState<QuestionFilter>(filter);
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [chosen, setChosen] = useState<Record<string, string>>({});
  const [fullScreen, setFullScreen] = useState(false);
  const [openedAt, setOpenedAt] = useState(Date.now());

  const results = useMemo(
    () => applyFilter(filter, progress),
    [filter, progress],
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
  const mcqIds = results.filter((q) => q.type === "mcq").map((q) => q.id);
  const notInPaper = results.filter((q) => !inPaper.has(q.id)).map((q) => q.id);
  const pages = Math.max(1, Math.ceil(results.length / PAGE_SIZE));
  const pageItems = results.slice(
    page * PAGE_SIZE,
    page * PAGE_SIZE + PAGE_SIZE,
  );

  // Split view: keep a question open, defaulting to the first result.
  useEffect(() => {
    if (!split) return;
    if (!selected || !results.some((q) => q.id === selected))
      setSelected(results[0]?.id ?? null);
  }, [split, results, selected]);
  useEffect(() => {
    if (page > pages - 1) setPage(pages - 1);
  }, [page, pages]);

  const current =
    split && selected ? results.find((q) => q.id === selected) : undefined;
  const currentIndex = current ? results.indexOf(current) : -1;

  const open = (q: Question, index: number) => {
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
          accessibilityLabel={`Question ${item.source.number}, ${paperTag(item)}, ${tagName(item.topic)}`}
        >
          <View style={styles.cardTop}>
            <Text style={styles.qno}>S{item.source.number}</Text>
            <View
              style={{ flexDirection: "row", gap: 6, alignItems: "center" }}
            >
              {item.figures.length > 0 && (
                <Feather name="image" size={13} color={colors.subtleText} />
              )}
              {p?.bookmarked && (
                <Feather name="flag" size={13} color={colors.lavRing} />
              )}
              {p?.done && (
                <Feather name="check-circle" size={13} color={colors.skyRing} />
              )}
            </View>
            <View style={{ flex: 1 }} />
            <Text style={styles.code}>{paperTag(item)}</Text>
          </View>
          <View style={styles.pills}>
            <View style={[styles.pill, { borderColor: colors.mintRing }]}>
              <Text
                style={[styles.pillText, { color: colors.mintDeep }]}
                numberOfLines={1}
              >
                {chapterLabel(item.topic)}
              </Text>
            </View>
            {item.tags.map((t) => (
              <View
                key={t}
                style={[styles.pill, { borderColor: colors.lavRing }]}
              >
                <Text
                  style={[styles.pillText, { color: colors.lavDeep }]}
                  numberOfLines={1}
                >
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
      edit={edit}
      onApply={() => apply()}
      dirty={dirty}
      styles={styles}
      wide={split}
    />
  );

  const list = (
    <View style={split ? styles.listPaneSplit : styles.listPane}>
      {!split && filters}
      <View style={styles.countRow}>
        <Text style={styles.count}>{results.length} questions</Text>
        <View style={{ flexDirection: "row", gap: 14 }}>
          <TouchableOpacity
            disabled={!mcqIds.length}
            onPress={() =>
              navigation.navigate("Question", {
                ids: mcqIds,
                index: 0,
                mode: "drill",
                title: route.params?.title ?? "Practice",
              })
            }
            hitSlop={8}
          >
            <Text style={[styles.link, !mcqIds.length && { opacity: 0.4 }]}>
              Practise all
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            disabled={!notInPaper.length}
            onPress={() => addToPaper(notInPaper)}
            hitSlop={8}
          >
            <Text style={[styles.link, !notInPaper.length && { opacity: 0.4 }]}>
              {notInPaper.length
                ? `Add ${notInPaper.length} to paper`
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
            <Text style={styles.emptyTitle}>Nothing matches</Text>
            <Text style={styles.emptySub}>
              Loosen a filter or clear the search.
            </Text>
            <TouchableOpacity
              onPress={() => apply({ ...EMPTY_FILTER })}
              style={{ marginTop: 10 }}
            >
              <Text style={styles.link}>Clear filters</Text>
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
          <TouchableOpacity
            style={styles.paperBtn}
            onPress={() => navigation.navigate("PaperBuilder")}
            accessibilityRole="button"
          >
            <Feather name="file-text" size={15} color={colors.surface} />
            <Text style={styles.paperBtnText}>Paper · {paper.ids.length}</Text>
          </TouchableOpacity>
        }
      />

      {split && !fullScreen && filters}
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
                      {inPaper.has(current.id) ? "In paper" : "Add to paper"}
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
                <Text style={styles.emptyTitle}>Pick a question</Text>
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

const FORM_OPTS: DropdownOption<0 | 4 | 5>[] = [
  { value: 0, label: "Both forms" },
  { value: 4, label: "Tingkatan 4" },
  { value: 5, label: "Tingkatan 5" },
];
const SUBJECT_OPTS: DropdownOption<string>[] = [
  { value: "fizik", label: "Fizik" },
];
const PAPER_OPTS: DropdownOption<string>[] = [
  { value: "", label: "All papers" },
  ...PAPER_CODES.map((p) => ({
    value: p,
    label:
      p === "K1"
        ? "Kertas 1 (Objektif)"
        : p === "K2"
          ? "Kertas 2 (Struktur)"
          : p,
  })),
];
const YEAR_OPTS: DropdownOption<number>[] = [
  { value: 0, label: "All years" },
  ...YEARS.map((y) => ({ value: y, label: String(y) })),
];
const SOURCE_OPTS: DropdownOption<string>[] = [
  { value: "", label: "All states" },
  ...REGIONS.map((r) => ({ value: r, label: sourceName(r) })),
];
const STATUS_OPTS: DropdownOption<StatusFilter>[] = (
  Object.keys(STATUS_LABEL) as StatusFilter[]
).map((k) => ({
  value: k,
  label: k === "all" ? "Any progress" : STATUS_LABEL[k],
}));
const SORT_OPTS: DropdownOption<SortKey>[] = (
  Object.keys(SORT_LABEL) as SortKey[]
).map((k) => ({ value: k, label: `Sort: ${SORT_LABEL[k]}` }));

/** Topic value: "" for all, "c:<chapter>" or "k:<concept>". */
function topicValue(f: QuestionFilter): string {
  if (f.concepts[0]) return `k:${f.concepts[0]}`;
  if (f.chapters[0]) return `c:${f.chapters[0]}`;
  return "";
}

function FilterPanel({
  draft,
  edit,
  onApply,
  dirty,
  styles,
  wide,
}: {
  draft: QuestionFilter;
  edit: (p: Partial<QuestionFilter>) => void;
  onApply: () => void;
  dirty: boolean;
  styles: ReturnType<typeof createStyles>;
  wide: boolean;
}) {
  const { colors } = useTheme();
  const [more, setMore] = useState(false);
  const extra =
    (draft.regions.length ? 1 : 0) +
    (draft.status !== "all" ? 1 : 0) +
    (draft.sort !== EMPTY_FILTER.sort ? 1 : 0);
  const showExtra = wide || more;
  const topicOpts = useMemo<DropdownOption<string>[]>(() => {
    const out: DropdownOption<string>[] = [{ value: "", label: "All topics" }];
    for (const c of CHAPTERS) {
      if (draft.form && c.form !== draft.form) continue;
      out.push({ value: `c:${c.id}`, label: chapterLabel(c.id) });
      for (const k of conceptsOf(c.id))
        out.push({ value: `k:${k.id}`, label: k.name, sub: true });
    }
    return out;
  }, [draft.form]);

  const setTopic = (v: string) => {
    if (!v) return edit({ chapters: [], concepts: [] });
    const [kind, id] = [v.slice(0, 1), v.slice(2)];
    if (kind === "c") edit({ chapters: [id], concepts: [] });
    else edit({ chapters: [], concepts: [id] });
  };

  const actions = (
    <View
      style={[styles.fActions, wide && { width: "40%", paddingHorizontal: 5 }]}
    >
      <TouchableOpacity
        style={[
          styles.getBtn,
          dirty && {
            backgroundColor: colors.heroRing,
            borderColor: colors.heroRing,
          },
        ]}
        onPress={onApply}
        accessibilityRole="button"
      >
        <Feather
          name="search"
          size={16}
          color={dirty ? colors.surface : colors.text}
        />
        <Text style={[styles.getBtnText, dirty && { color: colors.surface }]}>
          Get Questions
        </Text>
      </TouchableOpacity>
      {!wide && (
        <TouchableOpacity
          onPress={() => setMore((x) => !x)}
          hitSlop={8}
          accessibilityRole="button"
        >
          <Text style={styles.moreLink}>
            {more
              ? "Fewer filters"
              : extra
                ? `More filters (${extra})`
                : "More filters"}
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
  const row = wide ? styles.fRowWide : styles.fRow;
  const cell = wide ? styles.fCellWide : styles.fCell;
  return (
    <View style={styles.fPanel}>
      <View style={row}>
        <View style={cell}>
          <Dropdown
            label="Level"
            placeholder="Level"
            value={draft.form}
            options={FORM_OPTS}
            onChange={(form) => edit({ form, chapters: [], concepts: [] })}
          />
        </View>
        {wide && (
          <View style={cell}>
            <Dropdown
              label="Subject"
              value="fizik"
              options={SUBJECT_OPTS}
              onChange={() => {}}
            />
          </View>
        )}
        <View style={cell}>
          <Dropdown
            label="Component"
            placeholder="Component"
            value={draft.papers[0] ?? ""}
            options={PAPER_OPTS}
            onChange={(p) => edit({ papers: p ? [p] : [] })}
          />
        </View>
        <View style={cell}>
          <Dropdown
            label="Topic"
            placeholder="Topic"
            value={topicValue(draft)}
            options={topicOpts}
            onChange={setTopic}
          />
        </View>
        <View style={cell}>
          <Dropdown
            label="Year"
            value={draft.years[0] ?? 0}
            options={YEAR_OPTS}
            onChange={(y) => edit({ years: y ? [y] : [] })}
          />
        </View>
        {showExtra && (
          <>
            <View style={cell}>
              <Dropdown
                label="State"
                value={draft.regions[0] ?? ""}
                options={SOURCE_OPTS}
                onChange={(r) => edit({ regions: r ? [r] : [] })}
              />
            </View>
            <View style={cell}>
              <Dropdown
                label="Progress"
                value={draft.status}
                options={STATUS_OPTS}
                onChange={(status) => edit({ status })}
              />
            </View>
            <View style={cell}>
              <Dropdown
                label="Sort"
                value={draft.sort}
                options={SORT_OPTS}
                onChange={(sort) => edit({ sort })}
              />
            </View>
          </>
        )}
        {wide && actions}
      </View>
      {!wide && actions}
    </View>
  );
}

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
      detailPane: { flex: 1, paddingTop: 4 },
      fPanel: {
        marginHorizontal: 16,
        marginTop: 4,
        marginBottom: 8,
        padding: 12,
        gap: 10,
        backgroundColor: colors.surface,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: colors.border,
      },
      fRow: {
        flexDirection: "row",
        flexWrap: "wrap",
        marginHorizontal: -4,
        rowGap: 8,
      },
      fRowWide: {
        flexDirection: "row",
        flexWrap: "wrap",
        marginHorizontal: -5,
        rowGap: 10,
      },
      fCell: { width: "50%", paddingHorizontal: 4, flexDirection: "row" },
      fCellWide: { width: "20%", paddingHorizontal: 5, flexDirection: "row" },
      fActions: { flexDirection: "row", alignItems: "center", gap: 10 },
      getBtn: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 12,
        paddingHorizontal: 16,
        minHeight: 44,
        backgroundColor: colors.background,
      },
      moreLink: { fontSize: 14, color: colors.mintDeep, fontWeight: "800" },
      getBtnText: { fontSize: 14.5, color: colors.text, fontWeight: "800" },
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
      cardMeta: { fontSize: 12, color: colors.subtleText },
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
        position: "absolute",
        left: 16,
        right: 16,
        bottom: 12,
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

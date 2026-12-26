/** The dropdown filter panel shared by the question browser and the
 * paper builder's Quick fill. It edits a draft filter; the apply button
 * hands it back. The filter is a plain object, so the same values can be
 * sent to a server-side query later. */
import React, { useEffect, useMemo, useRef, useState } from "react";
import { StyleProp, StyleSheet, Text, TouchableOpacity, View, ViewStyle } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useTheme, ThemeColors } from "../context/ThemeContext";
import { withFontFamily } from "../theme/typography";
import {
  CHAPTERS,
  chapterLabel,
  conceptsOf,
  PAPER_CODES,
  REGIONS,
  sourceName,
  tagName,
  YEARS,
} from "./bank";
import {
  EMPTY_FILTER,
  QuestionFilter,
  SORT_LABEL,
  SortKey,
  STATUS_LABEL,
  StatusFilter,
} from "./filters";
import { Dropdown, DropdownOption } from "./Dropdown";
import { SubjectCounts, useBank } from "./remote";
import { SubjectId, SUBJECTS } from "./subjects";

type L = "ms" | "en";
const tr = (lang: L, en: string, ms: string) => (lang === "ms" ? ms : en);

const STATUS_MS: Record<StatusFilter, string> = {
  all: "Semua kemajuan",
  new: "Belum dicuba",
  answered: "Sudah dijawab",
  wrong: "Salah",
  correct: "Betul",
  due: "Perlu diulang kaji",
  done: "Selesai",
  notDone: "Baharu (belum dicuba atau dicetak)",
  bookmarked: "Ditanda",
};
const SORT_MS: Record<SortKey, string> = {
  chapter: "Bab",
  paper: "Susunan kertas",
  newest: "Kertas terbaharu",
  missed: "Paling banyak salah",
};

const paperName = (p: string, lang: L) =>
  p === "K1"
    ? tr(lang, "Paper 1", "Kertas 1")
    : p === "K2"
      ? tr(lang, "Paper 2", "Kertas 2")
      : p;

// Built on demand: the bank loads after this module does.
const formOpts = (lang: L): DropdownOption<0 | 4 | 5>[] => [
  { value: 0, label: tr(lang, "Both forms", "Semua tingkatan") },
  { value: 4, label: tr(lang, "Form 4", "Tingkatan 4") },
  { value: 5, label: tr(lang, "Form 5", "Tingkatan 5") },
];
const subjectOpts = (lang: L, counts: SubjectCounts, now: SubjectId): DropdownOption<SubjectId>[] =>
  SUBJECTS.filter((s) => s.id in counts || s.id === now).map((s) => ({ value: s.id, label: tr(lang, s.en, s.ms) }));
const paperOpts = (lang: L): DropdownOption<string>[] => [
  { value: "", label: tr(lang, "All papers", "Semua kertas") },
  ...PAPER_CODES.map((p) => ({ value: p, label: paperName(p, lang) })),
];
const yearOpts = (lang: L): DropdownOption<number>[] => [
  { value: 0, label: tr(lang, "All years", "Semua tahun") },
  ...YEARS.map((y) => ({ value: y, label: String(y) })),
];
const sourceOpts = (lang: L): DropdownOption<string>[] => [
  { value: "", label: tr(lang, "All states", "Semua negeri") },
  ...REGIONS.map((r) => ({ value: r, label: sourceName(r) })),
];
const typeOpts = (lang: L): DropdownOption<QuestionFilter["type"]>[] => [
  { value: "all", label: tr(lang, "All types", "Semua jenis") },
  { value: "mcq", label: tr(lang, "Objective", "Objektif") },
  { value: "structured", label: tr(lang, "Structured", "Struktur") },
];
const statusOpts = (lang: L): DropdownOption<StatusFilter>[] =>
  (Object.keys(STATUS_LABEL) as StatusFilter[]).map((k) => ({
    value: k,
    label:
      lang === "ms"
        ? STATUS_MS[k]
        : k === "all"
          ? "Any progress"
          : STATUS_LABEL[k],
  }));
const sortOpts = (lang: L): DropdownOption<SortKey>[] =>
  (Object.keys(SORT_LABEL) as SortKey[]).map((k) => ({
    value: k,
    label: `${tr(lang, "Sort", "Susun")}: ${lang === "ms" ? SORT_MS[k] : SORT_LABEL[k]}`,
  }));

/** Topic value: "" for all, "c:<chapter>" or "k:<concept>". */
function topicValue(f: QuestionFilter): string {
  if (f.concepts[0]) return `k:${f.concepts[0]}`;
  if (f.chapters[0]) return `c:${f.chapters[0]}`;
  return "";
}

/** One line for the folded panel: "Ch 2 · Force and Motion I · 2025 · Kedah". */
function filterSummary(f: QuestionFilter, lang: L): string {
  const parts: string[] = [];
  if (f.form) parts.push(tr(lang, `Form ${f.form}`, `Tingkatan ${f.form}`));
  if (f.papers[0]) parts.push(paperName(f.papers[0], lang));
  if (f.chapters[0]) parts.push(chapterLabel(f.chapters[0], lang));
  if (f.concepts[0]) parts.push(tagName(f.concepts[0], lang));
  if (f.years[0]) parts.push(String(f.years[0]));
  if (f.regions[0]) parts.push(sourceName(f.regions[0]));
  if (f.status !== "all")
    parts.push(lang === "ms" ? STATUS_MS[f.status] : STATUS_LABEL[f.status]);
  return parts.length
    ? parts.join(" · ")
    : tr(lang, "All questions", "Semua soalan");
}

export default function FilterPanel({
  draft,
  applied,
  edit,
  onApply,
  dirty,
  wide,
  lang,
  open,
  onToggle,
  title,
  applyLabel,
  showSort = true,
  tone = "mint",
  children,
  style,
}: {
  draft: QuestionFilter;
  applied: QuestionFilter;
  edit: (p: Partial<QuestionFilter>) => void;
  onApply: () => void;
  dirty: boolean;
  wide: boolean;
  lang: L;
  open: boolean;
  onToggle: () => void;
  /** Header text; defaults to "Filters". */
  title?: string;
  /** The apply button's text; defaults to "Get Questions". */
  applyLabel?: string;
  showSort?: boolean;
  tone?: "mint" | "lav";
  /** Extra controls shown above the apply button (e.g. Quick fill's count). */
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const accent = tone === "lav" ? colors.lavDeep : colors.heroRing;
  const [more, setMore] = useState(false);
  const bank = useBank();
  // If the picked subject can't load, the old one comes back, and so do its topics.
  const topicsBefore = useRef<Pick<QuestionFilter, "chapters" | "concepts"> | null>(null);
  useEffect(() => {
    if (bank.switching) return;
    if (bank.switchError && topicsBefore.current) edit(topicsBefore.current);
    topicsBefore.current = null;
  }, [bank.switching, bank.switchError, bank.subject]); // eslint-disable-line react-hooks/exhaustive-deps
  const extra =
    (draft.regions.length ? 1 : 0) +
    (draft.status !== "all" ? 1 : 0) +
    (draft.sort !== EMPTY_FILTER.sort ? 1 : 0);
  const showExtra = wide || more;
  const topicOpts = useMemo<DropdownOption<string>[]>(() => {
    const out: DropdownOption<string>[] = [
      { value: "", label: tr(lang, "All topics", "Semua topik") },
    ];
    for (const c of CHAPTERS) {
      if (draft.form && c.form !== draft.form) continue;
      out.push({ value: `c:${c.id}`, label: chapterLabel(c.id, lang) });
      for (const k of conceptsOf(c.id))
        out.push({ value: `k:${k.id}`, label: tagName(k.id, lang), sub: true });
    }
    return out;
  }, [draft.form, lang, bank.version]);

  const setTopic = (v: string) => {
    if (!v) return edit({ chapters: [], concepts: [] });
    const [kind, id] = [v.slice(0, 1), v.slice(2)];
    if (kind === "c") edit({ chapters: [id], concepts: [] });
    else edit({ chapters: [], concepts: [id] });
  };

  const head = (
    <TouchableOpacity
      style={styles.fHead}
      onPress={onToggle}
      accessibilityRole="button"
      accessibilityState={{ expanded: open }}
    >
      <Feather
        name={tone === "lav" ? "zap" : "sliders"}
        size={16}
        color={tone === "lav" ? colors.lavDeep : colors.text}
      />
      <Text
        style={[styles.fHeadTitle, tone === "lav" && { color: colors.lavDeep }]}
      >
        {title ?? tr(lang, "Filters", "Penapis")}
      </Text>
      {!open && (
        <Text style={styles.fHeadSummary} numberOfLines={1}>
          {filterSummary(applied, lang)}
        </Text>
      )}
      <View style={{ flex: 1 }} />
      <Text style={styles.moreLink}>
        {open ? tr(lang, "Hide", "Sembunyi") : tr(lang, "Show", "Tunjuk")}
      </Text>
      <Feather
        name={open ? "chevron-up" : "chevron-down"}
        size={16}
        color={colors.mintDeep}
      />
    </TouchableOpacity>
  );

  const panelTone =
    tone === "lav"
      ? { backgroundColor: colors.lavBg, borderColor: colors.lavBg }
      : null;
  if (!open)
    return (
      <View style={[styles.fPanel, styles.fPanelClosed, panelTone, style]}>
        {head}
      </View>
    );

  const actions = (
    <View
      style={[styles.fActions, wide && { width: "20%", paddingHorizontal: 5 }]}
    >
      <TouchableOpacity
        style={[
          styles.getBtn,
          dirty && { backgroundColor: accent, borderColor: accent },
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
          {applyLabel ?? tr(lang, "Get Questions", "Cari Soalan")}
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
              ? tr(lang, "Fewer filters", "Kurang penapis")
              : `${tr(lang, "More filters", "Lagi penapis")}${extra ? ` (${extra})` : ""}`}
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
  const row = wide ? styles.fRowWide : styles.fRow;
  const cell = wide ? styles.fCellWide : styles.fCell;
  return (
    <View style={[styles.fPanel, panelTone, style]}>
      {head}
      <View style={row}>
        <View style={cell}>
          <Dropdown
            label={tr(lang, "Level", "Tingkatan")}
            placeholder={tr(lang, "Level", "Tingkatan")}
            value={draft.form}
            options={formOpts(lang)}
            onChange={(form) => edit({ form, chapters: [], concepts: [] })}
          />
        </View>
        <View style={cell}>
          <Dropdown
            label={tr(lang, "Subject", "Subjek")}
            value={bank.subject}
            options={subjectOpts(lang, bank.counts, bank.subject)}
            onChange={(s) => {
              // Chapters and concepts belong to one subject.
              if (s !== bank.subject) {
                topicsBefore.current ??= { chapters: draft.chapters, concepts: draft.concepts };
                edit({ chapters: [], concepts: [] });
              }
              bank.setSubject(s);
            }}
          />
          {(bank.switching || bank.switchError) && (
            <Text style={styles.subjectNote}>
              {bank.switching
                ? tr(lang, "Loading questions...", "Memuatkan soalan...")
                : tr(lang, "Not available yet. Try again later.", "Belum tersedia. Cuba lagi nanti.")}
            </Text>
          )}
        </View>
        <View style={cell}>
          <Dropdown
            label={tr(lang, "Paper", "Kertas")}
            placeholder={tr(lang, "Paper", "Kertas")}
            value={draft.papers[0] ?? ""}
            options={paperOpts(lang)}
            onChange={(p) => edit({ papers: p ? [p] : [] })}
          />
        </View>
        <View style={cell}>
          <Dropdown
            label={tr(lang, "Topic", "Topik")}
            placeholder={tr(lang, "Topic", "Topik")}
            value={topicValue(draft)}
            options={topicOpts}
            onChange={setTopic}
          />
        </View>
        <View style={cell}>
          <Dropdown
            label={tr(lang, "Year", "Tahun")}
            value={draft.years[0] ?? 0}
            options={yearOpts(lang)}
            onChange={(y) => edit({ years: y ? [y] : [] })}
          />
        </View>
        <View style={cell}>
          <Dropdown
            label={tr(lang, "Question type", "Jenis soalan")}
            value={draft.type}
            options={typeOpts(lang)}
            onChange={(type) => edit({ type })}
          />
        </View>
        {showExtra && (
          <>
            <View style={cell}>
              <Dropdown
                label={tr(lang, "State", "Negeri")}
                value={draft.regions[0] ?? ""}
                options={sourceOpts(lang)}
                onChange={(r) => edit({ regions: r ? [r] : [] })}
              />
            </View>
            <View style={cell}>
              <Dropdown
                label={tr(lang, "Progress", "Kemajuan")}
                value={draft.status}
                options={statusOpts(lang)}
                onChange={(status) => edit({ status })}
              />
            </View>
            {showSort && (
              <View style={cell}>
                <Dropdown
                  label={tr(lang, "Sort", "Susun")}
                  value={draft.sort}
                  options={sortOpts(lang)}
                  onChange={(sort) => edit({ sort })}
                />
              </View>
            )}
          </>
        )}
        {wide && actions}
      </View>
      {children}
      {!wide && actions}
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create(
    withFontFamily({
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
      fPanelClosed: { paddingVertical: 4 },
      fHead: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        minHeight: 36,
      },
      fHeadTitle: { fontSize: 14.5, color: colors.text, fontWeight: "800" },
      fHeadSummary: { flexShrink: 1, fontSize: 13.5, color: colors.subtleText },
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
    subjectNote: { fontSize: 12, color: colors.subtleText, marginTop: 4 },
    moreLink: { fontSize: 14, color: colors.mintDeep, fontWeight: "800" },
      getBtnText: { fontSize: 14.5, color: colors.text, fontWeight: "800" },
    }),
  );

/** One question, laid out like a page of the paper, with a toolbar:
 * Question / Skema tabs, zoom, full screen, Flag and Complete. Used full
 * screen on a phone (QuestionScreen) and as the right-hand pane of the
 * split view on wider screens (QuestionBrowserScreen). */
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View, StyleProp, ViewStyle } from "react-native";
import { Feather } from "@expo/vector-icons";
import { SkeletonHandoff, SkeletonLine } from "../components/motion";
import { OfflineScene } from "../components/Scenes";
import { useTheme, ThemeColors } from "../context/ThemeContext";
import { withFontFamily, fontFamily } from "../theme/typography";
import { usePractice } from "./PracticeContext";
import { PASS, QProgress } from "./skill";
import useStudyMotion from "../hooks/useStudyMotion";
import { OptionMotion, QuestionEnter } from "./TopicLevel";
import { Bilingual, chapterLabel, FOOTNOTE_LABEL, optionText, Question, QuestionMeta, QuestionPart, questionMeta, tagName, textIn } from "./bank";
import { useFullQuestion } from "./remote";
import { COLUMN_PT, layoutFigures } from "./figureLayout";
import { Figure, Segmented } from "./ui";

const ZOOMS = [0.85, 1, 1.15, 1.3, 1.5];
/** The page stays about as wide as A4 text, however wide the window is. */
export const PAGE_WIDTH = 820;
/** Pictures keep the size they have on the printed page. */
const PX_PER_PT = (PAGE_WIDTH - 120) / COLUMN_PT;
/** Toolbar buttons show their labels from this pane width. */
const LABELS_AT = 800;
/** The exam-paper typeface the PDF uses. */
const PAPER_FONT = Platform.select({ ios: "Times New Roman", android: "serif", default: '"Times New Roman", Times, serif' });

/** "(a)(ii)" -> ["(a)", "(ii)"], so sub-parts can sit under their letter. */
function splitLabel(label: string): [string, string] {
  const m = label.trim().match(/^(\(?[a-z]\)?)\s*(\([ivx]+\))$/i);
  return m ? [m[1], m[2]] : [label.trim(), ""];
}

export interface QuestionPanelProps {
  /** The index entry; the full text is fetched (or read from cache) here. */
  q: QuestionMeta;
  /** The option picked this session, if any. */
  choice?: string;
  onPick: (key: string) => void;
  /** Marks the student gave themselves this session, if any. */
  marked?: { got: number; outOf: number };
  onMark: (got: number, outOf: number) => void;
  /** Shown above the question, e.g. "3 / 10". */
  position?: string;
  /** Wide layout: labelled toolbar buttons and a full screen toggle. */
  wide?: boolean;
  fullScreen?: boolean;
  onToggleFullScreen?: () => void;
  /** Set when there is a question list beside the panel to hide or show. */
  listOpen?: boolean;
  onToggleList?: () => void;
  bottomInset?: number;
  style?: StyleProp<ViewStyle>;
}

/** Fetches the full question, then renders it. */
export default function QuestionPanel(props: QuestionPanelProps) {
  const { colors } = useTheme();
  const { q, error, retry } = useFullQuestion(props.q);
  const { on } = useStudyMotion();
  if (q || !error)
    return (
      <SkeletonHandoff fill ready={!!q} still={!on} label="Loading question" skeleton={<QuestionSkeleton style={props.style} />}>
        {q && <QuestionPanelBody {...props} q={q} />}
      </SkeletonHandoff>
    );
  return (
    <View style={[{ flex: 1, alignItems: "center", justifyContent: "center", padding: 24, gap: 12 }, props.style]}>
      <OfflineScene still={!on} />
          <Text style={{ color: colors.subtleText, textAlign: "center" }}>{error}</Text>
          <TouchableOpacity
            onPress={retry}
            accessibilityRole="button"
            style={{ backgroundColor: colors.heroRing, borderRadius: 999, paddingHorizontal: 18, paddingVertical: 9 }}
          >
            <Text style={{ color: colors.surface, fontFamily: fontFamily.nunito.bold }}>Try again</Text>
          </TouchableOpacity>
    </View>
  );
}

/** The question's lines, then its four options. */
function QuestionSkeleton({ style }: { style?: StyleProp<ViewStyle> }) {
  const { colors } = useTheme();
  return (
    <View style={[{ flex: 1, padding: 16 }, style]}>
      <View style={{ backgroundColor: colors.surface, borderRadius: 20, padding: 18, gap: 14 }}>
        <SkeletonLine width="34%" height={10} />
        <SkeletonLine width="94%" order={1} />
        <SkeletonLine width="88%" order={2} />
        <SkeletonLine width="52%" order={3} />
        <View style={{ gap: 18, marginTop: 14 }}>
          {(["62%", "48%", "70%", "54%"] as const).map((w, i) => (
            <View key={i} style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
              <SkeletonLine width={26} height={26} order={4 + i} />
              <SkeletonLine width={w} order={4 + i} />
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

function QuestionPanelBody({
  q,
  choice,
  onPick,
  marked,
  onMark,
  position,
  wide,
  fullScreen,
  onToggleFullScreen,
  listOpen,
  onToggleList,
  bottomInset = 0,
  style,
}: Omit<QuestionPanelProps, "q"> & { q: Question }) {
  const { colors } = useTheme();
  const { lang, progress, toggleBookmark, toggleDone } = usePractice();
  // Both languages show; the Settings language comes first.
  const alt: "ms" | "en" = lang === "en" ? "ms" : "en";
  const t = (en: string, ms: string) => (lang === "ms" ? ms : en);
  const [tab, setTab] = useState<"question" | "scheme">("question");
  const [got, setGot] = useState<Record<number, number>>({});
  const [zi, setZi] = useState(1);
  const z = ZOOMS[zi];
  const [paneWidth, setPaneWidth] = useState(0);
  const labels = wide && paneWidth >= LABELS_AT;
  const styles = useMemo(() => createStyles(colors, z, labels), [colors, z, labels]);
  const scrollRef = useRef<ScrollView>(null);

  useEffect(() => {
    setTab("question");
    setGot({});
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  }, [q.id]);

  const p = progress[q.id];
  const flagged = !!p?.bookmarked;
  const done = !!p?.done;
  const revealed = !!choice;
  const figureRows = useMemo(() => layoutFigures(q.figures), [q]);
  // Short options share a row, as on the printed paper.
  const longest = Math.max(0, ...Object.values(q.options ?? {}).flatMap((v) => `${optionText(v, lang)} | ${optionText(v, alt)}`.split(" | ").map((row) => row.length)));
  const roomy = paneWidth >= 620 * z;
  const columns = longest <= 14 ? (roomy ? 4 : 2) : longest <= 34 && roomy ? 2 : 1;

  const toolBtn = (opts: {
    icon: keyof typeof Feather.glyphMap;
    label: string;
    on?: boolean;
    onPress: () => void;
    tone?: "lav" | "mint";
  }) => {
    const onBg = opts.tone === "lav" ? colors.lavBg : colors.mintBg;
    const onFg = opts.tone === "lav" ? colors.lavDeep : colors.mintDeep;
    return (
      <TouchableOpacity
        onPress={opts.onPress}
        style={[styles.tool, opts.on && { backgroundColor: onBg, borderColor: onBg }]}
        accessibilityRole="button"
        accessibilityLabel={opts.label}
        accessibilityState={{ selected: !!opts.on }}
      >
        <Feather name={opts.icon} size={16} color={opts.on ? onFg : colors.text} />
        {labels && <Text style={[styles.toolText, opts.on && { color: onFg }]}>{opts.label}</Text>}
      </TouchableOpacity>
    );
  };

  return (
    <View style={[{ flex: 1 }, style]} onLayout={(e) => setPaneWidth(e.nativeEvent.layout.width)}>
      <View style={styles.toolbar}>
        {wide && onToggleList && !fullScreen &&
          toolBtn({ icon: "sidebar", label: listOpen ? t("Hide list", "Sembunyi senarai") : t("Show list", "Tunjuk senarai"), onPress: onToggleList })}
        <Segmented
          options={[
            { value: "question" as const, label: t("Question", "Soalan") },
            { value: "scheme" as const, label: t("Answer", "Skema") },
          ]}
          value={tab}
          onChange={setTab}
          style={{ width: labels ? 200 : 160 }}
        />
        <View style={{ flex: 1 }} />
        {wide && onToggleFullScreen &&
          toolBtn({ icon: fullScreen ? "minimize-2" : "maximize-2", label: fullScreen ? t("Exit full screen", "Keluar skrin penuh") : t("Full screen", "Skrin penuh"), onPress: onToggleFullScreen })}
        <View style={styles.zoom}>
          <TouchableOpacity
            onPress={() => setZi((i) => Math.max(0, i - 1))}
            disabled={zi === 0}
            style={styles.zoomBtn}
            accessibilityLabel={t("Zoom out", "Zum keluar")}
          >
            <Feather name="zoom-out" size={16} color={zi === 0 ? colors.faintText : colors.text} />
          </TouchableOpacity>
          {labels && <Text style={styles.zoomText}>{Math.round(z * 100)}%</Text>}
          <TouchableOpacity
            onPress={() => setZi((i) => Math.min(ZOOMS.length - 1, i + 1))}
            disabled={zi === ZOOMS.length - 1}
            style={styles.zoomBtn}
            accessibilityLabel={t("Zoom in", "Zum masuk")}
          >
            <Feather name="zoom-in" size={16} color={zi === ZOOMS.length - 1 ? colors.faintText : colors.text} />
          </TouchableOpacity>
        </View>
        {toolBtn({ icon: "flag", label: t("Flag", "Tanda"), on: flagged, tone: "lav", onPress: () => toggleBookmark(q.id) })}
        {toolBtn({ icon: "check-circle", label: done ? t("Completed", "Selesai") : t("Complete", "Tandakan selesai"), on: done, onPress: () => toggleDone(q.id) })}
      </View>

      <ScrollView
        ref={scrollRef}
        contentContainerStyle={[styles.scroll, { paddingBottom: bottomInset + 24 }]}
      >
        <QuestionEnter id={q.id}>
          <View style={styles.page}>
            <View style={styles.metaRow}>
              <Text style={styles.src}>{questionMeta(q, lang)}</Text>
              {position ? <Text style={styles.position}>{position}</Text> : null}
            </View>
            {tab === "question" ? (
              <>
                <View style={styles.stemRow}>
                  <Text style={styles.qnum}>{q.source.number}</Text>
                  <View style={styles.body}>
                    <Bi text={q.stem} lang={lang} styles={styles} />
                    {figureRows.map((row, i) => (
                      <View key={i} style={styles.figRow}>
                        {row.map(({ fig, width }) => (
                          <Figure key={fig.path} figKey={fig.key} width={width * PX_PER_PT * z} />
                        ))}
                      </View>
                    ))}
                  </View>
                </View>

                {q.type === "mcq" && q.options && (
                  <View style={styles.options}>
                    {Object.entries(q.options).map(([k, v]) => {
                      const isAns = k === q.answer;
                      const isPick = k === choice;
                      const right = revealed && isAns;
                      const wrong = revealed && isPick && !isAns;
                      const ring = right ? colors.mintRing : wrong ? colors.dangerRing : colors.faintText;
                      const text = optionText(v, lang).replace(/ \| /g, "\n");
                      const altText = optionText(v, alt).replace(/ \| /g, "\n");
                      return (
                        <OptionMotion key={`${q.id}-${k}`} state={right ? "right" : wrong ? "wrong" : undefined} picked={isPick} style={{ width: `${100 / columns}%` }}>
                          <TouchableOpacity
                            onPress={() => onPick(k)}
                            disabled={revealed || !q.answer}
                            style={[
                              styles.option,
                              right && { backgroundColor: colors.mintBg },
                              wrong && { backgroundColor: colors.dangerBg },
                            ]}
                            accessibilityRole="button"
                            accessibilityLabel={`${t("Option", "Pilihan")} ${k}: ${text}`}
                            accessibilityState={{ selected: isPick, disabled: revealed }}
                          >
                            <View style={[styles.optKey, { borderColor: ring }, (right || wrong) && { backgroundColor: ring }]}>
                              <Text style={[styles.optKeyText, (right || wrong) && { color: colors.surface }]}>{k}</Text>
                            </View>
                            <View style={{ flex: 1 }}>
                              <Text style={styles.text}>{text}</Text>
                              {altText !== text && <Text style={styles.alt}>{altText}</Text>}
                            </View>
                            {right && <Feather name="check" size={18} color={colors.mintDeep} />}
                            {wrong && <Feather name="x" size={18} color={colors.dangerDeep} />}
                          </TouchableOpacity>
                        </OptionMotion>
                      );
                    })}
                  </View>
                )}

                {q.type === "structured" && (
                  <Parts q={q} styles={styles} render={(part) => <Bi text={part.stem} lang={lang} styles={styles} />} />
                )}

                {q.type === "structured" && !marked && (
                  <TouchableOpacity onPress={() => setTab("scheme")} style={[styles.markBtn, { backgroundColor: colors.heroRing }]} accessibilityRole="button">
                    <Text style={[styles.markBtnText, { color: colors.surface }]}>{t("Mark my answer", "Semak jawapan saya")}</Text>
                  </TouchableOpacity>
                )}
                {q.type === "structured" && marked && <MarkedResult marked={marked} styles={styles} colors={colors} lang={lang} />}
                {q.type === "mcq" && !revealed && (
                  <TouchableOpacity onPress={() => setTab("scheme")} style={styles.peek} hitSlop={6}>
                    <Text style={styles.peekText}>
                      {t("Show the answer", "Tunjuk jawapan")}
                    </Text>
                  </TouchableOpacity>
                )}
              </>
            ) : (
              <>
            <View style={styles.tagRow}>
              <View style={[styles.tag, { backgroundColor: colors.mintBg }]}>
                <Text style={[styles.tagText, { color: colors.mintDeep }]}>{chapterLabel(q.topic, lang)}</Text>
              </View>
              {q.tags.map((t) => (
                <View key={t} style={[styles.tag, { backgroundColor: colors.lavBg }]}>
                  <Text style={[styles.tagText, { color: colors.lavDeep }]}>{tagName(t, lang)}</Text>
                </View>
              ))}
            </View>
              <Scheme q={q} styles={styles} colors={colors} lang={lang} progress={p} got={got} setGot={setGot} marked={marked} onMark={onMark} />
              </>
            )}

            {q.footnotes.map((f, i) => (
              <View key={i} style={styles.footnote}>
                <Feather name="info" size={16} color={colors.butterDeep} style={{ marginTop: 2 }} />
                <Text style={styles.footnoteText}>
                  <Text style={{ fontFamily: fontFamily.nunito.extrabold }}>{FOOTNOTE_LABEL[f.type]?.[lang] ?? f.type}. </Text>
                  {textIn(f.text, lang)}
                  {f.text[alt] && f.text[alt] !== textIn(f.text, lang) ? <Text style={styles.footAlt}>{`\n${f.text[alt]}`}</Text> : null}
                </Text>
              </View>
            ))}
          </View>
        </QuestionEnter>
      </ScrollView>
    </View>
  );
}

type Styles = ReturnType<typeof createStyles>;

/** Text in both languages, the way the PDF prints it: the Settings
 * language upright, the other one in italics under it. */
function Bi({ text, lang, styles }: { text: Bilingual; lang: "ms" | "en"; styles: Styles }) {
  const first = textIn(text, lang);
  const second = text[lang === "en" ? "ms" : "en"];
  return (
    <>
      <Text style={styles.text}>{first}</Text>
      {!!second && second !== first && <Text style={styles.alt}>{second}</Text>}
    </>
  );
}

/** Structured parts: letter, roman numeral, text, then marks in the right
 * margin. A letter is printed once for its run of sub-parts. */
function Parts({ q, styles, render }: { q: Question; styles: Styles; render: (part: QuestionPart, index: number) => React.ReactNode }) {
  const parts = q.parts ?? [];
  const nested = parts.some((x) => splitLabel(x.label)[1]);
  return (
    <>
      {parts.map((part, i) => {
        const [letter, roman] = splitLabel(part.label);
        const repeat = i > 0 && !!roman && splitLabel(parts[i - 1].label)[0] === letter;
        return (
          <View key={`${part.label}-${i}`} style={styles.part}>
            <Text style={styles.partLabel}>{repeat ? "" : letter}</Text>
            {nested && !!roman && <Text style={styles.partLabel}>{roman}</Text>}
            <View style={{ flex: 1 }}>{render(part, i)}</View>
            <Text style={styles.marks}>[{part.marks}]</Text>
          </View>
        );
      })}
    </>
  );
}

function MarkedResult({ marked, styles, colors, lang }: { marked: { got: number; outOf: number }; styles: Styles; colors: ThemeColors; lang: "ms" | "en" }) {
  const good = marked.got / marked.outOf >= PASS;
  return (
    <View style={[styles.result, { backgroundColor: good ? colors.mintBg : colors.dangerBg }]}>
      <Text style={[styles.resultTitle, { color: good ? colors.mintDeep : colors.dangerDeep }]}>
        {marked.got}/{marked.outOf} {lang === "ms" ? "markah" : "marks"}
      </Text>
    </View>
  );
}

function Scheme({
  q,
  styles,
  colors,
  lang,
  progress,
  got,
  setGot,
  marked,
  onMark,
}: {
  q: Question;
  styles: ReturnType<typeof createStyles>;
  colors: ThemeColors;
  lang: "ms" | "en";
  progress?: QProgress;
  /** Marks picked so far, by part index. */
  got: Record<number, number>;
  setGot: React.Dispatch<React.SetStateAction<Record<number, number>>>;
  marked?: { got: number; outOf: number };
  onMark: (got: number, outOf: number) => void;
}) {
  const t = (en: string, ms: string) => (lang === "ms" ? ms : en);
  const attempts = progress?.attempts ?? 0;
  const correct = progress?.correct ?? 0;
  const last = progress?.lastMarks;
  const toMark = q.type === "structured" ? (q.parts ?? []).map((part, i) => ({ i, marks: part.marks })).filter((x) => x.marks > 0) : [];
  const outOf = toMark.reduce((s, x) => s + x.marks, 0);
  const total = toMark.reduce((s, x) => s + (got[x.i] ?? 0), 0);
  const complete = toMark.every((x) => got[x.i] != null);
  return (
    <View style={{ gap: 12, marginTop: 14 }}>
      {q.type === "mcq" && q.answer && q.options && (
        <View style={styles.schemeCard}>
          <View style={styles.schemeKey}>
            <Text style={styles.schemeKeyText}>{q.answer}</Text>
          </View>
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={styles.schemeAnswer}>{optionText(q.options[q.answer], lang).replace(/ \| /g, "\n")}</Text>
            {optionText(q.options[q.answer], lang === "en" ? "ms" : "en") !== optionText(q.options[q.answer], lang) && (
              <Text style={styles.alt}>{optionText(q.options[q.answer], lang === "en" ? "ms" : "en").replace(/ \| /g, "\n")}</Text>
            )}
          </View>
        </View>
      )}
      {q.type === "structured" && (
        <Parts
          q={q}
          styles={styles}
          render={(part, index) => (
            <>
              <Text style={styles.text}>{textIn(part.stem, lang)}</Text>
              {(part.suggested_answer ?? []).map((a, i) => (
                <Text key={i} style={[styles.text, { color: colors.mintDeep, marginTop: 4 }]}>
                  {typeof a === "string" ? a : textIn(a, lang)}
                </Text>
              ))}
              {!marked && part.marks > 0 && (
                <View style={styles.markRow}>
                  <Text style={styles.markLabel}>{t("My marks", "Markah saya")}</Text>
                  {Array.from({ length: part.marks + 1 }, (_, n) => {
                    const on = got[index] === n;
                    return (
                      <TouchableOpacity
                        key={n}
                        onPress={() => setGot((g) => ({ ...g, [index]: n }))}
                        style={[styles.markChip, on && { backgroundColor: colors.heroRing, borderColor: colors.heroRing }]}
                        accessibilityRole="button"
                        accessibilityLabel={`${part.label} ${n}/${part.marks}`}
                        accessibilityState={{ selected: on }}
                      >
                        <Text style={[styles.markChipText, on && { color: colors.surface }]}>{n}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}
            </>
          )}
        />
      )}
      {!marked && outOf > 0 && (
        <TouchableOpacity
          onPress={() => onMark(total, outOf)}
          disabled={!complete}
          style={[styles.markBtn, { backgroundColor: colors.heroRing }, !complete && { opacity: 0.4 }]}
          accessibilityRole="button"
          accessibilityState={{ disabled: !complete }}
        >
          <Text style={[styles.markBtnText, { color: colors.surface }]}>
            {t(`Save ${total}/${outOf} marks`, `Simpan ${total}/${outOf} markah`)}
          </Text>
        </TouchableOpacity>
      )}
      {marked && <MarkedResult marked={marked} styles={styles} colors={colors} lang={lang} />}
      {q.explanation && <Text style={styles.text}>{textIn(q.explanation, lang)}</Text>}
      <Text style={styles.schemeSrc}>
        {last && attempts
          ? t(`Last time you got ${last.got}/${last.outOf}.`, `Markah terakhir anda ${last.got}/${last.outOf}.`)
          : lang === "ms"
          ? attempts
            ? `Anda telah menjawab soalan ini ${attempts} kali, ${correct} betul.`
            : "Anda belum menjawab soalan ini."
          : attempts
            ? `You've answered this ${attempts} ${attempts === 1 ? "time" : "times"}, ${correct} correct.`
            : "You haven't answered this yet."}
      </Text>
    </View>
  );
}

const createStyles = (colors: ThemeColors, z: number, labels = false) =>
  StyleSheet.create(
    withFontFamily({
      toolbar: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        paddingHorizontal: 16,
        paddingVertical: 8,
        flexWrap: "wrap",
      },
      tool: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        minHeight: 40,
        minWidth: 40,
        paddingHorizontal: 10,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.surface,
        justifyContent: "center",
      },
      toolText: { fontSize: 13.5, color: colors.text, fontWeight: "800" },
      zoom: {
        flexDirection: "row",
        alignItems: "center",
        borderRadius: 12,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.surface,
        minHeight: 40,
      },
      zoomBtn: { width: 36, height: 40, alignItems: "center", justifyContent: "center" },
      zoomText: { fontSize: 12.5, color: colors.subtleText, fontWeight: "800", minWidth: 40, textAlign: "center" },
      scroll: { paddingHorizontal: 16, paddingTop: 4 },
      page: { backgroundColor: colors.surface, borderRadius: 6, padding: labels ? 40 : 18, paddingTop: labels ? 24 : 16, width: "100%", maxWidth: PAGE_WIDTH, alignSelf: "center" },
      metaRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: colors.border },
      position: { fontSize: 13, color: colors.subtleText, fontWeight: "700" },
      src: { fontSize: 13, color: colors.subtleText, fontWeight: "800", flexShrink: 1 },
      tagRow: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 10 },
      tag: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
      tagText: { fontSize: 12, fontWeight: "800" },
      stemRow: { flexDirection: "row", marginTop: 20 },
      body: { flex: 1, minWidth: 0 },
      figRow: { flexDirection: "row", justifyContent: "center", alignItems: "flex-start", gap: 20 * z, marginTop: 14 },
      qnum: { width: 30 * z, fontSize: 17.5 * z, lineHeight: 25 * z, color: colors.text, fontFamily: PAPER_FONT, fontWeight: "700" },
      text: { fontSize: 17.5 * z, lineHeight: 25 * z, color: colors.text, fontFamily: PAPER_FONT },
      alt: { fontSize: 17.5 * z, lineHeight: 25 * z, color: colors.subtleText, fontFamily: PAPER_FONT, fontStyle: "italic" },
      options: { flexDirection: "row", flexWrap: "wrap", marginTop: 14, marginLeft: labels ? 30 * z : 0, rowGap: 4 },
      option: { flexDirection: "row", alignItems: "flex-start", gap: 10, minHeight: 44, paddingHorizontal: 8, paddingVertical: 8, borderRadius: 10 },
      optKey: { width: 26, height: 26, borderRadius: 13, borderWidth: 1.4, alignItems: "center", justifyContent: "center" },
      optKeyText: { fontSize: 15, lineHeight: 19, color: colors.text, fontFamily: PAPER_FONT, fontWeight: "700" },
      footAlt: { fontStyle: "italic", color: colors.subtleText },
      part: { flexDirection: "row", marginTop: 16 },
      partLabel: { width: 36 * z, fontSize: 17.5 * z, lineHeight: 25 * z, color: colors.text, fontFamily: PAPER_FONT },
      marks: { fontSize: 17.5 * z, lineHeight: 25 * z, color: colors.text, fontFamily: PAPER_FONT, marginLeft: 14 },
      result: { borderRadius: 16, padding: 14, marginTop: 14, gap: 3 },
      resultTitle: { fontSize: 16, fontFamily: fontFamily.quicksand.bold },
      markRow: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 6, marginTop: 10 },
      markLabel: { fontSize: 13, color: colors.subtleText, fontWeight: "800", marginRight: 4 },
      markChip: { minWidth: 40, height: 40, borderRadius: 12, borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center" },
      markChipText: { fontSize: 15, color: colors.text, fontWeight: "800" },
      markBtn: { minHeight: 48, borderRadius: 14, alignItems: "center", justifyContent: "center", marginTop: 18, paddingHorizontal: 16 },
      markBtnText: { fontSize: 15, fontWeight: "800" },
      peek: { alignSelf: "center", marginTop: 14, paddingVertical: 6 },
      peekText: { fontSize: 13, color: colors.subtleText, fontWeight: "700", textAlign: "center" },
      schemeCard: { flexDirection: "row", gap: 14, alignItems: "center", backgroundColor: colors.mintBg, borderRadius: 16, padding: 16 },
      schemeKey: { width: 48, height: 48, borderRadius: 14, backgroundColor: colors.mintRing, alignItems: "center", justifyContent: "center" },
      schemeKeyText: { fontSize: 22, color: colors.surface, fontFamily: fontFamily.quicksand.bold },
      schemeAnswer: { fontSize: 15 * z, lineHeight: 21 * z, color: colors.mintDeep, fontWeight: "700" },
      schemeSrc: { fontSize: 12.5, color: colors.subtleText },
      footnote: { flexDirection: "row", gap: 10, backgroundColor: colors.butterBg, borderRadius: 14, padding: 12, marginTop: 14 },
      footnoteText: { flex: 1, fontSize: 13.5, lineHeight: 19, color: colors.butterDeep },
    })
  );

/** One question, laid out like a page of the paper, with a toolbar:
 * Question / Skema tabs, zoom, full screen, Flag and Complete. Used full
 * screen on a phone (QuestionScreen) and as the right-hand pane of the
 * split view on wider screens (QuestionBrowserScreen). */
import React, { useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View, StyleProp, ViewStyle } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useTheme, ThemeColors } from "../context/ThemeContext";
import { withFontFamily, fontFamily } from "../theme/typography";
import { usePractice } from "./PracticeContext";
import { chapterLabel, FOOTNOTE_LABEL, optionText, Question, QuestionMeta, relatedConcepts, questionMeta, tagName } from "./bank";
import { useFullQuestion } from "./remote";
import { Figure, Segmented } from "./ui";

const ZOOMS = [0.85, 1, 1.15, 1.3, 1.5];

export interface QuestionPanelProps {
  /** The index entry; the full text is fetched (or read from cache) here. */
  q: QuestionMeta;
  /** The option picked this session, if any. */
  choice?: string;
  onPick: (key: string) => void;
  /** Shown above the question, e.g. "3 / 10". */
  position?: string;
  /** Wide layout: labelled toolbar buttons and a full screen toggle. */
  wide?: boolean;
  fullScreen?: boolean;
  onToggleFullScreen?: () => void;
  bottomInset?: number;
  style?: StyleProp<ViewStyle>;
}

/** Fetches the full question, then renders it. */
export default function QuestionPanel(props: QuestionPanelProps) {
  const { colors } = useTheme();
  const { q, error, retry } = useFullQuestion(props.q);
  if (q) return <QuestionPanelBody {...props} q={q} />;
  return (
    <View style={[{ flex: 1, alignItems: "center", justifyContent: "center", padding: 24, gap: 12 }, props.style]}>
      {error ? (
        <>
          <Text style={{ color: colors.subtleText, textAlign: "center" }}>{error}</Text>
          <TouchableOpacity
            onPress={retry}
            accessibilityRole="button"
            style={{ backgroundColor: colors.heroRing, borderRadius: 999, paddingHorizontal: 18, paddingVertical: 9 }}
          >
            <Text style={{ color: colors.surface, fontFamily: fontFamily.nunito.bold }}>Try again</Text>
          </TouchableOpacity>
        </>
      ) : (
        <ActivityIndicator color={colors.heroRing} />
      )}
    </View>
  );
}

function QuestionPanelBody({
  q,
  choice,
  onPick,
  position,
  wide,
  fullScreen,
  onToggleFullScreen,
  bottomInset = 0,
  style,
}: Omit<QuestionPanelProps, "q"> & { q: Question }) {
  const { colors } = useTheme();
  const { lang, progress, toggleBookmark, toggleDone } = usePractice();
  // Both languages show; the Settings language comes first.
  const alt: "ms" | "en" = lang === "en" ? "ms" : "en";
  const t = (en: string, ms: string) => (lang === "ms" ? ms : en);
  const [tab, setTab] = useState<"question" | "scheme">("question");
  const [zi, setZi] = useState(1);
  const z = ZOOMS[zi];
  const styles = useMemo(() => createStyles(colors, z), [colors, z]);
  const scrollRef = useRef<ScrollView>(null);

  useEffect(() => {
    setTab("question");
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  }, [q.id]);

  const p = progress[q.id];
  const flagged = !!p?.bookmarked;
  const done = !!p?.done;
  const revealed = !!choice;
  const isRight = choice === q.answer;
  const stemFigs = q.figures.filter((f) => f.role === "stem");
  const optFigs = q.figures.filter((f) => f.role === "options");
  const related = choice && !isRight ? q.tags.flatMap((t) => relatedConcepts(t)).slice(0, 3) : [];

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
        {wide && <Text style={[styles.toolText, opts.on && { color: onFg }]}>{opts.label}</Text>}
      </TouchableOpacity>
    );
  };

  return (
    <View style={[{ flex: 1 }, style]}>
      <View style={styles.toolbar}>
        <Segmented
          options={[
            { value: "question" as const, label: t("Question", "Soalan") },
            { value: "scheme" as const, label: t("Answer", "Skema") },
          ]}
          value={tab}
          onChange={setTab}
          style={{ width: wide ? 220 : 160 }}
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
          {wide && <Text style={styles.zoomText}>{Math.round(z * 100)}%</Text>}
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

      <ScrollView ref={scrollRef} contentContainerStyle={[styles.scroll, { paddingBottom: bottomInset + 24 }]}>
        <View style={styles.page}>
          <View style={styles.metaRow}>
            {position ? <Text style={styles.position}>{position}</Text> : null}
            <Text style={styles.src}>{questionMeta(q, lang)}</Text>
          </View>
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

          {tab === "question" ? (
            <>
              <View style={styles.stemRow}>
                <Text style={styles.qnum}>{q.source.number}</Text>
                <View style={{ flex: 1, gap: 6 }}>
                  <Text style={styles.stem}>{q.stem[lang]}</Text>
                  {!!q.stem[alt] && q.stem[alt] !== q.stem[lang] && <Text style={styles.stemAlt}>{q.stem[alt]}</Text>}
                </View>
              </View>
              {stemFigs.map((f) => (
                <Figure key={f.path} figKey={f.key} maxHeight={260 * z} />
              ))}
              {optFigs.map((f) => (
                <Figure key={f.path} figKey={f.key} maxHeight={420 * z} />
              ))}

              {q.type === "mcq" && q.options && (
                <View style={styles.options}>
                  {Object.entries(q.options).map(([k, v]) => {
                    const isAns = k === q.answer;
                    const isPick = k === choice;
                    let bg = colors.background;
                    let border = colors.border;
                    let keyBg = colors.panel;
                    let keyFg = colors.text;
                    if (revealed && isAns) {
                      bg = colors.mintBg;
                      border = colors.mintRing;
                      keyBg = colors.mintRing;
                      keyFg = colors.surface;
                    } else if (revealed && isPick) {
                      bg = colors.dangerBg;
                      border = colors.dangerRing;
                      keyBg = colors.dangerRing;
                      keyFg = colors.surface;
                    }
                    const text = optionText(v, lang).replace(/ \| /g, "\n");
                    const altText = optionText(v, alt).replace(/ \| /g, "\n");
                    return (
                      <TouchableOpacity
                        key={k}
                        onPress={() => onPick(k)}
                        disabled={revealed || !q.answer}
                        style={[styles.option, { backgroundColor: bg, borderColor: border }]}
                        accessibilityRole="button"
                        accessibilityLabel={`${t("Option", "Pilihan")} ${k}: ${text}`}
                        accessibilityState={{ selected: isPick, disabled: revealed }}
                      >
                        <View style={[styles.optKey, { backgroundColor: keyBg }]}>
                          <Text style={[styles.optKeyText, { color: keyFg }]}>{k}</Text>
                        </View>
                        <View style={{ flex: 1, gap: 2 }}>
                          <Text style={styles.optText}>{text}</Text>
                          {altText !== text && <Text style={styles.optAlt}>{altText}</Text>}
                        </View>
                        {revealed && isAns && <Feather name="check" size={18} color={colors.mintDeep} />}
                        {revealed && isPick && !isAns && <Feather name="x" size={18} color={colors.dangerDeep} />}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}

              {q.type === "structured" &&
                (q.parts ?? []).map((part) => (
                  <View key={part.label} style={styles.part}>
                    <Text style={styles.partText}>
                      <Text style={{ fontFamily: fontFamily.nunito.extrabold }}>{part.label} </Text>
                      {part.stem[lang]}
                      {part.stem[alt] && part.stem[alt] !== part.stem[lang] ? `\n${part.stem[alt]}` : ""}
                    </Text>
                    <Text style={styles.marks}>[{part.marks}]</Text>
                  </View>
                ))}

              {q.type === "mcq" && revealed && (
                <View style={[styles.result, { backgroundColor: isRight ? colors.mintBg : colors.dangerBg }]}>
                  <Text style={[styles.resultTitle, { color: isRight ? colors.mintDeep : colors.dangerDeep }]}>
                    {isRight ? t("Correct", "Betul") : t(`Not quite. The answer is ${q.answer}.`, `Belum tepat. Jawapannya ${q.answer}.`)}
                  </Text>
                  {!isRight && (
                    <Text style={[styles.resultSub, { color: colors.dangerDeep }]}>{t("It comes back for review tomorrow.", "Soalan ini akan diulang esok.")}</Text>
                  )}
                  {related.length > 0 && (
                    <Text style={[styles.resultSub, { color: colors.dangerDeep }]}>
                      {t("Worth revising too: ", "Ulang kaji juga: ")}
                      {related.map((r) => tagName(r.id, lang)).join(", ")}
                    </Text>
                  )}
                </View>
              )}
              {q.type === "mcq" && !revealed && (
                <TouchableOpacity onPress={() => setTab("scheme")} style={styles.peek} hitSlop={6}>
                  <Text style={styles.peekText}>
                    {t("Stuck? Open the Answer tab (doesn't count as an answer)", "Buntu? Buka tab Skema (tidak dikira sebagai jawapan)")}
                  </Text>
                </TouchableOpacity>
              )}
            </>
          ) : (
            <Scheme q={q} styles={styles} colors={colors} lang={lang} attempts={p?.attempts ?? 0} correct={p?.correct ?? 0} />
          )}

          {q.footnotes.map((f, i) => (
            <View key={i} style={styles.footnote}>
              <Feather name="info" size={16} color={colors.butterDeep} style={{ marginTop: 2 }} />
              <Text style={styles.footnoteText}>
                <Text style={{ fontFamily: fontFamily.nunito.extrabold }}>{FOOTNOTE_LABEL[f.type]?.[lang] ?? f.type}. </Text>
                {f.text[lang]}
                {f.text[alt] && f.text[alt] !== f.text[lang] ? <Text style={styles.footAlt}>{`\n${f.text[alt]}`}</Text> : null}
              </Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

function Scheme({
  q,
  styles,
  colors,
  lang,
  attempts,
  correct,
}: {
  q: Question;
  styles: ReturnType<typeof createStyles>;
  colors: ThemeColors;
  lang: "ms" | "en";
  attempts: number;
  correct: number;
}) {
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
              <Text style={styles.optAlt}>{optionText(q.options[q.answer], lang === "en" ? "ms" : "en").replace(/ \| /g, "\n")}</Text>
            )}
          </View>
        </View>
      )}
      {q.type === "structured" &&
        (q.parts ?? []).map((part) => (
          <View key={part.label} style={styles.schemePart}>
            <Text style={styles.partText}>
              <Text style={{ fontFamily: fontFamily.nunito.extrabold }}>{part.label} </Text>
              {part.stem[lang]} <Text style={styles.marks}>[{part.marks}]</Text>
            </Text>
            {(part.suggested_answer ?? []).map((a, i) => (
              <Text key={i} style={[styles.partText, { color: colors.mintDeep }]}>
                • {typeof a === "string" ? a : a[lang]}
              </Text>
            ))}
          </View>
        ))}
      {q.explanation && <Text style={styles.partText}>{q.explanation[lang]}</Text>}
      <Text style={styles.schemeSrc}>
        {lang === "ms"
          ? attempts
            ? `Anda telah menjawab soalan ini ${attempts} kali, ${correct} betul.`
            : "Anda belum menjawab soalan ini."
          : attempts
            ? `You've answered this ${attempts} ${attempts === 1 ? "time" : "times"}, ${correct} right.`
            : "You haven't answered this yet."}
      </Text>
    </View>
  );
}

const createStyles = (colors: ThemeColors, z: number) =>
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
      page: { backgroundColor: colors.surface, borderRadius: 20, padding: 18 },
      metaRow: { flexDirection: "row", alignItems: "center", gap: 8 },
      position: { fontSize: 13, color: colors.text, fontWeight: "800" },
      src: { fontSize: 13, color: colors.subtleText, fontWeight: "800", flexShrink: 1 },
      tagRow: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 10 },
      tag: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
      tagText: { fontSize: 12, fontWeight: "800" },
      stemRow: { flexDirection: "row", gap: 10, marginTop: 16 },
      qnum: { fontSize: 17 * z, lineHeight: 25 * z, color: colors.text, fontFamily: fontFamily.quicksand.bold, minWidth: 22 },
      stem: { flex: 1, fontSize: 17 * z, lineHeight: 25 * z, color: colors.text, fontWeight: "600" },
      options: { gap: 10, marginTop: 16 },
      option: {
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        minHeight: 54,
        paddingHorizontal: 14,
        paddingVertical: 10,
        borderRadius: 16,
        borderWidth: 1.5,
      },
      optKey: { width: 30, height: 30, borderRadius: 10, alignItems: "center", justifyContent: "center" },
      optKeyText: { fontSize: 14, fontWeight: "800" },
      stemAlt: { fontSize: 15 * z, lineHeight: 22 * z, color: colors.subtleText, fontStyle: "italic" },
      optAlt: { fontSize: 13.5 * z, lineHeight: 19 * z, color: colors.subtleText, fontStyle: "italic" },
      footAlt: { fontStyle: "italic", color: colors.subtleText },
      optText: { fontSize: 15 * z, lineHeight: 21 * z, color: colors.text },
      part: { flexDirection: "row", gap: 8, marginTop: 12 },
      partText: { flex: 1, fontSize: 15 * z, lineHeight: 21 * z, color: colors.text },
      marks: { fontSize: 12.5, color: colors.subtleText, fontWeight: "800" },
      result: { borderRadius: 16, padding: 14, marginTop: 14, gap: 3 },
      resultTitle: { fontSize: 16, fontFamily: fontFamily.quicksand.bold },
      resultSub: { fontSize: 13.5, lineHeight: 19 },
      peek: { alignSelf: "center", marginTop: 14, paddingVertical: 6 },
      peekText: { fontSize: 13, color: colors.subtleText, fontWeight: "700", textAlign: "center" },
      schemeCard: { flexDirection: "row", gap: 14, alignItems: "center", backgroundColor: colors.mintBg, borderRadius: 16, padding: 16 },
      schemeKey: { width: 48, height: 48, borderRadius: 14, backgroundColor: colors.mintRing, alignItems: "center", justifyContent: "center" },
      schemeKeyText: { fontSize: 22, color: colors.surface, fontFamily: fontFamily.quicksand.bold },
      schemeAnswer: { fontSize: 15 * z, lineHeight: 21 * z, color: colors.mintDeep, fontWeight: "700" },
      schemeSrc: { fontSize: 12.5, color: colors.subtleText },
      schemePart: { backgroundColor: colors.background, borderRadius: 14, padding: 12, gap: 4 },
      footnote: { flexDirection: "row", gap: 10, backgroundColor: colors.butterBg, borderRadius: 14, padding: 12, marginTop: 14 },
      footnoteText: { flex: 1, fontSize: 13.5, lineHeight: 19, color: colors.butterDeep },
    })
  );

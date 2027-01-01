/** Builds the question paper and its answer scheme as HTML, then turns
 * them into PDFs with expo-print. On iOS/Android the PDF opens the share
 * sheet (save to Files, AirDrop, WhatsApp...). On web the browser's print
 * dialog opens, where "Save as PDF" is the download. */
import { subjectName, subjectOf } from "./subjects";
import { Platform } from "react-native";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import * as FileSystem from "expo-file-system/legacy";
import {
  figureAsset,
  FOOTNOTE_LABEL,
  getQuestion,
  optionText,
  Question,
  questionMarks,
  sourceLabel,
  tagName,
  textIn,
} from "./bank";
import { layoutFigures } from "./figureLayout";
import { PaperDraft, PaperLang } from "./PracticeContext";
import { loadFull } from "./remote";
import { ExamFormat, sectionRule } from "./examPaper";

function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/** The bank holds both PNG and WebP pictures. */
const imageType = (uri: string) => (/\.webp(?:[?#]|$)/i.test(uri) ? "webp" : "png");

const imageCache = new Map<string, string>();

async function imageSrc(key: string): Promise<string | null> {
  const fig = figureAsset(key);
  if (!fig) return null;
  // A re-cropped picture keeps its key, so the copies are kept per version of
  // the question.
  const id = `${key}-${(fig.version ?? "").replace(/\D/g, "")}`;
  if (imageCache.has(id)) return imageCache.get(id)!;
  let src: string;
  if (Platform.OS === "web") {
    src = fig.uri;
  } else {
    // WebView-based printing can't always fetch remote images in time, so
    // download each figure once and inline it.
    // A failed download (offline, bad file) leaves that figure out of the
    // PDF instead of failing the whole paper.
    try {
      const type = imageType(fig.uri);
      const local = `${FileSystem.cacheDirectory}qbank-${id}.${type}`;
      const info = await FileSystem.getInfoAsync(local);
      if (!info.exists) {
        // Under a temporary name, so an interrupted download is never reused.
        const part = `${local}.part`;
        const res = await FileSystem.downloadAsync(fig.uri, part);
        if (res.status !== 200) {
          await FileSystem.deleteAsync(part, { idempotent: true });
          return null;
        }
        await FileSystem.moveAsync({ from: part, to: local });
      }
      const b64 = await FileSystem.readAsStringAsync(local, { encoding: FileSystem.EncodingType.Base64 });
      src = `data:image/${type};base64,${b64}`;
    } catch {
      return null;
    }
  }
  imageCache.set(id, src);
  return src;
}

function bi(text: { ms: string; en: string }, lang: PaperLang, tag = "div"): string {
  if (lang === "both") {
    return `<${tag}>${esc(text.ms)}</${tag}><${tag} class="en">${esc(text.en)}</${tag}>`;
  }
  return `<${tag}>${esc(textIn(text, lang))}</${tag}>`;
}

const BASE_CSS = `
  @page { size: A4; margin: 16mm 15mm 16mm 15mm; }
  * { box-sizing: border-box; }
  body { font-family: "Times New Roman", Times, serif; font-size: 11.5pt; color: #111; line-height: 1.4; margin: 0; }
  .school { text-align: center; font-size: 9.5pt; letter-spacing: .06em; text-transform: uppercase; }
  h1 { text-align: center; font-size: 17pt; margin: 6pt 0 2pt; }
  .meta { text-align: center; font-size: 10pt; font-style: italic; }
  .nameline { display: flex; gap: 18pt; border-top: 1.2pt solid #111; border-bottom: 1.2pt solid #111; padding: 5pt 0; margin: 10pt 0 10pt; font-size: 10pt; }
  .nameline span:first-child { flex: 1; }
  .instr { font-size: 10pt; margin-bottom: 10pt; }
  .exam .q { page-break-inside: auto; break-inside: auto; }
  .exam .mcq, .exam .part, .sec { page-break-inside: avoid; break-inside: avoid; }
  .exam .part { page-break-after: avoid; break-after: avoid; }
  .rule { height: 21pt; border-bottom: 0.8pt dotted #777; }
  .sec { margin: 6pt 0 10pt; text-align: center; page-break-after: avoid; break-after: avoid; }
  .en { font-style: italic; color: #333; }
  .q { display: flex; gap: 8pt; margin: 0 0 13pt; page-break-inside: avoid; break-inside: avoid; }
  .num { width: 18pt; flex: none; font-weight: bold; }
  .body { flex: 1; min-width: 0; }
  .figs { display: flex; justify-content: center; align-items: flex-start; gap: 24pt; margin: 6pt 0; }
  .figs img { display: block; }
  .opts { display: grid; gap: 3pt 14pt; margin-top: 5pt; }
  .opts.c4 { grid-template-columns: repeat(4, 1fr); }
  .opts.c2 { grid-template-columns: repeat(2, 1fr); }
  .opts.c1 { grid-template-columns: 1fr; }
  .opt { display: flex; gap: 6pt; }
  .opt b { flex: none; }
  .src { font-size: 8pt; color: #666; margin-top: 3pt; }
  .part { display: flex; gap: 6pt; margin-top: 5pt; }
  .part .m { margin-left: auto; white-space: nowrap; }
  .lines { height: 42pt; border-bottom: 0.8pt dotted #777; margin-bottom: 4pt; }
  table { width: 100%; border-collapse: collapse; font-size: 10.5pt; }
  th, td { border: 0.8pt solid #999; padding: 4pt 6pt; text-align: left; vertical-align: top; }
  th { background: #eee; }
  .ans { font-weight: bold; text-align: center; width: 44pt; }
  .note { font-size: 9.5pt; margin: 4pt 0 0; }
  .grid { display: grid; grid-template-columns: repeat(5, 1fr); gap: 4pt 10pt; margin: 8pt 0 14pt; font-size: 11pt; }
`;

/** An option's printed rows in the chosen language(s). */
function optionRows(v: string | { ms: string; en: string }, lang: PaperLang): string[] {
  const texts = typeof v === "string" ? [v] : lang === "both" ? [v.ms, v.en] : [v[lang]];
  return texts.flatMap((t) => t.split(" | "));
}

function optionColumns(q: Question, lang: PaperLang): 1 | 2 | 4 {
  const longest = Math.max(0, ...Object.values(q.options ?? {}).flatMap((v) => optionRows(v, lang).map((t) => t.length)));
  return longest <= 14 ? 4 : longest <= 40 ? 2 : 1;
}

/** Height left for pictures on an A4 page once the question's text is on
 * it. An estimate: about 92 characters fit on a full-width line. */
function figureRoom(q: Question, lang: PaperLang): number {
  const lines = (t: string, perLine: number) =>
    t.split("\n").reduce((n, line) => n + Math.max(1, Math.ceil(line.length / perLine)), 0);
  const stem = lang === "both" ? [q.stem.ms, q.stem.en] : [textIn(q.stem, lang)];
  let total = stem.reduce((n, t) => n + lines(t, 92), 0);
  if (q.type === "mcq" && q.options) {
    const columns = optionColumns(q, lang);
    const perLine = Math.floor(84 / columns) - 2;
    const heights = Object.values(q.options).map((v) => optionRows(v, lang).reduce((n, t) => n + lines(t, perLine), 0));
    for (let i = 0; i < heights.length; i += columns) total += Math.max(...heights.slice(i, i + columns)) + 0.2;
  }
  return 700 - total * 16.1;
}

function optionHtml(v: string | { ms: string; en: string }, lang: PaperLang): string {
  // " | " separates the rows of a table-style option (e.g. manipulated /
  // responding / constant variables); print each on its own line.
  const t = (x: string) => esc(x).replace(/ \| /g, "<br>");
  if (typeof v === "string") return t(lang === "both" ? v : optionText(v, lang));
  if (lang === "both") return `${t(v.ms)}<br><span class="en">${t(v.en)}</span>`;
  return t(v[lang]);
}

const paperSubject = (paper: PaperDraft) => subjectName(subjectOf(paper.ids[0] ?? "") ?? "fizik", "ms");
const defaultTitle = (paper: PaperDraft) => `Latihan ${paperSubject(paper)}`;

/** "1 jam 15 minit / 1 hour 15 minutes" */
function duration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  const ms = [h ? `${h} jam` : "", m ? `${m} minit` : ""].filter(Boolean).join(" ");
  const en = [h ? `${h} ${h === 1 ? "hour" : "hours"}` : "", m ? `${m} minutes` : ""].filter(Boolean).join(" ");
  return `${ms} / ${en}`;
}

/** With `exam`, marks count only the questions a student answers. */
function header(paper: PaperDraft, qs: Question[], heading: string, exam?: ExamFormat): string {
  const marks = exam?.marks ?? qs.reduce((s, q) => s + questionMarks(q), 0);
  return `
    ${paper.subtitle ? `<div class="school">${esc(paper.subtitle)}</div>` : ""}
    <h1>${esc(heading)}</h1>
    <div class="meta">${esc(paperSubject(paper))} · ${qs.length} soalan / questions · ${marks} markah / marks${exam ? ` · ${duration(exam.minutes)}` : ""}</div>`;
}

/** Room to answer, by marks: ruled lines, or blank space for maths working. */
function answerSpace(q: Question, marks: number): string {
  const lines = Math.min(12, Math.max(2, marks + 1));
  if (subjectOf(q.id) === "matematik-tambahan") return `<div style="height:${lines * 26}pt"></div>`;
  return `<div style="margin-bottom:6pt">${`<div class="rule"></div>`.repeat(lines)}</div>`;
}

/** A section's heading, printed above its first question. */
function sectionHtml(exam: ExamFormat | undefined, index: number, lang: PaperLang): string {
  const sec = exam?.sections.find((x) => x.from === index + 1);
  if (!sec) return "";
  const rule = sectionRule(sec);
  const name = sec.key ? { ms: `Bahagian ${sec.key}`, en: `Section ${sec.key}` } : null;
  const title = name ? (lang === "both" ? `${name.ms} / <span class="en">${name.en}</span>` : name[lang]) : "";
  return `<div class="sec">${title ? `<b>${title}</b> [${sec.marks} ${lang === "en" ? "marks" : "markah"}]` : ""}${bi(rule, lang)}</div>`;
}

/** `exam` prints the paper in sections, with the time and marks of a real one. */
export async function questionPaperHtml(paper: PaperDraft, exam?: ExamFormat): Promise<string> {
  // Full records (text, options, figures) come from Supabase or the cache.
  const full = await loadFull(paper.ids, getQuestion);
  const qs = paper.ids.map((id) => full[id]).filter((q): q is Question => !!q);
  const lang = paper.lang;
  const blocks: string[] = [];
  for (let i = 0; i < qs.length; i++) {
    const q = qs[i];
    const figs: string[] = [];
    for (const row of layoutFigures(q.figures, q.type === "mcq" ? figureRoom(q, lang) : undefined)) {
      const imgs: string[] = [];
      for (const { fig, width, height } of row) {
        const src = await imageSrc(fig.key ?? "");
        if (src) imgs.push(`<img src="${src}" style="width:${width.toFixed(1)}pt;height:${height.toFixed(1)}pt">`);
      }
      if (imgs.length) figs.push(`<div class="figs">${imgs.join("")}</div>`);
    }
    let opts = "";
    if (q.type === "mcq" && q.options) {
      const items = Object.entries(q.options)
        .map(([k, v]) => `<div class="opt"><b>${k}</b><span>${optionHtml(v, lang)}</span></div>`)
        .join("");
      opts = `<div class="opts c${optionColumns(q, lang)}">${items}</div>`;
    }
    let parts = "";
    if (q.type === "structured" && q.parts) {
      parts = q.parts
        .map(
          (p) =>
            `<div class="part"><b>${esc(p.label)}</b><div>${bi(p.stem, lang)}</div><span class="m">[${p.marks}]</span></div>${exam ? answerSpace(q, p.marks) : `<div class="lines"></div>`}`
        )
        .join("");
    }
    blocks.push(`${sectionHtml(exam, i, lang)}
      <div class="q ${q.type}">
        <div class="num">${i + 1}</div>
        <div class="body">
          ${bi(q.stem, lang)}
          ${figs.join("")}
          ${opts}
          ${parts}
          ${paper.showSources ? `<div class="src">${esc(sourceLabel(q))}</div>` : ""}
        </div>
      </div>`);
  }

  const instr = paper.instructions && !exam
    ? `<div class="instr">${bi(
        {
          ms: "Jawab semua soalan. Bagi setiap soalan objektif, pilih satu jawapan sahaja.",
          en: "Answer all questions. For each objective question, choose one answer only.",
        },
        lang
      )}</div>`
    : "";

  return `<!doctype html><html><head><meta charset="utf-8"><style>${BASE_CSS}</style></head><body${exam ? ` class="exam"` : ""}>
    ${header(paper, qs, paper.title || defaultTitle(paper), exam)}
    <div class="nameline"><span>Nama / Name: ____________________________</span><span>Kelas / Class: ________</span><span>Markah: ____</span></div>
    ${instr}
    ${blocks.join("")}
  </body></html>`;
}

export async function answerSchemeHtml(paper: PaperDraft, exam?: ExamFormat): Promise<string> {
  // Full records (text, options, figures) come from Supabase or the cache.
  const full = await loadFull(paper.ids, getQuestion);
  const qs = paper.ids.map((id) => full[id]).filter((q): q is Question => !!q);
  const lang: "ms" | "en" = paper.lang === "en" ? "en" : "ms";
  const quick = qs
    .map((q, i) => `<div><b>${i + 1}.</b> ${q.type === "mcq" ? esc(q.answer ?? "–") : "*"}</div>`)
    .join("");

  const rows = qs
    .map((q, i) => {
      const notes = q.footnotes
        .map(
          (f) =>
            `<div class="note"><b>${esc(FOOTNOTE_LABEL[f.type]?.[lang] ?? f.type)}:</b> ${esc(textIn(f.text, lang))}${
              f.expected ? ` (${lang === "ms" ? "jangkaan" : "expected"}: ${esc(f.expected)})` : ""
            }</div>`
        )
        .join("");
      let answer = "–";
      if (q.type === "mcq" && q.answer && q.options) {
        const t = q.options[q.answer];
        answer = `${esc(q.answer)}`;
        const detail = t ? optionText(t, lang) : "";
        return `<tr><td>${i + 1}</td><td class="ans">${answer}</td><td>${esc(detail)}${notes}</td><td>${esc(
          tagName(q.topic, lang)
        )}<div class="src">${esc(sourceLabel(q))}</div></td></tr>`;
      }
      const parts = (q.parts ?? [])
        .map((p) => {
          const sa = (p.suggested_answer ?? [])
            .map((a) => (typeof a === "string" ? a : textIn(a, lang)))
            .map((a) => `<li>${esc(a)}</li>`)
            .join("");
          return `<div><b>${esc(p.label)}</b> [${p.marks}]<ul style="margin:2pt 0 4pt 14pt;padding:0">${sa}</ul></div>`;
        })
        .join("");
      return `<tr><td>${i + 1}</td><td class="ans">*</td><td>${parts}${notes}</td><td>${esc(
        tagName(q.topic, lang)
      )}<div class="src">${esc(sourceLabel(q))}</div></td></tr>`;
    })
    .join("");

  return `<!doctype html><html><head><meta charset="utf-8"><style>${BASE_CSS}</style></head><body>
    ${header(paper, qs, `Skema Jawapan · ${paper.title || defaultTitle(paper)}`, exam)}
    <div class="grid">${quick}</div>
    <table><thead><tr><th style="width:24pt">No.</th><th>Jawapan</th><th>${
      lang === "ms" ? "Pilihan / catatan" : "Option / notes"
    }</th><th style="width:130pt">Topik / sumber</th></tr></thead><tbody>${rows}</tbody></table>
  </body></html>`;
}

/** expo-print's web build ignores `html` and prints the whole app page,
 * so on web the paper goes into a hidden iframe and that is printed. */
function printHtmlOnWeb(html: string, title: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const doc = (globalThis as unknown as { document?: Document }).document;
    if (!doc) return reject(new Error("Printing isn't available here."));
    const frame = doc.createElement("iframe");
    frame.setAttribute("aria-hidden", "true");
    Object.assign(frame.style, { position: "fixed", right: "0", bottom: "0", width: "0", height: "0", border: "0" });
    doc.body.appendChild(frame);
    const w = frame.contentWindow;
    const d = frame.contentDocument;
    if (!w || !d) return reject(new Error("Printing isn't available here."));
    d.open();
    d.write(html.replace("<head>", `<head><title>${esc(title)}</title>`));
    d.close();
    const imgs = Array.from(d.images);
    Promise.all(
      imgs.map((img) => (img.complete ? Promise.resolve() : new Promise((r) => ((img.onload = r), (img.onerror = r)))))
    ).then(() => {
      w.focus();
      w.print();
      setTimeout(() => frame.remove(), 1000);
      resolve();
    });
  });
}

function safeName(s: string): string {
  return (s || "Latihan").replace(/[^\w\- ]+/g, "").trim().replace(/\s+/g, "-") || "paper";
}

/** Renders and shares one PDF. Resolves true once it was handed to the
 * share sheet / print dialog. */
export async function exportPdf(html: string, fileTitle: string): Promise<boolean> {
  if (Platform.OS === "web") {
    await printHtmlOnWeb(html, fileTitle);
    return true;
  }
  const { uri } = await Print.printToFileAsync({ html });
  const target = `${FileSystem.cacheDirectory}${safeName(fileTitle)}.pdf`;
  await FileSystem.deleteAsync(target, { idempotent: true });
  await FileSystem.moveAsync({ from: uri, to: target });
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(target, { mimeType: "application/pdf", UTI: "com.adobe.pdf", dialogTitle: fileTitle });
  } else {
    await Print.printAsync({ uri: target });
  }
  return true;
}

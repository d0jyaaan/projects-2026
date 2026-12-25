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
} from "./bank";
import { PaperDraft, PaperLang } from "./PracticeContext";
import { loadFull } from "./remote";

function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

const imageCache = new Map<string, string>();

async function imageSrc(key: string): Promise<string | null> {
  const fig = figureAsset(key);
  if (!fig) return null;
  if (imageCache.has(key)) return imageCache.get(key)!;
  let src: string;
  if (Platform.OS === "web") {
    src = fig.uri;
  } else {
    // WebView-based printing can't always fetch remote images in time, so
    // download each figure once and inline it.
    // A failed download (offline, bad file) leaves that figure out of the
    // PDF instead of failing the whole paper.
    try {
      const local = `${FileSystem.cacheDirectory}qbank-${key}.png`;
      const info = await FileSystem.getInfoAsync(local);
      if (!info.exists) {
        const res = await FileSystem.downloadAsync(fig.uri, local);
        if (res.status !== 200) {
          await FileSystem.deleteAsync(local, { idempotent: true });
          return null;
        }
      }
      const b64 = await FileSystem.readAsStringAsync(local, { encoding: FileSystem.EncodingType.Base64 });
      src = `data:image/png;base64,${b64}`;
    } catch {
      return null;
    }
  }
  imageCache.set(key, src);
  return src;
}

function bi(text: { ms: string; en: string }, lang: PaperLang, tag = "div"): string {
  if (lang === "both") {
    return `<${tag}>${esc(text.ms)}</${tag}><${tag} class="en">${esc(text.en)}</${tag}>`;
  }
  return `<${tag}>${esc(text[lang])}</${tag}>`;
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
  .en { font-style: italic; color: #333; }
  .q { display: flex; gap: 8pt; margin: 0 0 13pt; page-break-inside: avoid; break-inside: avoid; }
  .num { width: 18pt; flex: none; font-weight: bold; }
  .body { flex: 1; min-width: 0; }
  .fig { text-align: center; margin: 6pt 0; }
  .fig img { max-width: 78%; max-height: 220pt; }
  .optfig img { max-width: 70%; max-height: 420pt; }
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

function optionColumns(q: Question, lang: PaperLang): string {
  const texts = Object.values(q.options ?? {}).map((v) =>
    typeof v === "string" ? v : lang === "both" ? `${v.ms} ${v.en}` : v[lang]
  );
  const longest = Math.max(0, ...texts.map((t) => t.length));
  return longest <= 14 ? "c4" : longest <= 40 ? "c2" : "c1";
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

function header(paper: PaperDraft, qs: Question[], heading: string): string {
  const marks = qs.reduce((s, q) => s + questionMarks(q), 0);
  return `
    ${paper.subtitle ? `<div class="school">${esc(paper.subtitle)}</div>` : ""}
    <h1>${esc(heading)}</h1>
    <div class="meta">${esc(paperSubject(paper))} · ${qs.length} soalan / questions · ${marks} markah / marks</div>`;
}

export async function questionPaperHtml(paper: PaperDraft): Promise<string> {
  // Full records (text, options, figures) come from Supabase or the cache.
  const full = await loadFull(paper.ids, getQuestion);
  const qs = paper.ids.map((id) => full[id]).filter((q): q is Question => !!q);
  const lang = paper.lang;
  const blocks: string[] = [];
  for (let i = 0; i < qs.length; i++) {
    const q = qs[i];
    const figs: string[] = [];
    for (const f of q.figures.filter((f) => f.role === "stem")) {
      const src = await imageSrc(f.key ?? "");
      if (src) figs.push(`<div class="fig"><img src="${src}"></div>`);
    }
    const optFigs: string[] = [];
    for (const f of q.figures.filter((f) => f.role === "options")) {
      const src = await imageSrc(f.key ?? "");
      if (src) optFigs.push(`<div class="fig optfig"><img src="${src}"></div>`);
    }
    let opts = "";
    if (q.type === "mcq" && q.options) {
      const items = Object.entries(q.options)
        .map(([k, v]) => `<div class="opt"><b>${k}</b><span>${optionHtml(v, lang)}</span></div>`)
        .join("");
      opts = `${optFigs.join("")}<div class="opts ${optionColumns(q, lang)}">${items}</div>`;
    }
    let parts = "";
    if (q.type === "structured" && q.parts) {
      parts = q.parts
        .map(
          (p) =>
            `<div class="part"><b>${esc(p.label)}</b><div>${bi(p.stem, lang)}</div><span class="m">[${p.marks}]</span></div><div class="lines"></div>`
        )
        .join("");
    }
    blocks.push(`
      <div class="q">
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

  const instr = paper.instructions
    ? `<div class="instr">${bi(
        {
          ms: "Jawab semua soalan. Bagi setiap soalan objektif, pilih satu jawapan sahaja.",
          en: "Answer all questions. For each objective question, choose one answer only.",
        },
        lang
      )}</div>`
    : "";

  return `<!doctype html><html><head><meta charset="utf-8"><style>${BASE_CSS}</style></head><body>
    ${header(paper, qs, paper.title || defaultTitle(paper))}
    <div class="nameline"><span>Nama / Name: ____________________________</span><span>Kelas / Class: ________</span><span>Markah: ____</span></div>
    ${instr}
    ${blocks.join("")}
  </body></html>`;
}

export async function answerSchemeHtml(paper: PaperDraft): Promise<string> {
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
            `<div class="note"><b>${esc(FOOTNOTE_LABEL[f.type]?.[lang] ?? f.type)}:</b> ${esc(f.text[lang])}${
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
            .map((a) => (typeof a === "string" ? a : a[lang]))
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
    ${header(paper, qs, `Skema Jawapan · ${paper.title || defaultTitle(paper)}`)}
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

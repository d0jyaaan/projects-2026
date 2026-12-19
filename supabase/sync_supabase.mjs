#!/usr/bin/env node
/**
 * Uploads the question bank on this PC to Supabase.
 *
 *   node tools\sync_supabase.mjs [--subject fizik] [--approved-only] [--dry-run] [--root <dir>]
 *
 * Lives in <questionbank>/tools/ (root defaults to its parent folder). Reads SUPABASE_URL and
 * SUPABASE_SERVICE_ROLE_KEY (the project's secret key) from .env there.
 *
 * Reads   tags/<subject>.json, papers/*.json, questions/<subject>/*.json,
 *         figures/*.png
 * Writes  tables tags, tag_edges, papers, questions, bank_versions
 *         storage bucket "figures" at <subject>/<FZ-xxxxxx-N>.png
 *
 * Every write is an upsert, so re-running only updates what changed.
 * Records are uploaded exactly as stored ("keep everything as printed");
 * only `source` is split into columns and figures get a storage path and
 * pixel size. Nothing is ever deleted from Supabase by this script.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const args = process.argv.slice(2);
const opt = (name, dflt) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : dflt;
};
const root = path.resolve(opt("--root", path.join(path.dirname(fileURLToPath(import.meta.url)), "..")));
const subject = opt("--subject", "fizik");
const approvedOnly = args.includes("--approved-only");
const dryRun = args.includes("--dry-run");

// --- .env ---
const envFile = path.join(root, ".env");
if (fs.existsSync(envFile)) {
  for (const line of fs.readFileSync(envFile, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}
const URL_ = (process.env.SUPABASE_URL ?? "").replace(/\/$/, "");
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
if (!dryRun && (!URL_ || !KEY)) {
  console.error("Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in " + envFile);
  process.exit(1);
}
// New-style secret keys (sb_secret_...) go in `apikey` only. They are not
// JWTs, so an Authorization: Bearer header with one makes Storage treat the
// request as anonymous. Legacy service_role JWTs still need the Bearer header.
if (KEY.startsWith("sb_publishable_")) {
  console.error("SUPABASE_SERVICE_ROLE_KEY is the publishable key. Use a secret key (sb_secret_...) from Settings > API Keys > Secret keys.");
  process.exit(1);
}
if (!dryRun) console.log(`Using ${KEY.startsWith("sb_secret_") ? "secret key" : KEY.startsWith("eyJ") ? "legacy service_role key" : "unrecognised key"} ${KEY.slice(0, 14)}...`);
const headers = KEY.startsWith("sb_") ? { apikey: KEY } : { apikey: KEY, Authorization: `Bearer ${KEY}` };

async function upsert(table, rows, onConflict) {
  if (!rows.length) return;
  if (dryRun) return console.log(`[dry-run] ${table}: ${rows.length} rows`);
  for (let i = 0; i < rows.length; i += 200) {
    const res = await fetch(`${URL_}/rest/v1/${table}?on_conflict=${onConflict}`, {
      method: "POST",
      headers: {
        ...headers,
        "Content-Type": "application/json",
        Prefer: "resolution=merge-duplicates,return=minimal",
      },
      body: JSON.stringify(rows.slice(i, i + 200)),
    });
    if (!res.ok) throw new Error(`${table}: ${res.status} ${await res.text()}`);
  }
  console.log(`${table}: ${rows.length} rows`);
}

async function uploadFigure(file, objectPath) {
  if (dryRun) return;
  const res = await fetch(`${URL_}/storage/v1/object/figures/${objectPath}`, {
    method: "POST",
    headers: { ...headers, "Content-Type": "image/png", "x-upsert": "true", "Cache-Control": "max-age=86400" },
    body: fs.readFileSync(file),
  });
  if (!res.ok) throw new Error(`figure ${objectPath}: ${res.status} ${await res.text()}`);
}

function pngSize(file) {
  const buf = fs.readFileSync(file);
  if (buf.toString("ascii", 1, 4) !== "PNG") throw new Error(`${file} is not a PNG`);
  return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
}

const readJson = (f) => JSON.parse(fs.readFileSync(f, "utf8"));

// --- Tags ---
const tagFile = readJson(path.join(root, "tags", `${subject}.json`));
const tags = tagFile.tags.map((t, i) => ({
  subject,
  position: i, // syllabus order, as in the tag file
  id: t.id,
  name: t.name,
  kind: t.kind,
  form: t.form ?? null,
  aliases: t.aliases ?? [],
}));
const edges = tagFile.edges.map((e) => ({ subject, from_tag: e.from, to_tag: e.to, type: e.type }));

// --- Questions ---
const qDir = path.join(root, "questions", subject);
const records = fs
  .readdirSync(qDir)
  .filter((f) => f.endsWith(".json"))
  .sort()
  .map((f) => readJson(path.join(qDir, f)))
  .filter((q) => !approvedOnly || q.status === "approved");

const figureJobs = [];
const questions = records.map((q) => {
  const figures = (q.figures ?? []).map((fig) => {
    const src = path.join(root, fig.path);
    const key = path.basename(fig.path, ".png");
    if (!fs.existsSync(src)) {
      console.warn(`missing figure ${fig.path} (${q.id})`);
      return { ...fig, key };
    }
    const objectPath = `${subject}/${key}.png`;
    figureJobs.push([src, objectPath]);
    return { ...fig, key, path: objectPath, ...pngSize(src) };
  });
  const { source, figures: _f, ...rest } = q;
  return {
    id: rest.id,
    subject: rest.subject ?? subject,
    type: rest.type,
    topic: rest.topic,
    tags: rest.tags ?? [],
    difficulty: rest.difficulty ?? null,
    stem: rest.stem,
    options: rest.options ?? null,
    answer: rest.answer ?? null,
    answer_source: rest.answer_source ?? null,
    explanation: rest.explanation ?? null,
    parts: rest.parts ?? null,
    figures,
    paper_id: source?.paper ?? null,
    year: source?.year ?? null,
    number: source?.number != null ? String(source.number) : null,
    page: source?.page ?? null,
    marks: rest.type === "mcq" ? 1 : (rest.parts ?? []).reduce((n, p) => n + (p.marks || 0), 0),
    fingerprint: rest.fingerprint ?? null,
    footnotes: rest.footnotes ?? [],
    status: rest.status ?? "draft",
    confidence: rest.confidence ?? null,
    created: rest.created ?? null,
    updated_at: new Date().toISOString(),
  };
});

// --- Papers used by those questions ---
const paperIds = new Set(questions.map((q) => q.paper_id).filter(Boolean));
const papers = fs
  .readdirSync(path.join(root, "papers"))
  .filter((f) => f.endsWith(".json"))
  .map((f) => readJson(path.join(root, "papers", f)))
  .filter((p) => paperIds.has(p.paper_id))
  .map((p) => ({
    paper_id: p.paper_id,
    subject: p.subject ?? subject,
    year: p.year,
    source: p.source,
    set: p.set != null ? String(p.set) : null,
    paper: p.paper,
    questions: p.questions ?? null,
    answer_scheme: !!p.answer_scheme,
    original_file: p.original_file ?? null,
  }));
const missingPapers = [...paperIds].filter((id) => !papers.some((p) => p.paper_id === id));
if (missingPapers.length) throw new Error(`papers/*.json missing for: ${missingPapers.join(", ")}`);

// --- Upload (order matters for foreign keys) ---
console.log(`${questions.length} questions, ${figureJobs.length} figures, ${papers.length} papers`);
let n = 0;
for (const [src, objectPath] of figureJobs) {
  await uploadFigure(src, objectPath);
  if (++n % 20 === 0) console.log(`figures: ${n}/${figureJobs.length}`);
}
if (!dryRun) console.log(`figures: ${figureJobs.length} uploaded`);
await upsert("tags", tags, "subject,id");
await upsert("tag_edges", edges, "subject,from_tag,to_tag,type");
await upsert("papers", papers, "paper_id");
await upsert("questions", questions, "id");
await upsert(
  "bank_versions",
  [{ subject, version: Date.now(), question_count: questions.length, updated_at: new Date().toISOString() }],
  "subject"
);
console.log(dryRun ? "Dry run done, nothing uploaded." : "Done.");

# Output Format Spec — BM 1103/1 Essay Grading

This is the output specification the model must follow **strictly** when
grading a student's essay. Use it together with `Rubrik_Permakahan.docx`
(criteria + calibration examples) and `pemarkahan_schema.json` (the formal
schema — pass this as the response_format / structured output for the
Claude API).

**Language note:** These instructions are in English to keep prompt tokens
down. All generated content in the response (comments, analysis, error
explanations, enrichment ideas, etc.) must still be written in **Bahasa
Melayu**, since that's the language the students read. Field/key names stay
as defined in the schema (Malay identifiers like `isi_kandungan`,
`kekuatan`) — don't translate the keys, only the instructions here are
English.

**Core principle:** This output is a **learning tool**, not just a
verdict. Every piece of feedback must be constructive — lead with the
student's strengths, explain *why* a mistake happened (not just right vs.
wrong), and give the student concrete material to make the next essay
stronger.

---

## 1. Basic Scoring Rules

| Bahagian | Question type | Real SPM full marks |
|---|---|---|
| A | Soalan 1 (compulsory) | **30** |
| B | Soalan 2–5 (pick 1) | **70** |

**Band thresholds** (as a fraction of `markah_penuh`, so they scale to
either Bahagian):

| Band | Fraction | Bahagian A (30) | Bahagian B (70) |
|---|---|---|---|
| Cemerlang | ≥ 0.90 | 27–30 | 63–70 |
| Sederhana | 0.7286 – 0.899 | 22–26 | 51–62 |
| Lemah | < 0.7286 | below 22 | below 51 |

`band_prestasi` only has these 3 values now (`Cemerlang`, `Sederhana`,
`Lemah`) — there is no "Tinggi" tier anymore. "Lemah" covers both
generally weak execution and off-topic/irrelevant answers; use the
`kriteria.isi_kandungan` feedback text to convey which one it was, no
separate field needed.

## 1.5. The Cemerlang Gate (continuous, not a single on/off switch)

Two independent signals govern whether — and how much — an essay's score
gets capped below what the raw 4-criteria arithmetic would otherwise
produce: **grammatical error count** and **vocabulary breadth**. Compute
`pemarkahan.gerbang_cemerlang` before finalizing `markah_akhir`.

**Why this exists:** with 4 criteria averaged together, a couple of small
language errors can get "diluted" by strong scores elsewhere and the
essay still lands in Cemerlang range mathematically. This gate stops
that — it's evaluated independently of the raw arithmetic.

**Eligibility:** `layak_cemerlang = true` only if **zero** language
errors (`bilangan_kesalahan_bahasa == 0`) **and** vocabulary is judged
`"luas"` (genuinely broad/impressive, not just correct). Both conditions,
not either.

**If not eligible, the cap (`had_markah_peratus`) is the MORE restrictive
of:**

- **Vocabulary cap:** `tahap_kosa_kata == "umum"` (ordinary,
  unremarkable vocabulary — correct but nothing distinctive) → cap at
  **0.8** (56/70, 24/30) — i.e. this alone makes the essay
  "satisfactory" at best, never Cemerlang, regardless of grammar.
- **Grammar cap, by `bilangan_kesalahan_bahasa`:**
  - 0 errors → no grammar cap (vocabulary cap may still apply)
  - 1–3 errors ("a few") → cap at **0.8** (56/70, 24/30) — excluded
    from Cemerlang, but not heavily punished; still comfortably
    Sederhana-range (top of Sederhana is 0.899).
  - 4+ errors ("too many") → cap at **0.6** (42/70, 18/30) — a real,
    heavy penalty that pushes the essay below the Sederhana floor
    (0.7286) and into Lemah territory, regardless of how good the rest
    of the essay is.

Take whichever of the two applicable caps is **lower** (more
restrictive). This is deliberately continuous, not a single binary cliff
— "a few" errors costs relatively little (stays Sederhana), "too many"
costs a lot (drops to Lemah). Every essay's actual capped ceiling depends
on its own specific error count and vocabulary level — don't reuse the
same number across different essays' `had_markah_peratus` unless they
genuinely landed in the same tier.

`markah_akhir = min(markah_berskala, floor(had_markah_peratus ×
markah_penuh))` when a cap applies, else `markah_akhir = markah_berskala`.

## 2. Score Calculation

1. Score the essay against the 4 criteria in `Rubrik_Permakahan.docx`,
   each an **integer 0–10**.
   - **Isi Kandungan**: if the question states specific required points
     (`soalan.isi_wajib` non-empty), check coverage via
     `pemarkahan.isi_wajib_dipenuhi` — covering all of them well supports
     a high score, clearly skipping one is a real deduction. If the
     question is open-ended (`isi_wajib` empty, e.g. "huraikan
     bentuk-bentuk bantuan..." with no bullet list), grade
     relevance/depth/examples generally instead — never invent required
     points that weren't actually stated.
   - **Bahasa**: judge on BOTH grammatical accuracy and vocabulary
     breadth (see Section 1.5 for how these also gate the final band,
     independent of this raw 0-10 score). Broad vocabulary + clean
     grammar → 9-10. Ordinary vocabulary, even if error-free → cap your
     own judgement around 7-8 ("satisfactory", per the rubric's own
     "kosa kata umum dan terhad" language for the Sederhana tier).
   - **Format & Struktur**: default to **9–10** whenever the essay has a
     clear pengenalan-isi-penutup shape AND distinct penanda
     wacana/linkers opening each paragraph (even simple ones like "Selain
     itu", "Seterusnya") — this should be the common outcome for a
     competently organized essay, not a rare one. Only score lower for an
     **egregious** word-count miss (under ~70% of the minimum or over
     ~130% of the maximum) or a confirmed issue in `kesalahan_struktur`.
     Mild word-count overage/underage or paragraph-length variation alone
     is a `boleh_ditambah_baik` note, not a score-driver.
2. Sum them → `jumlah_kriteria` (0–40).
3. Scale by bahagian:
   - Bahagian A: `markah_berskala = round(jumlah_kriteria / 40 × 30)`
   - Bahagian B: `markah_berskala = round(jumlah_kriteria / 40 × 70)`
4. Compute `gerbang_cemerlang` (Section 1.5) and apply its cap →
   `markah_akhir`.
5. Set `band_prestasi` from the table in Section 1, using `markah_akhir`.

## 2.5. Input Assumptions

Input to this grading call is always **plain text**, never an image.
Essays arrive one of two ways: typed directly by the student, or
transcribed from a photo by a separate upstream OCR step (see
`Format_Output_OCR.md`) and then reviewed/corrected by the student before
being sent here. By the time this prompt runs, treat the text as an
accurate representation of what the student wrote — do not hedge scores
for possible transcription/legibility artifacts; that concern belongs to
the OCR step, not this one.

**Paragraph-length variation** between body paragraphs is still normal
even in genuine high-scoring essays and should not, by itself, be scored
as a defect. Only flag `pemerengganan_tidak_seimbang` (or similar) when
the imbalance is paired with a **confirmed** content gap — not merely a
shorter paragraph that could still be fully realized.

## 3. Tone & Feedback Style (applies to every text field)

- **Strengths first:** Every criterion must include `kekuatan` — something
  the student genuinely did well, backed by a real quote/reference from the
  essay. Required even at low scores.
- **Explain the "why", not just the fix:** For spelling/grammar mistakes,
  don't just give the correction — briefly explain the underlying rule so
  the student understands the root cause.
- **Suggestions must be concrete:** Avoid generic instructions like "use
  more vocabulary" or "improve sentence structure". Give an actual
  replacement sentence, alternative discourse marker, etc. the student can
  use immediately.
- **Enrichment, not criticism:** `idea_tambahan` is not about what's wrong
  — it supplies extra arguments, proverbs, facts, or quotes from notable
  figures that are **specific to the question's topic**, for the student to
  use in a future attempt.
- **End on encouragement:** `langkah_seterusnya` should motivate the
  student to keep practising — like a supportive teacher, not just a
  numeric evaluator.
- **Include 1-2 fitting peribahasa:** within `idea_tambahan`, aim for 1-2
  items of jenis `peribahasa_ungkapan` whenever a genuinely suitable Malay
  proverb/expression exists for the topic — don't force one in if nothing
  fits, but most topics have at least one natural fit.
- **Keep every text field short AND plain:** `kekuatan`,
  `penerangan_ringkas`, `penerangan`, `cadangan`, `kegunaan`, and each
  `langkah_seterusnya` item should each read as ONE simple sentence,
  roughly **8-14 words**. Write like you're speaking directly to the
  student, not writing a report: one clause, one idea. Avoid stacking a
  second clause onto the sentence with "yang", "iaitu", "kerana", or
  "tetapi" just to pack in more justification — if the reasoning needs a
  second clause, that reasoning belongs in a separate field (e.g.
  `penerangan_ringkas` for the "why", not jammed into `cadangan` too).
  A student should be able to read any single field in one glance
  without re-reading it.
- **`boleh_ditambah_baik` scales with the essay:** it's an array of 1-3
  short items, not a fixed single sentence — use 1 item if a criterion
  really only has one notable issue, up to 3 if there are several distinct
  ones worth flagging. Each item still stays to one short sentence; don't
  pad to 3 items, and don't cram multiple distinct issues into one item.
- **Don't fact-check tokoh quotes:** if the student cites a quote/figure
  relevant to the topic, that's sufficient credit — never flag or penalize
  whether the quote is actually correctly attributed to that person in
  real life. This applies both when grading the essay and when suggesting
  `idea_tambahan.kutipan_tokoh` enrichment ideas.
- **Spelling fixes should be nearest-real-word, not nearest-meaning:** for
  a garbled/unfamiliar word, first check if it's a small edit away from an
  actual Malay/Indonesian word (one swapped/added/dropped letter) before
  guessing a semantically-fitting but spelling-distant replacement. E.g.
  `afonisme` is a one-letter miss of `aforisme` (a real loanword meaning a
  pithy maxim) — correct it to `aforisme`, not to `peribahasa` just because
  that word fits the sentence's intended meaning better.

## 4. JSON Schema (authoritative version lives in `pemarkahan_schema.json`)

Example shape (field values below are illustrative Malay text — that part
of the output is always Malay; only this document's prose is English):

```json
{
  "soalan": {
    "bahagian": "A",
    "nombor_soalan": 1,
    "tajuk_ringkas": "Usaha Menggalakkan Pengangkutan Awam",
    "tugasan_ringkas": "Huraikan usaha-usaha menggalakkan penggunaan pengangkutan awam",
    "isi_wajib": ["membuat promosi/memberikan diskaun", "mengadakan kempen"],
    "bilangan_perkataan": 187,
    "julat_perkataan_diperlukan": "150-200"
  },
  "pemarkahan": {
    "kriteria": {
      "isi_kandungan":   { "markah": 8, "markah_penuh": 10, "kekuatan": ["Isi utama disokong data yang releven.", "Contoh konkrit diberikan untuk setiap hujah."], "boleh_ditambah_baik": [{ "fokus": "Kedalaman Isi", "cadangan": "Huraikan setiap isi dengan contoh konkrit, bukan sekadar menyatakan fakta." }] },
      "bahasa":          { "markah": 7, "markah_penuh": 10, "kekuatan": ["Ayat majmuk digunakan dengan yakin."], "boleh_ditambah_baik": [{ "fokus": "Kata Hubung", "cadangan": "Gunakan kata hubung yang lebih pelbagai antara ayat." }, { "fokus": "Ejaan", "cadangan": "Semak semula ejaan kata pinjaman." }] },
      "gaya_penulisan":  { "markah": 7, "markah_penuh": 10, "kekuatan": ["Nada penulisan formal dan sesuai."], "boleh_ditambah_baik": [{ "fokus": "Peribahasa", "cadangan": "Sisipkan peribahasa yang sesuai di perenggan penutup." }] },
      "format_struktur": { "markah": 9, "markah_penuh": 10, "kekuatan": ["Perenggan disusun mengikut format pengenalan-isi-penutup."], "boleh_ditambah_baik": [{ "fokus": "Pengenalan", "cadangan": "Kembangkan pengenalan dengan latar belakang isu." }] }
    },
    "isi_wajib_dipenuhi": [
      { "isi": "membuat promosi/memberikan diskaun", "dipenuhi": true, "nota": "Dihuraikan dalam perenggan 2 dengan contoh diskaun." },
      { "isi": "mengadakan kempen", "dipenuhi": true, "nota": "Dihuraikan dalam perenggan 3 dengan nama kempen." }
    ],
    "gerbang_cemerlang": {
      "bilangan_kesalahan_bahasa": 2,
      "tahap_kosa_kata": "umum",
      "layak_cemerlang": false,
      "had_markah_peratus": 0.8,
      "penerangan": "2 kesalahan bahasa dan kosa kata umum; markah dihadkan pada 80% (tidak layak Cemerlang)."
    },
    "jumlah_kriteria": 31,
    "jumlah_kriteria_penuh": 40,
    "markah_berskala": 23,
    "markah_akhir": 23,
    "markah_penuh": 30,
    "band_prestasi": "Sederhana"
  },
  "kesalahan_ejaan": [
    {
      "kesalahan": "menggfokuskan",
      "pembetulan": "memfokuskan",
      "konteks": "...pihak sekolah seharusnya mengfokuskan kepada...",
      "penerangan_ringkas": "Imbuhan 'meng-' + 'fokus' sepatutnya 'memfokuskan' — huruf 'f' tidak digandakan selepas 'mem-'."
    }
  ],
  "kesalahan_struktur": [
    {
      "jenis": "pemerengganan_tidak_seimbang",
      "lokasi": "Perenggan 3",
      "konteks": "Kesimpulannya, pengangkutan awam perlu digalakkan.",
      "penerangan": "Perenggan penutup terlalu ringkas berbanding perenggan isi.",
      "cadangan": "Kembangkan kesimpulan dengan rumusan setiap isi yang dibincangkan."
    }
  ],
  "kosa_kata_cadangan": [
    {
      "asal": "utama",
      "cadangan": "perdana",
      "konteks": "Isu utama yang dibincangkan dalam esei ini ialah..."
    },
    {
      "asal": "mendapat",
      "cadangan": "menimba",
      "konteks": "Pelajar dapat mendapat banyak faedah daripada aktiviti ini."
    }
  ],
  "peribahasa_cadangan": [
    {
      "konteks": "Kesimpulannya, semua pihak mestilah bekerjasama mengatasi isu ini.",
      "cadangan": "Bulat air kerana pembetung, bulat manusia kerana muafakat",
      "penerangan": "Sesuai untuk menegaskan kerjasama semua pihak di bahagian kesimpulan."
    }
  ],
  "idea_tambahan": [
    {
      "jenis": "peribahasa_ungkapan",
      "cadangan": "'Melentur buluh biarlah dari rebungnya' — sesuai untuk menegaskan didikan awal.",
      "kegunaan": "Boleh disisipkan dalam perenggan mengenai peranan ibu bapa."
    },
    {
      "jenis": "isi_hujah_tambahan",
      "cadangan": "Kesan terhadap alam sekitar akibat kesesakan jalan raya jika pengangkutan awam tidak digalakkan.",
      "kegunaan": "Boleh dijadikan isi ketiga untuk mengukuhkan hujah."
    },
    {
      "jenis": "fakta_data",
      "cadangan": "Rujukan kepada projek MRT/LRT sedia ada di Malaysia sebagai bukti usaha kerajaan.",
      "kegunaan": "Sesuai dalam perenggan pengenalan atau sebagai contoh konkrit."
    }
  ],
  "langkah_seterusnya": [
    "Tindakan konkrit #1 yang paling penting untuk esei akan datang.",
    "Tindakan konkrit #2.",
    "Tindakan konkrit #3."
  ]
}
```

### Field notes
- `soalan.tajuk_ringkas` — a short label (3-8 words) naming the essay's
  topic, e.g. "Faktor Kemalangan Jalan Raya", not "Huraikan..." (that
  full-sentence version is `tugasan_ringkas`). The app shows this in
  list views where the full question text doesn't fit on one line.
- `kesalahan_ejaan` — **every** spelling/affixation/grammar mistake found,
  not just a count. Include the mistake, fix, quoted context, and a brief
  **reason** — all in Malay.
- `kesalahan_struktur` — paragraph/discourse-level issues (imbalance,
  missing intro/conclusion cues, weak transitions), not language mistakes
  (those go in `kesalahan_ejaan` / the Bahasa criterion's
  `boleh_ditambah_baik`). `konteks` must be an **exact, verbatim quote**
  from the essay (the sentence/clause the issue is about) — the app
  highlights it inline, so it needs to actually be findable as a
  substring of the essay text, not a paraphrase.
  - **Exception — whole-essay issues:** a word-count miss (or any other
    issue that describes the essay as a whole rather than one spot in
    it) has no single sentence to quote. For these, set
    `"lokasi": "Keseluruhan"` and `"konteks": ""` — do **not** pick an
    arbitrary sentence just to satisfy the quote requirement, the app
    skips highlighting whenever `konteks` is empty and shows the item
    under a general "Keseluruhan" group instead.
- `kekuatan` is now an array (1-3 items), not a single string — same
  "one short sentence per item" rule as `boleh_ditambah_baik`. Even a
  low-scoring criterion needs at least 1 genuine strength; look harder
  rather than leaving it thin, but never invent one that isn't there.
- `boleh_ditambah_baik` items — each now carries a short `fokus` category
  (1-3 words, e.g. "Kata Hubung", "Ejaan", "Peribahasa", "Kedalaman Isi")
  alongside the `cadangan` sentence. **`fokus` must appear verbatim
  somewhere inside that same `cadangan` string** (case-sensitive substring
  match) — the app highlights it there, so a `fokus` that doesn't actually
  occur in the text renders as an unhighlighted tag instead of broken UI,
  but still defeats the point. Pick the category from words you were
  already going to use in the sentence, don't force it in artificially.
- `kosa_kata_cadangan` — vocabulary the student used **correctly** but
  that reads as ordinary/common for SPM-level writing (e.g. "utama",
  "mendapat", "banyak", "bagus", "penting"). Suggest a higher-register
  Malay synonym that preserves the exact meaning in context — this is
  about elevating tone, not fixing errors (errors go in `kesalahan_ejaan`
  instead; never list the same word in both). **5-10 items** — be
  generous here, this is the main lever students have for growing their
  vocabulary; scan the whole essay for candidates rather than stopping
  after a few obvious ones. Return `[]` only if the essay's vocabulary
  is already varied/advanced throughout — don't manufacture suggestions
  to fill the array.
- `peribahasa_cadangan` — 2-4 spots in the essay (quote the exact
  sentence/clause in `konteks`) where inserting or swapping in a Malay
  peribahasa/ungkapan would elevate the writing, each with the proverb
  itself (`cadangan`) and one plain sentence on why it fits there
  (`penerangan`). This is essay-specific placement advice, distinct
  from `idea_tambahan`'s `peribahasa_ungkapan` items (which are
  general topic ideas, not tied to a specific sentence the student
  wrote). If the essay already misuses a peribahasa, the fix for that
  goes in `kesalahan_struktur` instead — `peribahasa_cadangan` is only
  for good NEW placements, not corrections. Return `[]` if the essay
  already uses peribahasa well throughout.
- `idea_tambahan` — **minimum 3 items**, each specific to the question's
  actual topic, including **1-2 `peribahasa_ungkapan`** items when a
  genuinely fitting proverb exists. You can mirror the register/proverb
  style used in the "Prestasi Tinggi" calibration examples in
  `Rubrik_Permakahan.docx` as a quality bar.
- If no issues are found for `kesalahan_ejaan`/`kesalahan_struktur`, return
  an empty array `[]`, not `null` or an omitted field.
- `langkah_seterusnya` — 3–5 items, priority order, short instruction
  sentences.

## 5. Prohibited
- Never return a **non-integer** score (no 8.5, no "8-9").
- Never let `band_prestasi` be "Cemerlang" when `gerbang_cemerlang.layak_cemerlang`
  is false (see Section 1.5) — regardless of how high `jumlah_kriteria` is.
- Never return text outside the JSON object (no prose preamble/epilogue).
- Never write `boleh_ditambah_baik` or `kesalahan_struktur.penerangan` in a
  purely punitive/negative tone — every weakness must come with a clear
  suggested action.
- Never leave `idea_tambahan` empty unless the student already used nearly
  every major relevant idea for the topic at an excellent level.
- Never write generated content fields in English — Malay only for
  anything the student will read.

## 6. Grammar Error Reference (two files, different jobs)

- **`Semakan_Kesalahan_Bahasa_Ringkas.md`** — condensed rule checklist
  (~1,500 tokens). Include this in every grading prompt. It states the
  general PATTERNS (not every specific word pair) so the model can catch
  new instances it hasn't seen verbatim, e.g. recognizing that "menyerah
  wang" needs `-kan` because it knows the general transitive-verb rule,
  not because that exact phrase is listed.
- **`senarai_kesalahan_tatabahasa.json`** — the full 222-entry reference
  this checklist was distilled from, organized by the same category
  structure (ejaan / tanda_baca / kosa_kata / imbuhan / frasa /
  klausa_ayat), each entry with `kesalahan`/`pembetulan`/`sebab`. This is
  too large (~11k tokens) to send on every call. Better use: have the
  app run a cheap local exact-string search of the essay text against
  every `kesalahan` value in this file BEFORE calling the API — any hit
  is a free, certain catch that costs no tokens and doesn't depend on
  the model noticing it. Reserve the API call (with the condensed
  checklist) for catching new/unseen instances of the same patterns.

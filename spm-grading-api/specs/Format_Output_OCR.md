# Output Format Spec — BM 1103/1 OCR Transcription

This is a **transcription-only** step — it runs before grading, on a
photographed handwritten essay. Do not grade, score, or comment on
quality here; that happens in a separate later call using
`Format_Output_Pemarkahan.md`. This step's only job is to produce text
accurate enough for the student to review and confirm before grading
runs.

## Core principle
Transcribe **exactly what the student wrote**, including their mistakes.
Do not silently correct spelling, grammar, or word choice — the grading
step depends on seeing the real errors. If a word/phrase is genuinely
hard to read, give your best-guess reading inline and separately flag it
— never leave a silent gap, and never guess without flagging.

## Rules
- Preserve paragraph breaks as the student wrote them.
- Preserve the student's spelling/grammar mistakes verbatim — no autocorrect.
- For illegible/ambiguous handwriting: transcribe your best reading, then
  add an entry to `kawasan_tidak_pasti` naming what's uncertain and why
  (e.g. "tulisan tidak jelas", "kemungkinan terpotong di sempadan foto").
- Count words using the standard patah-perkataan convention (the same
  convention used for the essay's word-count requirement).
- Output ONLY the JSON object below — no prose outside it.

## JSON Schema (authoritative version in `ocr_schema.json`)
```json
{
  "teks_transkripsi": "Dasawarsa ini, kemalangan jalan raya antara cabaran sukar yang perlu ditangani...",
  "bilangan_perkataan": 187,
  "kawasan_tidak_pasti": [
    {
      "petikan_anggaran": "...frasa yang kabur...",
      "sebab": "Tulisan tidak jelas pada baris ke-5; kemungkinan terpotong di sempadan foto."
    }
  ]
}
```

### Field notes
- `teks_transkripsi` — the full essay, verbatim, paragraph breaks preserved
  (use `\n\n` between paragraphs).
- `bilangan_perkataan` — total word count of the transcription.
- `kawasan_tidak_pasti` — every spot you weren't confident about, so the
  app can highlight it for the student to double-check. Empty array `[]`
  if the whole essay was clearly legible.

## Prohibited
- Never correct or improve the student's actual wording.
- Never grade, score, or comment on essay quality — reserve that for the
  separate grading call.
- Never return text outside the JSON object.

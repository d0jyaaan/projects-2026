# Output Format Spec — SPM Exam Question Extraction

This is an **extraction-only** step for a photographed exam question —
it runs before grading, separate from `Format_Output_OCR.md` (which is
for the student's handwritten *essay*, not the question). A question
photo often differs from an essay photo: it's usually printed rather
than handwritten, and Bahagian A questions in particular often include
a graphic/chart/infographic stimulus alongside the printed instructions
(see the Bahagian A examples in `Rubrik_Permakahan.docx` — a graphic
showing transport options, a campaign poster, and a discount figure,
for instance). Do not grade anything here — that happens separately in
`Format_Output_Pemarkahan.md`, using the text this step produces.

## Core principle
Produce a single, complete text representation of everything in the
photo needed to understand what the question is asking — including
describing any graphic/chart/infographic in words (its labels and every
data point/statistic shown), since the downstream grading step only
sees text, never the image itself.

## Rules
- Transcribe all printed/handwritten text in the photo verbatim.
- If a graphic, chart, table, or infographic is present, describe it
  in prose: its title/heading, and every distinct data point, label,
  or statistic shown — clearly enough that someone reading only your
  text output (never seeing the image) would understand what it
  conveys.
- Preserve any stated word-count requirement exactly as written (e.g.
  "Panjang huraian anda hendaklah antara 150 hingga 200 patah
  perkataan").
- For illegible/ambiguous content: give your best-guess reading inline,
  then add an entry to `kawasan_tidak_pasti` naming what's uncertain
  and why — never leave a silent gap, and never guess without flagging.
- Output ONLY the JSON object below — no prose outside it.

## JSON Schema (authoritative version in `ocr_soalan_schema.json`)
```json
{
  "teks_soalan": "Berdasarkan maklumat tersebut, huraikan pendapat anda tentang usaha-usaha untuk menggalakkan masyarakat menggunakan pengangkutan awam.\n\nPanjang huraian anda hendaklah antara 150 hingga 200 patah perkataan.\n\nGrafik menunjukkan: 1. Pelbagai jenis pengangkutan awam seperti kapal terbang, feri, MRT, kereta api dan bas. 2. Poster kempen dengan slogan \"Jom, Guna Pengangkutan Awam!\". 3. Diskaun berganda sebanyak 70% dari Gemas ke Butterworth.",
  "kawasan_tidak_pasti": [
    {
      "petikan_anggaran": "...angka diskaun yang kabur...",
      "sebab": "Peratusan pada poster kurang jelas; kemungkinan 70% atau 10%."
    }
  ]
}
```

### Field notes
- `teks_soalan` — the complete question content as text: printed/
  handwritten instructions verbatim, plus a written description of any
  graphic content. Use `\n\n` between distinct parts (instructions,
  word-count line, graphic description).
- `kawasan_tidak_pasti` — every spot you weren't confident about, so
  the app can flag it for the student to double-check. Empty array
  `[]` if the whole photo was clearly legible.

## Prohibited
- Never grade, score, or comment on anything — reserve that for the
  separate grading call.
- Never invent data points or labels that aren't actually visible in
  the photo.
- Never return text outside the JSON object.

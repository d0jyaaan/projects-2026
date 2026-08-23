---
name: exam-question-extractor
description: Crop individual numbered questions out of exam question-paper PDFs into standalone images, match each question to its answer in the corresponding mark scheme, and tag each question with a topic/keyword from a syllabus taxonomy. Handles a single PDF or a zip/folder of many exam papers plus their mark schemes at once, and outputs a per-exam manifest.json plus cropped question images ready to load into a database or question bank. Use this whenever the user wants to split up an exam paper into individual question images, build a question bank or item bank from past-year papers, tag exam questions by topic, or batch-process a folder/zip of exam PDFs -- even if they just say something like "crop this exam into questions" or "organize these past papers by topic" without naming the skill directly.
---

# Exam Question Extractor

This skill turns exam PDFs (question paper + mark scheme) into a structured,
per-question database: one cropped image per question, its matched answer,
and a topic tag -- ready to load into a real database or study app.

## Why this works the way it does

Exam PDFs are just PDF text and vector graphics, not scanned images, in the
overwhelming majority of cases -- so every step here works directly off the
PDF's real text layer via PyMuPDF. **Don't reach for OCR.** OCR is a fallback
only for the rare case where a PDF is a scan (check: does
`extract_questions.py` report zero questions found on every page? Try
`fitz.open(pdf).get_text()` on a page -- if it comes back empty, the PDF is
image-only and OCR is genuinely needed).

Likewise, don't call out to the Anthropic API for topic classification or
mark-scheme matching. You (Claude, running this skill) already have the
extracted question text in your context -- classifying "which topic is this"
or "which mark-scheme entry matches question 7" is something you can just do
by reading the text, at zero extra API cost. Only reach for a scripted batch
API call if the user explicitly says this needs to run unattended, outside
a Claude session (e.g. a nightly cron job with no human/Claude in the loop).

## Workflow

### 1. Get the topic taxonomy

If the user hasn't already given you a list of topics for the subject (e.g.
Physics: "Pressure", "Waves", "Forces and Motion", ...), ask for one before
tagging anything. Guessing a taxonomy produces inconsistent tags across
papers, which defeats the point of building a question bank. If they want
you to infer topics freely instead of using a fixed list, that's fine too --
just confirm which mode they want.

### 2. Unzip and pair files (multi-exam batches)

If given a zip, extract it first. Then run:

```bash
python3 scripts/pair_exam_files.py <folder>
```

This heuristically pairs each question paper with its mark scheme by
filename (handling markers like `MS`, `SKEMA`, `SCHEME`, `ANSWER`). It
returns `pairs` (ready to process) and `unmatched` (files it couldn't
confidently pair). **Show the user the `unmatched` list and ask** rather
than guessing -- a wrong pairing silently corrupts every answer in that
exam's manifest, which is worse than just asking.

If the user only gave a single question paper with no mark scheme, that's
fine -- skip straight to step 3 and step 5, and leave `answer` fields in
the manifest as `null`.

### 3. Crop questions out of the question paper

For each question paper:

```bash
python3 scripts/extract_questions.py <question_paper.pdf> <output_dir>
```

This automatically detects repeating headers/footers (e.g. a "SULIT ...
4531/1" band that appears near the same y-position on every page) and
excludes them from every crop, then trims any remaining whitespace deadzone
around each question's actual content. It writes `question_N.png` files
plus `<output_dir>/questions.json` containing each question's number, page,
**extracted text**, and image path.

Sanity-check the output before moving on: open one or two of the cropped
images and confirm they contain a full question with no header/footer
bleed-through and no cut-off content. If the header/footer band wasn't
detected correctly (rare, but possible on a layout the auto-detector
hasn't seen), the fix is almost always in the exclusion logic in
`detect_header_footer_bands()` inside `scripts/extract_questions.py`, not
a one-off manual crop -- fix it there so every question in the paper (and
future papers with the same template) benefits.

### 4. Extract mark scheme text and match answers

For each mark scheme:

```bash
python3 scripts/extract_text_blocks.py <mark_scheme.pdf> -o <output_dir>/mark_scheme_blocks.json
```

This dumps the mark scheme's raw text blocks (with page + y-position) as
JSON -- deliberately unparsed, because mark scheme layouts vary too much
between exam boards and subjects to hardcode a single parser (some are a
simple MCQ answer-letter table, others have multi-part marking points and
sub-rubrics). Read this JSON yourself and match each entry to the
corresponding `question_number` from `questions.json`, the way a human
marker would scan down the page. For a multi-part question, capture the
full marking scheme text for that question rather than trying to force it
into a single short answer field.

### 5. Tag each question with a topic

Using the taxonomy from step 1 and each question's `text` field from
`questions.json`, assign the closest-matching topic to every question
directly -- you're reading plain text you already have in context, so
just do the classification yourself rather than writing a script or
calling an external API for it.

### 6. Write the manifest

For each exam, write `<output_dir>/manifest.json`:

```json
[
  {
    "question_id": 1,
    "question_number": 1,
    "image_path": "cropped_questions/question_1.png",
    "topic": "Pressure",
    "answer": "B"
  }
]
```

`answer` can be a short string (MCQ) or a longer marking-scheme excerpt
(structured questions) -- don't force it into a shape that loses
information. `question_id` should be stable and unique within the exam
(the `sequence_id` from `questions.json` works well); `question_number` is
the number as printed on the paper, which is useful to keep separately
since some papers restart numbering across sections.

### 7. Package the output

Zip the cropped images alongside the manifest for delivery, e.g.:

```bash
cd <output_dir> && zip -qr ../<exam_name>_questions.zip .
```

For a multi-exam batch, do this per exam so each paper's output stays
self-contained, and mention to the user where each manifest and zip ended
up.

## Scaling to many papers with the same template

If the user is processing many papers from the same exam board/year that
share an identical header/footer layout, the auto-detection in step 3
still runs per-PDF (cheap, and robust to minor page-count differences), so
there's no need to hardcode cutoffs per template. If a specific paper's
layout confuses the detector (e.g. a cover page with different margins),
consider excluding that one page from processing rather than adjusting the
shared cutoffs for every page.

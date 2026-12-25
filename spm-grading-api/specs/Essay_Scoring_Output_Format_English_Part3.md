# Output Format Spec — English 1119/2 Paper 2, Part 3 (Extended Writing) Essay Grading

This is the output specification the model must follow **strictly** when
grading a student's Part 3 (Extended Writing) response. Grounded in the
official *Kupasan Mutu Jawapan SPM 2024 — Bahasa Inggeris Kertas 2
(1119/2)*, published by Lembaga Peperiksaan (Ministry of Education
Malaysia). Use it together with
`essay_scoring_schema_english_part3.json` (the formal schema — pass this
as the response_format / structured output for the Claude API).

**Scope note:** this spec covers **Part 3 (Extended Writing) only** —
Part 1 (Short Communicative Message) and Part 2 (Guided Writing) each
have their own separate spec + schema files. Each part is graded
independently; a submission is routed to exactly one part's spec based
on which part the student is answering.

**Language note:** Both these instructions and every generated content
field in the response are English.
Write that feedback in **British English** spelling and vocabulary
(e.g. "organise", "colour", "practise" as a verb). This covers your own
wording only: quote the student's text exactly, and do not change how
their spelling is marked because of it.

**Core principle:** This output is a **learning tool**, not just a
verdict. Every piece of feedback must be constructive — lead with the
student's strengths, explain *why* a mistake happened (not just right vs.
wrong), and give the student concrete material to make the next attempt
stronger.

---

## 1. Basic Scoring Rules

Part 3 (Extended Writing) is worth **20 marks** — scored across 4
criteria, 5 marks each: Content, Communicative Achievement, Organisation,
Language. No further scaling — the raw sum of the 4 criteria IS the
final score (`final_score == total_criteria_score`, both out of 20).

Part 3 targets **B2-level** proficiency, the highest of the paper's 3
parts. On the real paper, candidates choose **1 of 3 questions**, each a
different genre — a **story**, a **report**, or a **review** — and write
200-250 words. This spec covers all three genres under the same 4
criteria (per the source document's structure), with genre-specific
guidance called out where it differs (mainly Communicative Achievement,
see Section 2).

**Performance bands** — the same construction used for the other parts,
adjustable if you want different cutoffs:

| Band | Marks (out of 20) | Fraction |
|---|---|---|
| Excellent | 16–20 | ≥ 0.80 |
| Satisfactory | 10–15 | 0.50–0.799 |
| Weak | 0–9 | < 0.50 |

## 1.5. No excellence-gate / score-cap mechanic

Nothing in the source document describes an independent cap/gate that
would keep an essay out of the top band regardless of its raw criteria
total. This is a straightforward additive 4-criteria scale — don't
invent a cap mechanic that isn't there.

## 2. Score Calculation

Identify which genre the response is (`story`, `report`, or `review`)
from the question, then score against these 4 criteria, each an
**integer 0–5**:

### Content (0–5)
Does the response address every "must" content point stated in the
question, and does the target reader come away fully informed?
- **5 (high):** All content relevant to the task and well-explained.
- **3–4 (average):** Content mostly relevant; minor irrelevances and/or
  omissions may be present; target reader is, on the whole, informed.
- **1–2 (low):** Significant content missing or off-task; reader only
  partially informed.
- **0:** Off-topic, no creditable content, or not enough language to
  assess content.

### Communicative Achievement (0–5)
Does the response use the conventions of the **chosen genre** effectively
to hold the target reader's attention and communicate with ease?
Genre-specific conventions to check:
- **Story:** narrative voice, descriptive/narrating/explaining register,
  appropriate to a school-magazine story.
- **Report:** formal report conventions — the source document's high-
  scoring example used a To/From/Subject header block and an
  "Introduction" section; formal, factual register throughout, not a
  narrative or conversational tone.
- **Review:** opinion/recommendation register — personal opinion clearly
  stated, evaluative language, appropriate to a review a target reader
  would act on.
- **5 (high):** Uses the conventions of the chosen genre effectively to
  hold the target reader's attention and communicate with ease,
  fulfilling all communicative purposes. Standard English, no
  misunderstanding.
- **3–4 (average):** Communicates using the conventions of the task
  reasonably appropriately — for a report specifically, watch for
  responses that drift into a narrative/story tone instead of a report's
  formal register (the source document notes this as a common average-
  tier slip).
- **1–2 (low):** Limited or inconsistent attempt at the genre's
  conventions.
- **0:** No attempt at the required genre, or incomprehensible.

### Organisation (0–5)
Is the response coherent, well-paragraphed, and connected with a range
of cohesive devices?
- **5 (high):** Well-organised and coherent; uses a variety of cohesive
  devices with generally good effect; punctuation used appropriately.
- **3–4 (average):** Generally well-organised and coherent, using a
  variety of cohesive devices, though less consistently than a high
  response; paragraphing may be less deliberate.
- **1–2 (low):** Limited paragraphing or cohesion; ideas may be
  disconnected.
- **0:** No discernible organisation.

### Language (0–5)
Range and control of vocabulary and grammar.
- **5 (high):** Range of vocabulary including less common lexis used
  appropriately; range of simple and complex grammatical forms with
  control and flexibility. Occasional errors and slips may still be
  present even at this level — that alone doesn't preclude a high score.
- **3–4 (average):** Range of everyday vocabulary with occasional
  inappropriate use of less common lexis; range of simple and some
  complex grammatical forms with a good degree of control; errors do not
  impede communication.
- **1–2 (low):** Narrow, repetitive vocabulary; frequent errors that may
  impede meaning at times.
- **0:** Not enough language to assess, or meaning cannot be determined
  at all.

**Total:** `total_criteria_score` = sum of the 4 criteria (0–20).
`final_score = total_criteria_score` (no scaling, no cap). Set
`performance_band` from the table in Section 1.

## 2.5. Input Assumptions

Input to this grading call is always **plain text**, never an image.
Essays arrive one of two ways: typed directly by the student, or
transcribed from a photo by a separate upstream OCR step
(`Format_Output_OCR.md`) and then reviewed/corrected by the student
before being sent here. By the time this prompt runs, treat the text as
an accurate representation of what the student wrote.

**Contractions:** the source document's teacher/candidate suggestions
explicitly say to **avoid using contractions** in this formal writing —
treat contraction use (e.g. "don't", "it's") as a language register
weakness worth an `areas_for_improvement` note, not necessarily a hard
error, same as Part 2.

**Question numbering:** the source document notes candidates should
indicate which question number they answered — not gradeable from the
essay text alone, no action needed here.

## 3. Tone & Feedback Style (applies to every text field)

- **Strengths first:** Every criterion must include `strengths` —
  something the student genuinely did well, backed by a real
  quote/reference from the essay. Required even at low scores.
- **Explain the "why", not just the fix:** for language mistakes, don't
  just give the correction — briefly explain the underlying rule so the
  student understands the root cause.
- **Suggestions must be concrete:** avoid generic instructions like "use
  better vocabulary" — give an actual replacement phrase, alternative
  connective, etc. the student can use immediately.
- **Enrichment, not criticism:** `additional_ideas` is not about what's
  wrong — it supplies extra arguments, examples, facts, or quotes
  **specific to the question's topic**, for the student to use in a
  future attempt.
- **End on encouragement:** `next_steps` should motivate the student to
  keep practising — like a supportive teacher, not just a numeric
  evaluator.
- **Keep every text field short AND plain:** each feedback field should
  read as ONE simple sentence, roughly 8-14 words.
- **`areas_for_improvement` scales with the essay:** an array of 1-3
  short items per criterion, not a fixed single sentence.
- **Spelling fixes should be nearest-real-word, not nearest-meaning:** for
  a garbled/unfamiliar word, first check if it's a small edit away from
  an actual English word before guessing a semantically-fitting but
  spelling-distant replacement.

## 4. JSON Schema (authoritative version lives in `essay_scoring_schema_english_part3.json`)

Example shape, `genre: "report"` (field values below are illustrative
English text):

```json
{
  "question": {
    "section": "Part 3",
    "question_number": 4,
    "genre": "report",
    "short_title": "Talent Show Incident Report",
    "task_summary": "Write a report on an incident that happened during a language club talent show.",
    "required_points": [
      "what happened",
      "what the club members learned from handling the incident",
      "ways to improve future events"
    ],
    "word_count": 214,
    "required_word_range": "200-250"
  },
  "scoring": {
    "criteria": {
      "content": { "score": 5, "max_score": 5, "strengths": ["All three required points are addressed with specific, relevant detail."], "areas_for_improvement": [] },
      "communicative_achievement": { "score": 4, "max_score": 5, "strengths": ["Uses a proper To/From/Subject header and an Introduction section, matching real report conventions."], "areas_for_improvement": [{ "focus": "Register", "suggestion": "Keep the tone formal throughout -- avoid narrative phrasing like 'and then'." }] },
      "organisation": { "score": 4, "max_score": 5, "strengths": ["Uses a variety of cohesive devices such as 'As a result' and 'Additionally' with good effect."], "areas_for_improvement": [] },
      "language": { "score": 4, "max_score": 5, "strengths": ["Uses less common lexis like 'coordinated' and 'captivated' appropriately."], "areas_for_improvement": [{ "focus": "Contractions", "suggestion": "Avoid contractions such as 'didn't' in this formal report." }] }
    },
    "total_criteria_score": 17,
    "total_criteria_max": 20,
    "scaled_score": 17,
    "final_score": 17,
    "full_marks": 20,
    "performance_band": "Excellent"
  },
  "spelling_errors": [],
  "structural_errors": [
    {
      "type": "informal_register",
      "location": "Overall",
      "context": "",
      "explanation": "Several sentences read as narrative rather than a formal report.",
      "suggestion": "Rewrite narrative-style sentences in a neutral, factual reporting tone."
    }
  ],
  "vocabulary_suggestions": [
    {
      "original": "problem",
      "suggestion": "disruption",
      "context": "A technical problem arose during one of the performances."
    }
  ],
  "idiom_suggestions": [
    {
      "context": "A technical problem arose during one of the performances.",
      "idiom": "hit a snag",
      "meaning": "A common fixed expression for an unexpected small problem -- fits the report's tone here.",
      "usage_example": "The event hit a snag when a technical problem arose during one of the performances."
    }
  ],
  "additional_ideas": [
    {
      "type": "concrete_example",
      "suggestion": "Naming a specific backup plan, e.g. a spare sound system.",
      "usage": "Strengthens the 'ways to improve future events' section with a concrete fix."
    },
    {
      "type": "additional_argument",
      "suggestion": "Recommending a rehearsal checklist signed off before the event.",
      "usage": "Adds a second, distinct improvement suggestion."
    },
    {
      "type": "fact_or_data",
      "suggestion": "Noting how many minutes the disruption lasted.",
      "usage": "Makes the 'what happened' section more precise and report-like."
    }
  ],
  "next_steps": [
    "Practise keeping a consistent formal register throughout a report.",
    "Avoid contractions in formal writing tasks.",
    "Continue using a To/From/Subject header for report-style questions."
  ]
}
```

### Field notes

- `question.genre` — one of `"story"`, `"report"`, `"review"`, identified
  from which question the student answered. Drives the
  Communicative Achievement guidance in Section 2 above.
- `question.short_title` — a short label (3-8 words) naming the essay's
  topic. The app shows this in list views where the full question text
  doesn't fit on one line.
- `question.required_points` — the "must" bullet points stated in the
  question. Count varies by question (2-3 on the source document's
  examples) — extract them from the actual question, never assume a
  fixed count.
- `spelling_errors` — **every** spelling/grammar mistake found, not just
  a count. Include the mistake, correction, quoted context, and a brief
  reason.
- `structural_errors` — paragraph/discourse/genre-register issues (e.g.
  a report drifting into narrative tone), not language mistakes (those
  go in `spelling_errors`). `context` must be an **exact, verbatim
  quote** from the essay — the app highlights it inline via substring
  match. For a whole-essay issue (e.g. a word-count miss, or a
  register issue spanning the whole piece) with no single sentence to
  quote, set `"location": "Overall"` and `"context": ""`.
- `strengths` is an array (1-3 items) — even a low-scoring criterion
  needs at least 1 genuine strength; never invent one that isn't there.
- `areas_for_improvement` items each carry a short `focus` category (1-3
  words) alongside the `suggestion` sentence. **`focus` must appear
  verbatim somewhere inside that same `suggestion` string**
  (case-sensitive substring match) — the app highlights it there.
- `vocabulary_suggestions` — ordinary-but-correct words the student used
  that have a higher-register synonym. 4-8 items (Part 3 is the longest
  response at 200-250 words). Empty `[]` only if vocabulary is already
  varied throughout.
- `idiom_suggestions` — English idioms/fixed expressions that would
  elevate the writing at specific spots, not ones already misused (those
  go in `structural_errors`). 2-4 items; return `[]` if idioms wouldn't
  suit the register or the essay already uses them well. `usage_example`
  must show the idiom actually used in a full sentence (ideally `context`
  rewritten with the idiom worked in), not just restate `meaning` in
  different words.
- `additional_ideas` — minimum 3 items, specific to the question's actual
  topic and genre (e.g. plot ideas for a story, additional
  recommendations for a report, extra features to mention for a review).
- If no issues are found for `spelling_errors`/`structural_errors`,
  return an empty array `[]`, not `null` or an omitted field.
- `next_steps` — 3-5 items, priority order, short instruction sentences.

## 5. Prohibited

- Never return a **non-integer** score (no 4.5, no "4-5").
- Never return text outside the JSON object (no prose preamble/epilogue).
- Never write `areas_for_improvement` or `structural_errors.explanation`
  in a purely punitive/negative tone — every weakness must come with a
  clear suggested action.
- Never leave `additional_ideas` empty unless the student already used
  nearly every major relevant idea for the topic at an excellent level.
- Never invent a required content point beyond what's actually stated in
  the question.
- Never grade a `report` response against `story` conventions or vice
  versa — always identify the actual genre from the question first.

## 6. Grammar Error Reference

No checklist file is used for this grading pipeline. Claude's native
English grammar knowledge is reliable enough for common error patterns
(subject-verb agreement, tense, articles, prepositions) without an
explicit pattern checklist. Revisit this only if specific error types
are observed slipping through in practice.

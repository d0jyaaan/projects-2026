# Output Format Spec — English 1119/2 Paper 2, Part 2 (Guided Writing) Essay Grading

This is the output specification the model must follow **strictly** when
grading a student's Part 2 (Guided Writing) response. Grounded in the
official *Kupasan Mutu Jawapan SPM 2024 — Bahasa Inggeris Kertas 2
(1119/2)*, published by Lembaga Peperiksaan (Ministry of Education
Malaysia). Use it together with `essay_scoring_schema_english_part2.json`
(the formal schema — pass this as the response_format / structured
output for the Claude API).

**Scope note:** this spec covers **Part 2 (Guided Writing) only** —
Part 1 (Short Communicative Message) and Part 3 (Extended Writing) each
have their own separate spec + schema files
(`Essay_Scoring_Output_Format_English_Part1.md` /
`Essay_Scoring_Output_Format_English_Part3.md` and their matching
schemas). Each part is graded independently; a submission is routed to
exactly one part's spec based on which part the student is answering.

**Language note:** Both these instructions and every generated content
field in the response are English.
Write that feedback in **British English** spelling and vocabulary
(e.g. "organise", "colour", "practise" as a verb). This covers your own
wording only: quote the student's text exactly, and do not change how
their spelling is marked because of it.

**Core principle:** This output is a **learning tool**, not just a
verdict. Every piece of feedback must be constructive — lead with the
student's strengths, explain *why* a mistake happened (not just right vs.
wrong), and give the student concrete material to make the next essay
stronger.

---

## 1. Basic Scoring Rules

Part 2 (Guided Writing) is worth **20 marks** — scored across 4 criteria,
5 marks each: Content, Communicative Achievement, Organisation, Language.
No further scaling — the raw sum of the 4 criteria IS the final score
(`final_score == total_criteria_score`, both out of 20) — the criteria
already sum to the section's real full marks, so no scaling step is
needed.

**Performance bands** — the source document only describes "High
Performance" and "Average Performance" achievement groups qualitatively
(no candidate group below that is documented), not named overall bands
with fixed percentage cutoffs. The 3-tier scale below is a reasonable
construction from that pattern — **treat these thresholds as
adjustable**, not as something directly stated in the source document:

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

Score the essay against these 4 criteria, each an **integer 0–5**
(standard Cambridge CEFR-aligned writing scale, which this exam format
is built on):

### Content (0–5)
Does the response address all 3 required content points given in the
question, and does the target reader come away fully informed?
- **5 (high):** All content relevant to the task; target reader fully
  informed.
- **3–4 (average):** Content mostly relevant; minor omissions may be
  present; target reader is, on the whole, informed.
- **1–2 (low):** Some content missing or only partially relevant; reader
  is only partially informed.
- **0:** Off-topic, no creditable content, or not enough language to
  assess content.

### Communicative Achievement (0–5)
Does the response use the conventions of an essay/opinion piece
appropriately to hold the reader's attention, in standard English, with
no misunderstanding or blurring of ideas?
- **5 (high):** Produces a text that uses the conventions of an essay to
  hold the reader's attention and communicate straightforward ideas
  appropriately. Standard English, no misunderstanding.
- **3–4 (average):** Communicates straightforward ideas using the
  conventions of the task reasonably appropriately.
- **1–2 (low):** Limited attempt at essay conventions; target reader is
  only partly held; some blurring/misunderstanding of ideas.
- **0:** No attempt at the required genre, or incomprehensible.

### Organisation (0–5)
Is the essay coherent, with an introduction and conclusion, connected
with a range of cohesive devices/linkers?
- **5 (high):** Well-organised and coherent; uses an introduction to
  explain the topic and a conclusion that ties up all points; wide
  variety of linkers and cohesive devices.
- **3–4 (average):** Text is connected using simple connectors and a
  limited number of cohesive devices; ideas may sit in a single paragraph
  rather than being properly structured.
- **1–2 (low):** Few or no cohesive devices; ideas may be disconnected or
  hard to follow.
- **0:** No discernible organisation.

### Language (0–5)
Range and control of vocabulary and grammar.
- **5 (high):** Range of simple and some complex grammatical forms with
  a good degree of control; range of everyday vocabulary and some less
  common lexis used appropriately.
- **3–4 (average):** Basic vocabulary used reasonably appropriately;
  simple grammatical forms with a good degree of control; errors may be
  noticeable but meaning can still be determined.
- **1–2 (low):** Very basic/repetitive vocabulary; frequent errors that
  may impede meaning at times.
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
an accurate representation of what the student wrote — do not hedge
scores for possible transcription/legibility artifacts.

**Contractions:** the source document's teacher/candidate suggestions
explicitly say to **avoid using contractions** in this formal essay
register — treat contraction use (e.g. "don't", "it's") as a language
register weakness worth an `areas_for_improvement` note, not necessarily
a hard error.

**Question numbering:** the source document notes candidates should
"remember to indicate the question number" — not gradeable from essay
text alone, no action needed here, just context for why that's a
recurring teacher note in the source material.

## 3. Tone & Feedback Style (applies to every text field)

- **Strengths first:** Every criterion must include `strengths` —
  something the student genuinely did well, backed by a real
  quote/reference from the essay. Required even at low scores.
- **Explain the "why", not just the fix:** for language mistakes, don't
  just give the correction — briefly explain the underlying rule so the
  student understands the root cause.
- **Suggestions must be concrete:** avoid generic instructions like "use
  better vocabulary" — give an actual replacement phrase, alternative
  connective, etc. the student can use immediately. Reference real
  connectors/lexis patterns from the source document's calibration
  examples where relevant (e.g. "Furthermore", "In a nutshell", "Not to
  mention" for strong organisation; "Firstly"/"because"/"and" alone reads
  as basic).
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

## 4. JSON Schema (authoritative version lives in `essay_scoring_schema_english_part2.json`)

Example shape (field values below are illustrative English text):

```json
{
  "question": {
    "section": "Part 2",
    "question_number": 2,
    "short_title": "The Role of Music in Teenagers' Lives",
    "task_summary": "Write an essay about music and its influence on teenagers.",
    "required_points": [
      "which type of music you like",
      "why you like that type of music",
      "how important music is in your life"
    ],
    "word_count": 138,
    "required_word_range": "125-150"
  },
  "scoring": {
    "criteria": {
      "content": { "score": 5, "max_score": 5, "strengths": ["All three required points are addressed with specific, relevant detail."], "areas_for_improvement": [] },
      "communicative_achievement": { "score": 4, "max_score": 5, "strengths": ["The essay holds the reader's attention with a clear, confident opinion."], "areas_for_improvement": [{ "focus": "Register", "suggestion": "Avoid contractions like 'it's' in this formal essay register." }] },
      "organisation": { "score": 4, "max_score": 5, "strengths": ["Uses a varied range of linkers such as 'Furthermore' and 'In a nutshell'."], "areas_for_improvement": [{ "focus": "Paragraphing", "suggestion": "Split the middle section into two paragraphs, one per content point." }] },
      "language": { "score": 4, "max_score": 5, "strengths": ["Uses less common lexis like 'invigorating' and 'induces' appropriately."], "areas_for_improvement": [{ "focus": "Subject-Verb Agreement", "suggestion": "Check subject-verb agreement in 'the lyrics is always meaningful'." }] }
    },
    "total_criteria_score": 17,
    "total_criteria_max": 20,
    "scaled_score": 17,
    "final_score": 17,
    "full_marks": 20,
    "performance_band": "Excellent"
  },
  "spelling_errors": [
    {
      "mistake": "recieve",
      "correction": "receive",
      "context": "...I recieve a lot of comfort from music...",
      "brief_explanation": "'i' before 'e' except after 'c' -- the correct spelling is 'receive'."
    }
  ],
  "structural_errors": [],
  "vocabulary_suggestions": [
    {
      "original": "good",
      "suggestion": "uplifting",
      "context": "Music always makes me feel good when I'm stressed."
    }
  ],
  "idiom_suggestions": [
    {
      "context": "Music always makes me feel good when I'm stressed.",
      "idiom": "lifts my spirits",
      "meaning": "A natural fixed expression for something that improves your mood -- fits this sentence well.",
      "usage_example": "Music always lifts my spirits when I'm stressed."
    }
  ],
  "additional_ideas": [
    {
      "type": "fact_or_data",
      "suggestion": "Studies show music can lower cortisol levels and reduce stress.",
      "usage": "Could strengthen the point about music's importance for wellbeing."
    },
    {
      "type": "concrete_example",
      "suggestion": "Naming a specific artist/song and what it means personally.",
      "usage": "Makes the 'why you like this music' point more vivid and specific."
    },
    {
      "type": "additional_argument",
      "suggestion": "Music as a shared social activity, e.g. concerts or singing with friends.",
      "usage": "Could add a fourth angle beyond personal mood/importance."
    }
  ],
  "next_steps": [
    "Practise using a wider range of linking words beyond 'firstly' and 'because'.",
    "Review subject-verb agreement, especially with 'is'/'are' after plural nouns.",
    "Keep building vocabulary with words like 'invigorating' and 'uplifting'."
  ]
}
```

### Field notes

- `question.short_title` — a short label (3-8 words) naming the essay's
  topic. The app shows this in list views where the full question text
  doesn't fit on one line.
- `question.required_points` — Part 2 always gives exactly 3 bullet
  points in the question ("In your essay, you should: ...") — this array
  should almost always have exactly 3 items, never invented or omitted.
- `spelling_errors` — **every** spelling/grammar mistake found, not just
  a count. Include the mistake, correction, quoted context, and a brief
  reason.
- `structural_errors` — paragraph/discourse-level issues (e.g. everything
  crammed into one paragraph instead of properly structured, per the
  "average achievement" organisation examples in the source document),
  not language mistakes (those go in `spelling_errors`). `context` must
  be an **exact, verbatim quote** from the essay — the app highlights it
  inline via substring match. For a whole-essay issue (e.g. a word-count
  miss) with no single sentence to quote, set `"location": "Overall"`
  and `"context": ""`.
- `strengths` is an array (1-3 items) — even a low-scoring criterion
  needs at least 1 genuine strength; never invent one that isn't there.
- `areas_for_improvement` items each carry a short `focus` category (1-3
  words) alongside the `suggestion` sentence. **`focus` must appear
  verbatim somewhere inside that same `suggestion` string**
  (case-sensitive substring match) — the app highlights it there.
- `vocabulary_suggestions` — ordinary-but-correct words the student used
  that have a higher-register synonym, the same idea as the source
  document's "everyday vocabulary" vs. "less common lexis" distinction
  used to separate average from high performance. 3-6 items, scaled to
  the short 125-150 word length of a Part 2 essay. Empty `[]` only if
  vocabulary is already varied throughout.
- `idiom_suggestions` — English idioms/fixed expressions that would
  elevate the writing at specific spots, not ones already misused (those
  go in `structural_errors`). 1-3 items; return `[]` if idioms wouldn't
  suit the register or the essay already uses them well. `usage_example`
  must show the idiom actually used in a full sentence (ideally `context`
  rewritten with the idiom worked in), not just restate `meaning` in
  different words.
- `additional_ideas` — minimum 3 items, specific to the question's actual
  topic: arguments, facts, and concrete examples relevant to the topic.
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
- Never invent a required content point beyond the 3 actually stated in
  the question.

## 6. Grammar Error Reference

No checklist file is used for this grading pipeline. Claude's native
English grammar knowledge is reliable enough for common error patterns
(subject-verb agreement, tense, articles, prepositions) without an
explicit pattern checklist. Revisit this only if specific error types
are observed slipping through in practice.

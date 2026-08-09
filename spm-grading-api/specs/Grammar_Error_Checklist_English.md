# Condensed English Grammar/Error Checklist — TEMPLATE (optional)

This file is **optional** — grading works without it, `main.py` only
loads it if present. Its job is to state general PATTERNS (not every
specific word pair) so the model catches new mistakes it hasn't seen
verbatim before, e.g. recognizing a subject-verb agreement rule applies
to a new sentence because it knows the general rule, not because that
exact sentence is listed.

Keep this **short** (~1,500 tokens) — it's sent on **every** grading
call. If you have a large personal list of specific recurring English
errors, that belongs in a separate full-dictionary JSON file used only
for a local pre-filter, not sent to the model every time — see Section 6
of the relevant part's Essay_Scoring_Output_Format_English_PartN.md.

Suggested category structure (rename/reorganize freely — these are just
starting buckets, fill each with the real patterns you want caught):

## Subject-Verb Agreement

[FILL IN: e.g. "third-person singular present tense needs -s/-es
('she go' → 'she goes')"]

## Verb Tense & Aspect

[FILL IN: e.g. common tense-consistency slips within a paragraph]

## Articles (a / an / the / zero article)

[FILL IN]

## Prepositions

[FILL IN: commonly confused pairs, e.g. "in/on/at" for time/place]

## Spelling

[FILL IN: decide British vs. American spelling policy here, and list any
commonly confused word pairs worth flagging]

## Punctuation

[FILL IN]

## Sentence Structure / Run-ons / Fragments

[FILL IN]

## Word Choice / Register

[FILL IN: e.g. informal contractions or slang inappropriate for formal
SPM writing]

---

Each category should read as a short rule statement the model can apply
generally, not a word-for-word lookup table — that's what the (optional)
full-dictionary JSON is for instead.

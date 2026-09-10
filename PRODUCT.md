# Product

<!-- impeccable:product-schema 1 -->

## Platform

adaptive

## Users

Malaysian SPM (Sijil Pelajaran Malaysia) students self-studying for the actual exam. They practice-write an essay (Bahasa Melayu or English), submit it, and want fast, rubric-aligned feedback without needing a teacher on hand.

## Product Purpose

SPM Grader grades a student's practice essay against the real SPM marking rubric and returns structured, actionable feedback: per-criterion scores, strengths (kekuatan/strengths), weaknesses with concrete suggestions (kelemahan/cadangan or areas for improvement), inline-highlighted language and structural errors, vocabulary/idiom upgrades, and a performance band (Cemerlang/Sederhana/Lemah or Excellent/Satisfactory/Weak). It also tracks practice history over time (score trend, band distribution, streak, calendar) so a student can see improvement, not just a one-off grade.

## Positioning

Grading is grounded in the actual official SPM marking rubrics and schemas (`spm-grading-api/specs/`): for Bahasa Melayu, `Rubrik_Permakahan.docx`, `Format_Output_Pemarkahan.md`, `pemarkahan_schema.json`, plus a known-grammar-error checklist; for English (1119/2 Paper 2), three independent part specs/schemas (`Essay_Scoring_Output_Format_English_Part{1,2,3}.md` / `essay_scoring_schema_english_part{1,2,3}.json`) covering Section A (Short Communicative Message), B (Guided Writing), and C (Extended Writing). Not a generic AI writing/grammar checker's own notion of "good writing." Where a rubric spec doesn't explicitly cover a case, the AI is expected to extrapolate from it rather than default to a generic critique — the spec is a grounded floor, not an exhaustive ceiling, and the model's own judgment fills the gaps a limited spec can't enumerate.

## Operating Context

A student either types an essay directly or photographs a handwritten one; scanned photos go through an OCR transcription step (reviewable/editable before grading) rather than being graded as an image. The exam question (soalan) can also be typed or scanned. Students choose their subject (BM/English) and exam section (Bahagian A/B for BM; Section A/B/C for English) before submitting, rather than having the AI infer it. Every graded submission is saved to a local history the student can revisit, filter by subject, and see charted over time.

## Capabilities and Constraints

- Both Bahasa Melayu and English essay grading are fully functional end-to-end (OCR → grade → structured feedback → history), each against their own independent rubric, schema, and response shape.
- AI feedback must stay grounded in the official rubric specs in `spm-grading-api/specs/`; the AI may extrapolate beyond what the spec explicitly enumerates (the spec is deliberately limited), but must not contradict it.
- Backend (`spm-grading-api`, FastAPI) calls the Anthropic API for both OCR and grading, authenticated via a shared app secret header.
- Frontend (`spm-grader-app`) is a single React Native/Expo codebase shipping to iOS and Android, currently with one shared (non-OS-adapted) design language.
- History/local state currently lives in on-device AsyncStorage, not a backend database.

## Product Principles

- Ground every score and every piece of feedback in the real exam rubric — never a generic "AI thinks this is good writing" judgment.
- Extrapolate confidently where the spec is silent, but never contradict what it does say.
- Respect exam terminology and structure (bahagian/section, karangan, markah) exactly as SPM students already know it, in the language matching the subject.
- Make practice feel like progress, not just a one-off score: trend, streak, and history exist to show improvement over time.
- Don't claim a capability is live before it actually is.

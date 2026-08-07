---
target: spm-grader-app UI (whole app)
total_score: 25
max_score: 40
na_heuristics: 
p0_count: 2
p1_count: 3
timestamp: 2026-08-07T15-59-07Z
slug: spm-grader-app-src-screens
---
# SPM Grader UI Critique

Method: dual-agent (Assessment A: design/heuristic review · Assessment B: manual AI-slop pattern scan)

## Design Health Score: 25/40 (Acceptable)

| # | Heuristic | Score |
|---|-----------|-------|
| 1 | Visibility of System Status | 3/4 |
| 2 | Match System/Real World | 3/4 |
| 3 | User Control and Freedom | 3/4 |
| 4 | Consistency and Standards | 2/4 |
| 5 | Error Prevention | 2/4 |
| 6 | Recognition Rather Than Recall | 3/4 |
| 7 | Flexibility and Efficiency | 2/4 |
| 8 | Aesthetic and Minimalist Design | 3/4 |
| 9 | Help Recover from Errors | 3/4 |
| 10 | Help and Documentation | 1/4 |

## Design Specificity Verdict
Content layer grounded in real SPM terminology; visual/interaction layer templated
(generic SaaS-dashboard chrome). Deterministic scan confirmed: gradient reused 7x/5
files, identical card shape 24x/13 files, hero-metric template duplicated on
Home+Results, uppercase eyebrow pattern 8x/7 files.

## Priority Issues
- [P0] Home + GradeEssayScreen default to non-functional English subject
- [P0] Identical brand gradient reused on 7 unrelated controls (core slop signature)
- [P1] Every container shares one card shape regardless of content (24x/13 files)
- [P1] Hero-metric template duplicated on Home and Results + uppercase eyebrow 8x
- [P1] Two incompatible detail-disclosure patterns (inline expand vs native Alert)
- [P2] "Analysis" (English) header on all-BM Results screen
- [P2] Criterion score cards give no at-a-glance strong/weak signal
- [P3] Dev-only debug tools ship inline in production Settings
- [P3] Calendar day-dots are color-only, no redundant cue

## Persona Red Flags
Jordan (first-timer): lands on broken English path by default; icon-only tab bar;
first success invisible on Home; language flip on Results screen.
Casey (mobile): submit button below two full fields; captured photos not persisted;
delete icon close to row tap target.
Sam (accessibility): good coverage overall; Results criterion cards lack bundled
labels history rows have; error-type legend doesn't reach screen readers.

## Minor Observations
No formal radius/spacing token scale (22 distinct values). Sederhana band color
collides with brand gradient accent. HighlightedEssay silently drops unmatched
errors post-OCR-edit. No search/filter in history yet.

## Questions to Consider
1. Why does English win every default when it's the broken path?
2. What if the exam paper itself (marking-script textures, rubric framing) were
   the visual inspiration instead of a SaaS dashboard kit?
3. Should a first-ever "Lemah" land differently than a tenth one?

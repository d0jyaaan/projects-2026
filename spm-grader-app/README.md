# SPM Grader App (Expo)

## Running this in Expo Snack

Snack always uses `App.tsx` as the entry point, so this project uses
**React Navigation** (not Expo Router) — a single `App.tsx` root
rendering a bottom tab navigator with a custom tab bar.

1. Paste/import these files into Snack, keeping the folder structure:
   `src/context`, `src/components`, `src/screens`, `src/types`.
2. Snack should auto-detect the imports (`@react-navigation/native`,
   `@react-navigation/bottom-tabs`, `expo-blur`,
   `react-native-safe-area-context`, `react-native-screens`,
   `@expo/vector-icons`, `@expo-google-fonts/oswald`,
   `@expo-google-fonts/public-sans`, `@expo-google-fonts/kalam`) and
   prompt to install them. If it doesn't prompt, add them manually via
   Snack's dependency panel.

## Running this locally instead

```bash
npm install
cp .env.example .env   # then fill in APP_SHARED_SECRET
npx expo start
```

## Design system

**"Clipboard & Red Pen"** (`src/context/ThemeContext.tsx`): a kraft-clipboard/
paper aesthetic with red/blue teacher's-ink accents, replacing the earlier
violet-gradient theme.

- **Palette**: warm kraft board (`board`/`boardDeep`) and paper
  (`background`/`surface`/`chipBg`) backgrounds, flat ink-blue
  (`accentText`) for primary actions and "good" verdicts, ink-red
  (`danger`) for "weak" verdicts and destructive actions, gold
  (`gold`/`goldTint`) for mid-tier accents. No gradients anywhere.
- **Fonts** (`src/theme/typography.ts`): Oswald for stamped/display text
  (titles, tab labels, buttons, badges), Public Sans for body text and
  data, Kalam (handwriting) reserved for ink-annotation-feeling elements
  only — the big score number, margin notes — never for UI chrome.
- Both modes source every color from the same token set; dark mode swaps
  to a near-black kraft board and cream ink tones.

**Navigation**: `App.tsx` renders a `Tab.Navigator` with a fully custom
`tabBar` (`src/components/BubbleTabBar.tsx`) instead of the default
rectangular bar — a floating pill with 3 circular icon bubbles, frosted
glass background (`expo-blur`), and the active bubble lifts up and fills
with flat ink-blue.

**Copy**: rewritten throughout to avoid instructional/AI-report tone —
e.g. "Grade this essay" instead of "Submit for Grading", "Write it. Scan
it. Grade it." instead of explaining the two input fields, "Nothing
graded yet" instead of "No graded essays yet." No emojis anywhere;
icons are `Feather` from `@expo/vector-icons`.

## Structure

```
App.tsx                          — root: ThemeProvider > NavigationContainer > tabs
app.config.js                    — Expo config; extra.apiBaseUrl/appKey from env vars

services/
└── gradingApi.ts                 — OCR + grading API calls (base64-encodes photos for OCR)

src/
├── types/index.ts                — SubmissionContent type (mode/text/photoUris)
├── context/ThemeContext.tsx      — theme state, gradient + surface colors
├── components/
│   ├── InputSection.tsx          — type-or-camera input, gradient toggle, word count
│   └── BubbleTabBar.tsx          — custom floating bubble tab bar
└── screens/
    ├── GradeEssayScreen.tsx
    ├── HistoryScreen.tsx
    └── SettingsScreen.tsx
```

## What's built so far

- **Soalan**: text-only input (the exam question is always typed/pasted,
  no camera mode).
- **Esei**: toggled between **Write** (multiline text + live word count)
  and **Scan** (camera capture, multi-page support with numbered
  thumbnails and a remove button).
- **Scan mode has an OCR step**: once photos are captured, a "Process
  photos" button transcribes them into editable text (via `/ocr`) before
  grading — so the student can review/correct the transcription and see
  any spots the model flagged as hard to read. Grading always sends
  plain text, never an image.
- "Grade this essay" button — calls `/grade` (`services/gradingApi.ts`)
  and shows the result via an alert (placeholder until there's a
  dedicated results screen).
- History tab — empty-state placeholder; will list past graded
  submissions once results are persisted.
- Settings tab — dark mode toggle, using the same gradient as the rest
  of the app for its "on" state.

## Next steps (not yet done)

- Build a dedicated results screen instead of the `Alert.alert` summary
  in `GradeEssayScreen.tsx`.
- Save graded results so History has real data to show.
- Persist the dark mode preference across app restarts (e.g.
  `@react-native-async-storage/async-storage`).
- Consider supporting multiple accent color themes (violet/teal/etc.) —
  the current `ThemeColors` shape supports this by just adding more
  named palettes and a picker in Settings; no structural change needed.

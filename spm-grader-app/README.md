# SPM Grader App (Expo)

## Running this in Expo Snack

Snack always uses `App.tsx` as the entry point, so this project uses
**React Navigation** (not Expo Router) — a single `App.tsx` root
rendering a bottom tab navigator with a custom tab bar.

1. Paste/import these files into Snack, keeping the folder structure:
   `src/context`, `src/components`, `src/screens`, `src/types`.
2. Snack should auto-detect the imports (`@react-navigation/native`,
   `@react-navigation/bottom-tabs`, `expo-blur`, `expo-linear-gradient`,
   `react-native-safe-area-context`, `react-native-screens`,
   `@expo/vector-icons`, `@expo-google-fonts/quicksand`,
   `@expo-google-fonts/nunito`) and prompt to install them. If it doesn't
   prompt, add them manually via Snack's dependency panel.

### Setting API_BASE_URL / APP_SHARED_SECRET in Snack

Snack doesn't read `.env` or run `app.config.js` (that file only works
locally, via `npx expo start` -- see below). In Snack, add a plain
`app.json` file at the project root instead:

```json
{
  "expo": {
    "name": "SPM Grader",
    "slug": "spm-grader-app",
    "extra": {
      "apiBaseUrl": "https://your-backend-url",
      "appKey": "your-shared-secret"
    }
  }
}
```

Three gotchas that between them cause almost every "API isn't
configured" report in Snack:

- **Keys are camelCase** (`apiBaseUrl`, `appKey`), not the env var names
  (`API_BASE_URL`, `APP_SHARED_SECRET`) -- those only apply locally.
- **Don't also add `app.config.js`** to the Snack project. If both files
  exist, Expo prefers `app.config.js` -- and this repo's `app.config.js`
  reads from `process.env`, which doesn't exist in Snack, so it silently
  wins with empty values no matter what's correctly set in `app.json`.
- **After editing `app.json`, fully reconnect** -- close Expo Go
  completely (not just background it) and rescan a freshly-generated QR
  (refresh the Snack tab first). The manifest (where `extra` lives) is
  fetched once per connection; an in-app reload alone only refreshes the
  JS bundle, not the manifest, so edits can look like they "didn't take"
  when really the device just never re-fetched them.

## Running this locally instead

```bash
npm install
cp .env.example .env   # then fill in APP_SHARED_SECRET
npx expo start
```

## Design system

**"Soft Pastel"** (`src/context/ThemeContext.tsx`): rounded cards, soft
shadows, and a sage-green/mint/sky/pink/butter/lavender pastel palette,
replacing the earlier kraft-clipboard/paper theme.

- **Palette**: a warm off-white/sage `background`/`panel`/`surface`
  surface stack, a green `heroRing` as the primary accent (progress
  rings, primary buttons, active tab/segment fills, links), and six
  pastel token families (`mint`/`sky`/`pink`/`butter`/`lav`/`danger`,
  each with a `Bg`/`Ring`/`Deep` triad) used across stat cards, badges,
  criteria bars/tabs, and tinted point cards. The Home hero card and
  Results score hero use real gradients (`expo-linear-gradient`); the
  trend chart's area fill uses `react-native-svg`'s in-SVG gradient.
- **Fonts** (`src/theme/typography.ts`): Quicksand (rounded/geometric)
  for display text — titles, tab labels, buttons, badges, stat numbers —
  Nunito (rounded humanist) for body text and data, the app-wide
  default.
- **Streak celebration**: tapping the Home hero card (or crossing a new
  streak milestone automatically) pops a Duolingo-style overlay with a
  spring-animated flame, falling confetti, and a dismiss button —
  skipped under Reduce Motion.
- **Per-criteria trend**: the Home trend chart has a tab row for all five
  scoring criteria (Keseluruhan/Isi Kandungan/Bahasa/Gaya
  Penulisan/Format & Struktur), each with its own accent color that
  recolors the plotted line and area fill.
- Both modes source every color from the same token set; dark mode swaps
  to a near-black sage background and brighter pastel accents.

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

## Practice tab (SPM question bank)

Browse trial-paper questions, answer MCQs in the app, and build a custom
paper as a PDF (with a separate answer scheme PDF).

- **Data**: questions, tags and papers live in Supabase Postgres, figures
  in the public `figures` Storage bucket (schema in `/supabase/migrations`).
  `src/practice/remote.tsx` downloads the bank on first launch, caches it
  on the device, and re-downloads only when `bank_versions` changes, so
  new papers arrive without an app update. Set `SUPABASE_URL` and
  `SUPABASE_KEY` (the publishable key) in `.env`.
- **Adding papers**: import on the PC, then run
  `node tools\sync_supabase.mjs` in the question bank folder (a copy is in
  `/supabase/sync_supabase.mjs`; add `--approved-only` once questions are
  reviewed, `--dry-run` to check first). Nothing in the app repo changes.
- **Screens** (`src/screens/practice/`): Practice home (smart drill, weak
  topics, chapters), question browser (search, progress chips, and a
  filter sheet for form, chapter, concept, year, state, paper, type,
  diagram, sort), question viewer (BM/EN, figures, answer + skema,
  footnotes, bookmark), paper builder (title, school line, Quick fill,
  reorder, language, PDFs) and Progress.
- **Tracking** (`src/practice/PracticeContext.tsx`, `skill.ts`): stored on
  the device per user. Answering in the app records each attempt, updates
  an Elo-style skill per chapter and puts missed questions on a review
  schedule (1 day, then 2.5x). Downloading a question paper marks its
  questions as done. Smart drill mixes about 50% due reviews, 35% weak
  topics and 15% new questions.
- **PDF**: `expo-print` + `expo-sharing` on iOS/Android (share sheet, save
  to Files). On web the paper opens the browser's print dialog, where
  "Save as PDF" downloads it.

### Trying it on an iPhone

The App Store Expo Go only runs the newest Expo SDK, and this app is on
SDK 54 with native Google Sign-In, so use the web build over Wi-Fi:

1. On the PC: `npx expo start --web` (PC and iPhone on the same Wi-Fi).
2. Find the PC's IP (`ipconfig`, IPv4 address), then open
   `http://<that IP>:8081` in Safari on the iPhone.
3. On the sign-in screen tap **Try without signing in (dev only)**. That
   link only exists in development builds.
4. Share > Add to Home Screen gives it a full-screen icon.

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

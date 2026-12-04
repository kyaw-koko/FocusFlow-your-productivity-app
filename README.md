# FocusFlow

**An offline-first personal productivity workspace for Android, Web, and iOS — built with Expo, React Native, TypeScript, NativeWind v4, and local SQLite.**

> **Release Links (Placeholders)**
> - **Web Deployment:** `[Add Web Deployment URL]`
> - **Android APK Release:** `[Add Android APK Release URL]` (`com.focusflow.offline`)

---

## Why FocusFlow

FocusFlow was created around a simple belief: **"small goals make big changes."**

Busy students, software builders, and competitors often juggle two disconnected tools: a daily to-do list for immediate chores and a separate note or calendar for long-term ambitions. FocusFlow brings both together in a calm, distraction-free workspace that connects day-to-day execution (`Temporary Tasks` & `Today Schedule`) directly to upcoming deadlines (`Long Term Calendar`) and multi-step milestones (`Big Goal` & `Small Goals`).

Every record stays on your device with **zero backend servers, zero subscriptions, and zero login walls**. Whether you are on a commute, in a library without Wi-Fi, or offline on Android, your workspace opens instantly and persists every change locally.

---

## Core Features & Modules

### 1. Temporary Tasks (`src/components/TaskScreen.tsx`)
- **Quick Capture:** Inline quick-add input bar with priority selector (`Low`, `Normal`, `High` / `urgent`, defaulting to `Normal`).
- **Search & Live Filter Counts:** Real-time text search across title, category, and priority, paired with `All (N)`, `Active (N)`, and `Completed (N)` filter pills.
- **Task Management:** One-tap completion toggle with strikethrough styling, tap-to-edit modal (supporting due date and optional category), delete with confirmation, and bulk `Clear completed`.

### 2. Today Schedule (`src/components/TodayScreen.tsx`)
- **06:00–23:00 Hourly Timeline:** Google Calendar–inspired daily time-block grid from `6:00 AM` to `11:00 PM` with per-hour quick-add (`+ Add at {hour}` pre-filling `HH:00` to `HH+1:00`, or `23:59` at hour 23).
- **Live Clock & KPI Summary:** Displays `Total`, `Completed`, and live `Local Time` (`HH:MM`) summary cards alongside the current weekday badge.
- **Category Styling & Validation:** Color-coded blocks for `work`, `study`, `personal`, and `health`, strict `24-hour HH:MM` (`start < end`) validation, and overlap prevention against existing blocks.

### 3. Long Term Calendar (`src/components/CalendarScreen.tsx`)
- **Monthly Grid & Navigation:** Previous/next month controls, `Today` jump button, today outline, selected-date highlight, and up to 3 tag-colored dot markers per calendar cell.
- **Tagged Events:** Date-specific event list sorted chronologically by time with distinct color tag badges (`indigo` Milestone, `emerald` Growth, `amber` Review, `rose` Deadline) and full create/edit/delete support.

### 4. Big Goal, Small Goals & Subtasks (`src/components/GoalsScreen.tsx` & `ItemModal.tsx`)
- **Big Goal & Journey Roadmap:** High-contrast Big Goal card displaying overall milestone completion percentage, deadline, link management, and a horizontally scrollable **Journey Roadmap** (`completed`, `in-progress`, `todo` nodes). Tapping any roadmap step smoothly scrolls to and highlights the corresponding Small Goal card.
- **Box vs. Bar View Modes:** Switch seamlessly between **Box** view (full cards with interactive inline subtask checklists) and **Bar** view (compact horizontal rows with `Subtasks: X/Y` progress bars), persisted in user settings.
- **Reordering & Referential Integrity:** Move Small Goals up or down (`ChevronUp` / `ChevronDown`) to customize roadmap priority, and automatically clean up `bigGoal.linkedGoalIds` whenever a linked Small Goal is deleted so progress stays accurate.

### 5. Profile, Offline Persistence & Backup/Restore (`src/components/ProfileScreen.tsx` & `src/infrastructure/`)
- **Local Identity & Avatar:** Edit display name, bio, and profile photo (`expo-image-picker` with `1:1` crop; stored in app documents on native or Base64 data URI on Web).
- **Dual-Driver Local Persistence:**
  - **Native (Android / iOS):** Atomic SQLite persistence (`focusflow.db` with `WAL` mode) via `expo-sqlite`.
  - **Web:** `window.localStorage` (`focusflow.appState.v1`).
- **Data Safety & Recovery:** First-run-only starter seeding, strict schema validation (`normalizeAppData`) before any backup import commits, non-destructive error recovery screen if stored JSON is malformed, and explicit confirmation prompts before destructive reset or delete actions.
- **Portable JSON Backups:** Export full state (including embedded Base64 avatar bytes) via Android share sheet or browser JSON download, and restore compatible app or original HTML backups.

---

## Design System & Tech Stack

### Visual Design
- **Warm Stone & Charcoal/Sage Palette:** Calm off-white canvas (`#F7F6F2`), soft stone secondary surfaces (`#EFECE6`), elevated `#FFFFFF` cards with subtle `#E5E2DC` borders, deep charcoal ink (`#1C1D1B`), muted warm-gray secondary text (`#6B6D67`), and restrained charcoal (`#242824`) primary actions accented by soft sage (`#4A6B53`), olive (`#596654`), sand (`#8C6D3F`), and terracotta (`#A8443A`).
- **Typography:** Bundled `@expo-google-fonts/plus-jakarta-sans` weights (`400`–`800`) loaded offline via `expo-font` with Myanmar script fallbacks (`Pyidaungsu`, `Noto Sans Myanmar`, `Padauk`) and `tabular-nums` alignment on numeric badges.
- **Vector Iconography:** Consistent stroke icons from `lucide-react-native` + `react-native-svg`, plus a custom SVG archery bullseye-with-arrow logo in `Header.tsx`.

### Technical Stack & Key Configs
- **Framework:** Expo SDK 54 (`expo ~54.0.0`), React `19.1.0`, React Native `0.81.4`, React Native Web `^0.21.4`
- **Language & Styling:** TypeScript `~5.9.2` (`strict: true`), NativeWind `^4.2.7`, Tailwind CSS `^3.4.19`, `react-native-reanimated ~4.1.1`
- **Persistence & Device APIs:** `expo-sqlite`, `expo-file-system`, `expo-image-picker`, `expo-document-picker`, `expo-sharing`, `react-native-safe-area-context`
- **Project Structure:**
  - `App.tsx` — App container, state management, modal/backup/avatar orchestration
  - `src/domain/types.ts` — Domain models & starter seed data (`initialData`)
  - `src/infrastructure/` — `appDataStore.ts` (shared validation/SQLite store), `database.ts`, `database.web.ts`
  - `src/components/` — `Header.tsx`, `BottomNav.tsx`, `TaskScreen.tsx`, `TodayScreen.tsx`, `CalendarScreen.tsx`, `GoalsScreen.tsx`, `ProfileScreen.tsx`, `ItemModal.tsx`, `utils.ts`, `types.ts`
  - `app.json` & `eas.json` — Expo config (`com.focusflow.offline`, `READ_MEDIA_IMAGES` permission, icon/splash) and EAS `preview` (`.apk`) / `production` (`.aab`) build profiles

---

## Getting Started & Offline Distribution

### Prerequisites
- Node.js LTS (`22.18+` recommended for `npm test` using `node:sqlite`)
- npm (included with Node.js)
- Android Studio / Android SDK (optional, for local Android emulator runs) or an Expo EAS account (for cloud `.apk` builds)

### 1. Install & Verify Locally
```sh
npm ci
npm run typecheck
npm test
```
*(On Windows PowerShell, use `npm.cmd run typecheck` and `npm.cmd test` if script execution policy blocks `npm`.)*

### 2. Run in Development
```sh
# Start Expo Metro bundler (choose Android, iOS, or Web)
npx expo start

# Or launch directly in a browser
npx expo start --web
```

### 3. Export Static Web Bundle (Offline/Self-Hosted Web)
```sh
npx expo export --platform web
```
This outputs a standalone static Web bundle under `dist/` (or pass `--output-dir <dir>`).

### 4. Build Standalone Android APK (EAS)
The `preview` profile in `eas.json` is configured for internal `.apk` distribution (`"buildType": "apk"`):
```sh
npx eas-cli@27.4.1 login --device
npx eas-cli@27.4.1 whoami
npx eas-cli@27.4.1 build --platform android --profile preview
```
See [BUILD_INSTRUCTIONS.md](BUILD_INSTRUCTIONS.md) for token-based (`EXPO_TOKEN`) login and local Android build details.

---

## Project Status & Notes

- **Verified Checks:**
  - `npm.cmd run typecheck` (`tsc --noEmit`): Passing.
  - `npm.cmd test` (`tests/appDataStore.test.mjs`): 5/5 SQLite initialization, CRUD persistence, JSON backup round-trip/validation, reset, and corrupted-payload preservation tests passing.
  - `npx.cmd expo export --platform web` and `npx.cmd expo export --platform android`: Both bundle cleanly with NativeWind CSS, bundled fonts, and Lucide vector icons.
- **Current Limitations:**
  - Physical Android device / emulator verification (`expo-sqlite`, `expo-image-picker`, `expo-document-picker`, `expo-sharing`) has not yet been run because Android SDK / `adb` tools are not present in the build environment.
  - Generating the downloadable `.apk` artifact requires Expo EAS account authentication (`eas login` or `EXPO_TOKEN`).
- **Original HTML Reference:** The single-file HTML prototype (`focusflow_offline_productivity_app (2).html`) and extracted default profile portrait (`assets/original-profile-avatar.jpg`) remain in the repository for reference.

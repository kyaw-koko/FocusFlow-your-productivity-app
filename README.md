# FocusFlow for Android

FocusFlow is an Expo and React Native productivity app. Tasks, schedules, calendar events, goals, subtasks, profile data, settings, and avatar path are stored locally in SQLite. The app does not require a network connection for normal use.

## Features

- Temporary tasks with create, edit, delete, completion, priority, category, due date, search, and status filters.
- Daily schedule with create, edit, delete, completion, time ordering, and overlap validation.
- Monthly calendar with month navigation, today and selected-date indicators, event markers, and event CRUD.
- Editable big goal and linked small-goal roadmap progress, with Box/Bar preference, status editing, and editable/deletable subtasks.
- Today schedule displayed as the original 06:00–23:00 hourly timeline with a live local clock, category tags, and overlap validation.
- Local profile name and biography, plus a selected avatar copied into app document storage.
- JSON backup export through Android's share sheet (including selected profile photo data), validated restore of app and original HTML backups, and confirmed local reset.
- SQLite persistence with preservation of malformed saved payloads for recovery rather than automatic demo-data replacement.

## Install and run

Install Node.js LTS and Android Studio with the Android SDK, then run:

```sh
npm install
npx expo install --fix
npx expo start
```

Press `a` to launch on a configured Android emulator, or build a native development app with `npx expo run:android`. Expo Go may not support every native module version; use a development build if needed.

## Backup and restore

Open **Profile & Data**, choose **Export backup JSON**, and save/share the resulting `focusflow-backup.json` somewhere safe. To restore, choose **Import backup JSON**, select the file, and confirm replacement. Import validation runs before the existing SQLite row is changed. Reset replaces all local records with the starter sample and requires an explicit confirmation.

Run the local persistence and backup tests with `npm test` (Node.js 22.18+; uses Node's built-in SQLite).

## Android APK

The `preview` EAS profile creates an installable APK:

```sh
npx eas-cli login
npx eas-cli build --platform android --profile preview
```

The APK will be available from the EAS build result after the cloud build finishes. A signed local release build also requires Android signing configuration. The package identifier is `com.focusflow.offline`. EAS account access is needed to run a cloud build.

## Source reference and limitations

The original `focusflow_offline_productivity_app (2).html` is included in the project. Its Burmese UI, original sample data, linked goal IDs, color tags, settings, and embedded profile avatar informed the native screens and seed data. The two supplied ZIPs contain architecture notes, not additional image or font files. A standalone profile portrait from the HTML is included in `assets/original-profile-avatar.jpg`. No WebView is used. Core SQLite and backup logic has automated tests, but Android runtime, photo picker, offline installation, and APK output still need device verification.

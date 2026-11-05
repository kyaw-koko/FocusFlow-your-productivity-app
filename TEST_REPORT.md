# Test report

Updated: 2026-11-05

## Passed

- `npx.cmd tsc --noEmit` — passed after the source-alignment and backup changes.
- `npm.cmd test` — 5 tests passed, 0 failed. Tests use Node's built-in SQLite in-memory database and cover schema initialization/seed, task/schedule/calendar/goal/subtask create-edit-delete persistence, JSON export/import and invalid-import protection, reset, and preservation of corrupt saved payloads.
- `npx.cmd expo config --type public` — passed. Name, SDK 54, package ID, permissions, icon, adaptive icon, and splash resolved.
- `npx.cmd expo export --platform android --output-dir .expo-export` — passed. Metro bundled the Android app (605 modules, 1.89 MB Hermes bundle) and included the original profile image asset. This is a JavaScript bundle export, not an installable APK.
- `npm.cmd ls --depth=0` — passed; dependencies are present.
- Expo local `bundledNativeModules.json` — each installed Expo module matches the SDK 54-compatible version: file-system 19.0.24, document-picker 14.0.8, image-picker 17.0.11, sharing 14.0.8, sqlite 16.0.10, and status-bar 3.0.9.
- `npx.cmd --yes expo-doctor` with network permission — 18/18 checks passed. It reports a warning that bundled native modules could not be fetched.

## Environment / external blockers

- `npx.cmd expo install --check` — fails with `TypeError: fetch failed` while fetching Expo's compatibility metadata. The installed versions were checked against the local Expo SDK 54 bundled module map instead; no mismatch was found.
- EAS CLI 27.4.1 installed and ran. `eas whoami` returned `Not logged in`.
- `eas build --platform android --profile preview --non-interactive` was attempted. It stopped before submission with: `An Expo user account is required to proceed. Either log in with eas login or set the EXPO_TOKEN environment variable if you're using EAS CLI on CI`.
- The reported browser redirect to `localhost:50233` has no listening callback process in this environment. `eas login --device` was attempted, but the initial default-sandbox request to `https://api.expo.dev/v2/auth/device_authorization` could not connect. A later HTTPS probe with network permission reached `api.expo.dev` (API root returned 404). Authentication remains unverified because no account credentials were available. Next attempt device-code login in the user's terminal with `npx eas-cli@27.4.1 login --device`; organization SSO accounts can use `npx eas-cli@27.4.1 login --sso`.
- No EAS auth object/token is present in the local Expo state; no credentials were supplied. No APK URL or artifact exists.
- Android device/emulator checks were not performed. `adb` and Android SDK were not found; Java 17 is installed.
- Original HTML source was inspected, including behavior and data. The two provided ZIPs contain architecture notes only. Android visual parity and device-only behavior remain unverified.
- Git status/diff cannot be produced because the project directory is not a Git repository.

# Test report

Updated: 2026-12-04

## Passed

- `npm.cmd run typecheck` — passed (`tsc --noEmit`, exit code 0) after security hardening and GitHub cleanup.
- `npm.cmd test` — 9 passed, 0 failed (`tests/appDataStore.test.mjs` covering initialization/seed behavior, CRUD/persistence, JSON export/import and validation, reset, preservation of corrupted saved state, 5 MB oversized backup rejection, `sanitizeAvatarUri`, strict `normalizeAppData` validation, and `hasScheduleOverlap`).
- `npx.cmd expo export --platform web` — passed with NativeWind; Metro bundled 2628 modules, 18.8 kB CSS bundle, and 3.12 MB JS bundle (temporary export folder removed afterward).
- `npx.cmd expo export --platform android` — passed with NativeWind; Metro bundled 3301 modules into a 6.13 MB Hermes bundle (temporary export folder removed afterward).
- Earlier baseline checks (from 2026-11-06): `npx.cmd expo config --type public` and `npx.cmd --yes expo-doctor` (18/18 checks) passed.

## Blocked or not run

- `npx.cmd expo install --check` — failed with `TypeError: fetch failed` while requesting Expo compatibility metadata. Expo Doctor's metadata warning and this failure indicate the remote metadata endpoint is inaccessible from this environment.
- `eas whoami` — `Not logged in`. Android preview build stopped before submission because an Expo account is required.
- EAS CLI 27.4.1 device login was retried and failed its request to `https://api.expo.dev/v2/auth/device_authorization`; a credential-free GET to the same endpoint timed out. The preview build was retried and stopped before submission with `An Expo user account is required to proceed`. No account credentials were available; no APK URL or artifact exists. Project `.npmrc` selects the official npm registry and bypasses the stale `127.0.0.1:2080` npm proxy.
- `npm audit` — 14 advisories remain in the Expo dependency tree after non-forced fixes. npm reports that remaining Expo fixes require a major Expo upgrade; no forced SDK upgrade was made.
- Interactive browser UI verification via Chrome DevTools could not connect (`DevToolsActivePort` unavailable because Chrome remote debugging was not enabled); live web rendering at `http://localhost:8081` remains for manual browser inspection.
- Android device checks were not run. Android SDK, emulator, and `adb` are unavailable on PATH.
- EAS preview APK build remains blocked without an authenticated Expo account.

## Repository note

Git metadata is present. `node_modules/`, `.expo/`, `.expo-export*/`, `dist/`, `web-build/`, binaries, logs, and environment files are excluded via `.gitignore`, and previously tracked `node_modules/` paths plus stray `.zip` archives have been removed from Git's index for a clean public push.

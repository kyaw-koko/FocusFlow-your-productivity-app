# Android build instructions

## Standalone APK (EAS)

1. In the project terminal, run `npx eas-cli@27.4.1 login --device`. Keep the terminal open, then follow the URL and one-time code it prints in your browser. This avoids the callback to `localhost:50233` and avoids entering a password into the CLI. If the account is managed through organization SSO, use `npx eas-cli@27.4.1 login --sso` instead.
2. Confirm login with `npx eas-cli@27.4.1 whoami`. If device login itself reports an error, check that the terminal can reach `https://api.expo.dev`, then retry. For username/password login, use `npx eas-cli@27.4.1 login --no-browser`; the password must be entered only at the terminal prompt.
3. From the project root run `npx eas-cli@27.4.1 build --platform android --profile preview`.
4. Wait for EAS Build to finish and download the `.apk` artifact from the build page or CLI result.
5. Install the APK on an Android test device and verify offline startup, persistence, image selection, and backup restore.

The `preview` profile in `eas.json` uses `android.buildType: apk` and internal distribution. The app identifier is `com.focusflow.offline`.

If both login flows fail, create an Expo access token in your Expo account using [Expo's programmatic access instructions](https://docs.expo.dev/accounts/programmatic-access/) and use it in the current PowerShell session. Replace the placeholder locally and do not paste the token into chat or save it in project files:

```powershell
$env:EXPO_TOKEN = '<your Expo access token>'
npx eas-cli@27.4.1 whoami
npx eas-cli@27.4.1 build --platform android --profile preview
Remove-Item Env:EXPO_TOKEN
```

The EAS CLI is available in the current environment, but it reports `Not logged in` / `An Expo user account is required to proceed`. The browser callback on port 50233 had no listener. A direct EAS device-login request to `https://api.expo.dev/v2/auth/device_authorization` failed; a credential-free GET to that endpoint timed out, although a basic HTTPS request to the API root succeeded. No Expo credentials were available to complete login. Retry device-code login from a terminal with Expo authentication API access, or use the session-only token method above. Never share a password or Expo token in chat. The Expo local auth state currently has no authenticated user. The project `.npmrc` selects the official npm registry and bypasses the stale local npm proxy for package installation.

## Local Android development build

Install Android Studio and required SDK/build tools, then run `npx expo run:android`. This creates/runs a local native debug app; it is not a signed production APK. The current environment has Java 17 but no Android SDK/emulator or `adb` on PATH, so local device testing is not currently possible.

The project includes a generated FocusFlow icon, Android adaptive foreground, and branded splash image. The original HTML source is present; compare exact rendering on an Android device when one is available.

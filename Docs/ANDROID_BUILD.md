# Android Offline Build Guide — Mass Effect: Terminus Protocol

This project includes a lightweight, offline-first Android Gradle wrapper project under `android/` powered by AndroidX `WebViewAssetLoader`. Core gameplay, local saves (`localStorage`), the offline lorebook, custom DLC campaigns, and the Campaign Studio run **100% offline** inside the APK with no server or Gemini API key required.

## Prerequisites (on your build machine)

- **Node.js** 18+ and `npm`
- **JDK 17** (`java -version`)
- **Android Studio** or **Android SDK Command-Line Tools** (`ANDROID_HOME` set, API 34 platform installed)
- **Gradle 8.7+** (either installed locally or generate the wrapper jar via `gradle wrapper`)

> **Note:** In this cloud build environment, `java` and `ANDROID_HOME` are not installed, so no `gradle-wrapper.jar` binary or compiled APK was fabricated here. Follow the exact steps below on a machine with JDK 17 + Android SDK to generate a real APK.

## Step 1: Build and Sync Web Assets

From the repository root:

```bash
npm install
npm run build
npm run android:sync
```

`npm run android:sync` executes `scripts/sync-android.mjs`, which copies the production Vite bundle from `dist/` into `android/app/src/main/assets/public/` and rewrites root-relative `/assets/` links in `index.html` to `./assets/`.

## Step 2: Build a Debug APK

Option A — **Android Studio**:
1. Open the `android/` directory in Android Studio.
2. Let Gradle sync (Android Studio will install the wrapper/SDK components automatically).
3. Run **Build → Build Bundle(s) / APK(s) → Build APK(s)**.

Option B — **Command line**:
1. If `android/gradle/wrapper/gradle-wrapper.jar` is not yet present, generate the real wrapper files inside `android/`:
   ```bash
   cd android
   gradle wrapper --gradle-version 8.7
   ```
2. Compile the debug APK:
   ```bash
   ./gradlew assembleDebug
   ```
   (On Windows, use `gradlew.bat assembleDebug`.)

Output path:
```
android/app/build/outputs/apk/debug/app-debug.apk
```

## Step 3: Build a Signed Release APK

1. Create a release keystore (keep it private, never commit it):
   ```bash
   keytool -genkey -v -keystore terminus-release.jks -keyalg RSA -keysize 2048 -validity 10000 -alias terminus
   ```
2. Configure signing in `android/app/build.gradle` (via environment variables or an untracked `keystore.properties` file).
3. Run:
   ```bash
   cd android
   ./gradlew assembleRelease
   ```

Output path:
```
android/app/build/outputs/apk/release/app-release.apk
```

## Mobile Integrations Included

- **`WebViewAssetLoader` virtual origin** (`https://appassets.androidplatform.net/index.html`) serves bundled assets from `assets/public/` so `fetch()`, ES modules, and `localStorage` work reliably offline.
- **Hardware / gesture back button**: `MainActivity` dispatches a cancelable `android-back` JS event so open modals/drawers close cleanly before exiting the app.
- **Background autosave**: `MainActivity.onPause()` dispatches `app-background` so the app immediately writes an autosave snapshot before Android suspends the process.
- **Orientation stability**: `android:configChanges` keeps the WebView alive across rotations without losing state.

# Android Offline Build Guide — Mass Effect: Terminus Protocol

This project includes a lightweight, offline-first Android Gradle wrapper project under `android/` powered by AndroidX `WebViewAssetLoader`. Core gameplay, local saves (`localStorage`), the offline lorebook, custom DLC campaigns, and the Campaign Studio run **100% offline** inside the APK with no server or Gemini API key required.

## Automated APK Builds via GitHub Actions (Recommended)

A fully automated CI/CD workflow is provided at `.github/workflows/build-apk.yml`. You do **not** need to install Java, the Android SDK, or Gradle on your local machine to get an APK:

1. Push your changes to GitHub (to `main` or `master`).
2. Go to your repository on GitHub and click the **Actions** tab.
3. Select **Build Android APK** (or click **Run workflow** from the top right to trigger a build manually).
4. Once the job completes, download the **TerminusProtocol-Android-APK** artifact zip from the run summary.
5. Extract the zip and install `TerminusProtocol-v3.0.0-debug.apk` directly onto your Android device!

---

## Local Build Prerequisites (if building on your own machine)

- **Node.js** 18+ and `npm`
- **JDK 17** (`java -version`)
- **Android Studio** or **Android SDK Command-Line Tools** (`ANDROID_HOME` set, API 34 platform installed)
- **Gradle 8.7+** (either installed locally or generate the wrapper jar via `gradle wrapper`)

> **Note:** In the cloud container environment, `java` and `ANDROID_HOME` are not installed. Use the GitHub Actions workflow above or a local development machine with JDK 17 + Android SDK to generate the APK.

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
- **Hardware / gesture back button**: `MainActivity` dispatches a cancelable `android-back` JS event so open modals/drawers close cleanly, gameplay returns to the Main Menu with an autosave, and only the Main Menu allows exiting the app.
- **Background autosave**: `MainActivity.onPause()` dispatches `app-background` so the app immediately writes an autosave snapshot while actively playing before Android suspends the process.
- **Orientation stability**: `android:configChanges` keeps the WebView alive across rotations without losing state.

## App Structure (4 Clear Layers)

1. **Main Menu** — Launches first (no auto-entry into a campaign). Displays **Continue** only when a valid saved game exists, plus **New Campaign**, **Load Game**, **Campaign Library**, and **Settings**.
2. **Gameplay Screen** — Full-viewport scene background, character sprites, calm dialogue/narration surface, choices, and a minimal top bar with a single **Menu** button.
3. **Gameplay Menu** — Consolidated slide-in drawer housing Character, Inventory, Missions, Codex, Map, Save/Load, Settings, and Return to Main Menu.
4. **Campaign Library & Studio** — Separated from gameplay. Built-in and custom DLC packages support offline import/export, and **Campaign Studio** sits in a clearly secondary authoring section (and inside Settings).

When running on `appassets.androidplatform.net`, `file:`, `capacitor:`, or offline (`navigator.onLine === false`), relative `/api/*` AI calls are skipped automatically so the standalone APK makes no failing network requests.


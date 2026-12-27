FIX ANDROID KOTLIN DEPENDENCY CONFLICT — GET THE APK BUILD GREEN

Inspect the latest commit "30d71776ec9aed4ce798eea9853d622bb0ccb864" on "main".

The previous CI blockers are resolved. Node installation, TypeScript validation, all 48 tests, Vite production build, asset synchronization, JDK setup, Android SDK setup, and Gradle 8.7 setup all pass.

The remaining failure occurs during "assembleDebug":

Duplicate Kotlin classes are detected between:

- kotlin-stdlib 1.8.22
- kotlin-stdlib-jdk8 1.6.21

Your task is to identify the exact transitive dependency introducing the older Kotlin library and resolve the version conflict properly.

Requirements:

1. Inspect the complete Gradle dependency tree.
2. Identify which AndroidX or other dependency introduces the conflicting Kotlin artifacts.
3. Align Kotlin standard-library dependencies to compatible versions using Gradle dependency constraints, resolution rules, or an appropriate dependency upgrade.
4. Do not blindly exclude libraries if doing so could break runtime functionality.
5. Preserve AndroidX WebViewAssetLoader and existing Android functionality.
6. Build both debug and release variants where possible.
7. Verify the APK is actually generated.
8. Preserve all previously passing web tests and checks.
9. Update the workflow only if necessary.
10. Commit the fix.

Run:

npm ci
npm run lint
npm test
npm run build
npm run android:sync

cd android
./gradlew dependencies
./gradlew assembleDebug
./gradlew assembleRelease

Confirm the debug APK exists at:

"android/app/build/outputs/apk/debug/app-debug.apk"

Ensure GitHub Actions uploads the APK artifact successfully.

Do not claim success until the Android build actually completes.ly occupy valuable gameplay space with panels that are only occasionally needed.

The player should be able to focus on the story and bring up supporting information whenever necessary.

Opening a panel should not unnecessarily reset the current scene, dialogue, scroll position, or gameplay state.

Avoid stacking too many overlays. Maintain a clear navigation hierarchy and make it obvious how to return to the game.

## 3. Keep the Application Lightweight

Performance and resource consumption matter.

- Avoid unnecessary dependencies.
- Avoid excessive DOM rendering and unnecessary component updates.
- Lazy-load nonessential screens and large campaign content where appropriate.
- Keep animations subtle and efficient.
- Avoid memory leaks and unbounded state accumulation.
- Optimize images and other campaign assets.
- Avoid loading the entire Campaign Studio when the player is simply playing a campaign.
- Keep AI authoring functionality separate from the ordinary gameplay runtime.
- Avoid background processing that drains mobile battery without a clear purpose.

The application should remain responsive on ordinary Android hardware, not just modern desktop computers.

## 4. Android Packaging — Gradle Build Is Required

The project must have a working Android build path.

Inspect the existing project to determine whether an Android wrapper or Gradle configuration already exists. Preserve and improve it where possible.

If no Android build configuration exists, implement an appropriate Android packaging solution compatible with the existing React + TypeScript + Vite application. Prefer a lightweight solution such as Capacitor if appropriate rather than rewriting the application as a native Android project.

Requirements:

- A valid Android Gradle project.
- Gradle wrapper included in the repository.
- A build configuration that can produce a debug APK.
- A release build configuration suitable for generating a signed APK or Android App Bundle.
- Correct application ID, versioning, and Android SDK configuration.
- Local asset packaging so installed campaigns and gameplay work offline.
- Correct Android back-button behavior for drawers, dialogs, and navigation.
- Safe handling of application backgrounding and resuming.
- Persistent save behavior when the app is suspended or closed.

The project must be buildable through Gradle, not merely runnable in a browser.

Provide clear build commands and verify the Android build if the environment supports it.

At minimum, the intended debug build command should be documented, for example:

```bash
cd android
./gradlew assembleDebug
```

The resulting APK should be available at the standard Gradle output location:

```text
android/app/build/outputs/apk/debug/app-debug.apk
```

Do not claim an APK was generated unless the build actually succeeded and the file exists.

## 5. Final UX Acceptance Criteria

Before considering the work complete, verify that:

1. The primary gameplay screen works comfortably on a phone.
2. Dialogue and choices are readable and easy to tap.
3. Menus and secondary panels can be opened and dismissed easily.
4. The main gameplay area is not permanently crowded by unnecessary interface elements.
5. Navigation behaves correctly with Android's back button.
6. The application handles backgrounding and resuming without losing progress.
7. The application does not require an internet connection for ordinary gameplay.
8. The Android Gradle project can produce a debug APK.
9. The application remains lightweight and responsive.

**Design principle:** The story is the main attraction. The interface should support the experience, not compete with it. Give the player space, show information when it matters, and hide everything else until it is needed.

ANDROID DELIVERY FIX — CI/CD AND GRADLE VERIFICATION

Inspect the latest "main" branch of "ashiuo/ME_VN".

The latest GitHub Actions build ("8ae4eaae") failed before dependency installation because "actions/setup-node" cannot find a package lockfile while npm caching is enabled.

Fix the delivery pipeline completely.

Requirements:

1. Generate and commit a proper "package-lock.json" matching the current "package.json". Do not rely on floating dependency resolution in production builds.
2. Keep "npm ci" as the primary dependency installation command. Remove the fallback "npm ci || npm install"; we want reproducible builds, not silently changing dependency resolution.
3. Ensure "actions/setup-node" caching works with the committed lockfile.
4. Verify that the Android Gradle wrapper is correctly generated and committed:
   - "android/gradlew"
   - "android/gradlew.bat"
   - "android/gradle/wrapper/gradle-wrapper.jar"
   - "android/gradle/wrapper/gradle-wrapper.properties"
5. Verify that the wrapper uses Gradle 8.7 and is executable on Linux.
6. Correct any Android SDK, JDK, Gradle, or plugin compatibility issues discovered during the actual build.
7. Verify that "npm run lint", "npm test", "npm run build", and "npm run android:sync" all succeed.
8. Run "./gradlew assembleDebug" from "android/".
9. Confirm that the APK exists at "android/app/build/outputs/apk/debug/app-debug.apk".
10. Fix the GitHub Actions workflow so a successful run uploads the actual APK as a downloadable artifact.
11. Ensure release builds are configured correctly, but do not fabricate a signed release APK or commit signing credentials.
12. Keep the existing mobile-first UI, offline functionality, campaign system, and save compatibility intact.

Do not stop at fixing the missing lockfile. Run the entire pipeline and resolve subsequent failures.

Do not claim an APK was generated unless the file exists.

Commit the completed changes and report the successful build, test results, APK location, and commit hash.inguish it from offline gameplay.

---

# 8. PLAYER EXPERIENCE AND INTERFACE

Improve the application into a cohesive RPG experience.

The interface should make it easy to understand:

- Where the player is.
- What is happening.
- Who they are speaking with.
- What choices are available.
- What missions are active.
- What the player has gained or lost.
- How decisions affect the world.

Create a clear information hierarchy.

Avoid turning the interface into a collection of disconnected technical panels.

Prioritize:

- Campaign selection.
- Character creation.
- Main narrative/gameplay view.
- Dialogue and choice presentation.
- Character information.
- Inventory.
- Mission journal.
- Codex/discoveries.
- Relationships.
- Save/load interface.
- Campaign Studio.

Reuse the existing design language where practical.

Make the interface responsive and accessible.

Do not sacrifice readability for decorative effects.

The gameplay experience should remain understandable on ordinary desktop and mobile screens.

---

# 9. SECURITY AND DATA INTEGRITY

Treat campaign files, imported data, AI responses, API inputs, and saves as untrusted input.

Implement:

- Strict schema validation.
- Runtime validation at important boundaries.
- Bounded arrays and strings.
- Safe numeric limits.
- Valid identifier checks.
- Reference integrity checks.
- Request size limits.
- Rate limiting with appropriate cleanup.
- Safe error handling.
- No arbitrary code execution.
- No direct UI mutation of authoritative game state.

Review the existing rate limiter. If its implementation is fixed-window, ensure its documentation accurately describes it. Prevent unbounded accumulation of client/IP entries.

Do not expose API secrets to the browser.

Do not introduce unnecessary authentication or external services.

---

# 10. TESTING: VERIFY THE ACTUAL PRODUCT

Add meaningful tests for the systems implemented.

At minimum, test:

### Engine
- Story transitions.
- Invalid transition rejection.
- Conditions.
- Effects.
- Skill checks.
- Deterministic outcomes.
- Invalid effect rejection.

### Player
- Attribute progression.
- Inventory operations.
- Resource limits.
- Reputation changes.
- Relationship changes.

### Missions
- Prerequisites.
- Objective progression.
- Completion.
- Failure.
- Rewards.

### World and NPCs
- Persistent world state.
- NPC memory.
- Relationship persistence.
- Conditional dialogue.

### Campaign Studio
- Campaign assembly.
- Schema validation.
- Broken reference detection.
- Invalid generated content.
- Package export.

### Saves
- Save/load round trip.
- Multiple slots.
- Autosaves.
- Legacy migration.
- Corrupted save handling.

### Offline operation
- Gameplay without Gemini.
- Gameplay without server access.
- Loading installed campaigns.
- Saving and resuming offline.

Run:

- All existing tests.
- All new tests.
- TypeScript checks.
- Production build.
- Any available lint checks.

Fix regressions caused by your changes.

Do not claim tests passed unless you actually ran them.

---

# 11. IMPLEMENTATION RULES

These rules are mandatory.

1. Make substantial, coherent changes rather than splitting the work into tiny assignments.
2. Do not stop after producing an architecture proposal.
3. Do not replace existing systems without understanding them.
4. Do not introduce fake functionality or decorative buttons that do nothing.
5. Do not create hardcoded content and describe it as dynamic AI-generated content.
6. Do not make Gemini a gameplay dependency.
7. Do not create a second competing state-management architecture.
8. Do not bypass the engine to update player or world state.
9. Do not silently swallow invalid data.
10. Do not leave incomplete TODOs for core functionality.
11. Do not remove existing functionality merely to make tests pass.
12. Keep the implementation understandable and maintainable.
13. Avoid unnecessary dependencies and schema changes.
14. Preserve existing campaign and save compatibility wherever possible.
15. If a feature cannot reasonably be completed within the current architecture, implement the strongest functional version possible and document the exact limitation.

Do not spend the assignment rewriting documentation while leaving the application unchanged.

Documentation should describe the implementation that actually exists.

---

# 12. DEFINITION OF SUCCESS

Project Odyssey is successful when the application has a coherent foundation for a genuinely playable campaign.

A player should be able to:

1. Launch the application without internet access.
2. Select an installed campaign.
3. Create or select a protagonist.
4. Enter a location.
5. Interact with an NPC.
6. Make a meaningful dialogue choice.
7. Have that choice alter persistent player or world state.
8. Accept and progress a mission.
9. Gain items, credits, reputation, or relationships through engine operations.
10. Save the game.
11. Close and reopen the application.
12. Resume the campaign with the consequences intact.
13. Import another valid campaign and play it offline.

The Campaign Studio should also have a real, validated path from campaign authoring to a playable portable campaign package.

Do not confuse a technically complete foundation with a complete Mass Effect story. The objective here is to make the platform capable of supporting substantial campaigns, not to fabricate hundreds of pages of placeholder narrative.

---

# 13. FINAL DELIVERY

When implementation is complete, provide a concise but substantive report containing:

- What you inspected.
- What you implemented.
- Which existing systems you preserved.
- Which files and major modules changed.
- Any database or save schema changes.
- Tests actually executed and their results.
- TypeScript and build results.
- Any known remaining limitations.
- Any migration or compatibility considerations.

Include the resulting commit hash if you committed the changes.

If you cannot complete a requirement, explain precisely why and what remains. Do not claim functionality that does not exist.

**FINAL INSTRUCTION:**

Do the work.

Project Odyssey is not another planning exercise. It is the next major evolution of Mass Effect: Terminus Protocol.

Make the application meaningfully more playable, more persistent, more extensible, and more independent of external services.

Preserve what works. Fix what is broken. Build what is missing.

Then verify it.

# ADDENDUM — MOBILE-FIRST UX, LIGHTWEIGHT PERFORMANCE & ANDROID BUILDS

This project is being built **mobile-first**, not desktop-first with a responsive layout added afterward.

The primary target is a comfortable, polished mobile experience, especially on Android devices. Desktop support is important, but mobile usability takes priority.

## 1. Mobile-First Interface

Design every screen and interaction around mobile constraints first.

- Use responsive layouts that adapt naturally to different screen sizes and orientations.
- Give content room to breathe. Avoid cramped layouts, excessive borders, tightly packed buttons, and oversized information panels.
- Prioritize readable typography, comfortable spacing, and touch-friendly controls.
- Avoid tiny icons, dense toolbars, and interactions that require pixel-perfect tapping.
- Keep important gameplay information visible without overwhelming the screen.
- Use progressive disclosure: show essential information first and reveal secondary details when requested.

The interface should feel like a polished mobile RPG, not a desktop dashboard squeezed into a phone.

## 2. Menus Must Breathe

Menus, drawers, journals, inventories, character sheets, mission panels, codex entries, and other secondary interfaces should be **hideable and accessible when needed**.

Implement sensible patterns such as:

- Collapsible navigation.
- Slide-in panels and drawers.
- Expandable sections.
- Contextual overlays.
- Bottom sheets where appropriate.
- Tabbed secondary information.
- Clear back and close actions.

Do not permanently occupy valuable gameplay space with panels that are only occasionally needed.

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

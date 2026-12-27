TERMINUS PROTOCOL — REFINEMENT FOLLOW-UP

Inspect the latest main branch at commit:

"eb5d3f57969808164ddd2d35ed293684253e7dea"

The major UX refinement has been implemented successfully. Do not redesign the application again.

This task is a focused correction and cleanup pass.

1. Fix campaign installation behavior

Inspect "handleInstallCampaign()" in App.tsx.

Installing or importing a campaign must NOT automatically launch it.

Separate these operations:

- Validate and install campaign.
- Refresh installed campaign library.
- Notify the user of successful installation.
- Remain in the Campaign Library.

Launching must require an explicit player action.

Preserve Campaign Studio installation behavior without introducing accidental campaign launches.

2. Simplify the gameplay menu

Review StatusSidebar.tsx.

Keep the existing functionality, but improve the information hierarchy.

The home view should be concise:

- Character.
- Inventory.
- Missions.
- Codex.
- Map.
- Save / Load.
- Settings.
- Return to Main Menu.

Detailed character statistics, skills, attributes and secondary information should not overwhelm the initial menu.

Preserve all existing gameplay functionality.

3. Clarify offline command handling

Inspect actionParser.ts and the freeform command handling in App.tsx.

Do not introduce a new AI system.

Ensure that:

- Authored choices remain the primary gameplay mechanism.
- Recognized offline commands execute deterministically.
- Unrecognized commands produce an honest and useful response.
- An unavailable Gemini service never causes a broken or misleading gameplay state.
- Loading indicators always terminate correctly.

Do not imply unrestricted natural-language understanding.

4. Clean project identity

Inspect package.json, index.html, metadata.json and Android application metadata.

Replace leftover react-example scaffolding with consistent Terminus Protocol project identity.

Use one consistent version across relevant metadata.

Do not arbitrarily upgrade dependencies or change the application ID.

5. Generated Android assets

Inspect the current Android asset synchronization strategy.

The source of truth must remain the Vite application under src/.

Prefer generating Android assets during the build process instead of maintaining duplicate compiled bundles in Git.

Ensure:

- CI always builds fresh web assets.
- Android synchronization removes obsolete hashed bundles.
- The Android project can still be built reproducibly.
- No required runtime assets disappear.

Do not break WebViewAssetLoader paths.

6. Preserve everything else

Do not redesign the Main Menu.
Do not rewrite DialogueBox.
Do not change the campaign engine.
Do not add RPG mechanics.
Do not add new AI functionality.
Do not introduce dependencies without necessity.

Preserve saves, migrations, campaign packages, NPC systems, inventory, missions, lorebook, offline operation and Android navigation.

7. Verification

Run the complete test suite, add targeted tests for campaign installation behavior, and verify the Android build.

Run:

npm ci
npm run lint
npm test
npm run build
npm run android:sync

Then:

cd android
./gradlew assembleDebug

Verify the APK exists and ensure GitHub Actions uploads it successfully.

Commit the completed correction pass.

The goal is to stabilize the refined application, not expand it.

PROJECT REFINEMENT — TERMINUS PROTOCOL

Objective: Establish the actual game experience before expanding the engine

We have installed and tested the first Android build. The foundation works, but the application has become overcomplicated.

This task is a product refinement and UX correction, not another feature expansion.

Inspect the entire current repository and redesign the application around a focused, mobile-first Mass Effect visual novel experience.

1. Establish the actual gameplay hierarchy

The application should have four clear layers:

A. Main Menu

- Continue.
- New Campaign.
- Load Game.
- Campaign Library.
- Settings.

Do not automatically launch a campaign when the application starts.

Continue should only appear as an available action when a valid save exists.

B. Gameplay Screen

- Cinematic background.
- Character sprites.
- Speaker identification.
- Narration and dialogue.
- Story choices.
- A discreet menu control.

The scene must occupy the majority of the available screen.

C. Gameplay Menu
Consolidate secondary systems into a compact, organized interface:

- Character.
- Inventory.
- Missions.
- Codex.
- Map.
- Save / Load.
- Settings.

Use sensible navigation, drawers or bottom sheets. Avoid stacking several independent panels and scrolling areas.

D. Campaign Management
Campaign browsing, importing, exporting and authoring must be separated from the normal gameplay interface.

Campaign Studio should remain available as a development tool but must not compete with the gameplay experience.

2. Simplify the dialogue experience

Refactor DialogueBox.tsx.

Priorities:

- Make narration and character dialogue easy to read.
- Give the scene more vertical space.
- Reduce unnecessary borders, labels, badges and decorative elements.
- Keep choices immediately accessible.
- Make choice descriptions concise.
- Provide a clear visual distinction between ordinary, special and locked choices.
- Keep typing animation optional and allow immediate skipping.
- Avoid unnecessary nested scrolling.

Freeform actions should not occupy equal importance with authored story choices.

Keep the existing choice execution and deterministic campaign engine intact.

3. Refine mobile navigation

The current top bar exposes too many destinations.

Reduce it to:

- Small application identity.
- One unobtrusive menu/navigation control.

Map, Codex, Campaigns, Studio and character information should not all occupy the primary navigation.

Respect Android back navigation. Back should close the currently active overlay before exiting gameplay.

Make every panel comfortable to use on narrow portrait screens.

4. Separate player functionality from development functionality

Campaign Studio is an authoring environment.

Move it out of the primary player experience. Preserve its functionality, but make it accessible through a clearly secondary development/authoring destination.

Do not remove campaign import/export or portable DLC functionality.

5. Correct the Android/offline experience

Inspect all network requests and server dependencies.

The installed Android application must not silently behave as though the Express server or Gemini endpoint is available.

Ensure:

- Offline story gameplay works without a server.
- Unavailable AI services are clearly identified.
- No failed background requests interfere with gameplay.
- Existing saves remain compatible.
- Android background/resume and back-button handling remain functional.

Do not present freeform actions as unrestricted natural-language gameplay when the offline parser cannot reliably interpret them.

6. Improve the visual direction

Preserve the Mass Effect identity, but reduce the excessive HUD treatment.

Visual direction:

- Cinematic science-fiction atmosphere.
- Restrained amber/cyan accents.
- Dark, unobtrusive surfaces.
- Clear typography.
- Strong visual hierarchy.
- More breathing room.
- Less decorative framing.
- No unnecessary animation.

The interface should feel like an immersive narrative game, not a management dashboard.

7. Preserve the existing foundation

Do not rewrite the campaign engine.

Preserve:

- Story graph and deterministic scene transitions.
- Campaign package validation.
- Save slots and migrations.
- Inventory and equipment logic.
- NPC relationship and memory systems.
- Missions, objectives and world state.
- Lorebook functionality.
- Existing campaign content.
- Android packaging and offline assets.

Only change underlying systems when necessary to support the refined experience.

8. Fix structural and code-quality issues

Inspect:

- App.tsx responsibilities and state management.
- Duplicate or redundant lifecycle persistence.
- Component coupling.
- Unnecessary React renders.
- Mobile overflow and viewport behavior.
- Accessibility and touch targets.
- Unused functionality and dependencies.
- Project metadata and naming.

Avoid introducing additional dependencies unless genuinely necessary.

9. Verification

Run the complete existing test suite and add tests for any newly changed behavior.

Verify:

- Main menu and campaign launching.
- Continue and load behavior.
- Scene transitions and choice execution.
- Save/load compatibility.
- Campaign selection.
- Android back navigation.
- Offline operation.
- Mobile layout at narrow phone dimensions.

Run:

npm ci
npm run lint
npm test
npm run build
npm run android:sync

Then build:

cd android
./gradlew assembleDebug

Ensure the APK is generated and GitHub Actions uploads it successfully.

10. Delivery

Make this a coherent refinement pass, not a sequence of unrelated tiny commits.

Update project documentation to explain the new application structure.

Commit the completed work.

Do not add new gameplay systems, new RPG mechanics, new AI features or additional campaign content during this task.

Success means a cleaner, more immersive, easier-to-use game — not a larger application.

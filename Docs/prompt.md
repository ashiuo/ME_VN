# PROJECT ODYSSEY — MASS EFFECT: TERMINUS PROTOCOL
## Master Implementation Assignment for Codex

You are the lead engineer responsible for advancing this project from its current foundation into a complete, playable, offline-first narrative RPG platform.

**Repository:** `ashiuo/ME_VN`  
**Branch:** `main`  
**Project:** Mass Effect: Terminus Protocol  
**Technology:** React + TypeScript + Vite, with the existing backend and Gemini integration where applicable.

Your assignment is to make one substantial, cohesive implementation move. Do not turn this into a series of tiny milestones. Do not stop after writing a plan. Inspect the existing codebase, understand its architecture, implement the work, test it, and report the actual results.

---

# 1. THE VISION

Build a narrative RPG platform in which players can experience substantial, branching campaigns set in the Mass Effect universe.

The experience should feel like playing an interactive RPG, not reading a collection of disconnected dialogue screens.

Players should be able to:

- Create and customize their protagonist.
- Explore locations and discover information.
- Speak with NPCs whose attitudes and dialogue reflect previous interactions.
- Make consequential decisions.
- Build or damage relationships.
- Develop skills and character attributes.
- Accept, progress, and complete missions.
- Gain or lose reputation with factions.
- Collect equipment, credits, clues, and other resources.
- Experience consequences that persist throughout a campaign.
- Reach different endings based on their accumulated decisions.
- Save and resume campaigns.
- Import additional campaigns and play them without an internet connection.

The platform must support multiple campaigns, not just one hardcoded story.

The existing Campaign Studio should eventually allow the creation of complete, portable campaigns using AI assistance.

**The game engine, not the AI, must remain authoritative over gameplay state.**

---

# 2. FIRST: INSPECT AND PRESERVE

Before modifying anything:

1. Inspect the entire current project structure.
2. Read the existing engine, campaign, save, validation, API, and UI implementations.
3. Inspect the latest Git history.
4. Identify existing working functionality.
5. Run the existing tests, TypeScript checks, and production build.
6. Record the baseline results.

Do not replace working systems simply because you prefer another architecture.

Do not introduce a new framework, database, state-management library, or major dependency unless there is a demonstrable need.

Preserve backward compatibility with existing saves and campaign packages wherever reasonably possible.

If a migration is necessary, implement an explicit, tested migration path.

---

# 3. BUILD A REAL CAMPAIGN ENGINE

The current story graph must evolve into a reusable campaign runtime.

Implement or consolidate the following systems.

## 3.1 Player Character

The player needs persistent attributes, including:

- Character identity and background.
- Class or specialization.
- Skills and abilities.
- Reputation.
- Relationships.
- Inventory and equipment.
- Credits and other resources.
- Campaign progression.

Use a coherent attribute model that can support meaningful gameplay checks.

Skill checks must use actual character attributes, relevant modifiers, and difficulty thresholds.

Do not rely on arbitrary fixed values such as a universal base skill rating.

Make outcomes deterministic and reproducible.

## 3.2 Dialogue and Choices

Create a flexible dialogue system supporting:

- Multiple dialogue options.
- Conditional dialogue availability.
- Skill-based dialogue options.
- Reputation requirements.
- Relationship requirements.
- Previous-choice dependencies.
- Persistent consequences.
- Different outcomes from the same conversation.

Dialogue should be data-driven rather than embedded directly into React components.

A dialogue choice must be able to trigger validated story effects.

## 3.3 NPC Memory and Relationships

NPCs should have persistent identities and attitudes.

Support:

- Relationship values.
- Trust, loyalty, hostility, and other relevant attitudes.
- Knowledge of significant player decisions.
- Previous conversation history.
- Dialogue conditioned by player behavior.
- NPC-specific story flags.

NPC memory should be bounded and structured. Do not allow unlimited conversation history to accumulate indefinitely.

## 3.4 Missions and Objectives

Implement a reusable mission system.

Each mission should support:

- Prerequisites.
- Objectives.
- Optional objectives.
- Progress tracking.
- Completion conditions.
- Failure conditions.
- Rewards.
- Consequences.
- Dependencies on other missions.

Mission progress must persist across saves.

The system must support multiple simultaneous active missions.

## 3.5 World State

The world must remember what happened.

Support persistent state for:

- Locations discovered.
- Areas explored.
- Factions and reputation.
- NPC relationships.
- Mission outcomes.
- Important player decisions.
- World events.
- Unlocked locations.
- Campaign-specific discoveries.

World state must be campaign-specific.

## 3.6 Inventory and Economy

Implement a consistent inventory and resource model.

Support:

- Item acquisition and removal.
- Equipment and item properties.
- Credits.
- Consumable items.
- Quest-related items.
- Rewards.
- Inventory capacity if appropriate.

All changes must happen through validated engine operations.

Never let UI components directly modify authoritative player balances or inventory arrays.

## 3.7 Story Effects and Conditions

Create a consistent system for evaluating story conditions and applying story effects.

Conditions should be able to check:

- Player attributes.
- Skills.
- Inventory.
- Credits.
- Reputation.
- Relationships.
- Mission state.
- World flags.
- Previous decisions.
- Location discovery.

Effects should support:

- Attribute changes.
- Resource changes.
- Inventory changes.
- Reputation changes.
- Relationship changes.
- Mission progression.
- World-state changes.
- Unlocking locations.
- Recording decisions.
- Triggering campaign transitions.

Every effect must be validated, bounded, and applied through the engine.

Invalid effects must fail safely. Do not silently ignore malformed campaign data.

---

# 4. MAKE THE CAMPAIGN STUDIO REAL

The Campaign Studio must become a genuine campaign-authoring pipeline.

The current implementation must not pretend to generate complete campaigns if it merely creates hardcoded content from an AI-generated plan.

Build a structured authoring workflow supporting:

1. Campaign concept and premise.
2. Setting and world definition.
3. Main narrative arc.
4. Characters and NPCs.
5. Locations.
6. Missions and objectives.
7. Dialogue and branching choices.
8. Conditions and consequences.
9. Continuity validation.
10. Campaign packaging.

AI may assist with generating these elements, but the resulting content must be converted into the actual campaign schema.

The Studio should be able to produce a campaign with interconnected missions, characters, scenes, dialogue, and meaningful branching.

Implement validation before a generated campaign can be published.

Validation must detect:

- Missing scene references.
- Broken transitions.
- Invalid conditions.
- Invalid effects.
- Missing character references.
- Missing mission prerequisites.
- Unreachable content where detectable.
- Malformed campaign metadata.

The system should provide useful validation errors rather than silently repairing serious narrative errors.

**Important:** AI generation must be optional. If Gemini is unavailable, users must still be able to create, edit, validate, and package campaigns using the available non-AI functionality.

Do not make gameplay depend on Gemini.

---

# 5. PORTABLE CAMPAIGNS AND DLC

Campaigns must be portable.

Build a campaign package format that contains all necessary campaign content and metadata.

Support:

- Importing campaigns.
- Validating imported packages.
- Installing campaigns.
- Listing installed campaigns.
- Removing campaigns.
- Exporting campaigns.
- Campaign versioning.
- Compatibility checks.

A campaign should not require a connection to the original authoring server to run.

Campaigns should be playable offline after installation.

Protect the application against malformed or excessively large imported packages.

Do not execute arbitrary code contained in a campaign package.

Campaign content must remain data, not executable application code.

---

# 6. SAVE SYSTEM: MAKE IT RELIABLE

Build upon the existing save manager rather than replacing it unnecessarily.

Support:

- Multiple manual save slots.
- Autosaves.
- Campaign-specific saves.
- Save metadata.
- Timestamps.
- Campaign version information.
- Player progression.
- World state.
- Mission state.
- NPC relationships and memories.
- Inventory.
- Story decisions.

Implement robust validation when loading saves.

A malformed save must not crash the application.

Where safe, repair recoverable data. Where recovery is impossible, preserve the original save and report the problem.

Implement explicit save migrations when the schema changes.

Do not silently reset a player's progress.

Test saving, loading, migration, corruption handling, and campaign switching.

---

# 7. OFFLINE-FIRST ARCHITECTURE

Offline operation is a fundamental requirement, not a later enhancement.

The application must:

- Launch without internet access.
- Display installed campaigns.
- Load existing saves.
- Run the campaign engine locally.
- Process dialogue and choices locally.
- Update missions and world state locally.
- Save progress locally.
- Import and play installed campaigns without server access.

Gemini and server APIs are optional authoring services.

They must never be required for ordinary gameplay.

Avoid accidental runtime network dependencies in gameplay components.

If a feature genuinely requires a server, clearly distinguish it from offline gameplay.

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

ME_VN — Terminus Protocol

Architecture Correction & Offline-First Campaign Engine

Role: Senior TypeScript architect, game systems engineer and narrative systems designer.

Repository: "ashiuo/ME_VN"

Objective: Evolve Terminus Protocol from an API-dependent AI visual novel into an offline-first narrative game engine with an optional AI-powered campaign creation studio.

This is an architectural improvement, not a complete rewrite.

Preserve the existing application, visual identity, components, lorebook integration, story modules and working features wherever possible.

---

1. FIRST: INSPECT THE EXISTING PROJECT

Before changing anything:

1. Inspect the entire repository and current branch.
2. Read the existing application architecture.
3. Identify all Gemini API dependencies.
4. Trace how turns, choices, freeform input and state changes currently work.
5. Inspect the existing lorebook parser and Codex integration.
6. Inspect save/load behavior.
7. Inspect the server endpoints and API key handling.
8. Inspect StoryModule, TurnState and GameState types.
9. Run the existing tests, TypeScript checks and production build.

Produce a concise baseline report.

Do not assume previous architectural reviews are necessarily correct. Verify every reported issue against the current source.

Do not start a rewrite.

2. SECURITY AND FOUNDATION CORRECTIONS

Address confirmed problems first.

Server security

- Keep Gemini API credentials exclusively server-side.
- Never expose API keys through Vite environment variables or client bundles.
- Add rate limiting to AI endpoints.
- Validate incoming request structures.
- Apply reasonable request-size limits.
- Add appropriate error handling.
- Protect campaign-generation endpoints against abuse.
- Avoid exposing sensitive server errors to clients.

Review the production server configuration and network exposure.

Game state integrity

Introduce a deterministic state validation layer.

The AI must never directly control authoritative game state.

Validate:

- Health and kinetic barriers.
- Credits.
- Inventory.
- Clues.
- Relationships.
- Reputation.
- Mission progression.
- Location unlocking.

Reject invalid changes and prevent negative balances, impossible rewards and unauthorized state modifications.

Location synchronization

Audit travel and scene transitions.

Ensure the destination location is passed explicitly to subsequent turn execution rather than relying on potentially stale React state.

Save system

Introduce:

- Save schema versioning.
- Structural validation.
- Safe loading.
- Corrupted-save recovery.
- Multiple save slots.
- Campaign/module identification.
- Backward-compatible migration where practical.

Never silently overwrite a valid save with invalid data.

3. REMOVE THE REQUIRED RUNTIME GEMINI DEPENDENCY

This is a major architectural objective.

The game must remain playable without:

- Internet connectivity.
- Gemini API credentials.
- External AI services.
- Runtime content generation.

Inspect every gameplay path and identify API dependencies.

Implement a proper offline gameplay execution path.

Existing campaigns must continue functioning.

AI generation should become optional rather than mandatory.

The offline engine must support:

- Scene transitions.
- Dialogue.
- Branching choices.
- Conditional events.
- State changes.
- NPC reactions.
- Mission objectives.
- Skill checks.
- Combat outcomes.
- Save/load.
- Multiple endings.

If AI is unavailable, the game must not become unusable.

4. INTRODUCE A BRANCHING STORY ENGINE

Extend the existing narrative architecture rather than replacing it unnecessarily.

Create a structured story graph capable of representing:

- Scenes.
- Dialogue nodes.
- Player choices.
- Conditions.
- Events.
- State effects.
- Mission objectives.
- Branches.
- Endings.

Support conditional dialogue based on:

- Previous decisions.
- NPC relationship values.
- Faction reputation.
- Discovered clues.
- Inventory.
- Player skills.
- Mission flags.
- Current location.

Introduce deterministic condition evaluation.

Introduce a controlled effect system.

Possible effects include:

- Set or remove story flags.
- Add or remove clues.
- Modify credits.
- Modify health and barriers.
- Change NPC relationships.
- Modify faction reputation.
- Add or remove inventory items.
- Unlock locations.
- Complete objectives.
- Trigger another scene.
- Unlock an ending.

Effects must be validated before application.

Avoid arbitrary executable JavaScript inside imported campaign content.

Use typed, declarative data structures.

5. BUILD A BETTER OFFLINE DIALOGUE SYSTEM

The offline dialogue engine should not feel like a primitive keyword-matching chatbot.

Implement:

Context-aware dialogue

Select authored dialogue based on current game state.

NPC personality

NPC definitions should support:

- Personality traits.
- Motivations.
- Faction affiliation.
- Disposition.
- Knowledge.
- Relationships.
- Current attitude toward the protagonist.

Relationship-dependent dialogue

An NPC should remember important player decisions.

Dialogue variations

Support alternative greetings, reactions, responses and ambient dialogue.

Conditional choices

Some dialogue options should only become available when requirements are satisfied.

Skill checks

Support predefined checks with deterministic outcomes.

Freeform input

Do not pretend deterministic keyword matching is equivalent to natural-language AI.

Preserve freeform interaction where useful, but introduce an honest offline action parser that can recognize supported commands and map them to existing game actions.

When an action cannot be understood, offer contextual alternatives rather than inventing outcomes.

An optional local language model can be investigated later, but must never become a required dependency.

6. INTRODUCE A PORTABLE CAMPAIGN/DLC FORMAT

This is one of the most important additions.

The existing StoryModule system is a starting point, but a complete campaign needs considerably more than an initial TurnState.

Design a versioned campaign package.

Suggested structure:

campaign/
  manifest.json
  campaign.json
  characters/
  locations/
  missions/
  dialogue/
  assets/
  lore/
  metadata/

The actual implementation may use a ZIP archive containing JSON and assets.

The package should support:

- Campaign metadata.
- Campaign author.
- Version.
- Minimum engine version.
- Synopsis.
- Timeline and setting.
- Protagonist configuration.
- NPC definitions.
- Character relationships.
- Location definitions.
- Mission graphs.
- Dialogue trees.
- Conditional events.
- Objectives.
- Rewards.
- Endings.
- Asset references.
- Lorebook references.

A campaign must be portable and playable without contacting its original creator or an AI provider.

Import validation

Before importing:

- Validate the manifest.
- Validate schema versions.
- Validate required files.
- Check references between scenes.
- Check referenced assets.
- Detect invalid or unreachable nodes.
- Reject unsupported effect types.
- Prevent path traversal and unsafe archive extraction.
- Report validation errors clearly.

Export

Allow users to export their campaigns as portable DLC packages.

Preserve the existing JSON import/export functionality where possible through compatibility adapters.

Do not silently discard existing user-created modules.

7. BUILD AN OPTIONAL AI CAMPAIGN CREATION STUDIO

Gemini should become a content-production tool rather than a runtime dependency.

Preserve the existing custom mission generation feature and evolve it into a campaign creation workflow.

The creation process should support:

Stage A — Campaign planning

- Campaign premise.
- Timeline.
- Setting.
- Main conflict.
- Protagonist.
- Major characters.
- Campaign structure.
- Planned endings.

Stage B — Mission generation
Generate individual missions with:

- Objectives.
- Locations.
- NPCs.
- Dialogue.
- Branching decisions.
- Consequences.
- Rewards.
- Connections to other missions.

Stage C — Dialogue production
Generate complete authored dialogue trees with character-specific voices, personality consistency and conditional responses.

Stage D — Continuity validation
Check:

- Character knowledge.
- Timeline consistency.
- Location references.
- Faction relationships.
- Story flags.
- Previous mission consequences.
- Branch reachability.

Stage E — Package generation
Convert generated content into the portable campaign format.

Stage F — Review and export
Allow creators to inspect, validate, revise and export their campaigns.

Generation should be divided into manageable stages rather than relying on one enormous prompt.

Support interrupted generation and resumable creation where practical.

Do not require an AI request during campaign playback.

8. IMPROVE LOREBOOK INTEGRATION

Preserve the current SillyTavern lorebook parser.

Improve its usefulness through:

- More accurate contextual retrieval.
- Character-specific lore.
- Location-specific lore.
- Faction knowledge.
- Relationships between lore entries.
- Mission-specific lore references.
- Efficient indexing.

Imported campaigns should be able to reference existing lore entries without duplicating the entire lorebook.

Do not unnecessarily load the entire lorebook into every generation request.

The Codex must remain accessible offline after its data has been loaded.

9. PRESERVE THE EXISTING PRESENTATION

Do not redesign the entire UI.

Preserve:

- StageBackground.
- CharacterSpriteRenderer.
- DialogueBox.
- StatusSidebar.
- MapDrawer.
- CodexDrawer.
- ModuleManager.

Improve existing interfaces only when required.

The existing visual identity should remain recognizable.

Add the campaign creation workflow and DLC management in a way that fits the current application.

10. TESTING REQUIREMENTS

Add tests for:

- Story graph traversal.
- Conditional dialogue.
- State effects.
- Skill checks.
- NPC relationship changes.
- Mission progression.
- Multiple endings.
- Invalid campaign imports.
- Missing assets.
- Save/load compatibility.
- Campaign export/import round trips.
- Offline gameplay with AI endpoints unavailable.
- API security and request validation.

The application must pass:

- TypeScript checks.
- Existing tests.
- New tests.
- Production build.

Do not remove or weaken existing tests to achieve a passing result.

11. IMPLEMENTATION STRATEGY

Work incrementally.

Priority order:

P0 — Foundation
Security, state validation, travel synchronization and save integrity.

P1 — Offline engine
Story graph, dialogue conditions, deterministic effects and campaign execution.

P2 — Portable DLC
Campaign schema, validation, import and export.

P3 — AI Campaign Studio
Multi-stage generation and campaign packaging.

P4 — Enhanced narrative systems
NPC memory, relationships, faction consequences and richer offline dialogue.

Do not implement all features through one massive replacement of existing files.

Do not introduce unnecessary dependencies.

Do not perform a database or framework migration.

Do not discard existing campaigns, assets or lorebook content.

Keep changes focused and maintainable.

12. FINAL DELIVERABLE

When finished, provide:

1. Architecture changes made.
2. Files created, modified and removed.
3. Security corrections.
4. Offline functionality implemented.
5. Campaign/DLC format specification.
6. AI generation workflow.
7. Test results.
8. Production build results.
9. Remaining limitations.
10. Recommended next milestone.

Commit the work on a dedicated feature branch.

Do not claim a feature is complete unless it is implemented and tested.

OVERALL DESIGN PRINCIPLE

Terminus Protocol must be a real game engine capable of playing complete campaigns offline.

AI is an optional authoring assistant that produces high-quality narrative content.

The game engine owns the world, rules, decisions, consequences and persistence.

The campaign package owns the story.

The AI helps create the story, but the player must never need the AI to experience it.

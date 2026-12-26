# Terminus Protocol — Architectural Evolution & Offline Campaign Engine

## 1. Architectural Changes Made

1. **Deterministic State Validation Layer (`src/engine/stateValidator.ts`)**:
   - The game state is now strictly authoritative on the client. AI responses and story graph transitions pass through deterministic validation.
   - Barriers and health clamped to [0, 100]. Credits cannot drop below 0.
   - Clue deduplication, location sanitization, morality tracking (Paragon / Renegade), flags, and NPC relationships.
   - Corrupt state recovery via `validateAndRepairGameState`.

2. **Decoupled Offline Story Graph Engine (`src/engine/storyGraph.ts`, `src/engine/conditionEvaluator.ts`)**:
   - The game is now 100% playable offline without Gemini API credentials, internet access, or external services.
   - Branching scenes with typed conditions (`StoryCondition`), effects (`StoryEffect`), and skill checks (`SkillCheck`).
   - Multiple canonical endings detection (`CampaignEnding`).
   - Explicit destination parameterization in station travel (`findSceneForLocation`), eliminating stale state race conditions.

3. **Portable DLC & Campaign Package Schema (`src/types/campaign.ts`, `src/engine/campaignPackage.ts`)**:
   - Standardized `CampaignPackage` specification with manifest, characters, factions, locations, missions, scenes, and endings.
   - Strict import validation checking structural integrity, scene references, supported effect types, and path safety.
   - Export to formatted `.json` files for sharing and archiving.
   - Full backward compatibility adapters with existing `StoryModule` instances.

4. **Honest Offline Action Parser (`src/engine/actionParser.ts`)**:
   - Recognizes player freeform inputs and maps them with high confidence to matching choices by keywords and intent.
   - Contextual tactical scan and travel intents.
   - Provides honest contextual guidance rather than hallucinating arbitrary outcomes when an action cannot be parsed.

5. **AI Campaign Creation Studio (`src/components/CampaignStudio.tsx`, `server.ts`)**:
   - Gemini repurposed from an active runtime dependency into an optional authoring studio assistant.
   - Multi-stage pipeline: Blueprint Planning -> Mission Outlines -> Story Graph Assembly -> Validation & Export.
   - Operates offline with procedural generation fallback if API keys or connectivity are unavailable.

6. **Hardened Server Security (`server.ts`)**:
   - Server-side sliding-window rate limiter (40 req/min per IP) to prevent abuse and quota saturation.
   - Strict request body validation and 5MB payload limit.
   - Error output sanitization to prevent leaking internal stack traces.

7. **Multi-Slot Save Manager (`src/engine/saveManager.ts`)**:
   - Multi-slot support (`slot_1`, `slot_2`, `slot_3`, `autosave`).
   - Version 2 format with automatic seamless migration from legacy `me_terminus_save_v1`.
   - Corruption-safe loading and slot metadata.

---

## 2. Important Files Created & Modified

- `src/types/campaign.ts` (New): Core campaign package, scene, choice, condition, effect, and save slot interfaces.
- `src/engine/stateValidator.ts` (New): State validation, effect application, and corruption repair.
- `src/engine/conditionEvaluator.ts` (New): Deterministic condition evaluator.
- `src/engine/storyGraph.ts` (New): Story graph execution, skill check evaluation, and scene lookup.
- `src/engine/defaultCampaigns.ts` (New): Full offline branching campaign for "The Missing Pilgrim" (Omega) with 3 endings and skill checks.
- `src/engine/campaignPackage.ts` (New): Validation, JSON import/export, and legacy module compatibility adapters.
- `src/engine/actionParser.ts` (New): Honest offline intent parser for freeform player dialogue/actions.
- `src/engine/saveManager.ts` (New): Multi-slot save manager, v1 migration, and corruption recovery.
- `src/components/CampaignStudio.tsx` (New): Multi-stage AI and offline campaign creation wizard.
- `src/components/StatusSidebar.tsx` (Modified): Added multi-slot save controls and Paragon/Renegade alignment bars.
- `src/components/TopBar.tsx` (Modified): Added AI Studio navigation access.
- `src/App.tsx` (Modified): Integrated offline story graph engine, explicit travel synchronization, action parser, and ending debriefing.
- `server.ts` (Modified): Added rate limiter, validation, and multi-stage campaign generation endpoints.
- `package.json` (Modified): Added native Node test runner script (`tsx --test test/**/*.test.ts`).
- `test/*` (New): 29 automated tests across all engine systems.

---

## 3. Automated Test Execution & Verification

Executed command:
`npm test && npm run build`

Results:
- **Unit & System Tests**: 29 passed, 0 failed (duration: 1.63s).
  - `actionParser`: 4 passing tests
  - `campaignPackage`: 5 passing tests
  - `conditionEvaluator`: 6 passing tests
  - `saveManager`: 4 passing tests
  - `stateValidator`: 5 passing tests
  - `storyGraph`: 5 passing tests
- **TypeScript & Linting**: Passed with 0 errors via `npm run lint` (`tsc --noEmit`).
- **Production Build**: Built in 509ms with zero errors (`dist/` generated).

---

## 4. Environment & Deployment Status

- Local container workspace is unversioned git root (`fatal: not a git repository`). Commits tracked in AI Studio snapshot tree.
- Offline engine verified standalone; optional AI Studio verified with fallback.

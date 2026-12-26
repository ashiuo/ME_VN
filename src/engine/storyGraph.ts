import {
  GameState,
  MissionProgressState,
  NpcMemory,
  PlayerCharacter,
  PlayerChoice,
  StateChangeFeedback,
  TurnState,
} from '../types/game';
import {
  CampaignEnding,
  CampaignPackage,
  SkillCheck,
  StoryChoice,
  StoryScene,
} from '../types/campaign';
import {
  evaluateAllConditions,
  evaluateConditionsWithReasons,
} from './conditionEvaluator';
import {
  applyStoryEffects,
  createEmptyWorldState,
  MAX_INVENTORY_DEFAULT,
  RejectedEffect,
  syncStructuredInventory,
} from './stateValidator';
import {
  computeEffectiveSkillRating,
  ensureCharacterStats,
  SkillRatingBreakdown,
} from './characterSystem';

export interface TransitionResult {
  ok: boolean;
  error?: string;
  nextTurn: TurnState;
  nextGameState: GameState;
  ending?: CampaignEnding;
  skillCheckResult?: {
    type: string;
    success: boolean;
    difficulty: number;
    rating: number;
    breakdown: SkillRatingBreakdown;
    narration?: string;
  };
  rejectedEffects: RejectedEffect[];
  warnings: string[];
  feedback: StateChangeFeedback[];
}

/**
 * Resolves conditional dialogue variants for a scene based on NPC memories, flags,
 * reputation, decisions, and player attributes. First matching variant wins.
 */
export function resolveSceneVariant(
  scene: StoryScene,
  gameState: GameState
): Pick<StoryScene, 'speaker' | 'narration' | 'dialogue' | 'sprites'> {
  if (Array.isArray(scene.dialogueVariants)) {
    for (const variant of scene.dialogueVariants) {
      if (evaluateAllConditions(variant.conditions, gameState)) {
        return {
          speaker: variant.speaker || scene.speaker,
          narration: variant.narration !== undefined ? variant.narration : scene.narration,
          dialogue: variant.dialogue !== undefined ? variant.dialogue : scene.dialogue,
          sprites: variant.sprites || scene.sprites || [],
        };
      }
    }
  }
  return {
    speaker: scene.speaker,
    narration: scene.narration,
    dialogue: scene.dialogue,
    sprites: scene.sprites || [],
  };
}

/**
 * Executes a deterministic skill check using actual player attributes, skills,
 * level, reputation, equipment, barriers, heat, and clues.
 */
export function evaluateSkillCheck(
  check: SkillCheck,
  gameState: GameState
): {
  success: boolean;
  targetSceneId: string;
  rating: number;
  breakdown: SkillRatingBreakdown;
  narration?: string;
} {
  const breakdown = computeEffectiveSkillRating(check.type, gameState, check.attributeKey);
  const success = breakdown.total >= check.difficulty;

  return {
    success,
    targetSceneId: success ? check.successSceneId : check.failureSceneId,
    rating: breakdown.total,
    breakdown,
    narration: success ? check.successNarration : check.failureNarration,
  };
}

/**
 * Filter choices in a scene to only those whose conditions are met.
 */
export function getAvailableChoices(
  scene: StoryScene,
  gameState: GameState
): StoryChoice[] {
  if (!scene || !Array.isArray(scene.choices)) return [];
  return scene.choices.filter(choice => evaluateAllConditions(choice.conditions, gameState));
}

/**
 * Converts a Campaign StoryChoice into a UI PlayerChoice with skill check & lock hints.
 */
export function mapStoryChoiceToPlayerChoice(
  choice: StoryChoice,
  gameState?: GameState
): PlayerChoice {
  let skillCheckHint: string | undefined;
  if (choice.skillCheck && gameState) {
    const rating = computeEffectiveSkillRating(choice.skillCheck.type, gameState, choice.skillCheck.attributeKey).total;
    skillCheckHint = `${choice.skillCheck.type.toUpperCase()} ${rating}/${choice.skillCheck.difficulty}`;
  } else if (choice.skillCheck) {
    skillCheckHint = `${choice.skillCheck.type.toUpperCase()} DC ${choice.skillCheck.difficulty}`;
  }

  return {
    id: choice.id,
    label: choice.label,
    detail: choice.detail,
    alignment: choice.alignment || 'tactical',
    skillCheckHint,
  };
}

/**
 * Returns UI choices including optionally displayed locked choices with explicit requirement reasons.
 */
export function getChoicePresentations(
  scene: StoryScene,
  gameState: GameState
): PlayerChoice[] {
  if (!scene || !Array.isArray(scene.choices)) return [];
  const results: PlayerChoice[] = [];

  for (const choice of scene.choices) {
    const evalRes = evaluateConditionsWithReasons(choice.conditions, gameState);
    if (evalRes.satisfied) {
      results.push(mapStoryChoiceToPlayerChoice(choice, gameState));
    } else if (choice.showWhenLocked) {
      const mapped = mapStoryChoiceToPlayerChoice(choice, gameState);
      mapped.isDisabled = true;
      mapped.lockedReason = choice.lockedHint || evalRes.reasons[0] || 'Requirements not met';
      results.push(mapped);
    }
  }
  return results;
}

/**
 * Checks active missions against their declarative completion/failure conditions
 * and applies associated rewards or consequences deterministically.
 */
function evaluateMissionProgress(
  campaign: CampaignPackage,
  state: GameState,
  feedback: StateChangeFeedback[],
  warnings: string[],
  rejectedEffects: RejectedEffect[]
): GameState {
  let current = state;
  const missions = campaign.missions || [];

  for (const mission of missions) {
    const progress = current.missionStates?.[mission.id];

    // Auto-start newly eligible missions whose prerequisites are now satisfied
    if (!progress && mission.autoStart && mission.prerequisites?.length) {
      const prereqsMet = mission.prerequisites.every(p => current.missionStates?.[p]?.status === 'completed');
      const flagsMet = !mission.requiredFlags?.length || mission.requiredFlags.every(f => Boolean(current.flags?.[f]));
      if (prereqsMet && flagsMet) {
        const res = applyStoryEffects(
          current,
          [{ type: 'accept_mission', key: mission.id }],
          { itemsCatalog: campaign.items, missionsCatalog: campaign.missions }
        );
        feedback.push(...res.feedback);
        current = mergeValidatedState(current, res);
      }
      continue;
    }

    if (!progress || progress.status !== 'active') continue;

    // Check failure conditions first
    if (mission.failureConditions?.length && evaluateAllConditions(mission.failureConditions, current)) {
      const failRes = applyStoryEffects(
        current,
        [{ type: 'fail_mission', key: mission.id }, ...(mission.consequenceEffects || [])],
        { itemsCatalog: campaign.items, missionsCatalog: campaign.missions }
      );
      feedback.push(...failRes.feedback);
      warnings.push(...failRes.warnings);
      rejectedEffects.push(...failRes.rejectedEffects);
      current = mergeValidatedState(current, failRes);
      continue;
    }

    // Check completion: either explicit completionConditions or all non-optional objectives completed
    const hasExplicitComplete = mission.completionConditions && mission.completionConditions.length > 0;
    const explicitMet = hasExplicitComplete && evaluateAllConditions(mission.completionConditions, current);

    const requiredObjectives = mission.objectives.filter(o => !o.optional);
    const allReqObjectivesDone =
      !hasExplicitComplete &&
      requiredObjectives.length > 0 &&
      requiredObjectives.every(o => progress.objectives[o.id] === 'completed');

    if (explicitMet || allReqObjectivesDone) {
      const compRes = applyStoryEffects(
        current,
        [{ type: 'complete_mission', key: mission.id }, ...(mission.rewardEffects || [])],
        { itemsCatalog: campaign.items, missionsCatalog: campaign.missions }
      );
      feedback.push(...compRes.feedback);
      warnings.push(...compRes.warnings);
      rejectedEffects.push(...compRes.rejectedEffects);
      current = mergeValidatedState(current, compRes);
    }
  }

  return current;
}

function mergeValidatedState(base: GameState, res: ReturnType<typeof applyStoryEffects>): GameState {
  return {
    ...base,
    player: res.player,
    barriers: res.barriers,
    health: res.health,
    sidearmHeat: res.sidearmHeat,
    credits: res.credits,
    clues: res.clues,
    unlockedLocations: res.unlockedLocations,
    flags: res.flags,
    npcRelationships: res.npcRelationships,
    npcMemories: res.npcMemories,
    reputation: res.reputation,
    inventory: res.inventory,
    structuredInventory: res.structuredInventory,
    inventoryCapacity: res.inventoryCapacity,
    missionStates: res.missionStates,
    worldState: res.worldState,
  };
}

/**
 * Creates a clean, fully initialized GameState for any CampaignPackage with optional custom protagonist.
 */
export function createInitialCampaignState(
  campaign: CampaignPackage,
  customPlayer?: PlayerCharacter
): GameState {
  const startScene = campaign.scenes[campaign.manifest.startingSceneId] || Object.values(campaign.scenes)[0];
  const player = ensureCharacterStats(customPlayer ? { ...customPlayer } : { ...campaign.playerDefault });

  const unlockedLocations: string[] = [];
  for (const loc of Object.values(campaign.locations || {})) {
    if (loc.unlockedByDefault || loc.id === campaign.manifest.startingLocationId) {
      if (!unlockedLocations.includes(loc.name)) unlockedLocations.push(loc.name);
    }
  }
  if (startScene?.locationName && !unlockedLocations.includes(startScene.locationName)) {
    unlockedLocations.push(startScene.locationName);
  }

  const worldState = createEmptyWorldState(unlockedLocations);
  for (const [fId, fDef] of Object.entries(campaign.factions || {})) {
    worldState.factionReputation[fId] = fDef.baseReputation;
  }
  if (startScene?.locationId) {
    worldState.exploredAreas.push(startScene.locationId);
  }

  const npcRelationships: Record<string, number> = {};
  const npcMemories: Record<string, NpcMemory> = {};
  for (const [npcId, npc] of Object.entries(campaign.characters || {})) {
    npcRelationships[npcId] = npc.baseDisposition ?? 0;
    npcMemories[npcId] = {
      npcId,
      relationship: npc.baseDisposition ?? 0,
      trust: npc.baseTrust ?? 0,
      hostility: npc.baseHostility ?? 0,
      knownDecisions: [],
      flags: {},
      history: [],
    };
  }

  const startingItems = campaign.manifest.startingItems
    ? [...campaign.manifest.startingItems]
    : ['Omni-Tool Scanner', 'Medi-Gel', player.sidearmName];

  const structuredInventory = syncStructuredInventory(undefined, startingItems, campaign.items);

  const missionStates: Record<string, MissionProgressState> = {};
  for (const mission of campaign.missions || []) {
    const hasPrereqs = Boolean(mission.prerequisites?.length);
    const shouldAutoStart = mission.autoStart !== false && !hasPrereqs;
    if (shouldAutoStart) {
      const objectives: Record<string, 'pending' | 'completed' | 'failed'> = {};
      for (const obj of mission.objectives) {
        objectives[obj.id] = obj.completed ? 'completed' : 'pending';
      }
      missionStates[mission.id] = {
        missionId: mission.id,
        status: 'active',
        objectives,
        startedAt: Date.now(),
      };
    }
  }

  const baseState: GameState = {
    missionId: campaign.manifest.id,
    campaignId: campaign.manifest.id,
    campaignVersion: campaign.manifest.version,
    missionTitle: campaign.manifest.title,
    missionEra: campaign.manifest.era,
    currentLocation: startScene?.locationName || 'Unknown Sector',
    backgroundId: startScene?.backgroundId || 'omega_dockside',
    customBackgroundUrl: startScene?.customBackgroundUrl,
    player,
    barriers: 100,
    health: 100,
    sidearmHeat: 15,
    credits: campaign.manifest.startingCredits ?? 950,
    clues: [],
    unlockedLocations,
    turnHistory: [],
    currentTurn: {
      location: startScene?.locationName || 'Unknown Sector',
      backgroundId: startScene?.backgroundId || 'omega_dockside',
      customBackgroundUrl: startScene?.customBackgroundUrl,
      speaker: startScene?.speaker || 'Narrator',
      sprites: startScene?.sprites || [],
      narration: startScene?.narration || '',
      dialogue: startScene?.dialogue || '',
      choices: [],
    },
    activeLoreIds: [],
    activeSceneId: startScene?.id,
    flags: {},
    npcRelationships,
    npcMemories,
    reputation: { paragon: 0, renegade: 0 },
    inventory: structuredInventory.map(i => i.name),
    structuredInventory,
    inventoryCapacity: campaign.manifest.maxInventoryCapacity ?? MAX_INVENTORY_DEFAULT,
    missionStates,
    worldState,
    lastFeedback: [],
    saveSchemaVersion: 3,
  };

  if (startScene) {
    // Apply starting scene onEnter effects once on campaign initialization
    let initialized = baseState;
    if (startScene.onEnterEffects?.length) {
      const enterRes = applyStoryEffects(initialized, startScene.onEnterEffects, {
        sceneId: startScene.id,
        itemsCatalog: campaign.items,
        missionsCatalog: campaign.missions,
      });
      initialized = mergeValidatedState(initialized, enterRes);
    }
    const resolved = resolveSceneVariant(startScene, initialized);
    initialized.currentTurn = {
      location: startScene.locationName,
      backgroundId: startScene.backgroundId,
      customBackgroundUrl: startScene.customBackgroundUrl,
      speaker: resolved.speaker,
      sprites: resolved.sprites,
      narration: resolved.narration,
      dialogue: resolved.dialogue,
      choices: getChoicePresentations(startScene, initialized),
    };
    return initialized;
  }

  return baseState;
}

/**
 * Primary Engine: transitions from current state to a target scene deterministically.
 * Invalid transitions are rejected safely instead of silently jumping to the start scene.
 */
export function executeSceneTransition(
  campaign: CampaignPackage,
  targetSceneId: string,
  chosenOption: StoryChoice | null,
  actionText: string,
  currentState: GameState
): TransitionResult {
  const feedback: StateChangeFeedback[] = [];
  const warnings: string[] = [];
  const rejectedEffects: RejectedEffect[] = [];

  // 0. If a choice was passed, verify its conditions are currently met
  if (chosenOption) {
    const condCheck = evaluateConditionsWithReasons(chosenOption.conditions, currentState);
    if (!condCheck.satisfied) {
      const errMsg = `Choice "${chosenOption.id}" requirements not satisfied: ${condCheck.reasons[0] || condCheck.errors[0] || 'locked'}`;
      return {
        ok: false,
        error: errMsg,
        nextTurn: currentState.currentTurn,
        nextGameState: currentState,
        rejectedEffects,
        warnings,
        feedback: [{ kind: 'warning', label: condCheck.reasons[0] || 'Choice locked', tone: 'negative' }],
      };
    }
  }

  let finalTargetId = targetSceneId;
  let skillResult: TransitionResult['skillCheckResult'];

  // 1. Process choice skill check deterministically using actual character stats
  if (chosenOption?.skillCheck) {
    const sc = evaluateSkillCheck(chosenOption.skillCheck, currentState);
    finalTargetId = sc.targetSceneId;
    skillResult = {
      type: chosenOption.skillCheck.type,
      success: sc.success,
      difficulty: chosenOption.skillCheck.difficulty,
      rating: sc.rating,
      breakdown: sc.breakdown,
      narration: sc.narration,
    };
  }

  // 2. Reject invalid / missing scene transitions safely
  const scene = campaign.scenes[finalTargetId];
  if (!scene) {
    return {
      ok: false,
      error: `Invalid transition: target scene "${finalTargetId}" does not exist in campaign "${campaign.manifest.id}".`,
      nextTurn: currentState.currentTurn,
      nextGameState: currentState,
      rejectedEffects,
      warnings: [`Rejected broken transition to "${finalTargetId}".`],
      feedback: [{ kind: 'warning', label: 'Route unavailable in campaign data', tone: 'negative' }],
    };
  }

  const effectCtx = {
    sceneId: scene.id,
    itemsCatalog: campaign.items,
    missionsCatalog: campaign.missions,
  };

  // 3. Apply choice effects
  const choiceRes = applyStoryEffects(currentState, chosenOption?.effects || [], effectCtx);
  feedback.push(...choiceRes.feedback);
  warnings.push(...choiceRes.warnings);
  rejectedEffects.push(...choiceRes.rejectedEffects);
  let intermediate = mergeValidatedState(currentState, choiceRes);

  // 4. Apply scene onEnter effects
  const enterRes = applyStoryEffects(intermediate, scene.onEnterEffects || [], effectCtx);
  feedback.push(...enterRes.feedback);
  warnings.push(...enterRes.warnings);
  rejectedEffects.push(...enterRes.rejectedEffects);
  intermediate = mergeValidatedState(intermediate, enterRes);

  // 5. Track explored area in world state
  if (scene.locationId && intermediate.worldState && !intermediate.worldState.exploredAreas.includes(scene.locationId)) {
    intermediate.worldState = {
      ...intermediate.worldState,
      exploredAreas: [...intermediate.worldState.exploredAreas, scene.locationId],
    };
  }

  // 6. Auto-evaluate mission completion/failure/chaining
  intermediate = evaluateMissionProgress(campaign, intermediate, feedback, warnings, rejectedEffects);

  // 7. Resolve conditional dialogue variant & available choices
  const variant = resolveSceneVariant(scene, intermediate);
  const playerChoices = getChoicePresentations(scene, intermediate);

  let combinedNarration = variant.narration;
  if (skillResult) {
    const checkHeader = `[${skillResult.type.toUpperCase()} CHECK ${skillResult.success ? 'PASSED' : 'FAILED'} · ${skillResult.rating} vs DC ${skillResult.difficulty}]`;
    combinedNarration = skillResult.narration
      ? `${checkHeader} ${skillResult.narration}\n\n${variant.narration}`
      : `${checkHeader}\n\n${variant.narration}`;
  }

  const nextTurn: TurnState = {
    location: scene.locationName || intermediate.currentLocation,
    backgroundId: scene.backgroundId || intermediate.backgroundId,
    customBackgroundUrl: scene.customBackgroundUrl,
    speaker: variant.speaker,
    sprites: variant.sprites,
    narration: combinedNarration,
    dialogue: variant.dialogue || '',
    choices: playerChoices,
    stateChanges: {
      barriers: intermediate.barriers - currentState.barriers,
      health: intermediate.health - currentState.health,
      credits: intermediate.credits - currentState.credits,
    },
  };

  // 8. Ending detection (explicit endingId on scene, triggered via effect, or first matching ending condition)
  let ending: CampaignEnding | undefined;
  const triggeredEndingId = enterRes.triggeredEndingId || choiceRes.triggeredEndingId || scene.endingId;
  if ((scene.isEnding || enterRes.triggeredEndingId || choiceRes.triggeredEndingId) && triggeredEndingId && campaign.endings[triggeredEndingId]) {
    ending = campaign.endings[triggeredEndingId];
  }

  // Keep bounded turn history (last 80 entries)
  const nextHistory = [
    ...currentState.turnHistory,
    {
      speaker: currentState.currentTurn.speaker,
      text: currentState.currentTurn.narration || currentState.currentTurn.dialogue,
      location: currentState.currentLocation,
    },
    {
      speaker: intermediate.player.name,
      text: '',
      action: actionText,
      location: currentState.currentLocation,
    },
  ].slice(-80);

  const nextGameState: GameState = {
    ...intermediate,
    campaignId: campaign.manifest.id,
    campaignVersion: campaign.manifest.version,
    missionId: campaign.manifest.id,
    missionTitle: campaign.manifest.title,
    currentLocation: scene.locationName || intermediate.currentLocation,
    backgroundId: scene.backgroundId || intermediate.backgroundId,
    customBackgroundUrl: scene.customBackgroundUrl,
    activeSceneId: scene.id,
    currentTurn: nextTurn,
    turnHistory: nextHistory,
    lastFeedback: feedback.slice(-8),
    reachedEndingId: ending?.id || intermediate.reachedEndingId,
    saveSchemaVersion: 3,
  };

  return {
    ok: true,
    nextTurn,
    nextGameState,
    ending,
    skillCheckResult: skillResult,
    rejectedEffects,
    warnings,
    feedback,
  };
}

/**
 * Engine-authoritative inventory operations (UI must never mutate state directly).
 */
export function useInventoryConsumable(
  campaign: CampaignPackage,
  currentState: GameState,
  itemIdOrName: string
): { ok: boolean; nextGameState: GameState; feedback: StateChangeFeedback[]; error?: string } {
  const res = applyStoryEffects(
    currentState,
    [{ type: 'use_consumable', value: itemIdOrName }],
    { itemsCatalog: campaign.items, missionsCatalog: campaign.missions }
  );
  if (res.rejectedEffects.length > 0) {
    return {
      ok: false,
      nextGameState: currentState,
      feedback: [],
      error: res.rejectedEffects[0].reason,
    };
  }
  const next = mergeValidatedState(currentState, res);
  next.lastFeedback = res.feedback;
  return { ok: true, nextGameState: next, feedback: res.feedback };
}

export function equipInventoryItem(
  campaign: CampaignPackage,
  currentState: GameState,
  itemIdOrName: string
): { ok: boolean; nextGameState: GameState; feedback: StateChangeFeedback[]; error?: string } {
  const res = applyStoryEffects(
    currentState,
    [{ type: 'equip_item', value: itemIdOrName }],
    { itemsCatalog: campaign.items, missionsCatalog: campaign.missions }
  );
  if (res.rejectedEffects.length > 0) {
    return {
      ok: false,
      nextGameState: currentState,
      feedback: [],
      error: res.rejectedEffects[0].reason,
    };
  }
  const next = mergeValidatedState(currentState, res);
  next.lastFeedback = res.feedback;
  return { ok: true, nextGameState: next, feedback: res.feedback };
}

/**
 * Finds the most relevant scene for a destination location within a campaign.
 * Prefers non-ending scenes matching locationId or locationName.
 */
export function findSceneForLocation(
  campaign: CampaignPackage,
  destinationLocationIdOrName: string,
  _currentState?: GameState
): StoryScene | null {
  const norm = destinationLocationIdOrName.toLowerCase();
  const scenes = Object.values(campaign.scenes);

  const exactNonEnding = scenes.find(
    s => !s.isEnding && (s.locationId.toLowerCase() === norm || s.locationName.toLowerCase() === norm)
  );
  if (exactNonEnding) return exactNonEnding;

  const partialNonEnding = scenes.find(
    s => !s.isEnding && (s.locationName.toLowerCase().includes(norm) || norm.includes(s.locationName.toLowerCase()) || s.locationId.toLowerCase().includes(norm))
  );
  if (partialNonEnding) return partialNonEnding;

  return scenes.find(
    s => s.locationId.toLowerCase() === norm || s.locationName.toLowerCase().includes(norm)
  ) || null;
}

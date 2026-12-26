import { GameState, TurnState, PlayerChoice } from '../types/game';
import {
  CampaignPackage,
  StoryScene,
  StoryChoice,
  SkillCheck,
  CampaignEnding
} from '../types/campaign';
import { evaluateAllConditions } from './conditionEvaluator';
import { applyStoryEffects } from './stateValidator';

export interface TransitionResult {
  nextTurn: TurnState;
  nextGameState: GameState;
  ending?: CampaignEnding;
  skillCheckResult?: {
    type: string;
    success: boolean;
    difficulty: number;
    narration?: string;
  };
}

/**
 * Executes a deterministic skill check against player stats, reputation, or background.
 */
export function evaluateSkillCheck(
  check: SkillCheck,
  gameState: GameState
): { success: boolean; targetSceneId: string; narration?: string } {
  let bonus = 0;

  switch (check.type) {
    case 'charm':
      bonus += (gameState.reputation?.paragon ?? 0) * 5;
      break;
    case 'intimidate':
      bonus += (gameState.reputation?.renegade ?? 0) * 5;
      break;
    case 'combat':
      if (gameState.barriers > 50) bonus += 20;
      if (gameState.sidearmHeat < 50) bonus += 15;
      if (gameState.player.role.toLowerCase().includes('c-sec') || gameState.player.species === 'Turian' || gameState.player.species === 'Krogan') {
        bonus += 15;
      }
      break;
    case 'tech':
      if (gameState.player.species === 'Quarian' || gameState.player.species === 'Salarian') {
        bonus += 25;
      }
      if (gameState.clues.some(c => c.toLowerCase().includes('core') || c.toLowerCase().includes('data'))) {
        bonus += 15;
      }
      break;
  }

  // Base threshold calculation (deterministic check based on state)
  const totalSkillRating = 45 + bonus;
  const success = totalSkillRating >= check.difficulty;

  return {
    success,
    targetSceneId: success ? check.successSceneId : check.failureSceneId,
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
 * Converts a Campaign StoryChoice into a UI PlayerChoice.
 */
export function mapStoryChoiceToPlayerChoice(choice: StoryChoice): PlayerChoice {
  return {
    id: choice.id,
    label: choice.label,
    detail: choice.detail,
    alignment: choice.alignment || 'tactical',
  };
}

/**
 * Primary Engine: transitions from current state to a target scene deterministically.
 */
export function executeSceneTransition(
  campaign: CampaignPackage,
  targetSceneId: string,
  chosenOption: StoryChoice | null,
  actionText: string,
  currentState: GameState
): TransitionResult {
  let finalTargetId = targetSceneId;
  let skillResult: { type: string; success: boolean; difficulty: number; narration?: string } | undefined;

  // 1. Process choice skill check if present
  if (chosenOption?.skillCheck) {
    const sc = evaluateSkillCheck(chosenOption.skillCheck, currentState);
    finalTargetId = sc.targetSceneId;
    skillResult = {
      type: chosenOption.skillCheck.type,
      success: sc.success,
      difficulty: chosenOption.skillCheck.difficulty,
      narration: sc.narration,
    };
  }

  // 2. Locate scene in campaign
  let scene = campaign.scenes[finalTargetId];
  if (!scene) {
    // Fallback to starting scene if corrupted/missing
    scene = campaign.scenes[campaign.manifest.startingSceneId] || Object.values(campaign.scenes)[0];
  }

  // 3. Apply choice effects first
  let validatedResult = applyStoryEffects(currentState, chosenOption?.effects || []);

  // 4. Apply scene onEnter effects next
  if (scene.onEnterEffects && scene.onEnterEffects.length > 0) {
    const intermediateState: GameState = {
      ...currentState,
      barriers: validatedResult.barriers,
      health: validatedResult.health,
      credits: validatedResult.credits,
      clues: validatedResult.clues,
      unlockedLocations: validatedResult.unlockedLocations,
      flags: validatedResult.flags,
      npcRelationships: validatedResult.npcRelationships,
      reputation: validatedResult.reputation,
      inventory: validatedResult.inventory,
    };
    validatedResult = applyStoryEffects(intermediateState, scene.onEnterEffects);
  }

  // 5. Build available choices
  const intermediateForChoices: GameState = {
    ...currentState,
    barriers: validatedResult.barriers,
    health: validatedResult.health,
    credits: validatedResult.credits,
    clues: validatedResult.clues,
    unlockedLocations: validatedResult.unlockedLocations,
    flags: validatedResult.flags,
    npcRelationships: validatedResult.npcRelationships,
    reputation: validatedResult.reputation,
    inventory: validatedResult.inventory,
    activeSceneId: scene.id,
  };

  const validStoryChoices = getAvailableChoices(scene, intermediateForChoices);
  const playerChoices: PlayerChoice[] = validStoryChoices.map(mapStoryChoiceToPlayerChoice);

  // Combine narration with skill check outcome if relevant
  let combinedNarration = scene.narration;
  if (skillResult?.narration) {
    combinedNarration = `[${skillResult.type.toUpperCase()} CHECK ${skillResult.success ? 'PASSED' : 'FAILED'}] ${skillResult.narration}\n\n${scene.narration}`;
  }

  const nextTurn: TurnState = {
    location: scene.locationName || currentState.currentLocation,
    backgroundId: scene.backgroundId || currentState.backgroundId,
    customBackgroundUrl: scene.customBackgroundUrl,
    speaker: scene.speaker,
    sprites: scene.sprites || [],
    narration: combinedNarration,
    dialogue: scene.dialogue || '',
    choices: playerChoices,
    stateChanges: {
      barriers: validatedResult.barriers - currentState.barriers,
      health: validatedResult.health - currentState.health,
      credits: validatedResult.credits - currentState.credits,
    },
  };

  // 6. Ending detection
  let ending: CampaignEnding | undefined;
  if (scene.isEnding && scene.endingId && campaign.endings[scene.endingId]) {
    ending = campaign.endings[scene.endingId];
  }

  // 7. Compose updated GameState
  const nextGameState: GameState = {
    ...currentState,
    campaignId: campaign.manifest.id,
    missionId: campaign.manifest.id,
    missionTitle: campaign.manifest.title,
    currentLocation: scene.locationName || currentState.currentLocation,
    backgroundId: scene.backgroundId || currentState.backgroundId,
    customBackgroundUrl: scene.customBackgroundUrl,
    barriers: validatedResult.barriers,
    health: validatedResult.health,
    credits: validatedResult.credits,
    clues: validatedResult.clues,
    unlockedLocations: validatedResult.unlockedLocations,
    flags: validatedResult.flags,
    npcRelationships: validatedResult.npcRelationships,
    reputation: validatedResult.reputation,
    inventory: validatedResult.inventory,
    activeSceneId: scene.id,
    currentTurn: nextTurn,
    turnHistory: [
      ...currentState.turnHistory,
      {
        speaker: currentState.currentTurn.speaker,
        text: currentState.currentTurn.narration || currentState.currentTurn.dialogue,
        location: currentState.currentLocation,
      },
      {
        speaker: currentState.player.name,
        text: '',
        action: actionText,
        location: currentState.currentLocation,
      },
    ],
  };

  return {
    nextTurn,
    nextGameState,
    ending,
    skillCheckResult: skillResult,
  };
}

/**
 * Finds the starting or most relevant scene for a destination location within a campaign.
 */
export function findSceneForLocation(
  campaign: CampaignPackage,
  destinationLocationIdOrName: string,
  currentState: GameState
): StoryScene | null {
  const norm = destinationLocationIdOrName.toLowerCase();

  // Search scenes by locationId or locationName
  const scenes = Object.values(campaign.scenes);
  const matchingScene = scenes.find(
    s => s.locationId.toLowerCase() === norm || s.locationName.toLowerCase().includes(norm)
  );

  return matchingScene || null;
}

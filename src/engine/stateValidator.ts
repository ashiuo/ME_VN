import { GameState, StateChanges } from '../types/game';
import { StoryEffect } from '../types/campaign';

export interface ValidatedStateResult {
  barriers: number;
  health: number;
  credits: number;
  sidearmHeat: number;
  clues: string[];
  unlockedLocations: string[];
  flags: Record<string, boolean | string | number>;
  npcRelationships: Record<string, number>;
  reputation: { paragon: number; renegade: number };
  inventory: string[];
  appliedEffectsCount: number;
  warnings: string[];
}

/**
 * Validates and sanitizes raw state changes from AI responses or story effects.
 * Prevents negative balances, out-of-bounds stats, duplicate clues, and arbitrary corruptions.
 */
export function validateStateChanges(
  currentState: GameState,
  changes: StateChanges = {}
): ValidatedStateResult {
  const warnings: string[] = [];

  // Barriers: clamp to [0, 100]
  let barriers = currentState.barriers;
  if (typeof changes.barriers === 'number' && !isNaN(changes.barriers)) {
    // Limit single-turn barrier delta to -100..+100
    const delta = Math.max(-100, Math.min(100, changes.barriers));
    barriers = Math.max(0, Math.min(100, barriers + delta));
  }

  // Health: clamp to [0, 100]
  let health = currentState.health;
  if (typeof changes.health === 'number' && !isNaN(changes.health)) {
    const delta = Math.max(-100, Math.min(100, changes.health));
    health = Math.max(0, Math.min(100, health + delta));
  }

  // Credits: cannot drop below 0
  let credits = currentState.credits;
  if (typeof changes.credits === 'number' && !isNaN(changes.credits)) {
    // If delta is negative, ensure credits never drop below 0
    credits = Math.max(0, credits + changes.credits);
  }

  // Sidearm heat: clamp to [0, 100]
  let sidearmHeat = currentState.sidearmHeat ?? 10;
  sidearmHeat = Math.max(0, Math.min(100, sidearmHeat));

  // Clues: deduplicated, max 50 clues, non-empty trimmed strings
  const clues = Array.isArray(currentState.clues) ? [...currentState.clues] : [];
  if (Array.isArray(changes.addClues)) {
    for (const rawClue of changes.addClues) {
      if (typeof rawClue === 'string') {
        const clean = rawClue.trim();
        if (clean.length > 0 && !clues.includes(clean)) {
          if (clues.length < 50) {
            clues.push(clean);
          } else {
            warnings.push('Clue limit reached (50). Clue omitted.');
          }
        }
      }
    }
  }

  // Locations: sanitize and deduplicate
  const unlockedLocations = Array.isArray(currentState.unlockedLocations)
    ? [...currentState.unlockedLocations]
    : [];
  if (Array.isArray(changes.unlockLocations)) {
    for (const rawLoc of changes.unlockLocations) {
      if (typeof rawLoc === 'string') {
        const clean = rawLoc.trim();
        if (clean.length > 0 && !unlockedLocations.includes(clean)) {
          unlockedLocations.push(clean);
        }
      }
    }
  }

  // Flags & NPC relationships
  const flags = { ...(currentState.flags || {}) };
  const npcRelationships = { ...(currentState.npcRelationships || {}) };
  const reputation = {
    paragon: currentState.reputation?.paragon ?? 0,
    renegade: currentState.reputation?.renegade ?? 0,
  };
  const inventory = Array.isArray(currentState.inventory) ? [...currentState.inventory] : [];

  return {
    barriers,
    health,
    credits,
    sidearmHeat,
    clues,
    unlockedLocations,
    flags,
    npcRelationships,
    reputation,
    inventory,
    appliedEffectsCount: 0,
    warnings,
  };
}

/**
 * Validates and deterministically applies structured StoryEffects to the game state.
 */
export function applyStoryEffects(
  currentState: GameState,
  effects: StoryEffect[] = []
): ValidatedStateResult {
  const result = validateStateChanges(currentState);
  let count = 0;

  for (const effect of effects) {
    if (!effect || !effect.type) continue;

    switch (effect.type) {
      case 'add_clue':
        if (typeof effect.value === 'string' && effect.value.trim().length > 0) {
          const clue = effect.value.trim();
          if (!result.clues.includes(clue)) {
            result.clues.push(clue);
            count++;
          }
        }
        break;

      case 'remove_clue':
        if (typeof effect.value === 'string') {
          const idx = result.clues.indexOf(effect.value);
          if (idx !== -1) {
            result.clues.splice(idx, 1);
            count++;
          }
        }
        break;

      case 'modify_credits':
        if (typeof effect.value === 'number' && !isNaN(effect.value)) {
          result.credits = Math.max(0, result.credits + effect.value);
          count++;
        }
        break;

      case 'modify_barriers':
        if (typeof effect.value === 'number' && !isNaN(effect.value)) {
          result.barriers = Math.max(0, Math.min(100, result.barriers + effect.value));
          count++;
        }
        break;

      case 'modify_health':
        if (typeof effect.value === 'number' && !isNaN(effect.value)) {
          result.health = Math.max(0, Math.min(100, result.health + effect.value));
          count++;
        }
        break;

      case 'set_flag':
        if (effect.key) {
          result.flags[effect.key] = effect.value !== undefined ? effect.value : true;
          count++;
        }
        break;

      case 'clear_flag':
        if (effect.key && effect.key in result.flags) {
          delete result.flags[effect.key];
          count++;
        }
        break;

      case 'unlock_location':
        if (typeof effect.value === 'string' && effect.value.trim().length > 0) {
          const loc = effect.value.trim();
          if (!result.unlockedLocations.includes(loc)) {
            result.unlockedLocations.push(loc);
            count++;
          }
        }
        break;

      case 'modify_npc_relationship':
        if (effect.key && typeof effect.value === 'number' && !isNaN(effect.value)) {
          const currentDisp = result.npcRelationships[effect.key] ?? 0;
          result.npcRelationships[effect.key] = Math.max(-100, Math.min(100, currentDisp + effect.value));
          count++;
        }
        break;

      case 'modify_reputation':
        if (effect.key === 'paragon' && typeof effect.value === 'number') {
          result.reputation.paragon = Math.max(0, result.reputation.paragon + effect.value);
          count++;
        } else if (effect.key === 'renegade' && typeof effect.value === 'number') {
          result.reputation.renegade = Math.max(0, result.reputation.renegade + effect.value);
          count++;
        }
        break;

      case 'add_inventory':
        if (typeof effect.value === 'string' && effect.value.trim().length > 0) {
          const item = effect.value.trim();
          if (!result.inventory.includes(item)) {
            result.inventory.push(item);
            count++;
          }
        }
        break;

      case 'remove_inventory':
        if (typeof effect.value === 'string') {
          const idx = result.inventory.indexOf(effect.value);
          if (idx !== -1) {
            result.inventory.splice(idx, 1);
            count++;
          }
        }
        break;

      default:
        // Other effects like complete_objective or trigger_ending handled higher up
        break;
    }
  }

  result.appliedEffectsCount = count;
  return result;
}

/**
 * Validates the full structure of a GameState object.
 * Returns a repaired safe GameState if minor corruption exists.
 */
export function validateAndRepairGameState(raw: any, defaultState: GameState): GameState {
  if (!raw || typeof raw !== 'object') {
    return { ...defaultState };
  }

  const repaired: GameState = {
    missionId: typeof raw.missionId === 'string' ? raw.missionId : defaultState.missionId,
    missionTitle: typeof raw.missionTitle === 'string' ? raw.missionTitle : defaultState.missionTitle,
    missionEra: typeof raw.missionEra === 'string' ? raw.missionEra : defaultState.missionEra,
    currentLocation: typeof raw.currentLocation === 'string' ? raw.currentLocation : defaultState.currentLocation,
    backgroundId: typeof raw.backgroundId === 'string' ? raw.backgroundId : defaultState.backgroundId,
    customBackgroundUrl: typeof raw.customBackgroundUrl === 'string' ? raw.customBackgroundUrl : undefined,
    player: raw.player && typeof raw.player === 'object' ? {
      name: typeof raw.player.name === 'string' ? raw.player.name : defaultState.player.name,
      species: raw.player.species || defaultState.player.species,
      role: typeof raw.player.role === 'string' ? raw.player.role : defaultState.player.role,
      background: typeof raw.player.background === 'string' ? raw.player.background : defaultState.player.background,
      sidearmName: typeof raw.player.sidearmName === 'string' ? raw.player.sidearmName : defaultState.player.sidearmName,
    } : { ...defaultState.player },
    barriers: typeof raw.barriers === 'number' ? Math.max(0, Math.min(100, raw.barriers)) : 100,
    health: typeof raw.health === 'number' ? Math.max(0, Math.min(100, raw.health)) : 100,
    sidearmHeat: typeof raw.sidearmHeat === 'number' ? Math.max(0, Math.min(100, raw.sidearmHeat)) : 15,
    credits: typeof raw.credits === 'number' ? Math.max(0, raw.credits) : 1000,
    clues: Array.isArray(raw.clues) ? raw.clues.filter((c: any) => typeof c === 'string') : [...defaultState.clues],
    unlockedLocations: Array.isArray(raw.unlockedLocations)
      ? raw.unlockedLocations.filter((l: any) => typeof l === 'string')
      : [...defaultState.unlockedLocations],
    turnHistory: Array.isArray(raw.turnHistory) ? raw.turnHistory : [],
    currentTurn: raw.currentTurn && typeof raw.currentTurn === 'object' ? raw.currentTurn : { ...defaultState.currentTurn },
    activeLoreIds: Array.isArray(raw.activeLoreIds) ? raw.activeLoreIds : [],
    flags: raw.flags && typeof raw.flags === 'object' ? raw.flags : {},
    npcRelationships: raw.npcRelationships && typeof raw.npcRelationships === 'object' ? raw.npcRelationships : {},
    reputation: raw.reputation && typeof raw.reputation === 'object' ? {
      paragon: typeof raw.reputation.paragon === 'number' ? Math.max(0, raw.reputation.paragon) : 0,
      renegade: typeof raw.reputation.renegade === 'number' ? Math.max(0, raw.reputation.renegade) : 0,
    } : { paragon: 0, renegade: 0 },
    inventory: Array.isArray(raw.inventory) ? raw.inventory.filter((i: any) => typeof i === 'string') : [],
    activeSceneId: typeof raw.activeSceneId === 'string' ? raw.activeSceneId : undefined,
    campaignId: typeof raw.campaignId === 'string' ? raw.campaignId : undefined,
  };

  return repaired;
}

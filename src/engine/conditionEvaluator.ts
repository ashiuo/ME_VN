import { GameState } from '../types/game';
import { StoryCondition } from '../types/campaign';

/**
 * Deterministically evaluates a single condition against the current GameState.
 */
export function evaluateCondition(condition: StoryCondition, gameState: GameState): boolean {
  if (!condition || !condition.type) return true;

  switch (condition.type) {
    case 'has_clue': {
      if (!condition.value && !condition.key) return false;
      const target = (condition.value || condition.key || '').toString().toLowerCase();
      const clues = gameState.clues || [];
      return clues.some(c => c.toLowerCase().includes(target));
    }

    case 'min_credits': {
      const min = typeof condition.value === 'number' ? condition.value : 0;
      return gameState.credits >= min;
    }

    case 'min_barriers': {
      const min = typeof condition.value === 'number' ? condition.value : 0;
      return gameState.barriers >= min;
    }

    case 'min_health': {
      const min = typeof condition.value === 'number' ? condition.value : 0;
      return gameState.health >= min;
    }

    case 'reputation_paragon': {
      const min = typeof condition.value === 'number' ? condition.value : 0;
      const current = gameState.reputation?.paragon ?? 0;
      return current >= min;
    }

    case 'reputation_renegade': {
      const min = typeof condition.value === 'number' ? condition.value : 0;
      const current = gameState.reputation?.renegade ?? 0;
      return current >= min;
    }

    case 'has_flag': {
      const flags = gameState.flags || {};
      const flagVal = flags[condition.key];
      if (condition.value === undefined) {
        return !!flagVal;
      }
      return flagVal === condition.value;
    }

    case 'npc_relationship': {
      const rels = gameState.npcRelationships || {};
      const currentVal = rels[condition.key] ?? 0;
      const targetVal = typeof condition.value === 'number' ? condition.value : 0;
      const op = condition.operator || 'gte';

      if (op === 'gte') return currentVal >= targetVal;
      if (op === 'lte') return currentVal <= targetVal;
      if (op === 'eq') return currentVal === targetVal;
      if (op === 'neq') return currentVal !== targetVal;
      return currentVal >= targetVal;
    }

    case 'visited_location': {
      const loc = (condition.value || condition.key || '').toString();
      const unlocked = gameState.unlockedLocations || [];
      return unlocked.includes(loc);
    }

    case 'has_item': {
      const item = (condition.value || condition.key || '').toString();
      const inventory = gameState.inventory || [];
      return inventory.includes(item);
    }

    default:
      return true;
  }
}

/**
 * Evaluates whether all conditions in a list are satisfied (AND logic).
 */
export function evaluateAllConditions(
  conditions: StoryCondition[] | undefined,
  gameState: GameState
): boolean {
  if (!conditions || conditions.length === 0) return true;
  return conditions.every(c => evaluateCondition(c, gameState));
}

import { GameState } from '../types/game';
import { StoryCondition } from '../types/campaign';
import { ensureCharacterStats } from './characterSystem';

export interface ConditionEvaluationDetail {
  satisfied: boolean;
  reason?: string;
  error?: string;
}

function compareNumeric(actual: number, target: number, op: StoryCondition['operator'] = 'gte'): boolean {
  switch (op) {
    case 'gte': return actual >= target;
    case 'lte': return actual <= target;
    case 'eq': return actual === target;
    case 'neq': return actual !== target;
    default: return actual >= target;
  }
}

/**
 * Deterministically evaluates a single condition against the current GameState,
 * returning both boolean result and diagnostic detail.
 * Unknown/malformed conditions FAIL CLOSED (return satisfied: false) with an explicit error.
 */
export function evaluateConditionDetailed(
  condition: StoryCondition,
  gameState: GameState
): ConditionEvaluationDetail {
  if (!condition || typeof condition !== 'object' || !condition.type) {
    return { satisfied: false, error: 'Malformed condition: missing type.' };
  }

  switch (condition.type) {
    case 'has_clue': {
      const target = (condition.value ?? condition.key ?? '').toString().trim().toLowerCase();
      if (!target) return { satisfied: false, error: 'has_clue condition missing clue text.' };
      const clues = gameState.clues || [];
      const found = clues.some(c => c.toLowerCase().includes(target));
      return { satisfied: found, reason: found ? undefined : `Requires clue: ${target}` };
    }

    case 'min_credits': {
      const min = typeof condition.value === 'number' && Number.isFinite(condition.value) ? condition.value : 0;
      const ok = gameState.credits >= min;
      return { satisfied: ok, reason: ok ? undefined : `Requires ₵${min} credits` };
    }

    case 'min_barriers': {
      const min = typeof condition.value === 'number' && Number.isFinite(condition.value) ? condition.value : 0;
      const ok = gameState.barriers >= min;
      return { satisfied: ok, reason: ok ? undefined : `Requires ${min}% kinetic barriers` };
    }

    case 'min_health': {
      const min = typeof condition.value === 'number' && Number.isFinite(condition.value) ? condition.value : 0;
      const ok = gameState.health >= min;
      return { satisfied: ok, reason: ok ? undefined : `Requires ${min}% health` };
    }

    case 'reputation_paragon': {
      const min = typeof condition.value === 'number' && Number.isFinite(condition.value) ? condition.value : 0;
      const current = gameState.reputation?.paragon ?? 0;
      const ok = compareNumeric(current, min, condition.operator || 'gte');
      return { satisfied: ok, reason: ok ? undefined : `Requires Paragon ${min}` };
    }

    case 'reputation_renegade': {
      const min = typeof condition.value === 'number' && Number.isFinite(condition.value) ? condition.value : 0;
      const current = gameState.reputation?.renegade ?? 0;
      const ok = compareNumeric(current, min, condition.operator || 'gte');
      return { satisfied: ok, reason: ok ? undefined : `Requires Renegade ${min}` };
    }

    case 'faction_reputation': {
      if (!condition.key) return { satisfied: false, error: 'faction_reputation missing faction key.' };
      const current = gameState.worldState?.factionReputation?.[condition.key] ?? 0;
      const target = typeof condition.value === 'number' && Number.isFinite(condition.value) ? condition.value : 0;
      const ok = compareNumeric(current, target, condition.operator || 'gte');
      return { satisfied: ok, reason: ok ? undefined : `Requires ${condition.key} rep ${target}` };
    }

    case 'has_flag': {
      if (!condition.key) return { satisfied: false, error: 'has_flag missing flag key.' };
      const flags = gameState.flags || {};
      const flagVal = flags[condition.key];
      const ok = condition.value === undefined ? Boolean(flagVal) : flagVal === condition.value;
      return { satisfied: ok, reason: ok ? undefined : `Requires flag: ${condition.key}` };
    }

    case 'npc_relationship': {
      if (!condition.key) return { satisfied: false, error: 'npc_relationship missing NPC key.' };
      const mem = gameState.npcMemories?.[condition.key];
      const currentVal = mem ? mem.relationship : (gameState.npcRelationships?.[condition.key] ?? 0);
      const targetVal = typeof condition.value === 'number' && Number.isFinite(condition.value) ? condition.value : 0;
      const ok = compareNumeric(currentVal, targetVal, condition.operator || 'gte');
      return { satisfied: ok, reason: ok ? undefined : `Requires ${condition.key} relationship ${condition.operator || 'gte'} ${targetVal}` };
    }

    case 'npc_trust': {
      if (!condition.key) return { satisfied: false, error: 'npc_trust missing NPC key.' };
      const currentVal = gameState.npcMemories?.[condition.key]?.trust ?? 0;
      const targetVal = typeof condition.value === 'number' && Number.isFinite(condition.value) ? condition.value : 0;
      const ok = compareNumeric(currentVal, targetVal, condition.operator || 'gte');
      return { satisfied: ok, reason: ok ? undefined : `Requires ${condition.key} trust ${targetVal}` };
    }

    case 'npc_flag': {
      const [npcId, flagKey] = (condition.key || '').split(':');
      if (!npcId || !flagKey) return { satisfied: false, error: 'npc_flag key must be "npcId:flagKey".' };
      const val = gameState.npcMemories?.[npcId]?.flags?.[flagKey];
      const ok = condition.value === undefined ? Boolean(val) : val === condition.value;
      return { satisfied: ok, reason: ok ? undefined : `Requires NPC memory flag ${npcId}:${flagKey}` };
    }

    case 'visited_location':
    case 'location_discovered': {
      const loc = (condition.value ?? condition.key ?? '').toString().trim();
      if (!loc) return { satisfied: false, error: `${condition.type} missing location.` };
      const discovered = new Set([
        ...(gameState.unlockedLocations || []),
        ...(gameState.worldState?.discoveredLocations || []),
      ]);
      const ok = Array.from(discovered).some(d => d.toLowerCase() === loc.toLowerCase() || d.toLowerCase().includes(loc.toLowerCase()));
      return { satisfied: ok, reason: ok ? undefined : `Requires location: ${loc}` };
    }

    case 'at_location': {
      const loc = (condition.value ?? condition.key ?? '').toString().trim().toLowerCase();
      const ok = gameState.currentLocation.toLowerCase().includes(loc) || gameState.backgroundId.toLowerCase() === loc;
      return { satisfied: ok, reason: ok ? undefined : `Must be at ${loc}` };
    }

    case 'has_item': {
      const item = (condition.value ?? condition.key ?? '').toString().trim().toLowerCase();
      if (!item) return { satisfied: false, error: 'has_item missing item name/id.' };
      const inStrings = (gameState.inventory || []).some(i => i.toLowerCase() === item || i.toLowerCase().includes(item));
      const inStructured = (gameState.structuredInventory || []).some(
        i => (i.id.toLowerCase() === item || i.name.toLowerCase() === item || i.name.toLowerCase().includes(item)) && i.quantity > 0
      );
      const ok = inStrings || inStructured;
      return { satisfied: ok, reason: ok ? undefined : `Requires item: ${condition.value ?? condition.key}` };
    }

    case 'min_attribute': {
      const stats = ensureCharacterStats(gameState.player);
      const attrKey = condition.key as keyof typeof stats.attributes;
      if (!(attrKey in stats.attributes)) {
        return { satisfied: false, error: `Unknown attribute: ${condition.key}` };
      }
      const target = typeof condition.value === 'number' && Number.isFinite(condition.value) ? condition.value : 0;
      const ok = compareNumeric(stats.attributes[attrKey], target, condition.operator || 'gte');
      return { satisfied: ok, reason: ok ? undefined : `Requires ${attrKey.toUpperCase()} ${target}` };
    }

    case 'min_skill': {
      const stats = ensureCharacterStats(gameState.player);
      const skillKey = condition.key as keyof typeof stats.skills;
      if (!(skillKey in stats.skills)) {
        return { satisfied: false, error: `Unknown skill: ${condition.key}` };
      }
      const target = typeof condition.value === 'number' && Number.isFinite(condition.value) ? condition.value : 0;
      const ok = compareNumeric(stats.skills[skillKey], target, condition.operator || 'gte');
      return { satisfied: ok, reason: ok ? undefined : `Requires ${skillKey.toUpperCase()} skill ${target}` };
    }

    case 'mission_status': {
      if (!condition.key) return { satisfied: false, error: 'mission_status missing mission ID.' };
      const status = gameState.missionStates?.[condition.key]?.status ?? 'available';
      const target = (condition.value ?? 'completed').toString();
      const ok = condition.operator === 'neq' ? status !== target : status === target;
      return { satisfied: ok, reason: ok ? undefined : `Requires mission ${condition.key} to be ${target}` };
    }

    case 'objective_status': {
      const [missionId, objId] = (condition.key || '').split(':');
      if (!missionId || !objId) return { satisfied: false, error: 'objective_status key must be "missionId:objectiveId".' };
      const status = gameState.missionStates?.[missionId]?.objectives?.[objId] ?? 'pending';
      const target = (condition.value ?? 'completed').toString();
      const ok = condition.operator === 'neq' ? status !== target : status === target;
      return { satisfied: ok, reason: ok ? undefined : `Requires objective ${objId} ${target}` };
    }

    case 'has_decision': {
      const dec = (condition.value ?? condition.key ?? '').toString().trim();
      if (!dec) return { satisfied: false, error: 'has_decision missing decision ID.' };
      const ok = (gameState.worldState?.decisions || []).includes(dec);
      return { satisfied: ok, reason: ok ? undefined : `Requires decision: ${dec}` };
    }

    default:
      return {
        satisfied: false,
        error: `Unsupported condition type: "${String((condition as any).type)}"`,
      };
  }
}

/**
 * Deterministically evaluates a single condition against the current GameState.
 */
export function evaluateCondition(condition: StoryCondition, gameState: GameState): boolean {
  return evaluateConditionDetailed(condition, gameState).satisfied;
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

export function evaluateConditionsWithReasons(
  conditions: StoryCondition[] | undefined,
  gameState: GameState
): { satisfied: boolean; reasons: string[]; errors: string[] } {
  if (!conditions || conditions.length === 0) {
    return { satisfied: true, reasons: [], errors: [] };
  }
  const reasons: string[] = [];
  const errors: string[] = [];
  let satisfied = true;
  for (const cond of conditions) {
    const res = evaluateConditionDetailed(cond, gameState);
    if (!res.satisfied) {
      satisfied = false;
      if (res.reason) reasons.push(res.reason);
      if (res.error) errors.push(res.error);
    }
  }
  return { satisfied, reasons, errors };
}

import {
  GameState,
  InventoryItem,
  MissionProgressState,
  NpcMemory,
  PlayerCharacter,
  StateChangeFeedback,
  StateChanges,
  WorldState,
} from '../types/game';
import { CampaignMission, ItemDefinition, StoryEffect } from '../types/campaign';
import { applyXpGain, clampAttribute, clampSkill, ensureCharacterStats } from './characterSystem';

export const MAX_CLUES = 100;
export const MAX_INVENTORY_DEFAULT = 30;
export const MAX_NPC_HISTORY = 12;
export const MAX_NPC_DECISIONS = 20;
export const MAX_WORLD_EVENTS = 50;
export const MAX_CREDITS = 9999999;

export interface RejectedEffect {
  effect: StoryEffect;
  reason: string;
}

export interface ValidatedStateResult {
  barriers: number;
  health: number;
  credits: number;
  sidearmHeat: number;
  player: PlayerCharacter;
  clues: string[];
  unlockedLocations: string[];
  flags: Record<string, boolean | string | number>;
  npcRelationships: Record<string, number>;
  npcMemories: Record<string, NpcMemory>;
  reputation: { paragon: number; renegade: number };
  inventory: string[];
  structuredInventory: InventoryItem[];
  inventoryCapacity: number;
  missionStates: Record<string, MissionProgressState>;
  worldState: WorldState;
  feedback: StateChangeFeedback[];
  appliedEffectsCount: number;
  rejectedEffects: RejectedEffect[];
  warnings: string[];
  triggeredEndingId?: string;
}

export interface ApplyEffectsContext {
  sceneId?: string;
  itemsCatalog?: Record<string, ItemDefinition>;
  missionsCatalog?: CampaignMission[];
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function createEmptyWorldState(initialLocations: string[] = []): WorldState {
  return {
    discoveredLocations: [...initialLocations],
    exploredAreas: [],
    factionReputation: {},
    decisions: [],
    worldEvents: [],
    campaignDiscoveries: [],
    missionOutcomes: {},
  };
}

export function syncStructuredInventory(
  existingStructured: InventoryItem[] | undefined,
  legacyStrings: string[] | undefined,
  catalog?: Record<string, ItemDefinition>
): InventoryItem[] {
  const result: InventoryItem[] = Array.isArray(existingStructured)
    ? existingStructured.map(i => ({ ...i }))
    : [];

  const knownNames = new Set(result.map(i => i.name.toLowerCase()));
  for (const rawName of legacyStrings || []) {
    if (typeof rawName !== 'string') continue;
    const clean = rawName.trim();
    if (!clean || knownNames.has(clean.toLowerCase())) continue;

    const catDef = catalog
      ? Object.values(catalog).find(d => d.id.toLowerCase() === clean.toLowerCase() || d.name.toLowerCase() === clean.toLowerCase())
      : undefined;

    result.push({
      id: catDef?.id || clean.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || `item_${result.length}`,
      name: catDef?.name || clean,
      category: catDef?.category || inferItemCategory(clean),
      description: catDef?.description,
      quantity: 1,
      equipped: inferItemCategory(clean) === 'weapon' && !result.some(r => r.slot === 'weapon' && r.equipped),
      slot: catDef?.slot || (inferItemCategory(clean) === 'weapon' ? 'weapon' : undefined),
      effect: catDef?.effect,
      value: catDef?.value,
    });
    knownNames.add(clean.toLowerCase());
  }
  return result;
}

function inferItemCategory(name: string): InventoryItem['category'] {
  const lower = name.toLowerCase();
  if (/pistol|carnifex|rifle|smg|shotgun|phalanx|shuriken|katana|predator|mantis|avenger/.test(lower)) return 'weapon';
  if (/armor|suit|plate|vest/.test(lower)) return 'armor';
  if (/medi-gel|medigel|stim|cell|filter|pack/.test(lower)) return 'consumable';
  if (/core|datapad|cipher|pass|keycard|manifest/.test(lower)) return 'quest';
  if (/omni-tool|omnitool|scanner|amp/.test(lower)) return 'equipment';
  return 'intel';
}

function ensureNpcMemory(
  memories: Record<string, NpcMemory>,
  relationships: Record<string, number>,
  npcId: string
): NpcMemory {
  if (!memories[npcId]) {
    memories[npcId] = {
      npcId,
      relationship: clamp(relationships[npcId] ?? 0, -100, 100),
      trust: 0,
      hostility: 0,
      knownDecisions: [],
      flags: {},
      history: [],
    };
  }
  return memories[npcId];
}

function ensureWorldState(currentState: GameState): WorldState {
  const ws = currentState.worldState;
  return {
    discoveredLocations: Array.isArray(ws?.discoveredLocations)
      ? [...ws.discoveredLocations]
      : [...(currentState.unlockedLocations || [])],
    exploredAreas: Array.isArray(ws?.exploredAreas) ? [...ws.exploredAreas] : [],
    factionReputation: ws?.factionReputation ? { ...ws.factionReputation } : {},
    decisions: Array.isArray(ws?.decisions) ? [...ws.decisions] : [],
    worldEvents: Array.isArray(ws?.worldEvents) ? [...ws.worldEvents] : [],
    campaignDiscoveries: Array.isArray(ws?.campaignDiscoveries) ? [...ws.campaignDiscoveries] : [],
    missionOutcomes: ws?.missionOutcomes ? { ...ws.missionOutcomes } : {},
  };
}

function ensureMissionStates(currentState: GameState): Record<string, MissionProgressState> {
  const cloned: Record<string, MissionProgressState> = {};
  if (currentState.missionStates) {
    for (const [id, m] of Object.entries(currentState.missionStates)) {
      cloned[id] = {
        ...m,
        objectives: { ...(m.objectives || {}) },
      };
    }
  }
  return cloned;
}

/**
 * Validates and sanitizes raw state changes from AI responses or legacy turn deltas.
 */
export function validateStateChanges(
  currentState: GameState,
  changes: StateChanges = {}
): ValidatedStateResult {
  const warnings: string[] = [];
  const feedback: StateChangeFeedback[] = [];

  let barriers = clamp(currentState.barriers, 0, 100);
  if (typeof changes.barriers === 'number' && Number.isFinite(changes.barriers)) {
    const delta = clamp(changes.barriers, -100, 100);
    const next = clamp(barriers + delta, 0, 100);
    if (next !== barriers) {
      feedback.push({ kind: 'barriers', label: `Barriers ${next - barriers > 0 ? '+' : ''}${next - barriers}%`, delta: next - barriers, tone: next - barriers > 0 ? 'positive' : 'negative' });
    }
    barriers = next;
  }

  let health = clamp(currentState.health, 0, 100);
  if (typeof changes.health === 'number' && Number.isFinite(changes.health)) {
    const delta = clamp(changes.health, -100, 100);
    const next = clamp(health + delta, 0, 100);
    if (next !== health) {
      feedback.push({ kind: 'health', label: `Health ${next - health > 0 ? '+' : ''}${next - health}%`, delta: next - health, tone: next - health > 0 ? 'positive' : 'negative' });
    }
    health = next;
  }

  let credits = clamp(currentState.credits, 0, MAX_CREDITS);
  if (typeof changes.credits === 'number' && Number.isFinite(changes.credits)) {
    // Reject absurd single-turn AI rewards (> 100000)
    const boundedDelta = clamp(changes.credits, -MAX_CREDITS, 100000);
    if (boundedDelta !== changes.credits) {
      warnings.push('Credit delta bounded to safe range.');
    }
    const next = clamp(credits + boundedDelta, 0, MAX_CREDITS);
    if (next !== credits) {
      feedback.push({ kind: 'credits', label: `${next - credits > 0 ? '+' : ''}₵${next - credits}`, delta: next - credits, tone: next - credits > 0 ? 'positive' : 'negative' });
    }
    credits = next;
  }

  const sidearmHeat = clamp(currentState.sidearmHeat ?? 10, 0, 100);

  const clues = Array.isArray(currentState.clues) ? [...currentState.clues] : [];
  if (Array.isArray(changes.addClues)) {
    for (const rawClue of changes.addClues) {
      if (typeof rawClue === 'string') {
        const clean = rawClue.trim().slice(0, 280);
        if (clean.length > 0 && !clues.includes(clean)) {
          if (clues.length < MAX_CLUES) {
            clues.push(clean);
            feedback.push({ kind: 'clue', label: `Clue: ${clean.slice(0, 48)}`, tone: 'positive' });
          } else {
            warnings.push(`Clue limit reached (${MAX_CLUES}). Clue omitted.`);
          }
        }
      }
    }
  }

  const unlockedLocations = Array.isArray(currentState.unlockedLocations)
    ? [...currentState.unlockedLocations]
    : [];
  const worldState = ensureWorldState(currentState);

  if (Array.isArray(changes.unlockLocations)) {
    for (const rawLoc of changes.unlockLocations) {
      if (typeof rawLoc === 'string') {
        const clean = rawLoc.trim().slice(0, 120);
        if (clean.length > 0 && !unlockedLocations.includes(clean)) {
          unlockedLocations.push(clean);
          if (!worldState.discoveredLocations.includes(clean)) {
            worldState.discoveredLocations.push(clean);
          }
          feedback.push({ kind: 'location', label: `Sector unlocked: ${clean}`, tone: 'positive' });
        }
      }
    }
  }

  const npcRelationships = { ...(currentState.npcRelationships || {}) };
  const npcMemories: Record<string, NpcMemory> = {};
  if (currentState.npcMemories) {
    for (const [id, mem] of Object.entries(currentState.npcMemories)) {
      npcMemories[id] = {
        ...mem,
        knownDecisions: [...(mem.knownDecisions || [])],
        flags: { ...(mem.flags || {}) },
        history: [...(mem.history || [])],
      };
    }
  }

  const structuredInventory = syncStructuredInventory(currentState.structuredInventory, currentState.inventory);
  const inventory = structuredInventory.map(i => i.name);

  return {
    barriers,
    health,
    credits,
    sidearmHeat,
    player: ensureCharacterStats(currentState.player),
    clues,
    unlockedLocations,
    flags: { ...(currentState.flags || {}) },
    npcRelationships,
    npcMemories,
    reputation: {
      paragon: Math.max(0, currentState.reputation?.paragon ?? 0),
      renegade: Math.max(0, currentState.reputation?.renegade ?? 0),
    },
    inventory,
    structuredInventory,
    inventoryCapacity: Math.max(5, Math.min(200, currentState.inventoryCapacity ?? MAX_INVENTORY_DEFAULT)),
    missionStates: ensureMissionStates(currentState),
    worldState,
    feedback,
    appliedEffectsCount: 0,
    rejectedEffects: [],
    warnings,
  };
}

/**
 * Validates and deterministically applies structured StoryEffects to the game state.
 * Unknown or malformed effects are explicitly rejected and returned in `rejectedEffects`.
 */
export function applyStoryEffects(
  currentState: GameState,
  effects: StoryEffect[] = [],
  context: ApplyEffectsContext = {}
): ValidatedStateResult {
  const result = validateStateChanges(currentState);
  result.structuredInventory = syncStructuredInventory(
    currentState.structuredInventory,
    currentState.inventory,
    context.itemsCatalog
  );
  result.inventory = result.structuredInventory.map(i => i.name);
  let count = 0;

  for (const effect of effects) {
    if (!effect || typeof effect !== 'object' || !effect.type) {
      result.rejectedEffects.push({ effect, reason: 'Malformed effect: missing type.' });
      continue;
    }

    switch (effect.type) {
      case 'add_clue': {
        if (typeof effect.value !== 'string' || !effect.value.trim()) {
          result.rejectedEffects.push({ effect, reason: 'add_clue requires non-empty string value.' });
          break;
        }
        const clue = effect.value.trim().slice(0, 280);
        if (!result.clues.includes(clue)) {
          if (result.clues.length < MAX_CLUES) {
            result.clues.push(clue);
            result.feedback.push({ kind: 'clue', label: `Clue logged`, tone: 'positive' });
            count++;
          } else {
            result.warnings.push(`Clue limit (${MAX_CLUES}) reached.`);
          }
        }
        break;
      }

      case 'remove_clue': {
        if (typeof effect.value !== 'string') {
          result.rejectedEffects.push({ effect, reason: 'remove_clue requires string value.' });
          break;
        }
        const idx = result.clues.indexOf(effect.value);
        if (idx !== -1) {
          result.clues.splice(idx, 1);
          count++;
        }
        break;
      }

      case 'modify_credits': {
        if (typeof effect.value !== 'number' || !Number.isFinite(effect.value)) {
          result.rejectedEffects.push({ effect, reason: 'modify_credits requires finite number.' });
          break;
        }
        const delta = clamp(Math.round(effect.value), -MAX_CREDITS, 250000);
        const prev = result.credits;
        result.credits = clamp(result.credits + delta, 0, MAX_CREDITS);
        const applied = result.credits - prev;
        if (applied !== 0) {
          result.feedback.push({ kind: 'credits', label: `${applied > 0 ? '+' : ''}₵${applied}`, delta: applied, tone: applied > 0 ? 'positive' : 'negative' });
        }
        count++;
        break;
      }

      case 'modify_barriers': {
        if (typeof effect.value !== 'number' || !Number.isFinite(effect.value)) {
          result.rejectedEffects.push({ effect, reason: 'modify_barriers requires finite number.' });
          break;
        }
        const prev = result.barriers;
        result.barriers = clamp(result.barriers + clamp(effect.value, -100, 100), 0, 100);
        const applied = result.barriers - prev;
        if (applied !== 0) {
          result.feedback.push({ kind: 'barriers', label: `Barriers ${applied > 0 ? '+' : ''}${applied}%`, delta: applied, tone: applied > 0 ? 'positive' : 'negative' });
        }
        count++;
        break;
      }

      case 'modify_health': {
        if (typeof effect.value !== 'number' || !Number.isFinite(effect.value)) {
          result.rejectedEffects.push({ effect, reason: 'modify_health requires finite number.' });
          break;
        }
        const prev = result.health;
        result.health = clamp(result.health + clamp(effect.value, -100, 100), 0, 100);
        const applied = result.health - prev;
        if (applied !== 0) {
          result.feedback.push({ kind: 'health', label: `Health ${applied > 0 ? '+' : ''}${applied}%`, delta: applied, tone: applied > 0 ? 'positive' : 'negative' });
        }
        count++;
        break;
      }

      case 'modify_heat': {
        if (typeof effect.value !== 'number' || !Number.isFinite(effect.value)) {
          result.rejectedEffects.push({ effect, reason: 'modify_heat requires finite number.' });
          break;
        }
        result.sidearmHeat = clamp(result.sidearmHeat + clamp(effect.value, -100, 100), 0, 100);
        count++;
        break;
      }

      case 'set_flag': {
        if (!effect.key || typeof effect.key !== 'string') {
          result.rejectedEffects.push({ effect, reason: 'set_flag requires string key.' });
          break;
        }
        const val = effect.value !== undefined ? effect.value : true;
        result.flags[effect.key] = val;
        count++;
        break;
      }

      case 'clear_flag': {
        if (!effect.key || typeof effect.key !== 'string') {
          result.rejectedEffects.push({ effect, reason: 'clear_flag requires string key.' });
          break;
        }
        if (effect.key in result.flags) {
          delete result.flags[effect.key];
          count++;
        }
        break;
      }

      case 'unlock_location': {
        if (typeof effect.value !== 'string' || !effect.value.trim()) {
          result.rejectedEffects.push({ effect, reason: 'unlock_location requires string value.' });
          break;
        }
        const loc = effect.value.trim().slice(0, 120);
        if (!result.unlockedLocations.includes(loc)) {
          result.unlockedLocations.push(loc);
          result.feedback.push({ kind: 'location', label: `Unlocked: ${loc}`, tone: 'positive' });
        }
        if (!result.worldState.discoveredLocations.includes(loc)) {
          result.worldState.discoveredLocations.push(loc);
        }
        count++;
        break;
      }

      case 'explore_area': {
        if (typeof effect.value !== 'string' || !effect.value.trim()) {
          result.rejectedEffects.push({ effect, reason: 'explore_area requires string value.' });
          break;
        }
        const area = effect.value.trim().slice(0, 120);
        if (!result.worldState.exploredAreas.includes(area)) {
          result.worldState.exploredAreas.push(area);
        }
        count++;
        break;
      }

      case 'modify_npc_relationship': {
        if (!effect.key || typeof effect.value !== 'number' || !Number.isFinite(effect.value)) {
          result.rejectedEffects.push({ effect, reason: 'modify_npc_relationship requires key and numeric value.' });
          break;
        }
        const delta = clamp(Math.round(effect.value), -100, 100);
        const mem = ensureNpcMemory(result.npcMemories, result.npcRelationships, effect.key);
        mem.relationship = clamp(mem.relationship + delta, -100, 100);
        result.npcRelationships[effect.key] = mem.relationship;
        result.feedback.push({ kind: 'relationship', label: `${effect.key} ${delta > 0 ? '+' : ''}${delta}`, delta, tone: delta > 0 ? 'positive' : 'negative' });
        count++;
        break;
      }

      case 'modify_npc_trust': {
        if (!effect.key || typeof effect.value !== 'number' || !Number.isFinite(effect.value)) {
          result.rejectedEffects.push({ effect, reason: 'modify_npc_trust requires key and numeric value.' });
          break;
        }
        const mem = ensureNpcMemory(result.npcMemories, result.npcRelationships, effect.key);
        mem.trust = clamp(mem.trust + clamp(Math.round(effect.value), -100, 100), -100, 100);
        count++;
        break;
      }

      case 'modify_npc_hostility': {
        if (!effect.key || typeof effect.value !== 'number' || !Number.isFinite(effect.value)) {
          result.rejectedEffects.push({ effect, reason: 'modify_npc_hostility requires key and numeric value.' });
          break;
        }
        const mem = ensureNpcMemory(result.npcMemories, result.npcRelationships, effect.key);
        mem.hostility = clamp(mem.hostility + clamp(Math.round(effect.value), -100, 100), 0, 100);
        count++;
        break;
      }

      case 'set_npc_flag': {
        if (!effect.key || !effect.key.includes(':')) {
          result.rejectedEffects.push({ effect, reason: 'set_npc_flag key must be "npcId:flagKey".' });
          break;
        }
        const [npcId, flagKey] = effect.key.split(':');
        const mem = ensureNpcMemory(result.npcMemories, result.npcRelationships, npcId);
        mem.flags[flagKey] = effect.value !== undefined ? effect.value : true;
        count++;
        break;
      }

      case 'record_npc_memory': {
        if (!effect.key || typeof effect.value !== 'string' || !effect.value.trim()) {
          result.rejectedEffects.push({ effect, reason: 'record_npc_memory requires NPC key and summary string.' });
          break;
        }
        const mem = ensureNpcMemory(result.npcMemories, result.npcRelationships, effect.key);
        const summary = effect.value.trim().slice(0, 180);
        mem.history.push({ sceneId: context.sceneId || 'unknown', summary });
        if (mem.history.length > MAX_NPC_HISTORY) {
          mem.history = mem.history.slice(-MAX_NPC_HISTORY);
        }
        if (typeof effect.meta?.decisionId === 'string' && !mem.knownDecisions.includes(effect.meta.decisionId)) {
          mem.knownDecisions.push(effect.meta.decisionId);
          if (mem.knownDecisions.length > MAX_NPC_DECISIONS) {
            mem.knownDecisions = mem.knownDecisions.slice(-MAX_NPC_DECISIONS);
          }
        }
        count++;
        break;
      }

      case 'modify_reputation': {
        if ((effect.key !== 'paragon' && effect.key !== 'renegade') || typeof effect.value !== 'number' || !Number.isFinite(effect.value)) {
          result.rejectedEffects.push({ effect, reason: 'modify_reputation requires key "paragon"|"renegade" and numeric value.' });
          break;
        }
        const delta = clamp(Math.round(effect.value), -100, 100);
        if (effect.key === 'paragon') {
          result.reputation.paragon = clamp(result.reputation.paragon + delta, 0, 500);
        } else {
          result.reputation.renegade = clamp(result.reputation.renegade + delta, 0, 500);
        }
        result.feedback.push({ kind: 'reputation', label: `${effect.key === 'paragon' ? 'Paragon' : 'Renegade'} ${delta > 0 ? '+' : ''}${delta}`, delta, tone: delta > 0 ? 'positive' : 'negative' });
        count++;
        break;
      }

      case 'modify_faction_reputation': {
        if (!effect.key || typeof effect.value !== 'number' || !Number.isFinite(effect.value)) {
          result.rejectedEffects.push({ effect, reason: 'modify_faction_reputation requires faction key and numeric value.' });
          break;
        }
        const prev = result.worldState.factionReputation[effect.key] ?? 0;
        const delta = clamp(Math.round(effect.value), -100, 100);
        result.worldState.factionReputation[effect.key] = clamp(prev + delta, -100, 100);
        result.feedback.push({ kind: 'reputation', label: `${effect.key} rep ${delta > 0 ? '+' : ''}${delta}`, delta, tone: delta > 0 ? 'positive' : 'negative' });
        count++;
        break;
      }

      case 'modify_attribute': {
        const stats = ensureCharacterStats(result.player);
        const attrKey = effect.key as keyof typeof stats.attributes;
        if (!(attrKey in stats.attributes) || typeof effect.value !== 'number' || !Number.isFinite(effect.value)) {
          result.rejectedEffects.push({ effect, reason: `Invalid modify_attribute: ${String(effect.key)}` });
          break;
        }
        const delta = clamp(Math.round(effect.value), -10, 10);
        const nextVal = clampAttribute(stats.attributes[attrKey] + delta);
        result.player = { ...stats, attributes: { ...stats.attributes, [attrKey]: nextVal } };
        result.feedback.push({ kind: 'attribute', label: `${attrKey.toUpperCase()} ${delta > 0 ? '+' : ''}${delta}`, delta, tone: delta > 0 ? 'positive' : 'negative' });
        count++;
        break;
      }

      case 'modify_skill': {
        const stats = ensureCharacterStats(result.player);
        const skillKey = effect.key as keyof typeof stats.skills;
        if (!(skillKey in stats.skills) || typeof effect.value !== 'number' || !Number.isFinite(effect.value)) {
          result.rejectedEffects.push({ effect, reason: `Invalid modify_skill: ${String(effect.key)}` });
          break;
        }
        const delta = clamp(Math.round(effect.value), -50, 50);
        const nextVal = clampSkill(stats.skills[skillKey] + delta);
        result.player = { ...stats, skills: { ...stats.skills, [skillKey]: nextVal } };
        result.feedback.push({ kind: 'skill', label: `${skillKey.toUpperCase()} ${delta > 0 ? '+' : ''}${delta}`, delta, tone: delta > 0 ? 'positive' : 'negative' });
        count++;
        break;
      }

      case 'grant_xp': {
        if (typeof effect.value !== 'number' || !Number.isFinite(effect.value) || effect.value <= 0) {
          result.rejectedEffects.push({ effect, reason: 'grant_xp requires positive numeric value.' });
          break;
        }
        const xpGain = Math.min(2000, Math.round(effect.value));
        const leveled = applyXpGain(result.player, xpGain);
        result.player = leveled.player;
        result.feedback.push({
          kind: 'skill',
          label: leveled.leveledUp ? `+${xpGain} XP · LEVEL ${leveled.player.level}!` : `+${xpGain} XP`,
          delta: xpGain,
          tone: 'positive',
        });
        count++;
        break;
      }

      case 'add_inventory': {
        const raw = typeof effect.value === 'string' ? effect.value.trim() : '';
        if (!raw) {
          result.rejectedEffects.push({ effect, reason: 'add_inventory requires non-empty item id/name.' });
          break;
        }
        const catDef = context.itemsCatalog?.[raw] || Object.values(context.itemsCatalog || {}).find(d => d.name.toLowerCase() === raw.toLowerCase());
        const itemId = catDef?.id || (effect.key || raw.toLowerCase().replace(/[^a-z0-9]+/g, '_'));
        const itemName = catDef?.name || raw.slice(0, 80);

        const existing = result.structuredInventory.find(i => i.id === itemId || i.name.toLowerCase() === itemName.toLowerCase());
        if (existing) {
          existing.quantity = Math.min(99, existing.quantity + 1);
          result.feedback.push({ kind: 'item', label: `Acquired: ${itemName}`, tone: 'positive' });
          count++;
        } else if (result.structuredInventory.length < result.inventoryCapacity) {
          result.structuredInventory.push({
            id: itemId,
            name: itemName,
            category: catDef?.category || inferItemCategory(itemName),
            description: catDef?.description,
            quantity: 1,
            equipped: false,
            slot: catDef?.slot,
            effect: catDef?.effect,
            value: catDef?.value,
          });
          result.inventory = result.structuredInventory.map(i => i.name);
          result.feedback.push({ kind: 'item', label: `Acquired: ${itemName}`, tone: 'positive' });
          count++;
        } else {
          const reason = `Inventory full (${result.inventoryCapacity}). Cannot add ${itemName}.`;
          result.warnings.push(reason);
          result.rejectedEffects.push({ effect, reason });
          result.feedback.push({ kind: 'warning', label: `Inventory full: ${itemName}`, tone: 'negative' });
        }
        break;
      }

      case 'remove_inventory': {
        const raw = typeof effect.value === 'string' ? effect.value.trim().toLowerCase() : '';
        if (!raw) {
          result.rejectedEffects.push({ effect, reason: 'remove_inventory requires item id/name.' });
          break;
        }
        const idx = result.structuredInventory.findIndex(i => i.id.toLowerCase() === raw || i.name.toLowerCase() === raw);
        if (idx !== -1) {
          const item = result.structuredInventory[idx];
          if (item.quantity > 1) {
            item.quantity -= 1;
          } else {
            result.structuredInventory.splice(idx, 1);
          }
          result.inventory = result.structuredInventory.map(i => i.name);
          result.feedback.push({ kind: 'item', label: `Removed: ${item.name}`, tone: 'neutral' });
          count++;
        }
        break;
      }

      case 'equip_item': {
        const target = typeof effect.value === 'string' ? effect.value.trim().toLowerCase() : '';
        const item = result.structuredInventory.find(i => i.id.toLowerCase() === target || i.name.toLowerCase() === target);
        if (!item) {
          result.rejectedEffects.push({ effect, reason: `equip_item: item "${target}" not in inventory.` });
          break;
        }
        const slot = item.slot || (item.category === 'weapon' ? 'weapon' : item.category === 'armor' ? 'armor' : 'omnitool');
        for (const other of result.structuredInventory) {
          if (other.slot === slot) other.equipped = false;
        }
        item.slot = slot;
        item.equipped = true;
        if (slot === 'weapon') {
          result.player = { ...result.player, sidearmName: item.name };
        }
        result.feedback.push({ kind: 'item', label: `Equipped: ${item.name}`, tone: 'neutral' });
        count++;
        break;
      }

      case 'use_consumable': {
        const target = typeof effect.value === 'string' ? effect.value.trim().toLowerCase() : '';
        const idx = result.structuredInventory.findIndex(
          i => (i.id.toLowerCase() === target || i.name.toLowerCase() === target) && i.category === 'consumable' && i.quantity > 0
        );
        if (idx === -1) {
          result.rejectedEffects.push({ effect, reason: `use_consumable: consumable "${target}" unavailable.` });
          break;
        }
        const item = result.structuredInventory[idx];
        if (item.effect?.health) {
          result.health = clamp(result.health + item.effect.health, 0, 100);
          result.feedback.push({ kind: 'health', label: `Health +${item.effect.health}%`, delta: item.effect.health, tone: 'positive' });
        }
        if (item.effect?.barriers) {
          result.barriers = clamp(result.barriers + item.effect.barriers, 0, 100);
          result.feedback.push({ kind: 'barriers', label: `Barriers +${item.effect.barriers}%`, delta: item.effect.barriers, tone: 'positive' });
        }
        if (item.effect?.sidearmHeat) {
          result.sidearmHeat = clamp(result.sidearmHeat + item.effect.sidearmHeat, 0, 100);
        }
        if (item.quantity > 1) item.quantity -= 1;
        else result.structuredInventory.splice(idx, 1);
        result.inventory = result.structuredInventory.map(i => i.name);
        count++;
        break;
      }

      case 'accept_mission': {
        const missionId = (effect.key || effect.value || '').toString().trim();
        if (!missionId) {
          result.rejectedEffects.push({ effect, reason: 'accept_mission requires mission ID.' });
          break;
        }
        const missionDef = context.missionsCatalog?.find(m => m.id === missionId);
        // Enforce prerequisites if catalog provided
        if (missionDef?.prerequisites?.length) {
          const unmet = missionDef.prerequisites.filter(pre => result.missionStates[pre]?.status !== 'completed');
          if (unmet.length > 0) {
            result.rejectedEffects.push({ effect, reason: `Mission "${missionId}" prerequisites not met: ${unmet.join(', ')}` });
            break;
          }
        }
        if (!result.missionStates[missionId]) {
          const objectives: Record<string, 'pending' | 'completed' | 'failed'> = {};
          for (const obj of missionDef?.objectives || []) {
            objectives[obj.id] = obj.completed ? 'completed' : 'pending';
          }
          result.missionStates[missionId] = {
            missionId,
            status: 'active',
            objectives,
            startedAt: Date.now(),
          };
          result.feedback.push({ kind: 'mission', label: `Mission started: ${missionDef?.title || missionId}`, tone: 'positive' });
        }
        count++;
        break;
      }

      case 'complete_objective':
      case 'fail_objective': {
        const rawKey = (effect.key || effect.value || '').toString().trim();
        const [missionId, objectiveId] = rawKey.includes(':') ? rawKey.split(':') : ['', rawKey];
        let targetMissionId = missionId;
        if (!targetMissionId && context.missionsCatalog) {
          const found = context.missionsCatalog.find(m => m.objectives.some(o => o.id === objectiveId));
          if (found) targetMissionId = found.id;
        }
        if (!targetMissionId || !objectiveId) {
          result.rejectedEffects.push({ effect, reason: `${effect.type} requires "missionId:objectiveId".` });
          break;
        }
        if (!result.missionStates[targetMissionId]) {
          const missionDef = context.missionsCatalog?.find(m => m.id === targetMissionId);
          const objectives: Record<string, 'pending' | 'completed' | 'failed'> = {};
          for (const obj of missionDef?.objectives || []) objectives[obj.id] = 'pending';
          result.missionStates[targetMissionId] = { missionId: targetMissionId, status: 'active', objectives, startedAt: Date.now() };
        }
        const status = effect.type === 'complete_objective' ? 'completed' : 'failed';
        result.missionStates[targetMissionId].objectives[objectiveId] = status;
        result.feedback.push({
          kind: 'objective',
          label: `Objective ${status}: ${objectiveId}`,
          tone: status === 'completed' ? 'positive' : 'negative',
        });
        count++;
        break;
      }

      case 'complete_mission':
      case 'fail_mission': {
        const missionId = (effect.key || effect.value || '').toString().trim();
        if (!missionId) {
          result.rejectedEffects.push({ effect, reason: `${effect.type} requires mission ID.` });
          break;
        }
        const missionDef = context.missionsCatalog?.find(m => m.id === missionId);
        const existing = result.missionStates[missionId] || { missionId, status: 'active', objectives: {} };
        const finalStatus = effect.type === 'complete_mission' ? 'completed' : 'failed';
        if (existing.status !== finalStatus) {
          existing.status = finalStatus;
          existing.resolvedAt = Date.now();
          result.missionStates[missionId] = existing;
          result.worldState.missionOutcomes[missionId] = finalStatus;
          result.feedback.push({
            kind: 'mission',
            label: `Mission ${finalStatus}: ${missionDef?.title || missionId}`,
            tone: finalStatus === 'completed' ? 'positive' : 'negative',
          });
        }
        count++;
        break;
      }

      case 'record_decision': {
        const decisionId = (effect.key || effect.value || '').toString().trim().slice(0, 100);
        if (!decisionId) {
          result.rejectedEffects.push({ effect, reason: 'record_decision requires decision ID.' });
          break;
        }
        if (!result.worldState.decisions.includes(decisionId)) {
          result.worldState.decisions.push(decisionId);
          result.feedback.push({ kind: 'decision', label: `Decision recorded`, tone: 'neutral' });
        }
        count++;
        break;
      }

      case 'log_world_event': {
        const summary = typeof effect.value === 'string' ? effect.value.trim().slice(0, 220) : '';
        if (!summary) {
          result.rejectedEffects.push({ effect, reason: 'log_world_event requires summary string.' });
          break;
        }
        const id = effect.key || `evt_${result.worldState.worldEvents.length + 1}`;
        if (!result.worldState.worldEvents.some(e => e.id === id)) {
          result.worldState.worldEvents.push({ id, summary, sceneId: context.sceneId });
          if (result.worldState.worldEvents.length > MAX_WORLD_EVENTS) {
            result.worldState.worldEvents = result.worldState.worldEvents.slice(-MAX_WORLD_EVENTS);
          }
        }
        count++;
        break;
      }

      case 'add_discovery': {
        const discovery = typeof effect.value === 'string' ? effect.value.trim().slice(0, 180) : '';
        if (!discovery) {
          result.rejectedEffects.push({ effect, reason: 'add_discovery requires string value.' });
          break;
        }
        if (!result.worldState.campaignDiscoveries.includes(discovery)) {
          result.worldState.campaignDiscoveries.push(discovery);
        }
        count++;
        break;
      }

      case 'trigger_ending': {
        if (typeof effect.value === 'string' && effect.value.trim()) {
          result.triggeredEndingId = effect.value.trim();
          count++;
        } else {
          result.rejectedEffects.push({ effect, reason: 'trigger_ending requires ending ID.' });
        }
        break;
      }

      default:
        result.rejectedEffects.push({
          effect,
          reason: `Unsupported effect type: "${String((effect as any).type)}"`,
        });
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

  const playerRaw = raw.player && typeof raw.player === 'object' ? raw.player : defaultState.player;
  const player = ensureCharacterStats({
    name: typeof playerRaw.name === 'string' ? playerRaw.name : defaultState.player.name,
    species: playerRaw.species || defaultState.player.species,
    role: typeof playerRaw.role === 'string' ? playerRaw.role : defaultState.player.role,
    background: typeof playerRaw.background === 'string' ? playerRaw.background : defaultState.player.background,
    sidearmName: typeof playerRaw.sidearmName === 'string' ? playerRaw.sidearmName : defaultState.player.sidearmName,
    playerClass: typeof playerRaw.playerClass === 'string' ? playerRaw.playerClass : defaultState.player.playerClass,
    attributes: playerRaw.attributes && typeof playerRaw.attributes === 'object' ? playerRaw.attributes : undefined,
    skills: playerRaw.skills && typeof playerRaw.skills === 'object' ? playerRaw.skills : undefined,
    level: typeof playerRaw.level === 'number' ? playerRaw.level : 1,
    xp: typeof playerRaw.xp === 'number' ? playerRaw.xp : 0,
  });

  const unlockedLocations = Array.isArray(raw.unlockedLocations)
    ? raw.unlockedLocations.filter((l: any) => typeof l === 'string')
    : [...defaultState.unlockedLocations];

  const structuredInventory = syncStructuredInventory(raw.structuredInventory, raw.inventory);
  const legacyInventory = Array.isArray(raw.inventory)
    ? raw.inventory.filter((i: any) => typeof i === 'string')
    : structuredInventory.map(i => i.name);

  const npcMemories: Record<string, NpcMemory> = {};
  if (raw.npcMemories && typeof raw.npcMemories === 'object') {
    for (const [id, mem] of Object.entries<any>(raw.npcMemories)) {
      if (!mem || typeof mem !== 'object') continue;
      npcMemories[id] = {
        npcId: id,
        relationship: typeof mem.relationship === 'number' && Number.isFinite(mem.relationship) ? clamp(mem.relationship, -100, 100) : 0,
        trust: typeof mem.trust === 'number' && Number.isFinite(mem.trust) ? clamp(mem.trust, -100, 100) : 0,
        hostility: typeof mem.hostility === 'number' && Number.isFinite(mem.hostility) ? clamp(mem.hostility, 0, 100) : 0,
        knownDecisions: Array.isArray(mem.knownDecisions) ? mem.knownDecisions.slice(-MAX_NPC_DECISIONS) : [],
        flags: mem.flags && typeof mem.flags === 'object' ? { ...mem.flags } : {},
        history: Array.isArray(mem.history) ? mem.history.slice(-MAX_NPC_HISTORY) : [],
      };
    }
  }

  const missionStates: Record<string, MissionProgressState> = {};
  if (raw.missionStates && typeof raw.missionStates === 'object') {
    for (const [id, ms] of Object.entries<any>(raw.missionStates)) {
      if (!ms || typeof ms !== 'object') continue;
      missionStates[id] = {
        missionId: id,
        status: ['available', 'active', 'completed', 'failed'].includes(ms.status) ? ms.status : 'active',
        objectives: ms.objectives && typeof ms.objectives === 'object' ? { ...ms.objectives } : {},
        startedAt: typeof ms.startedAt === 'number' ? ms.startedAt : undefined,
        resolvedAt: typeof ms.resolvedAt === 'number' ? ms.resolvedAt : undefined,
      };
    }
  }

  const wsRaw = raw.worldState && typeof raw.worldState === 'object' ? raw.worldState : undefined;
  const worldState: WorldState = {
    discoveredLocations: Array.isArray(wsRaw?.discoveredLocations) ? wsRaw.discoveredLocations.filter((x: any) => typeof x === 'string') : [...unlockedLocations],
    exploredAreas: Array.isArray(wsRaw?.exploredAreas) ? wsRaw.exploredAreas.filter((x: any) => typeof x === 'string') : [],
    factionReputation: wsRaw?.factionReputation && typeof wsRaw.factionReputation === 'object' ? { ...wsRaw.factionReputation } : {},
    decisions: Array.isArray(wsRaw?.decisions) ? wsRaw.decisions.filter((x: any) => typeof x === 'string') : [],
    worldEvents: Array.isArray(wsRaw?.worldEvents) ? wsRaw.worldEvents.slice(-MAX_WORLD_EVENTS) : [],
    campaignDiscoveries: Array.isArray(wsRaw?.campaignDiscoveries) ? wsRaw.campaignDiscoveries.filter((x: any) => typeof x === 'string') : [],
    missionOutcomes: wsRaw?.missionOutcomes && typeof wsRaw.missionOutcomes === 'object' ? { ...wsRaw.missionOutcomes } : {},
  };

  return {
    missionId: typeof raw.missionId === 'string' ? raw.missionId : defaultState.missionId,
    missionTitle: typeof raw.missionTitle === 'string' ? raw.missionTitle : defaultState.missionTitle,
    missionEra: typeof raw.missionEra === 'string' ? raw.missionEra : defaultState.missionEra,
    currentLocation: typeof raw.currentLocation === 'string' ? raw.currentLocation : defaultState.currentLocation,
    backgroundId: typeof raw.backgroundId === 'string' ? raw.backgroundId : defaultState.backgroundId,
    customBackgroundUrl: typeof raw.customBackgroundUrl === 'string' ? raw.customBackgroundUrl : undefined,
    player,
    barriers: typeof raw.barriers === 'number' && Number.isFinite(raw.barriers) ? clamp(raw.barriers, 0, 100) : 100,
    health: typeof raw.health === 'number' && Number.isFinite(raw.health) ? clamp(raw.health, 0, 100) : 100,
    sidearmHeat: typeof raw.sidearmHeat === 'number' && Number.isFinite(raw.sidearmHeat) ? clamp(raw.sidearmHeat, 0, 100) : 15,
    credits: typeof raw.credits === 'number' && Number.isFinite(raw.credits) ? clamp(raw.credits, 0, MAX_CREDITS) : 1000,
    clues: Array.isArray(raw.clues) ? raw.clues.filter((c: any) => typeof c === 'string').slice(0, MAX_CLUES) : [...defaultState.clues],
    unlockedLocations,
    turnHistory: Array.isArray(raw.turnHistory) ? raw.turnHistory.slice(-100) : [],
    currentTurn: raw.currentTurn && typeof raw.currentTurn === 'object' ? raw.currentTurn : { ...defaultState.currentTurn },
    activeLoreIds: Array.isArray(raw.activeLoreIds) ? raw.activeLoreIds : [],
    flags: raw.flags && typeof raw.flags === 'object' ? { ...raw.flags } : {},
    npcRelationships: raw.npcRelationships && typeof raw.npcRelationships === 'object' ? { ...raw.npcRelationships } : {},
    reputation: raw.reputation && typeof raw.reputation === 'object' ? {
      paragon: typeof raw.reputation.paragon === 'number' && Number.isFinite(raw.reputation.paragon) ? Math.max(0, raw.reputation.paragon) : 0,
      renegade: typeof raw.reputation.renegade === 'number' && Number.isFinite(raw.reputation.renegade) ? Math.max(0, raw.reputation.renegade) : 0,
    } : { paragon: 0, renegade: 0 },
    inventory: legacyInventory,
    structuredInventory,
    inventoryCapacity: typeof raw.inventoryCapacity === 'number' ? clamp(raw.inventoryCapacity, 5, 200) : MAX_INVENTORY_DEFAULT,
    npcMemories,
    missionStates,
    worldState,
    activeSceneId: typeof raw.activeSceneId === 'string' ? raw.activeSceneId : undefined,
    campaignId: typeof raw.campaignId === 'string' ? raw.campaignId : undefined,
    campaignVersion: typeof raw.campaignVersion === 'string' ? raw.campaignVersion : undefined,
    saveSchemaVersion: 3,
    reachedEndingId: typeof raw.reachedEndingId === 'string' ? raw.reachedEndingId : undefined,
  };
}

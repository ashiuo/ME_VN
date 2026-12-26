import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateStateChanges,
  applyStoryEffects,
  validateAndRepairGameState,
  MAX_NPC_HISTORY,
} from '../src/engine/stateValidator';
import { GameState } from '../src/types/game';

const dummyGameState: GameState = {
  missionId: 'test_mission',
  missionTitle: 'Test Mission',
  missionEra: '2185 CE',
  currentLocation: 'Omega Dockside',
  backgroundId: 'omega_dockside',
  player: {
    name: 'Vaelus',
    species: 'Turian',
    role: 'Investigator',
    background: 'C-Sec',
    sidearmName: 'M-6 Carnifex',
    playerClass: 'Detective',
    attributes: { combat: 8, tech: 8, biotics: 4, leadership: 8, perception: 10 },
    skills: { combat: 40, tech: 40, biotics: 20, charm: 40, intimidate: 40, investigation: 50 },
    level: 1,
    xp: 0,
  },
  barriers: 80,
  health: 90,
  sidearmHeat: 20,
  credits: 500,
  clues: ['Initial clue A'],
  unlockedLocations: ['Omega Dockside'],
  turnHistory: [],
  currentTurn: {
    location: 'Omega Dockside',
    backgroundId: 'omega_dockside',
    speaker: 'Narrator',
    sprites: [],
    narration: 'Test turn',
    dialogue: '',
    choices: [],
  },
  activeLoreIds: [],
  flags: { test_flag: true },
  npcRelationships: { doran: 10 },
  reputation: { paragon: 5, renegade: 2 },
  inventory: ['M-6 Carnifex'],
  structuredInventory: [
    {
      id: 'medi_gel',
      name: 'Medi-Gel',
      category: 'consumable',
      quantity: 2,
      effect: { health: 35 },
    },
  ],
  inventoryCapacity: 10,
};

test('validateStateChanges - clamps barriers and health within [0, 100]', () => {
  const resultAbove = validateStateChanges(dummyGameState, { barriers: 50, health: 30 });
  assert.equal(resultAbove.barriers, 100);
  assert.equal(resultAbove.health, 100);

  const resultBelow = validateStateChanges(dummyGameState, { barriers: -200, health: -150 });
  assert.equal(resultBelow.barriers, 0);
  assert.equal(resultBelow.health, 0);
});

test('validateStateChanges - prevents negative credits balance', () => {
  const result = validateStateChanges(dummyGameState, { credits: -1000 });
  assert.equal(result.credits, 0);
});

test('validateStateChanges - deduplicates clues and enforces string sanitization', () => {
  const result = validateStateChanges(dummyGameState, {
    addClues: ['Initial clue A', '  New clue B  ', ''],
  });
  assert.equal(result.clues.length, 2);
  assert.ok(result.clues.includes('New clue B'));
});

test('applyStoryEffects - correctly applies various structured effects and tracks feedback', () => {
  const effects = [
    { type: 'modify_credits' as const, value: 250 },
    { type: 'modify_barriers' as const, value: -20 },
    { type: 'add_clue' as const, value: 'Datapad decoded' },
    { type: 'set_flag' as const, key: 'hacked_terminal', value: true },
    { type: 'modify_npc_relationship' as const, key: 'doran', value: 15 },
    { type: 'modify_reputation' as const, key: 'paragon', value: 10 },
    { type: 'add_inventory' as const, value: 'Optical Core' },
    { type: 'modify_faction_reputation' as const, key: 'csec', value: 20 },
    { type: 'grant_xp' as const, value: 160 },
  ];

  const result = applyStoryEffects(dummyGameState, effects);
  assert.equal(result.credits, 750);
  assert.equal(result.barriers, 60);
  assert.ok(result.clues.includes('Datapad decoded'));
  assert.equal(result.flags.hacked_terminal, true);
  assert.equal(result.npcRelationships.doran, 25);
  assert.equal(result.reputation.paragon, 15);
  assert.ok(result.inventory.includes('Optical Core'));
  assert.equal(result.worldState.factionReputation.csec, 20);
  assert.equal(result.player.level, 2);
  assert.equal(result.appliedEffectsCount, 9);
  assert.equal(result.rejectedEffects.length, 0);
  assert.ok(result.feedback.length >= 6);
});

test('applyStoryEffects - explicitly rejects unknown or malformed effects instead of faking success', () => {
  const result = applyStoryEffects(dummyGameState, [
    { type: 'unknown_hack_effect' as any, value: 999 },
    { type: 'modify_credits' as const, value: 'not-a-number' as any },
    { type: 'modify_credits' as const, value: 100 },
  ]);

  assert.equal(result.credits, 600);
  assert.equal(result.appliedEffectsCount, 1);
  assert.equal(result.rejectedEffects.length, 2);
});

test('applyStoryEffects - bounds NPC memory history and clamps faction reputation', () => {
  const historyEffects = Array.from({ length: MAX_NPC_HISTORY + 6 }, (_, i) => ({
    type: 'record_npc_memory' as const,
    key: 'doran',
    value: `Memory entry ${i + 1}`,
  }));
  const result = applyStoryEffects(dummyGameState, [
    ...historyEffects,
    { type: 'modify_faction_reputation' as const, key: 'omega_gangs', value: -500 },
  ]);

  assert.equal(result.npcMemories.doran.history.length, MAX_NPC_HISTORY);
  assert.equal(result.worldState.factionReputation.omega_gangs, -100);
});

test('applyStoryEffects - enforces inventory capacity when adding new items', () => {
  const items = Array.from({ length: 5 }, (_, i) => ({
    id: `slot_${i}`,
    name: `Gear ${i}`,
    category: 'equipment' as const,
    quantity: 1,
  }));
  const fullState: GameState = {
    ...dummyGameState,
    inventoryCapacity: 5,
    inventory: items.map(i => i.name),
    structuredInventory: items,
  };

  const result = applyStoryEffects(fullState, [
    { type: 'add_inventory' as const, value: 'Extra Rifle' },
  ]);
  assert.equal(result.structuredInventory.length, 5);
  assert.equal(result.rejectedEffects.length, 1);
  assert.ok(result.warnings.some(w => w.toLowerCase().includes('full')));
});

test('validateAndRepairGameState - repairs corrupt or partial game states and upgrades schema version to 3', () => {
  const corruptRaw = {
    barriers: 'invalid_barrier',
    credits: -50,
    clues: null,
  };

  const repaired = validateAndRepairGameState(corruptRaw, dummyGameState);
  assert.equal(typeof repaired.barriers, 'number');
  assert.ok(repaired.barriers >= 0 && repaired.barriers <= 100);
  assert.equal(repaired.credits, 0);
  assert.ok(Array.isArray(repaired.clues));
  assert.equal(repaired.saveSchemaVersion, 3);
});

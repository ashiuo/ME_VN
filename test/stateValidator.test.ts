import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateStateChanges,
  applyStoryEffects,
  validateAndRepairGameState,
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

test('applyStoryEffects - correctly applies various structured effects', () => {
  const effects = [
    { type: 'modify_credits' as const, value: 250 },
    { type: 'modify_barriers' as const, value: -20 },
    { type: 'add_clue' as const, value: 'Datapad decoded' },
    { type: 'set_flag' as const, key: 'hacked_terminal', value: true },
    { type: 'modify_npc_relationship' as const, key: 'doran', value: 15 },
    { type: 'modify_reputation' as const, key: 'paragon', value: 10 },
    { type: 'add_inventory' as const, value: 'Optical Core' },
  ];

  const result = applyStoryEffects(dummyGameState, effects);
  assert.equal(result.credits, 750);
  assert.equal(result.barriers, 60);
  assert.ok(result.clues.includes('Datapad decoded'));
  assert.equal(result.flags.hacked_terminal, true);
  assert.equal(result.npcRelationships.doran, 25);
  assert.equal(result.reputation.paragon, 15);
  assert.ok(result.inventory.includes('Optical Core'));
  assert.equal(result.appliedEffectsCount, 7);
});

test('validateAndRepairGameState - repairs corrupt or partial game states', () => {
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
});

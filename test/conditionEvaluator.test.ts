import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateCondition, evaluateAllConditions } from '../src/engine/conditionEvaluator';
import { GameState } from '../src/types/game';

const dummyGameState: GameState = {
  missionId: 'test_mission',
  missionTitle: 'Test Mission',
  missionEra: '2185 CE',
  currentLocation: 'Goza Dockside Market',
  backgroundId: 'omega_dockside',
  player: {
    name: 'Vaelus',
    species: 'Turian',
    role: 'Investigator',
    background: 'C-Sec',
    sidearmName: 'M-6 Carnifex',
  },
  barriers: 75,
  health: 80,
  sidearmHeat: 20,
  credits: 500,
  clues: ['Blue Suns optical drive frequency 142.88 MHz'],
  unlockedLocations: ['Goza Dockside Market', 'District 4 Waste Tunnels'],
  turnHistory: [],
  currentTurn: {
    location: 'Goza Dockside Market',
    backgroundId: 'omega_dockside',
    speaker: 'Narrator',
    sprites: [],
    narration: '',
    dialogue: '',
    choices: [],
  },
  activeLoreIds: [],
  flags: { door_unlocked: true, level_cleared: false },
  npcRelationships: { doran: 25, lia_vael: 40 },
  reputation: { paragon: 15, renegade: 5 },
  inventory: ['M-6 Carnifex', 'Medi-Gel'],
};

test('evaluateCondition - has_clue matches substring case-insensitively', () => {
  assert.equal(evaluateCondition({ type: 'has_clue', key: 'frequency' }, dummyGameState), true);
  assert.equal(evaluateCondition({ type: 'has_clue', key: 'nonexistent_clue' }, dummyGameState), false);
});

test('evaluateCondition - min_credits, min_barriers, min_health thresholds', () => {
  assert.equal(evaluateCondition({ type: 'min_credits', key: 'credits', value: 300 }, dummyGameState), true);
  assert.equal(evaluateCondition({ type: 'min_credits', key: 'credits', value: 800 }, dummyGameState), false);
  assert.equal(evaluateCondition({ type: 'min_barriers', key: 'barriers', value: 70 }, dummyGameState), true);
  assert.equal(evaluateCondition({ type: 'min_barriers', key: 'barriers', value: 90 }, dummyGameState), false);
});

test('evaluateCondition - morality reputation thresholds', () => {
  assert.equal(evaluateCondition({ type: 'reputation_paragon', key: 'paragon', value: 10 }, dummyGameState), true);
  assert.equal(evaluateCondition({ type: 'reputation_paragon', key: 'paragon', value: 30 }, dummyGameState), false);
  assert.equal(evaluateCondition({ type: 'reputation_renegade', key: 'renegade', value: 5 }, dummyGameState), true);
  assert.equal(evaluateCondition({ type: 'reputation_renegade', key: 'renegade', value: 10 }, dummyGameState), false);
});

test('evaluateCondition - flags and npc relationships with operators', () => {
  assert.equal(evaluateCondition({ type: 'has_flag', key: 'door_unlocked', value: true }, dummyGameState), true);
  assert.equal(evaluateCondition({ type: 'has_flag', key: 'nonexistent_flag' }, dummyGameState), false);

  assert.equal(
    evaluateCondition({ type: 'npc_relationship', key: 'doran', value: 20, operator: 'gte' }, dummyGameState),
    true
  );
  assert.equal(
    evaluateCondition({ type: 'npc_relationship', key: 'doran', value: 25, operator: 'eq' }, dummyGameState),
    true
  );
  assert.equal(
    evaluateCondition({ type: 'npc_relationship', key: 'doran', value: 30, operator: 'gte' }, dummyGameState),
    false
  );
});

test('evaluateCondition - inventory and visited locations', () => {
  assert.equal(evaluateCondition({ type: 'has_item', key: 'item', value: 'Medi-Gel' }, dummyGameState), true);
  assert.equal(evaluateCondition({ type: 'has_item', key: 'item', value: 'Omni-Blade' }, dummyGameState), false);
  assert.equal(evaluateCondition({ type: 'visited_location', key: 'loc', value: 'District 4 Waste Tunnels' }, dummyGameState), true);
});

test('evaluateAllConditions - evaluates multiple conditions with AND logic', () => {
  const passingConditions = [
    { type: 'min_credits' as const, key: 'credits', value: 200 },
    { type: 'has_item' as const, key: 'item', value: 'Medi-Gel' },
    { type: 'reputation_paragon' as const, key: 'paragon', value: 10 },
  ];
  assert.equal(evaluateAllConditions(passingConditions, dummyGameState), true);

  const failingConditions = [
    { type: 'min_credits' as const, key: 'credits', value: 200 },
    { type: 'min_credits' as const, key: 'credits', value: 1000 },
  ];
  assert.equal(evaluateAllConditions(failingConditions, dummyGameState), false);
});

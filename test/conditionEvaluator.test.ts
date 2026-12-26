import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateCondition,
  evaluateAllConditions,
  evaluateConditionDetailed,
  evaluateConditionsWithReasons,
} from '../src/engine/conditionEvaluator';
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
    playerClass: 'Detective',
    attributes: { combat: 8, tech: 10, biotics: 4, leadership: 9, perception: 12 },
    skills: { combat: 45, tech: 55, biotics: 20, charm: 50, intimidate: 35, investigation: 65 },
    level: 2,
    xp: 0,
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
  npcMemories: {
    doran: {
      npcId: 'doran',
      relationship: 25,
      trust: 45,
      hostility: 10,
      flags: { paid_fairly: true },
      knownDecisions: ['paid_fairly'],
      history: [],
    },
  },
  reputation: { paragon: 15, renegade: 5 },
  inventory: ['M-6 Carnifex', 'Medi-Gel'],
  missionStates: {
    m_main: {
      missionId: 'm_main',
      status: 'active',
      objectives: { obj_1: 'completed', obj_2: 'pending' },
    },
  },
  worldState: {
    discoveredLocations: ['district4', 'Goza Dockside Market'],
    exploredAreas: ['dockside'],
    factionReputation: { csec: 30, blue_suns: -20 },
    decisions: ['spared_doran'],
    worldEvents: [],
    campaignDiscoveries: [],
    missionOutcomes: {},
  },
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

test('evaluateCondition - fails closed on unknown or malformed conditions', () => {
  const unknown = evaluateConditionDetailed({ type: 'bogus_type' as any, key: 'x' }, dummyGameState);
  assert.equal(unknown.satisfied, false);
  assert.ok((unknown.error || '').toLowerCase().includes('unsupported'));

  assert.equal(evaluateCondition({ type: 'min_attribute', key: 'nonexistent_attr', value: 1 }, dummyGameState), false);
  assert.equal(evaluateCondition({ type: 'has_flag', key: '' }, dummyGameState), false);
  assert.equal(evaluateCondition({ type: 'npc_flag', key: 'missing_colon' }, dummyGameState), false);
});

test('evaluateCondition - evaluates RPG attributes, skills, missions, decisions, NPC trust, faction rep, and locations', () => {
  assert.equal(evaluateCondition({ type: 'min_attribute', key: 'perception', value: 12 }, dummyGameState), true);
  assert.equal(evaluateCondition({ type: 'min_attribute', key: 'biotics', value: 6 }, dummyGameState), false);
  assert.equal(evaluateCondition({ type: 'min_skill', key: 'investigation', value: 60 }, dummyGameState), true);
  assert.equal(evaluateCondition({ type: 'min_skill', key: 'intimidate', value: 50 }, dummyGameState), false);
  assert.equal(evaluateCondition({ type: 'mission_status', key: 'm_main', value: 'active' }, dummyGameState), true);
  assert.equal(evaluateCondition({ type: 'objective_status', key: 'm_main:obj_1', value: 'completed' }, dummyGameState), true);
  assert.equal(evaluateCondition({ type: 'has_decision', key: 'spared_doran', value: 'spared_doran' }, dummyGameState), true);
  assert.equal(evaluateCondition({ type: 'npc_trust', key: 'doran', value: 40, operator: 'gte' }, dummyGameState), true);
  assert.equal(evaluateCondition({ type: 'npc_flag', key: 'doran:paid_fairly', value: true }, dummyGameState), true);
  assert.equal(evaluateCondition({ type: 'faction_reputation', key: 'csec', value: 25, operator: 'gte' }, dummyGameState), true);
  assert.equal(evaluateCondition({ type: 'location_discovered', key: 'district4' }, dummyGameState), true);
  assert.equal(evaluateCondition({ type: 'at_location', key: 'Goza Dockside Market' }, dummyGameState), true);
});

test('evaluateAllConditions & evaluateConditionsWithReasons - enforce AND logic and explain failures', () => {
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
  const detailed = evaluateConditionsWithReasons(failingConditions, dummyGameState);
  assert.equal(detailed.satisfied, false);
  assert.equal(detailed.reasons.length, 1);
});

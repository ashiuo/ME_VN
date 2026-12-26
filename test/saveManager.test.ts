import test from 'node:test';
import assert from 'node:assert/strict';

// Mock localStorage for Node test runner
const storage: Record<string, string> = {};
if (typeof globalThis.localStorage === 'undefined') {
  (globalThis as any).localStorage = {
    getItem: (k: string) => storage[k] || null,
    setItem: (k: string, v: string) => { storage[k] = v; },
    removeItem: (k: string) => { delete storage[k]; },
    clear: () => { Object.keys(storage).forEach(k => delete storage[k]); },
  };
}

import {
  saveToSlot,
  loadFromSlot,
  getSaveContainer,
  deleteSlot,
  getSlotList,
  STORAGE_KEY_V1_LEGACY,
  STORAGE_KEY_V2,
} from '../src/engine/saveManager';
import { GameState } from '../src/types/game';

const dummyGameState: GameState = {
  missionId: 'omega_save_test',
  missionTitle: 'The Missing Pilgrim',
  missionEra: '2185 CE',
  currentLocation: 'Goza Dockside',
  backgroundId: 'omega_dockside',
  player: {
    name: 'Vaelus',
    species: 'Turian',
    role: 'Investigator',
    background: 'C-Sec',
    sidearmName: 'M-6 Carnifex',
  },
  barriers: 90,
  health: 95,
  sidearmHeat: 15,
  credits: 1200,
  clues: ['Sample clue'],
  unlockedLocations: ['Goza Dockside'],
  turnHistory: [],
  currentTurn: {
    location: 'Goza Dockside',
    backgroundId: 'omega_dockside',
    speaker: 'Narrator',
    sprites: [],
    narration: 'Save test turn',
    dialogue: '',
    choices: [],
  },
  activeLoreIds: [],
};

test('saveManager - saves and loads from slots reliably', () => {
  localStorage.clear();

  const saved = saveToSlot('slot_1', dummyGameState, 'Alpha Checkpoint');
  assert.equal(saved, true);

  const loaded = loadFromSlot('slot_1', dummyGameState);
  assert.ok(loaded);
  assert.equal(loaded.missionId, dummyGameState.missionId);
  assert.equal(loaded.credits, 1200);

  const slotList = getSlotList();
  assert.equal(slotList.length, 1);
  assert.equal(slotList[0].slotId, 'slot_1');
  assert.equal(slotList[0].label, 'Alpha Checkpoint');
});

test('saveManager - migrates legacy v1 save to slot_1 seamlessly', () => {
  localStorage.clear();

  // Populate legacy save key
  localStorage.setItem(STORAGE_KEY_V1_LEGACY, JSON.stringify(dummyGameState));

  const container = getSaveContainer();
  assert.equal(container.version, 2);
  assert.ok(container.slots['slot_1']);
  assert.equal(container.slots['slot_1'].campaignId, dummyGameState.missionId);
});

test('saveManager - safely handles corruption without crashing', () => {
  localStorage.clear();
  localStorage.setItem(STORAGE_KEY_V2, '{ invalid_corrupt_json: ??? ');

  const container = getSaveContainer();
  assert.equal(container.version, 2);
  assert.deepEqual(container.slots, {});
});

test('saveManager - deletes designated slots', () => {
  localStorage.clear();
  saveToSlot('slot_2', dummyGameState);
  assert.ok(getSaveContainer().slots['slot_2']);

  const deleted = deleteSlot('slot_2');
  assert.equal(deleted, true);
  assert.equal(getSaveContainer().slots['slot_2'], undefined);
});

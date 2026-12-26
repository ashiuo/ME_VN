import test from 'node:test';
import assert from 'node:assert/strict';

// Mock localStorage for Node test runner
const storage: Record<string, string> = {};
if (typeof globalThis.localStorage === 'undefined') {
  (globalThis as any).localStorage = {
    getItem: (k: string) => storage[k] ?? null,
    setItem: (k: string, v: string) => { storage[k] = v; },
    removeItem: (k: string) => { delete storage[k]; },
    clear: () => { Object.keys(storage).forEach(k => delete storage[k]); },
  };
}

import {
  saveToSlot,
  saveAutosave,
  loadFromSlot,
  loadFromSlotDetailed,
  getSaveContainer,
  deleteSlot,
  getSlotList,
  STORAGE_KEY_V1_LEGACY,
  STORAGE_KEY_V2_LEGACY,
  STORAGE_KEY_V3,
  CURRENT_SAVE_VERSION,
} from '../src/engine/saveManager';
import { GameState } from '../src/types/game';

const dummyGameState: GameState = {
  missionId: 'omega_save_test',
  campaignId: 'omega_save_test',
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

test('saveManager - saves and loads v3 slots reliably', () => {
  localStorage.clear();

  const saved = saveToSlot('slot_1', dummyGameState, 'Alpha Checkpoint');
  assert.equal(saved, true);

  const loaded = loadFromSlot('slot_1', dummyGameState);
  assert.ok(loaded);
  assert.equal(loaded.missionId, dummyGameState.missionId);
  assert.equal(loaded.credits, 1200);
  assert.equal(loaded.saveSchemaVersion, CURRENT_SAVE_VERSION);

  const slotList = getSlotList();
  assert.equal(slotList.length, 1);
  assert.equal(slotList[0].slotId, 'slot_1');
  assert.equal(slotList[0].label, 'Alpha Checkpoint');
});

test('saveManager - migrates legacy v1 save to v3 slot_1 seamlessly', () => {
  localStorage.clear();
  localStorage.setItem(STORAGE_KEY_V1_LEGACY, JSON.stringify(dummyGameState));

  const container = getSaveContainer();
  assert.equal(container.version, 3);
  assert.ok(container.slots['slot_1']);
  assert.equal(container.slots['slot_1'].campaignId, dummyGameState.missionId);
  assert.equal(container.slots['slot_1'].state.saveSchemaVersion, 3);
});

test('saveManager - migrates v2 SaveContainer to v3 without losing slots', () => {
  localStorage.clear();
  localStorage.setItem(
    STORAGE_KEY_V2_LEGACY,
    JSON.stringify({
      version: 2,
      activeSlotId: 'slot_2',
      slots: {
        slot_2: {
          slotId: 'slot_2',
          timestamp: 1234567890,
          label: 'V2 Slot',
          version: 2,
          campaignId: 'citadel_shadows',
          campaignTitle: 'Shadows of the Presidium',
          campaignVersion: '1.0.0',
          locationName: 'Presidium Commons',
          sceneId: 'scene_presidium_start',
          barriers: 80,
          health: 85,
          credits: 600,
          state: { ...dummyGameState, missionId: 'citadel_shadows', campaignId: 'citadel_shadows' },
        },
      },
    })
  );

  const container = getSaveContainer();
  assert.equal(container.version, 3);
  assert.equal(container.activeSlotId, 'slot_2');
  assert.ok(container.slots['slot_2']);
  assert.equal(container.slots['slot_2'].campaignId, 'citadel_shadows');
  assert.equal(container.slots['slot_2'].state.saveSchemaVersion, 3);
});

test('saveManager - preserves corrupt v3 payload under backup key without crashing', () => {
  localStorage.clear();
  localStorage.setItem(STORAGE_KEY_V3, '{ invalid_corrupt_json: ??? ');

  const container = getSaveContainer();
  assert.equal(container.version, 3);
  assert.deepEqual(container.slots, {});

  const backupKey = Object.keys(storage).find(k => k.startsWith(`${STORAGE_KEY_V3}_corrupt_`));
  assert.ok(backupKey, 'Expected corrupt payload backup key to be created');
  assert.equal(storage[backupKey], '{ invalid_corrupt_json: ??? ');
});

test('saveManager - refuses to overwrite valid save with invalid GameState', () => {
  localStorage.clear();
  assert.equal(saveToSlot('slot_1', dummyGameState), true);
  assert.equal(saveToSlot('slot_1', { bad: true } as any), false);
  const loaded = loadFromSlot('slot_1', dummyGameState);
  assert.equal(loaded?.credits, 1200);
});

test('saveManager - saveAutosave scopes by campaign and getSlotList filters by campaignId', () => {
  localStorage.clear();
  assert.equal(saveAutosave(dummyGameState), true);
  saveToSlot('slot_2', { ...dummyGameState, campaignId: 'other_campaign', missionId: 'other_campaign' });

  const omegaSlots = getSlotList('omega_save_test');
  assert.ok(omegaSlots.some(s => s.slotId === 'autosave_omega_save_test'));
  assert.equal(omegaSlots.some(s => s.campaignId === 'other_campaign'), false);
});

test('saveManager - loadFromSlotDetailed reports repaired and missing diagnostics', () => {
  localStorage.clear();
  const missing = loadFromSlotDetailed('slot_3', dummyGameState);
  assert.equal(missing.status, 'missing');
  assert.equal(missing.state, null);

  saveToSlot('slot_1', { ...dummyGameState, barriers: 999, credits: -50 });
  const container = getSaveContainer();
  container.slots['slot_1'].state.barriers = 999;
  container.slots['slot_1'].state.credits = -50;
  localStorage.setItem(STORAGE_KEY_V3, JSON.stringify(container));

  const detailed = loadFromSlotDetailed('slot_1', dummyGameState);
  assert.equal(detailed.status, 'repaired');
  assert.ok(detailed.state);
  assert.equal(detailed.state.barriers, 100);
  assert.equal(detailed.state.credits, 0);
  assert.ok(detailed.warnings.length >= 2);
});

test('saveManager - deletes designated slots', () => {
  localStorage.clear();
  saveToSlot('slot_2', dummyGameState);
  assert.ok(getSaveContainer().slots['slot_2']);

  const deleted = deleteSlot('slot_2');
  assert.equal(deleted, true);
  assert.equal(getSaveContainer().slots['slot_2'], undefined);
});

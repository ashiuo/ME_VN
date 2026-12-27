import test from 'node:test';
import assert from 'node:assert/strict';
import { parsePlayerAction } from '../src/engine/actionParser';
import { OMEGA_CAMPAIGN } from '../src/engine/defaultCampaigns';
import { GameState } from '../src/types/game';

const dummyGameState: GameState = {
  missionId: OMEGA_CAMPAIGN.manifest.id,
  missionTitle: OMEGA_CAMPAIGN.manifest.title,
  missionEra: OMEGA_CAMPAIGN.manifest.era,
  currentLocation: 'Goza Dockside Market',
  backgroundId: 'omega_dockside',
  player: { ...OMEGA_CAMPAIGN.playerDefault },
  barriers: 100,
  health: 100,
  sidearmHeat: 15,
  credits: 950,
  clues: ['Lia\'Vael transponder lost'],
  unlockedLocations: ['Goza Dockside Market', 'District 4 Waste Tunnels'],
  turnHistory: [],
  currentTurn: {
    location: 'Goza Dockside Market',
    backgroundId: 'omega_dockside',
    speaker: 'Doran',
    sprites: [],
    narration: 'Marketplace scene',
    dialogue: '',
    choices: [],
  },
  activeLoreIds: [],
};

test('actionParser - maps player freeform inputs to matching choices by keywords', () => {
  const scene = OMEGA_CAMPAIGN.scenes.scene_dockside_interrogation;

  // Intimidate keyword
  const resIntimidate = parsePlayerAction('intimidate the volus broker with carnifex', scene, scene.choices, dummyGameState);
  assert.equal(resIntimidate.type, 'match_choice');
  assert.equal(resIntimidate.matchedChoice?.id, 'opt_intimidate_doran');

  // Bribe keyword
  const resBribe = parsePlayerAction('pay 200 credits for info', scene, scene.choices, dummyGameState);
  assert.equal(resBribe.type, 'match_choice');
  assert.equal(resBribe.matchedChoice?.id, 'opt_bribe_doran');
});

test('actionParser - recognizes tactical scan intent and inspects surroundings', () => {
  const scene = OMEGA_CAMPAIGN.scenes.scene_dockside_interrogation;
  const res = parsePlayerAction('scan area for threats', scene, scene.choices, dummyGameState);
  assert.equal(res.type, 'tactical_scan');
  assert.ok(res.responseNarration?.includes('TACTICAL SCAN'));
});

test('actionParser - recognizes travel intent toward unlocked sectors', () => {
  const scene = OMEGA_CAMPAIGN.scenes.scene_dockside_interrogation;
  const res = parsePlayerAction('go to District 4 Waste Tunnels', scene, scene.choices, dummyGameState);
  assert.equal(res.type, 'travel_intent');
  assert.ok(res.responseNarration?.includes('District 4 Waste Tunnels'));
  assert.ok(res.responseNarration?.includes('Menu → Map'));
});

test('actionParser - avoids accidental short-string and partial-word matches', () => {
  const scene = OMEGA_CAMPAIGN.scenes.scene_dockside_interrogation;
  const resShort = parsePlayerAction('a', scene, scene.choices, dummyGameState);
  assert.equal(resShort.type, 'unrecognized');

  const resPartial = parsePlayerAction('repaying nothing to scarecrow', scene, scene.choices, dummyGameState);
  assert.equal(resPartial.type, 'unrecognized');
});

test('actionParser - provides honest contextual feedback for unrecognized actions', () => {
  const scene = OMEGA_CAMPAIGN.scenes.scene_dockside_interrogation;
  const res = parsePlayerAction('make a sandwich and dance', scene, scene.choices, dummyGameState);
  assert.equal(res.type, 'unrecognized');
  assert.ok(res.responseNarration?.includes('not recognized offline'));
  assert.ok(res.responseNarration?.includes('scan'));
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  executeSceneTransition,
  evaluateSkillCheck,
  getAvailableChoices,
  findSceneForLocation,
} from '../src/engine/storyGraph';
import { OMEGA_CAMPAIGN } from '../src/engine/defaultCampaigns';
import { GameState } from '../src/types/game';

const initialGameState: GameState = {
  missionId: OMEGA_CAMPAIGN.manifest.id,
  campaignId: OMEGA_CAMPAIGN.manifest.id,
  missionTitle: OMEGA_CAMPAIGN.manifest.title,
  missionEra: OMEGA_CAMPAIGN.manifest.era,
  currentLocation: 'Goza Dockside Market',
  backgroundId: 'omega_dockside',
  player: { ...OMEGA_CAMPAIGN.playerDefault },
  barriers: 100,
  health: 100,
  sidearmHeat: 15,
  credits: 950,
  clues: [],
  unlockedLocations: ['Goza Dockside Market'],
  turnHistory: [],
  currentTurn: {
    location: 'Goza Dockside Market',
    backgroundId: 'omega_dockside',
    speaker: 'Doran',
    sprites: [],
    narration: '',
    dialogue: '',
    choices: [],
  },
  activeLoreIds: [],
  activeSceneId: 'scene_dockside_interrogation',
  flags: {},
  npcRelationships: { doran: 0 },
  reputation: { paragon: 10, renegade: 10 },
  inventory: ['M-6 Carnifex'],
};

test('storyGraph - traverses scenes and applies choice/scene effects deterministically', () => {
  const startScene = OMEGA_CAMPAIGN.scenes.scene_dockside_interrogation;
  const bribeChoice = startScene.choices.find(c => c.id === 'opt_bribe_doran');
  assert.ok(bribeChoice);

  const result = executeSceneTransition(
    OMEGA_CAMPAIGN,
    bribeChoice.targetSceneId,
    bribeChoice,
    bribeChoice.label,
    initialGameState
  );

  // Expect credits reduced by 200 (from 950 to 750)
  assert.equal(result.nextGameState.credits, 750);
  assert.equal(result.nextGameState.activeSceneId, 'scene_doran_bribed');
  // Expect new location unlocked
  assert.ok(result.nextGameState.unlockedLocations.includes('District 4 Waste Tunnels'));
  // Expect clue added
  assert.ok(result.nextGameState.clues.some(c => c.includes('G-14')));
});

test('storyGraph - evaluates skill checks deterministically with modifiers', () => {
  // Test Intimidate check with Renegade bonus
  const intimidateCheck = {
    type: 'intimidate' as const,
    difficulty: 50,
    successSceneId: 'scene_success',
    failureSceneId: 'scene_failure',
  };

  const outcome = evaluateSkillCheck(intimidateCheck, {
    ...initialGameState,
    reputation: { paragon: 0, renegade: 15 },
  });

  assert.equal(outcome.success, true);
  assert.equal(outcome.targetSceneId, 'scene_success');
});

test('storyGraph - filters available choices based on unsatisfied conditions', () => {
  const startScene = OMEGA_CAMPAIGN.scenes.scene_dockside_interrogation;
  // If player has only 50 credits, bribe choice (requires 200) should be filtered out
  const brokeState = { ...initialGameState, credits: 50 };
  const choices = getAvailableChoices(startScene, brokeState);

  const hasBribe = choices.some(c => c.id === 'opt_bribe_doran');
  assert.equal(hasBribe, false);
});

test('storyGraph - detects multiple branching endings', () => {
  // Ending 1: Lia'Vael saved
  const savedScene = OMEGA_CAMPAIGN.scenes.scene_liavael_saved;
  const resultSaved = executeSceneTransition(
    OMEGA_CAMPAIGN,
    savedScene.id,
    null,
    'Heal Lia\'Vael',
    initialGameState
  );
  assert.ok(resultSaved.ending);
  assert.equal(resultSaved.ending.id, 'pilgrim_rescued');
  assert.equal(resultSaved.ending.tone, 'triumph');

  // Ending 2: Core Sold
  const soldScene = OMEGA_CAMPAIGN.scenes.scene_take_core_force;
  const resultSold = executeSceneTransition(
    OMEGA_CAMPAIGN,
    soldScene.id,
    null,
    'Take Core',
    initialGameState
  );
  assert.ok(resultSold.ending);
  assert.equal(resultSold.ending.id, 'core_sold');
  assert.equal(resultSold.ending.tone, 'compromise');
});

test('storyGraph - findSceneForLocation finds correct scene entry for station travel', () => {
  const scene = findSceneForLocation(OMEGA_CAMPAIGN, 'District 4 Waste Tunnels', initialGameState);
  assert.ok(scene);
  assert.equal(scene.locationId, 'district4');
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialCampaignState,
  executeSceneTransition,
  evaluateSkillCheck,
  getAvailableChoices,
  getChoicePresentations,
  findSceneForLocation,
  useInventoryConsumable,
  equipInventoryItem,
} from '../src/engine/storyGraph';
import { OMEGA_CAMPAIGN, CITADEL_CAMPAIGN } from '../src/engine/defaultCampaigns';

test('storyGraph - traverses scenes and applies choice/scene effects deterministically', () => {
  const initialGameState = createInitialCampaignState(OMEGA_CAMPAIGN);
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

  assert.equal(result.ok, true);
  assert.equal(result.nextGameState.credits, initialGameState.credits - 200);
  assert.equal(result.nextGameState.activeSceneId, 'scene_doran_bribed');
  assert.ok(result.nextGameState.unlockedLocations.includes('District 4 Waste Tunnels'));
  assert.ok(result.nextGameState.clues.some(c => c.includes('G-14')));
});

test('storyGraph - rejects invalid target scenes and unmet choice conditions cleanly', () => {
  const initialGameState = createInitialCampaignState(OMEGA_CAMPAIGN);
  const invalidTarget = executeSceneTransition(
    OMEGA_CAMPAIGN,
    'scene_does_not_exist',
    null,
    'Warp nowhere',
    initialGameState
  );
  assert.equal(invalidTarget.ok, false);
  assert.ok(invalidTarget.error);
  assert.equal(invalidTarget.nextGameState.activeSceneId, initialGameState.activeSceneId);

  const brokeState = { ...initialGameState, credits: 10 };
  const startScene = OMEGA_CAMPAIGN.scenes.scene_dockside_interrogation;
  const bribeChoice = startScene.choices.find(c => c.id === 'opt_bribe_doran')!;
  const lockedAttempt = executeSceneTransition(
    OMEGA_CAMPAIGN,
    bribeChoice.targetSceneId,
    bribeChoice,
    bribeChoice.label,
    brokeState
  );
  assert.equal(lockedAttempt.ok, false);
  assert.equal(lockedAttempt.nextGameState.credits, 10);
});

test('storyGraph - evaluates skill checks deterministically from actual RPG attributes/skills', () => {
  const initialGameState = createInitialCampaignState(OMEGA_CAMPAIGN);
  const intimidateCheck = {
    type: 'intimidate' as const,
    difficulty: 50,
    successSceneId: 'scene_success',
    failureSceneId: 'scene_failure',
  };

  const strongState = {
    ...initialGameState,
    player: {
      ...initialGameState.player,
      attributes: { combat: 14, tech: 8, biotics: 4, leadership: 14, perception: 10 },
      skills: { combat: 60, tech: 35, biotics: 20, charm: 45, intimidate: 65, investigation: 50 },
    },
    reputation: { paragon: 0, renegade: 20 },
  };
  const passOutcome = evaluateSkillCheck(intimidateCheck, strongState);
  assert.equal(passOutcome.success, true);
  assert.equal(passOutcome.targetSceneId, 'scene_success');

  const weakState = {
    ...initialGameState,
    player: {
      ...initialGameState.player,
      attributes: { combat: 1, tech: 1, biotics: 1, leadership: 1, perception: 1 },
      skills: { combat: 5, tech: 5, biotics: 5, charm: 5, intimidate: 5, investigation: 5 },
    },
    reputation: { paragon: 0, renegade: 0 },
  };
  const failOutcome = evaluateSkillCheck(intimidateCheck, weakState);
  assert.equal(failOutcome.success, false);
  assert.equal(failOutcome.targetSceneId, 'scene_failure');
});

test('storyGraph - filters available choices and exposes locked presentation hints', () => {
  const initialGameState = createInitialCampaignState(OMEGA_CAMPAIGN);
  const startScene = OMEGA_CAMPAIGN.scenes.scene_dockside_interrogation;
  const brokeState = { ...initialGameState, credits: 50 };

  const available = getAvailableChoices(startScene, brokeState);
  assert.equal(available.some(c => c.id === 'opt_bribe_doran'), false);

  const presentations = getChoicePresentations(startScene, brokeState);
  const bribePres = presentations.find(c => c.id === 'opt_bribe_doran');
  assert.ok(bribePres);
  assert.equal(bribePres.isDisabled, true);
  assert.ok(bribePres.lockedReason);
});

test('storyGraph - supports authoritative consumable use and weapon equipping', () => {
  const initial = createInitialCampaignState(OMEGA_CAMPAIGN);
  const injured = {
    ...initial,
    health: 40,
    structuredInventory: [
      {
        id: 'medi_gel',
        name: 'Medi-Gel',
        category: 'consumable' as const,
        quantity: 2,
        effect: { health: 35 },
      },
      {
        id: 'm12_locust',
        name: 'M-12 Locust',
        category: 'weapon' as const,
        quantity: 1,
        slot: 'weapon' as const,
        equipped: false,
      },
    ],
  };

  const used = useInventoryConsumable(OMEGA_CAMPAIGN, injured, 'medi_gel');
  assert.equal(used.ok, true);
  assert.ok(used.nextGameState.health > 40);

  const missing = useInventoryConsumable(OMEGA_CAMPAIGN, injured, 'nonexistent_item');
  assert.equal(missing.ok, false);

  const equipped = equipInventoryItem(OMEGA_CAMPAIGN, used.nextGameState, 'm12_locust');
  assert.equal(equipped.ok, true);
  assert.equal(equipped.nextGameState.player.sidearmName, 'M-12 Locust');
});

test('storyGraph - detects multiple branching endings', () => {
  const initialGameState = createInitialCampaignState(OMEGA_CAMPAIGN);
  const savedScene = OMEGA_CAMPAIGN.scenes.scene_liavael_saved;
  const resultSaved = executeSceneTransition(
    OMEGA_CAMPAIGN,
    savedScene.id,
    null,
    "Heal Lia'Vael",
    initialGameState
  );
  assert.ok(resultSaved.ending);
  assert.equal(resultSaved.ending.id, 'pilgrim_rescued');
  assert.equal(resultSaved.ending.tone, 'triumph');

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

test('storyGraph - plays through second built-in campaign (Shadows of the Presidium)', () => {
  const citadelState = createInitialCampaignState(CITADEL_CAMPAIGN);
  assert.equal(citadelState.campaignId, CITADEL_CAMPAIGN.manifest.id);
  const startScene = CITADEL_CAMPAIGN.scenes[CITADEL_CAMPAIGN.manifest.startingSceneId];
  assert.ok(startScene);
  const firstChoice = startScene.choices[0];
  assert.ok(firstChoice);

  const next = executeSceneTransition(
    CITADEL_CAMPAIGN,
    firstChoice.targetSceneId,
    firstChoice,
    firstChoice.label,
    citadelState
  );
  assert.equal(next.ok, true);
  assert.notEqual(next.nextGameState.activeSceneId, startScene.id);
});

test('storyGraph - findSceneForLocation finds correct non-ending entry for station travel', () => {
  const initialGameState = createInitialCampaignState(OMEGA_CAMPAIGN);
  const scene = findSceneForLocation(OMEGA_CAMPAIGN, 'District 4 Waste Tunnels', initialGameState);
  assert.ok(scene);
  assert.equal(scene.locationId, 'district4');
  assert.equal(Boolean(scene.isEnding), false);
});

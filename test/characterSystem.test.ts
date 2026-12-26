import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CLASS_PRESETS,
  SPECIES_BONUSES,
  deriveSkillsFromAttributes,
  buildCustomCharacter,
  computeEffectiveSkillRating,
  applyXpGain,
  xpForNextLevel,
} from '../src/engine/characterSystem';
import { createInitialCampaignState } from '../src/engine/storyGraph';
import { OMEGA_CAMPAIGN } from '../src/engine/defaultCampaigns';

test('characterSystem - applies species bonuses and derives skills from attributes', () => {
  const basePlayer = buildCustomCharacter({
    name: 'Garrus-Test',
    species: 'Turian',
    playerClass: 'Sentinel',
    attributeOverrides: {
      tech: 13,
      perception: 10,
    },
  });

  const expectedCombat =
    CLASS_PRESETS.Sentinel.attributes.combat + (SPECIES_BONUSES.Turian.combat ?? 0);
  assert.equal(basePlayer.attributes?.combat, expectedCombat);
  assert.equal(basePlayer.attributes?.tech, 13);
  assert.equal(basePlayer.skills?.tech, deriveSkillsFromAttributes(basePlayer.attributes!).tech);
  assert.equal(basePlayer.playerClass, 'Sentinel');
  assert.equal(basePlayer.level, 1);
});

test('characterSystem - computeEffectiveSkillRating responds to real stats, equipment, heat, and clues', () => {
  const lowState = createInitialCampaignState(OMEGA_CAMPAIGN);
  lowState.player = {
    ...lowState.player,
    attributes: { combat: 2, tech: 2, biotics: 2, leadership: 2, perception: 2 },
    skills: { combat: 10, tech: 10, biotics: 10, charm: 10, intimidate: 10, investigation: 10 },
    level: 1,
  };
  lowState.reputation = { paragon: 0, renegade: 0 };
  lowState.clues = [];
  lowState.inventory = [];
  lowState.structuredInventory = [];
  lowState.sidearmHeat = 90;
  lowState.barriers = 10;

  const highState = createInitialCampaignState(OMEGA_CAMPAIGN);
  highState.player = {
    ...highState.player,
    attributes: { combat: 15, tech: 15, biotics: 15, leadership: 15, perception: 15 },
    skills: { combat: 75, tech: 75, biotics: 75, charm: 75, intimidate: 75, investigation: 75 },
    level: 4,
  };
  highState.reputation = { paragon: 40, renegade: 40 };
  highState.clues = ['cipher alpha', 'frequency 142', 'transponder log'];
  highState.inventory = ['Omni-Tool Mk IV'];
  highState.sidearmHeat = 10;
  highState.barriers = 95;

  const lowTech = computeEffectiveSkillRating('tech', lowState);
  const highTech = computeEffectiveSkillRating('tech', highState);
  assert.ok(highTech.total > lowTech.total + 60, `Expected highTech (${highTech.total}) >> lowTech (${lowTech.total})`);
  assert.ok(highTech.factors.some(f => f.toLowerCase().includes('omni')));

  const lowCombat = computeEffectiveSkillRating('combat', lowState);
  const highCombat = computeEffectiveSkillRating('combat', highState);
  assert.ok(highCombat.total > lowCombat.total + 60, `Expected highCombat (${highCombat.total}) >> lowCombat (${lowCombat.total})`);
});

test('characterSystem - applyXpGain advances levels and increases class primary attribute & skills', () => {
  const basePlayer = buildCustomCharacter({
    name: 'Vaelus',
    species: 'Turian',
    playerClass: 'Detective',
  });
  const needed = xpForNextLevel(1);
  const { player: leveled, leveledUp, levelsGained } = applyXpGain(basePlayer, needed);

  assert.equal(leveledUp, true);
  assert.equal(levelsGained, 1);
  assert.equal(leveled.level, 2);
  assert.equal(leveled.xp, 0);
  assert.ok((leveled.skills?.investigation || 0) > (basePlayer.skills?.investigation || 0));
  assert.ok((leveled.attributes?.perception || 0) > (basePlayer.attributes?.perception || 0));
});

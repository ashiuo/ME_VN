import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateCampaignPackage,
  exportCampaignToJSON,
  importCampaignFromJSON,
  convertLegacyModuleToCampaign,
  convertCampaignToLegacyModule,
  MAX_CAMPAIGN_JSON_BYTES,
} from '../src/engine/campaignPackage';
import { OMEGA_CAMPAIGN, CITADEL_CAMPAIGN } from '../src/engine/defaultCampaigns';
import { DEFAULT_MODULES } from '../src/components/ModuleManager';

test('campaignPackage - validates both built-in canonical campaigns cleanly', () => {
  const omegaRes = validateCampaignPackage(OMEGA_CAMPAIGN);
  assert.equal(omegaRes.valid, true);
  assert.equal(omegaRes.errors.length, 0);

  const citadelRes = validateCampaignPackage(CITADEL_CAMPAIGN);
  assert.equal(citadelRes.valid, true);
  assert.equal(citadelRes.errors.length, 0);
});

test('campaignPackage - catches invalid packages, bad effects/conditions, broken refs, and unsafe keys', () => {
  const missingManifest = { ...OMEGA_CAMPAIGN, manifest: undefined };
  const res1 = validateCampaignPackage(missingManifest);
  assert.equal(res1.valid, false);
  assert.ok(res1.errors.some(e => e.includes('manifest')));

  const missingStartingScene = {
    ...OMEGA_CAMPAIGN,
    manifest: { ...OMEGA_CAMPAIGN.manifest, startingSceneId: 'nonexistent_scene' },
  };
  const res2 = validateCampaignPackage(missingStartingScene);
  assert.equal(res2.valid, false);
  assert.ok(res2.errors.some(e => e.includes('startingSceneId')));

  const badEffect = {
    ...OMEGA_CAMPAIGN,
    scenes: {
      ...OMEGA_CAMPAIGN.scenes,
      scene_dockside_interrogation: {
        ...OMEGA_CAMPAIGN.scenes.scene_dockside_interrogation,
        onEnterEffects: [{ type: 'invalid_effect_type' as any, value: 1 }],
      },
    },
  };
  const res3 = validateCampaignPackage(badEffect);
  assert.equal(res3.valid, false);
  assert.ok(res3.errors.some(e => e.includes('invalid_effect_type')));

  const unsafeJson = '{"__proto__": {"polluted": true}, "manifest": {}}';
  const res4 = importCampaignFromJSON(unsafeJson);
  assert.equal(res4.success, false);

  const giantJson = ' '.repeat(MAX_CAMPAIGN_JSON_BYTES + 10);
  const res5 = importCampaignFromJSON(giantJson);
  assert.equal(res5.success, false);
});

test('campaignPackage - flags unreachable scenes as warnings', () => {
  const withOrphan = {
    ...OMEGA_CAMPAIGN,
    scenes: {
      ...OMEGA_CAMPAIGN.scenes,
      orphan_scene: {
        id: 'orphan_scene',
        title: 'Orphan',
        locationId: 'dockside',
        backgroundId: 'omega_dockside',
        speaker: 'Narrator',
        sprites: [],
        narration: 'Unreachable text',
        dialogue: '',
        choices: [],
        isEnding: true,
        endingId: 'pilgrim_rescued',
      },
    },
  };
  const res = validateCampaignPackage(withOrphan);
  assert.ok(res.warnings.some(w => w.includes('orphan_scene')));
});

test('campaignPackage - exports and imports round-trip successfully', () => {
  const jsonStr = exportCampaignToJSON(OMEGA_CAMPAIGN);
  assert.equal(typeof jsonStr, 'string');

  const importResult = importCampaignFromJSON(jsonStr);
  assert.equal(importResult.success, true);
  assert.ok(importResult.package);
  assert.equal(importResult.package.manifest.id, OMEGA_CAMPAIGN.manifest.id);
  assert.equal(Object.keys(importResult.package.scenes).length, Object.keys(OMEGA_CAMPAIGN.scenes).length);
});

test('campaignPackage - converts legacy StoryModule to portable CampaignPackage', () => {
  const legacy = DEFAULT_MODULES[0];
  const converted = convertLegacyModuleToCampaign(legacy);

  const validation = validateCampaignPackage(converted);
  assert.equal(validation.valid, true);
  assert.equal(converted.manifest.id, legacy.id);
  assert.ok(converted.scenes[converted.manifest.startingSceneId]);
});

test('campaignPackage - converts CampaignPackage to legacy StoryModule for backward compatibility', () => {
  const legacyModule = convertCampaignToLegacyModule(OMEGA_CAMPAIGN);
  assert.equal(legacyModule.id, OMEGA_CAMPAIGN.manifest.id);
  assert.equal(legacyModule.title, OMEGA_CAMPAIGN.manifest.title);
  assert.ok(legacyModule.initialTurn);
  assert.ok(legacyModule.initialTurn.choices.length > 0);
});

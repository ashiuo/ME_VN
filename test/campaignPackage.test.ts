import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateCampaignPackage,
  exportCampaignToJSON,
  importCampaignFromJSON,
  convertLegacyModuleToCampaign,
  convertCampaignToLegacyModule,
} from '../src/engine/campaignPackage';
import { OMEGA_CAMPAIGN } from '../src/engine/defaultCampaigns';
import { DEFAULT_MODULES } from '../src/components/ModuleManager';

test('campaignPackage - validates complete canonical campaign', () => {
  const result = validateCampaignPackage(OMEGA_CAMPAIGN);
  assert.equal(result.valid, true);
  assert.equal(result.errors.length, 0);
});

test('campaignPackage - catches invalid packages and reports errors', () => {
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

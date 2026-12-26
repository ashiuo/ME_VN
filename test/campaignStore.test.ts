import test from 'node:test';
import assert from 'node:assert/strict';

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
  getAllInstalledCampaigns,
  getInstalledCustomCampaigns,
  installCampaignPackage,
  removeCustomCampaign,
  isBuiltInCampaign,
} from '../src/engine/campaignStore';
import { OMEGA_CAMPAIGN, CITADEL_CAMPAIGN } from '../src/engine/defaultCampaigns';
import { CampaignPackage } from '../src/types/campaign';

test('campaignStore - exposes both built-in campaigns offline', () => {
  localStorage.clear();
  const all = getAllInstalledCampaigns();
  assert.ok(all.some(c => c.manifest.id === OMEGA_CAMPAIGN.manifest.id));
  assert.ok(all.some(c => c.manifest.id === CITADEL_CAMPAIGN.manifest.id));
  assert.equal(isBuiltInCampaign(OMEGA_CAMPAIGN.manifest.id), true);
  assert.equal(isBuiltInCampaign('custom_dlc_1'), false);
});

test('campaignStore - installs valid custom campaign and rejects invalid packages', () => {
  localStorage.clear();

  const invalidInstall = installCampaignPackage({ manifest: undefined } as any);
  assert.equal(invalidInstall.ok, false);
  assert.ok(invalidInstall.errors.length > 0);
  assert.equal(getInstalledCustomCampaigns().length, 0);

  const customPkg: CampaignPackage = {
    ...CITADEL_CAMPAIGN,
    manifest: {
      ...CITADEL_CAMPAIGN.manifest,
      id: 'custom_dlc_test',
      title: 'Custom Test DLC',
    },
  };

  const validInstall = installCampaignPackage(customPkg);
  assert.equal(validInstall.ok, true);
  assert.equal(getInstalledCustomCampaigns().length, 1);
  assert.ok(getAllInstalledCampaigns().some(c => c.manifest.id === 'custom_dlc_test'));
});

test('campaignStore - removes custom campaigns and protects built-ins', () => {
  localStorage.clear();
  assert.equal(removeCustomCampaign(OMEGA_CAMPAIGN.manifest.id), false);

  const customPkg: CampaignPackage = {
    ...CITADEL_CAMPAIGN,
    manifest: { ...CITADEL_CAMPAIGN.manifest, id: 'dlc_remove_me', title: 'Remove Me' },
  };
  installCampaignPackage(customPkg);
  assert.equal(removeCustomCampaign('dlc_remove_me'), true);
  assert.equal(getInstalledCustomCampaigns().length, 0);
});

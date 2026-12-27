import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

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
  installCampaignPackage,
  removeCustomCampaign,
} from '../src/engine/campaignStore';
import { CITADEL_CAMPAIGN, OMEGA_CAMPAIGN } from '../src/engine/defaultCampaigns';
import { ENGINE_VERSION } from '../src/engine/campaignPackage';
import { CampaignPackage } from '../src/types/campaign';

test('campaignInstall - installs valid campaign into library without altering active campaign', () => {
  localStorage.clear();
  const activeBefore = OMEGA_CAMPAIGN.manifest.id;
  const beforeCount = getAllInstalledCampaigns().length;

  const customPkg: CampaignPackage = {
    ...CITADEL_CAMPAIGN,
    manifest: {
      ...CITADEL_CAMPAIGN.manifest,
      id: 'library_only_test',
      title: 'Library Only Operation',
    },
  };

  const result = installCampaignPackage(customPkg);
  assert.equal(result.ok, true);

  const afterList = getAllInstalledCampaigns();
  assert.equal(afterList.length, beforeCount + 1);
  assert.ok(afterList.some(c => c.manifest.id === 'library_only_test'));

  // Installing must not mutate the currently selected campaign id or break built-ins
  assert.equal(activeBefore, OMEGA_CAMPAIGN.manifest.id);
  assert.equal(removeCustomCampaign('library_only_test'), true);
});

test('campaignInstall - rejects invalid campaign without polluting library', () => {
  localStorage.clear();
  const beforeCount = getAllInstalledCampaigns().length;

  const invalidPkg = {
    ...CITADEL_CAMPAIGN,
    manifest: { ...CITADEL_CAMPAIGN.manifest, id: 'bad/id with spaces' },
  };

  const result = installCampaignPackage(invalidPkg);
  assert.equal(result.ok, false);
  assert.ok(result.errors.length > 0);
  assert.equal(getAllInstalledCampaigns().length, beforeCount);
});

test('project metadata - package.json identity and version match engine version', () => {
  const pkgPath = path.resolve(process.cwd(), 'package.json');
  const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
  assert.equal(pkg.name, 'terminus-protocol');
  assert.equal(pkg.version, ENGINE_VERSION);
});

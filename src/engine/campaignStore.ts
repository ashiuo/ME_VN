import { CampaignPackage } from '../types/campaign';
import { DEFAULT_CAMPAIGNS } from './defaultCampaigns';
import { validateCampaignPackage } from './campaignPackage';

export const STORAGE_KEY_CAMPAIGNS = 'me_terminus_campaigns_v1';

/**
 * Loads user-installed portable campaigns from localStorage, strictly validating each.
 */
export function getInstalledCustomCampaigns(): CampaignPackage[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_CAMPAIGNS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(pkg => validateCampaignPackage(pkg).valid) as CampaignPackage[];
  } catch (err) {
    console.warn('Failed to load installed custom campaigns:', err);
    return [];
  }
}

/**
 * Returns all playable campaigns (built-in canonical campaigns + installed custom DLCs).
 */
export function getAllInstalledCampaigns(): CampaignPackage[] {
  const custom = getInstalledCustomCampaigns();
  const customIds = new Set(custom.map(c => c.manifest.id));
  const builtIn = DEFAULT_CAMPAIGNS.filter(c => !customIds.has(c.manifest.id));
  return [...builtIn, ...custom];
}

/**
 * Validates and installs (or updates) a portable CampaignPackage in localStorage.
 */
export function installCampaignPackage(pkg: CampaignPackage): {
  ok: boolean;
  errors: string[];
  warnings: string[];
} {
  const validation = validateCampaignPackage(pkg);
  if (!validation.valid) {
    return { ok: false, errors: validation.errors, warnings: validation.warnings };
  }

  try {
    const existing = getInstalledCustomCampaigns().filter(c => c.manifest.id !== pkg.manifest.id);
    const updated = [pkg, ...existing];
    localStorage.setItem(STORAGE_KEY_CAMPAIGNS, JSON.stringify(updated));
    return { ok: true, errors: [], warnings: validation.warnings };
  } catch (err: any) {
    return {
      ok: false,
      errors: [`Failed to persist campaign package: ${err?.message || 'Storage error'}`],
      warnings: validation.warnings,
    };
  }
}

/**
 * Removes a user-installed campaign by ID. Built-in campaigns cannot be removed.
 */
export function removeCustomCampaign(campaignId: string): boolean {
  try {
    const existing = getInstalledCustomCampaigns();
    const filtered = existing.filter(c => c.manifest.id !== campaignId);
    if (filtered.length === existing.length) return false;
    localStorage.setItem(STORAGE_KEY_CAMPAIGNS, JSON.stringify(filtered));
    return true;
  } catch {
    return false;
  }
}

export function isBuiltInCampaign(campaignId: string): boolean {
  return DEFAULT_CAMPAIGNS.some(c => c.manifest.id === campaignId);
}

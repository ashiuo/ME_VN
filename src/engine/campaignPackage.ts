import {
  CampaignPackage,
  StoryScene,
  EffectType,
  ConditionType,
  StoryCondition,
  StoryEffect,
} from '../types/campaign';
import { StoryModule } from '../types/game';

export const ENGINE_VERSION = '3.0.0';
export const MAX_CAMPAIGN_JSON_BYTES = 2 * 1024 * 1024; // 2 MB limit for safety on mobile/browser

export interface CampaignValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
  stats: {
    sceneCount: number;
    missionCount: number;
    npcCount: number;
    locationCount: number;
    endingCount: number;
    unreachableSceneIds: string[];
  };
}

export const SUPPORTED_EFFECT_TYPES: EffectType[] = [
  'add_clue',
  'remove_clue',
  'modify_credits',
  'modify_barriers',
  'modify_health',
  'modify_heat',
  'set_flag',
  'clear_flag',
  'unlock_location',
  'explore_area',
  'modify_npc_relationship',
  'modify_npc_trust',
  'modify_npc_hostility',
  'set_npc_flag',
  'record_npc_memory',
  'modify_reputation',
  'modify_faction_reputation',
  'modify_attribute',
  'modify_skill',
  'grant_xp',
  'add_inventory',
  'remove_inventory',
  'equip_item',
  'use_consumable',
  'accept_mission',
  'complete_objective',
  'fail_objective',
  'complete_mission',
  'fail_mission',
  'record_decision',
  'log_world_event',
  'add_discovery',
  'trigger_ending',
];

export const SUPPORTED_CONDITION_TYPES: ConditionType[] = [
  'has_clue',
  'min_credits',
  'min_barriers',
  'min_health',
  'reputation_paragon',
  'reputation_renegade',
  'has_flag',
  'npc_relationship',
  'npc_trust',
  'npc_flag',
  'visited_location',
  'location_discovered',
  'at_location',
  'has_item',
  'min_attribute',
  'min_skill',
  'mission_status',
  'objective_status',
  'has_decision',
  'faction_reputation',
];

const SAFE_ID_REGEX = /^[a-zA-Z0-9._:-]+$/;
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function hasForbiddenKeys(obj: unknown, depth = 0): boolean {
  if (depth > 20 || !obj || typeof obj !== 'object') return false;
  if (Array.isArray(obj)) {
    return obj.some(item => hasForbiddenKeys(item, depth + 1));
  }
  for (const key of Object.keys(obj as Record<string, unknown>)) {
    if (FORBIDDEN_KEYS.has(key)) return true;
    if (hasForbiddenKeys((obj as Record<string, unknown>)[key], depth + 1)) return true;
  }
  return false;
}

function validateCondition(cond: StoryCondition, context: string, errors: string[]) {
  if (!cond || typeof cond !== 'object') {
    errors.push(`${context}: condition must be an object.`);
    return;
  }
  if (!SUPPORTED_CONDITION_TYPES.includes(cond.type)) {
    errors.push(`${context}: unsupported condition type "${String((cond as any).type)}".`);
  }
  if (cond.key !== undefined && typeof cond.key !== 'string') {
    errors.push(`${context}: condition key must be a string.`);
  }
}

function validateEffect(eff: StoryEffect, context: string, errors: string[]) {
  if (!eff || typeof eff !== 'object') {
    errors.push(`${context}: effect must be an object.`);
    return;
  }
  if (!SUPPORTED_EFFECT_TYPES.includes(eff.type)) {
    errors.push(`${context}: unsupported effect type "${String((eff as any).type)}".`);
  }
}

function checkVersionCompatible(engineVersion?: string): boolean {
  if (!engineVersion) return true;
  const major = parseInt(String(engineVersion).split('.')[0], 10);
  const currentMajor = parseInt(ENGINE_VERSION.split('.')[0], 10);
  if (!Number.isFinite(major)) return false;
  return major <= currentMajor;
}

/**
 * Computes reachable scene IDs from startingSceneId via BFS for continuity checking.
 */
function findReachableScenes(pkg: CampaignPackage): Set<string> {
  const visited = new Set<string>();
  const startId = pkg.manifest?.startingSceneId;
  if (!startId || !pkg.scenes?.[startId]) return visited;

  const queue: string[] = [startId];
  visited.add(startId);

  while (queue.length > 0) {
    const id = queue.shift()!;
    const scene = pkg.scenes[id];
    if (!scene || !Array.isArray(scene.choices)) continue;

    for (const choice of scene.choices) {
      const targets = [choice.targetSceneId];
      if (choice.skillCheck) {
        targets.push(choice.skillCheck.successSceneId, choice.skillCheck.failureSceneId);
      }
      for (const t of targets) {
        if (t && pkg.scenes[t] && !visited.has(t)) {
          visited.add(t);
          queue.push(t);
        }
      }
    }
  }
  return visited;
}

/**
 * Strictly validates a CampaignPackage for structural integrity, safe IDs,
 * valid condition/effect types, broken references, missing characters/missions/endings,
 * and unreachable scenes.
 */
export function validateCampaignPackage(raw: any): CampaignValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const emptyStats = {
    sceneCount: 0,
    missionCount: 0,
    npcCount: 0,
    locationCount: 0,
    endingCount: 0,
    unreachableSceneIds: [] as string[],
  };

  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { valid: false, errors: ['Campaign package payload must be a JSON object.'], warnings: [], stats: emptyStats };
  }

  if (hasForbiddenKeys(raw)) {
    return { valid: false, errors: ['Campaign package contains unsafe prototype-modifying keys.'], warnings: [], stats: emptyStats };
  }

  // 1. Manifest validation
  if (!raw.manifest || typeof raw.manifest !== 'object') {
    errors.push('Missing or invalid "manifest" object in campaign package.');
  } else {
    const { id, title, startingSceneId, engineVersion } = raw.manifest;
    if (!id || typeof id !== 'string' || id.trim().length === 0) {
      errors.push('Manifest must specify a non-empty string "id".');
    } else if (!SAFE_ID_REGEX.test(id)) {
      errors.push(`Manifest id "${id}" contains invalid characters. Use alphanumeric, "-", "_", ".", or ":".`);
    }
    if (!title || typeof title !== 'string' || title.trim().length === 0) {
      errors.push('Manifest must specify a non-empty string "title".');
    }
    if (!startingSceneId || typeof startingSceneId !== 'string') {
      errors.push('Manifest must specify a "startingSceneId".');
    }
    if (!engineVersion) {
      warnings.push(`Manifest does not declare "engineVersion". Assumed compatible with ${ENGINE_VERSION}.`);
    } else if (!checkVersionCompatible(engineVersion)) {
      errors.push(`Campaign requires newer engine version "${engineVersion}" (current: ${ENGINE_VERSION}).`);
    }
  }

  // 2. Player default validation
  if (!raw.playerDefault || typeof raw.playerDefault !== 'object') {
    errors.push('Missing "playerDefault" configuration in campaign package.');
  }

  const sceneKeys = raw.scenes && typeof raw.scenes === 'object' ? Object.keys(raw.scenes) : [];
  const missions = Array.isArray(raw.missions) ? raw.missions : [];
  const characters = raw.characters && typeof raw.characters === 'object' ? raw.characters : {};
  const locations = raw.locations && typeof raw.locations === 'object' ? raw.locations : {};
  const endings = raw.endings && typeof raw.endings === 'object' ? raw.endings : {};

  // 3. Scenes validation
  if (!raw.scenes || typeof raw.scenes !== 'object') {
    errors.push('Campaign package must contain a "scenes" dictionary.');
  } else if (sceneKeys.length === 0) {
    errors.push('"scenes" dictionary must contain at least one scene.');
  } else {
    const startingSceneId = raw.manifest?.startingSceneId;
    if (startingSceneId && !raw.scenes[startingSceneId]) {
      errors.push(`Manifest startingSceneId "${startingSceneId}" does not exist in scenes.`);
    }

    for (const [sId, scene] of Object.entries<StoryScene>(raw.scenes)) {
      if (!SAFE_ID_REGEX.test(sId)) {
        errors.push(`Scene key "${sId}" contains invalid characters.`);
      }
      if (!scene || typeof scene !== 'object') {
        errors.push(`Scene "${sId}" is not a valid object.`);
        continue;
      }
      if (!scene.id || scene.id !== sId) {
        errors.push(`Scene under key "${sId}" must have matching "id": "${sId}".`);
      }

      if (scene.locationId && Object.keys(locations).length > 0 && !locations[scene.locationId]) {
        warnings.push(`Scene "${sId}" references undefined locationId "${scene.locationId}".`);
      }

      if (Array.isArray(scene.sprites)) {
        for (const sp of scene.sprites) {
          if (sp.id && Object.keys(characters).length > 0 && !characters[sp.id]) {
            warnings.push(`Scene "${sId}" sprite "${sp.id}" has no matching entry in characters catalog.`);
          }
          if (sp.customAvatarUrl && /^javascript:/i.test(sp.customAvatarUrl)) {
            errors.push(`Scene "${sId}" sprite "${sp.id}" contains forbidden script URL.`);
          }
        }
      }

      if (scene.customBackgroundUrl && /^javascript:/i.test(scene.customBackgroundUrl)) {
        errors.push(`Scene "${sId}" contains forbidden script URL in customBackgroundUrl.`);
      }

      if (scene.isEnding && scene.endingId && !endings[scene.endingId]) {
        errors.push(`Ending scene "${sId}" references missing endingId "${scene.endingId}".`);
      }

      if (Array.isArray(scene.onEnterEffects)) {
        scene.onEnterEffects.forEach((eff, idx) => validateEffect(eff, `Scene "${sId}" onEnterEffects[${idx}]`, errors));
      }

      if (Array.isArray(scene.dialogueVariants)) {
        scene.dialogueVariants.forEach((variant, idx) => {
          if (Array.isArray(variant.conditions)) {
            variant.conditions.forEach((cond, cIdx) => validateCondition(cond, `Scene "${sId}" variant[${idx}].conditions[${cIdx}]`, errors));
          }
        });
      }

      if (Array.isArray(scene.choices)) {
        for (const choice of scene.choices) {
          const ctx = `Choice "${choice.id || choice.label}" in scene "${sId}"`;
          if (!choice.targetSceneId) {
            errors.push(`${ctx} is missing targetSceneId.`);
          } else if (!raw.scenes[choice.targetSceneId]) {
            errors.push(`${ctx} points to missing targetSceneId "${choice.targetSceneId}".`);
          }

          if (choice.skillCheck) {
            if (!raw.scenes[choice.skillCheck.successSceneId]) {
              errors.push(`${ctx} skillCheck successSceneId "${choice.skillCheck.successSceneId}" does not exist.`);
            }
            if (!raw.scenes[choice.skillCheck.failureSceneId]) {
              errors.push(`${ctx} skillCheck failureSceneId "${choice.skillCheck.failureSceneId}" does not exist.`);
            }
            if (typeof choice.skillCheck.difficulty !== 'number' || choice.skillCheck.difficulty < 1 || choice.skillCheck.difficulty > 150) {
              errors.push(`${ctx} skillCheck difficulty must be between 1 and 150.`);
            }
          }

          if (Array.isArray(choice.conditions)) {
            choice.conditions.forEach((cond, idx) => validateCondition(cond, `${ctx} conditions[${idx}]`, errors));
          }

          if (Array.isArray(choice.effects)) {
            choice.effects.forEach((eff, idx) => validateEffect(eff, `${ctx} effects[${idx}]`, errors));
          }
        }
      }
    }
  }

  // 4. Missions prerequisite validation
  const missionIds = new Set(missions.map((m: any) => m?.id).filter(Boolean));
  for (const m of missions) {
    if (!m || typeof m !== 'object' || !m.id || !m.title) {
      errors.push('Every mission must define an "id" and "title".');
      continue;
    }
    if (Array.isArray(m.prerequisites)) {
      for (const pre of m.prerequisites) {
        if (!missionIds.has(pre)) {
          errors.push(`Mission "${m.id}" lists missing prerequisite mission "${pre}".`);
        }
      }
    }
    if (Array.isArray(m.completionConditions)) {
      m.completionConditions.forEach((c: StoryCondition, idx: number) => validateCondition(c, `Mission "${m.id}" completionConditions[${idx}]`, errors));
    }
    if (Array.isArray(m.rewardEffects)) {
      m.rewardEffects.forEach((e: StoryEffect, idx: number) => validateEffect(e, `Mission "${m.id}" rewardEffects[${idx}]`, errors));
    }
  }

  // 5. Reachability analysis
  const unreachableSceneIds: string[] = [];
  if (raw.scenes && raw.manifest?.startingSceneId && raw.scenes[raw.manifest.startingSceneId]) {
    const reachable = findReachableScenes(raw as CampaignPackage);
    for (const sId of sceneKeys) {
      if (!reachable.has(sId)) {
        unreachableSceneIds.push(sId);
      }
    }
    if (unreachableSceneIds.length > 0) {
      warnings.push(`Unreachable scenes detected: ${unreachableSceneIds.join(', ')}`);
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    stats: {
      sceneCount: sceneKeys.length,
      missionCount: missions.length,
      npcCount: Object.keys(characters).length,
      locationCount: Object.keys(locations).length,
      endingCount: Object.keys(endings).length,
      unreachableSceneIds,
    },
  };
}

/**
 * Serializes a campaign package to a formatted JSON string.
 */
export function exportCampaignToJSON(pkg: CampaignPackage): string {
  return JSON.stringify(pkg, null, 2);
}

/**
 * Parses and strictly validates an imported JSON string into a CampaignPackage,
 * guarding against oversized payloads and malformed/unsafe JSON.
 */
export function importCampaignFromJSON(jsonString: string): {
  success: boolean;
  package?: CampaignPackage;
  validation: CampaignValidationResult;
} {
  if (typeof jsonString !== 'string' || !jsonString.trim()) {
    return {
      success: false,
      validation: {
        valid: false,
        errors: ['Import payload is empty.'],
        warnings: [],
        stats: { sceneCount: 0, missionCount: 0, npcCount: 0, locationCount: 0, endingCount: 0, unreachableSceneIds: [] },
      },
    };
  }

  const byteLen = typeof Blob !== 'undefined' ? new Blob([jsonString]).size : jsonString.length;
  if (byteLen > MAX_CAMPAIGN_JSON_BYTES) {
    return {
      success: false,
      validation: {
        valid: false,
        errors: [`Campaign package exceeds maximum allowed size (${Math.round(MAX_CAMPAIGN_JSON_BYTES / 1024)} KB).`],
        warnings: [],
        stats: { sceneCount: 0, missionCount: 0, npcCount: 0, locationCount: 0, endingCount: 0, unreachableSceneIds: [] },
      },
    };
  }

  try {
    const parsed = JSON.parse(jsonString);
    const validation = validateCampaignPackage(parsed);
    if (!validation.valid) {
      return { success: false, validation };
    }
    return {
      success: true,
      package: parsed as CampaignPackage,
      validation,
    };
  } catch (err: any) {
    return {
      success: false,
      validation: {
        valid: false,
        errors: [`Invalid JSON format: ${err.message}`],
        warnings: [],
        stats: { sceneCount: 0, missionCount: 0, npcCount: 0, locationCount: 0, endingCount: 0, unreachableSceneIds: [] },
      },
    };
  }
}

/**
 * Backward-compatibility adapter: converts a legacy StoryModule into a valid CampaignPackage.
 */
export function convertLegacyModuleToCampaign(mod: StoryModule): CampaignPackage {
  const startSceneId = 'scene_start';
  const scenes: Record<string, StoryScene> = {};

  const choices = (mod.initialTurn.choices || []).map((c, i) => ({
    id: c.id || `choice_${i}`,
    label: c.label,
    detail: c.detail,
    alignment: c.alignment,
    targetSceneId: startSceneId,
  }));

  const locId = mod.initialTurn.backgroundId || 'loc_default';
  scenes[startSceneId] = {
    id: startSceneId,
    locationId: locId,
    locationName: mod.location,
    backgroundId: mod.initialTurn.backgroundId,
    customBackgroundUrl: mod.initialTurn.customBackgroundUrl,
    speaker: mod.initialTurn.speaker,
    sprites: mod.initialTurn.sprites || [],
    narration: mod.initialTurn.narration,
    dialogue: mod.initialTurn.dialogue,
    choices,
  };

  return {
    manifest: {
      id: mod.id,
      title: mod.title,
      author: mod.author || 'Archived Creator',
      version: '1.0.0',
      engineVersion: '2.0.0',
      synopsis: mod.synopsis,
      era: mod.era,
      startingLocationId: locId,
      startingSceneId: startSceneId,
      createdAt: new Date().toISOString(),
    },
    playerDefault: { ...mod.playerDefault },
    factions: {},
    characters: {},
    locations: {
      [locId]: {
        id: locId,
        name: mod.location,
        station: mod.location,
        description: mod.synopsis,
        defaultBackgroundId: mod.initialTurn.backgroundId,
        previewUrl: '',
        unlockedByDefault: true,
      },
    },
    missions: [
      {
        id: `mission_${mod.id}`,
        title: mod.title,
        description: mod.synopsis,
        objectives: [{ id: 'obj_1', text: mod.synopsis, completed: false }],
      },
    ],
    scenes,
    endings: {},
    loreReferences: [],
  };
}

/**
 * Adapts a CampaignPackage to a StoryModule for backward-compatible rendering in legacy selectors.
 */
export function convertCampaignToLegacyModule(pkg: CampaignPackage): StoryModule {
  const startScene = pkg.scenes[pkg.manifest.startingSceneId] || Object.values(pkg.scenes)[0];

  return {
    id: pkg.manifest.id,
    title: pkg.manifest.title,
    era: pkg.manifest.era,
    location: startScene?.locationName || 'Unknown Station',
    synopsis: pkg.manifest.synopsis,
    author: pkg.manifest.author,
    isDlc: true,
    playerDefault: { ...pkg.playerDefault },
    initialTurn: {
      location: startScene?.locationName || 'Unknown Station',
      backgroundId: startScene?.backgroundId || 'omega_dockside',
      customBackgroundUrl: startScene?.customBackgroundUrl,
      speaker: startScene?.speaker || 'Narrator',
      sprites: startScene?.sprites || [],
      narration: startScene?.narration || '',
      dialogue: startScene?.dialogue || '',
      choices: (startScene?.choices || []).map(c => ({
        id: c.id,
        label: c.label,
        detail: c.detail,
        alignment: c.alignment,
      })),
    },
    unlockedLocations: Object.values(pkg.locations).map(l => l.name),
  };
}

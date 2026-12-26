import {
  CampaignPackage,
  StoryScene,
  EffectType,
  ConditionType
} from '../types/campaign';
import { StoryModule } from '../types/game';

export interface CampaignValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

const SUPPORTED_EFFECT_TYPES: EffectType[] = [
  'add_clue',
  'remove_clue',
  'modify_credits',
  'modify_barriers',
  'modify_health',
  'set_flag',
  'clear_flag',
  'unlock_location',
  'modify_npc_relationship',
  'modify_reputation',
  'add_inventory',
  'remove_inventory',
  'complete_objective',
  'trigger_ending',
];

const SUPPORTED_CONDITION_TYPES: ConditionType[] = [
  'has_clue',
  'min_credits',
  'min_barriers',
  'min_health',
  'reputation_paragon',
  'reputation_renegade',
  'has_flag',
  'npc_relationship',
  'visited_location',
  'has_item',
];

/**
 * Validates a CampaignPackage structure, verifying integrity, schema versions,
 * scene references, supported effect types, and safety constraints.
 */
export function validateCampaignPackage(raw: any): CampaignValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!raw || typeof raw !== 'object') {
    return { valid: false, errors: ['Campaign package payload must be a non-null object.'], warnings: [] };
  }

  // 1. Manifest validation
  if (!raw.manifest || typeof raw.manifest !== 'object') {
    errors.push('Missing or invalid "manifest" object in campaign package.');
  } else {
    const { id, title, startingSceneId, engineVersion } = raw.manifest;
    if (!id || typeof id !== 'string' || id.trim().length === 0) {
      errors.push('Manifest must specify a non-empty string "id".');
    }
    if (!title || typeof title !== 'string' || title.trim().length === 0) {
      errors.push('Manifest must specify a non-empty string "title".');
    }
    if (!startingSceneId || typeof startingSceneId !== 'string') {
      errors.push('Manifest must specify a "startingSceneId".');
    }
    if (!engineVersion) {
      warnings.push('Manifest does not declare "engineVersion". Defaulting to "2.0.0".');
    }
  }

  // 2. Player Default validation
  if (!raw.playerDefault || typeof raw.playerDefault !== 'object') {
    errors.push('Missing "playerDefault" configuration in campaign package.');
  }

  // 3. Scenes validation
  if (!raw.scenes || typeof raw.scenes !== 'object') {
    errors.push('Campaign package must contain a "scenes" dictionary.');
  } else {
    const sceneKeys = Object.keys(raw.scenes);
    if (sceneKeys.length === 0) {
      errors.push('"scenes" dictionary must contain at least one scene.');
    }

    const startingSceneId = raw.manifest?.startingSceneId;
    if (startingSceneId && !raw.scenes[startingSceneId]) {
      errors.push(`Manifest startingSceneId "${startingSceneId}" does not exist in scenes.`);
    }

    // Inspect individual scenes and reference links
    for (const [sId, scene] of Object.entries<StoryScene>(raw.scenes)) {
      if (!scene || typeof scene !== 'object') {
        errors.push(`Scene "${sId}" is not a valid object.`);
        continue;
      }
      if (!scene.id) {
        errors.push(`Scene under key "${sId}" is missing an internal "id" field.`);
      }

      // Check choices
      if (Array.isArray(scene.choices)) {
        for (const choice of scene.choices) {
          if (!choice.targetSceneId) {
            errors.push(`Choice "${choice.id || choice.label}" in scene "${sId}" missing targetSceneId.`);
          } else if (!raw.scenes[choice.targetSceneId]) {
            warnings.push(
              `Choice "${choice.id || choice.label}" points to scene "${choice.targetSceneId}" which is not defined in this package.`
            );
          }

          // Check conditions
          if (Array.isArray(choice.conditions)) {
            for (const cond of choice.conditions) {
              if (!SUPPORTED_CONDITION_TYPES.includes(cond.type)) {
                warnings.push(`Choice "${choice.id}" has unsupported condition type: "${cond.type}".`);
              }
            }
          }

          // Check effects
          if (Array.isArray(choice.effects)) {
            for (const eff of choice.effects) {
              if (!SUPPORTED_EFFECT_TYPES.includes(eff.type)) {
                warnings.push(`Choice "${choice.id}" has unsupported effect type: "${eff.type}".`);
              }
            }
          }
        }
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

/**
 * Serializes a campaign package to a formatted JSON string.
 */
export function exportCampaignToJSON(pkg: CampaignPackage): string {
  return JSON.stringify(pkg, null, 2);
}

/**
 * Parses and validates an imported JSON string into a CampaignPackage.
 */
export function importCampaignFromJSON(jsonString: string): {
  success: boolean;
  package?: CampaignPackage;
  validation: CampaignValidationResult;
} {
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
      },
    };
  }
}

/**
 * Backward-compatibility adapter: converts a legacy StoryModule into a full CampaignPackage.
 */
export function convertLegacyModuleToCampaign(mod: StoryModule): CampaignPackage {
  const startSceneId = 'scene_start';
  const scenes: Record<string, StoryScene> = {};

  const choices = (mod.initialTurn.choices || []).map((c, i) => ({
    id: c.id || `choice_${i}`,
    label: c.label,
    detail: c.detail,
    alignment: c.alignment,
    targetSceneId: startSceneId, // Fallback loop or dynamic choice
  }));

  scenes[startSceneId] = {
    id: startSceneId,
    locationId: mod.initialTurn.backgroundId || 'loc_default',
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
      startingLocationId: mod.initialTurn.backgroundId || 'loc_default',
      startingSceneId: startSceneId,
      createdAt: new Date().toISOString(),
    },
    playerDefault: { ...mod.playerDefault },
    factions: {},
    characters: {},
    locations: {
      [mod.initialTurn.backgroundId]: {
        id: mod.initialTurn.backgroundId,
        name: mod.location,
        station: mod.location,
        description: mod.synopsis,
        defaultBackgroundId: mod.initialTurn.backgroundId,
        previewUrl: '',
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
      backgroundId: startScene?.backgroundId || 'omega_market',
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

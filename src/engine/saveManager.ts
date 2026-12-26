import { GameState } from '../types/game';
import { LoadSlotResult, SaveContainer, SaveSlot } from '../types/campaign';
import { validateAndRepairGameState } from './stateValidator';

export const STORAGE_KEY_V3 = 'me_terminus_saves_v3';
export const STORAGE_KEY_V2_LEGACY = 'me_terminus_saves_v2';
export const STORAGE_KEY_V1_LEGACY = 'me_terminus_save_v1';
export const CURRENT_SAVE_VERSION = 3;
export const MAX_CORRUPT_BACKUPS = 3;

export const DEFAULT_SLOTS = ['slot_1', 'slot_2', 'slot_3', 'autosave'] as const;
export type SupportedSlotId = typeof DEFAULT_SLOTS[number] | (string & {});

function backupCorruptPayload(container: SaveContainer | null, storageKey: string, raw: string, reason: string): string {
  const backupKey = `${storageKey}_corrupt_${Date.now()}`;
  try {
    localStorage.setItem(backupKey, raw.slice(0, 120000));
  } catch {
    // Storage quota full; ignore secondary backup write
  }
  if (container) {
    const list = container.corruptBackups ? [...container.corruptBackups] : [];
    list.push({ key: backupKey, timestamp: Date.now(), raw: raw.slice(0, 8000), reason });
    container.corruptBackups = list.slice(-MAX_CORRUPT_BACKUPS);
  }
  return backupKey;
}

/**
 * Explicit migration from v1 (single raw GameState) to v3 SaveContainer.
 */
function migrateV1ToV3(parsedLegacy: any): SaveContainer {
  const migratedSlot: SaveSlot = {
    slotId: 'slot_1',
    timestamp: Date.now(),
    label: 'Migrated Mission Record (v1→v3)',
    version: CURRENT_SAVE_VERSION,
    campaignId: parsedLegacy.campaignId || parsedLegacy.missionId || 'missing_pilgrim_omega',
    campaignTitle: parsedLegacy.missionTitle || 'The Missing Pilgrim',
    campaignVersion: parsedLegacy.campaignVersion || '1.0.0',
    locationName: parsedLegacy.currentLocation || 'Omega Station',
    sceneId: parsedLegacy.activeSceneId || 'legacy_scene',
    barriers: typeof parsedLegacy.barriers === 'number' ? parsedLegacy.barriers : 100,
    health: typeof parsedLegacy.health === 'number' ? parsedLegacy.health : 100,
    credits: typeof parsedLegacy.credits === 'number' ? parsedLegacy.credits : 1000,
    isAutosave: false,
    state: { ...parsedLegacy, saveSchemaVersion: CURRENT_SAVE_VERSION },
  };
  return {
    version: CURRENT_SAVE_VERSION,
    activeSlotId: 'slot_1',
    slots: { slot_1: migratedSlot },
    corruptBackups: [],
  };
}

/**
 * Explicit migration from v2 SaveContainer to v3 SaveContainer.
 */
function migrateV2ToV3(parsedV2: any): SaveContainer {
  const slots: Record<string, SaveSlot> = {};
  for (const [id, slot] of Object.entries<any>(parsedV2.slots || {})) {
    if (!slot || typeof slot !== 'object' || !slot.state) continue;
    slots[id] = {
      slotId: id,
      timestamp: typeof slot.timestamp === 'number' ? slot.timestamp : Date.now(),
      label: typeof slot.label === 'string' ? slot.label : id,
      version: CURRENT_SAVE_VERSION,
      campaignId: slot.campaignId || slot.state?.missionId || 'unknown',
      campaignTitle: slot.campaignTitle || slot.state?.missionTitle || 'Unknown Campaign',
      campaignVersion: slot.campaignVersion || slot.state?.campaignVersion || '1.0.0',
      locationName: slot.locationName || slot.state?.currentLocation || 'Unknown',
      sceneId: slot.sceneId || slot.state?.activeSceneId || 'scene_start',
      barriers: typeof slot.barriers === 'number' ? slot.barriers : 100,
      health: typeof slot.health === 'number' ? slot.health : 100,
      credits: typeof slot.credits === 'number' ? slot.credits : 0,
      isAutosave: id === 'autosave' || Boolean(slot.isAutosave),
      activeMissionCount: Object.values<any>(slot.state?.missionStates || {}).filter(m => m?.status === 'active').length,
      endingId: slot.state?.reachedEndingId,
      state: { ...slot.state, saveSchemaVersion: CURRENT_SAVE_VERSION },
    };
  }
  return {
    version: CURRENT_SAVE_VERSION,
    activeSlotId: typeof parsedV2.activeSlotId === 'string' ? parsedV2.activeSlotId : 'slot_1',
    slots,
    corruptBackups: [],
  };
}

/**
 * Retrieves the root SaveContainer from localStorage with explicit v2->v3 and v1->v3 migration,
 * preserving corrupt payloads under backup keys rather than silently overwriting them.
 */
export function getSaveContainer(): SaveContainer {
  // 1. Attempt v3 load
  try {
    const rawV3 = localStorage.getItem(STORAGE_KEY_V3);
    if (rawV3) {
      const parsed = JSON.parse(rawV3);
      if (parsed && typeof parsed === 'object' && parsed.version === CURRENT_SAVE_VERSION && parsed.slots && typeof parsed.slots === 'object') {
        return parsed as SaveContainer;
      }
      backupCorruptPayload(null, STORAGE_KEY_V3, rawV3, 'Schema version mismatch or missing slots object');
    }
  } catch (err: any) {
    const rawV3 = localStorage.getItem(STORAGE_KEY_V3) || '';
    if (rawV3) {
      backupCorruptPayload(null, STORAGE_KEY_V3, rawV3, `JSON parse error: ${err?.message || 'corrupt'}`);
    }
    console.warn('Failed to parse saves v3; preserving backup and checking legacy migrations:', err?.message || err);
  }

  // 2. Attempt v2 -> v3 migration
  try {
    const rawV2 = localStorage.getItem(STORAGE_KEY_V2_LEGACY);
    if (rawV2) {
      const parsedV2 = JSON.parse(rawV2);
      if (parsedV2 && typeof parsedV2 === 'object' && parsedV2.version === 2 && parsedV2.slots) {
        const migrated = migrateV2ToV3(parsedV2);
        localStorage.setItem(STORAGE_KEY_V3, JSON.stringify(migrated));
        return migrated;
      }
    }
  } catch (err: any) {
    const rawV2 = localStorage.getItem(STORAGE_KEY_V2_LEGACY) || '';
    if (rawV2) {
      backupCorruptPayload(null, STORAGE_KEY_V2_LEGACY, rawV2, `v2 parse error: ${err?.message || 'corrupt'}`);
    }
    console.warn('Failed to parse saves v2, checking v1 migration:', err?.message || err);
  }

  // 3. Attempt v1 -> v3 migration
  try {
    const legacy = localStorage.getItem(STORAGE_KEY_V1_LEGACY);
    if (legacy) {
      const parsedLegacy = JSON.parse(legacy);
      if (parsedLegacy && typeof parsedLegacy === 'object' && (parsedLegacy.missionId || parsedLegacy.currentTurn)) {
        const migrated = migrateV1ToV3(parsedLegacy);
        localStorage.setItem(STORAGE_KEY_V3, JSON.stringify(migrated));
        return migrated;
      }
    }
  } catch (err: any) {
    console.warn('Legacy v1 migration check failed:', err?.message || err);
  }

  return {
    version: CURRENT_SAVE_VERSION,
    activeSlotId: 'slot_1',
    slots: {},
    corruptBackups: [],
  };
}

/**
 * Persists a GameState to a designated slot (manual or autosave) with metadata & validation.
 * Refuses to write invalid state objects over an existing valid save.
 */
export function saveToSlot(
  slotId: SupportedSlotId,
  gameState: GameState,
  customLabel?: string
): boolean {
  if (!gameState || typeof gameState !== 'object' || !gameState.player || !gameState.currentTurn) {
    console.error(`Refusing to overwrite slot "${slotId}" with invalid GameState.`);
    return false;
  }

  try {
    const container = getSaveContainer();
    const isAutosave = slotId === 'autosave' || slotId.startsWith('autosave_');
    const cleanLabel =
      customLabel?.trim().slice(0, 80) ||
      `${isAutosave ? 'Autosave · ' : ''}${gameState.missionTitle} — ${gameState.currentLocation}`;

    const activeMissionCount = Object.values(gameState.missionStates || {}).filter(m => m.status === 'active').length;

    const slotData: SaveSlot = {
      slotId,
      timestamp: Date.now(),
      label: cleanLabel,
      version: CURRENT_SAVE_VERSION,
      campaignId: gameState.campaignId || gameState.missionId || 'unknown_campaign',
      campaignTitle: gameState.missionTitle || 'Unknown Campaign',
      campaignVersion: gameState.campaignVersion || '1.0.0',
      locationName: gameState.currentLocation || 'Unknown Location',
      sceneId: gameState.activeSceneId || 'current_turn',
      barriers: Math.max(0, Math.min(100, Math.round(gameState.barriers))),
      health: Math.max(0, Math.min(100, Math.round(gameState.health))),
      credits: Math.max(0, Math.round(gameState.credits)),
      isAutosave,
      activeMissionCount,
      endingId: gameState.reachedEndingId,
      state: { ...gameState, saveSchemaVersion: CURRENT_SAVE_VERSION },
    };

    container.slots[slotId] = slotData;
    if (!isAutosave) {
      container.activeSlotId = slotId;
    }

    localStorage.setItem(STORAGE_KEY_V3, JSON.stringify(container));
    // Keep v2 mirror for older tools reading v2 key
    try {
      localStorage.setItem(STORAGE_KEY_V2_LEGACY, JSON.stringify({ ...container, version: 2 }));
    } catch {
      // Ignore quota issue on mirror
    }
    return true;
  } catch (err) {
    console.error(`Failed to save to slot ${slotId}:`, err);
    return false;
  }
}

/**
 * Convenience autosave scoped to the active campaign without clobbering manual slots.
 */
export function saveAutosave(gameState: GameState): boolean {
  const campaignSlot = gameState.campaignId ? `autosave_${gameState.campaignId}` : 'autosave';
  const ok1 = saveToSlot('autosave', gameState, `Autosave · ${gameState.missionTitle}`);
  if (campaignSlot !== 'autosave') {
    saveToSlot(campaignSlot, gameState, `Autosave · ${gameState.missionTitle}`);
  }
  return ok1;
}

/**
 * Detailed slot loader that validates structure, reports repairs, and preserves corrupted saves.
 */
export function loadFromSlotDetailed(slotId: string, fallbackState: GameState): LoadSlotResult {
  try {
    const container = getSaveContainer();
    const slot = container.slots[slotId];
    if (!slot) {
      return { status: 'missing', state: null, warnings: [], error: `Save slot "${slotId}" is empty.` };
    }
    if (!slot.state || typeof slot.state !== 'object') {
      const backupKey = backupCorruptPayload(container, `${STORAGE_KEY_V3}_${slotId}`, JSON.stringify(slot), 'Missing state object');
      return {
        status: 'corrupted',
        state: null,
        slot,
        warnings: [],
        error: `Save slot "${slotId}" is corrupted and could not be loaded. Original data preserved.`,
        backupKey,
      };
    }

    const warnings: string[] = [];
    const raw = slot.state;
    let repaired = false;

    if (typeof raw.barriers !== 'number' || !Number.isFinite(raw.barriers) || raw.barriers < 0 || raw.barriers > 100) {
      warnings.push('Barriers value was out of bounds and clamped safely.');
      repaired = true;
    }
    if (typeof raw.health !== 'number' || !Number.isFinite(raw.health) || raw.health < 0 || raw.health > 100) {
      warnings.push('Health value was out of bounds and clamped safely.');
      repaired = true;
    }
    if (typeof raw.credits !== 'number' || !Number.isFinite(raw.credits) || raw.credits < 0) {
      warnings.push('Credits balance was invalid and repaired safely.');
      repaired = true;
    }
    if (!raw.currentTurn || typeof raw.currentTurn !== 'object') {
      warnings.push('Current turn snapshot was missing and restored from campaign default.');
      repaired = true;
    }
    if (!raw.player || typeof raw.player !== 'object') {
      warnings.push('Player dossier was missing and restored safely.');
      repaired = true;
    }

    const validatedState = validateAndRepairGameState(raw, fallbackState);
    return {
      status: repaired ? 'repaired' : 'ok',
      state: validatedState,
      slot,
      warnings,
    };
  } catch (err: any) {
    return {
      status: 'corrupted',
      state: null,
      warnings: [],
      error: `Failed to load slot "${slotId}": ${err?.message || 'Unknown error'}`,
    };
  }
}

/**
 * Loads a GameState from a specified slot, passing through validation & repair.
 */
export function loadFromSlot(slotId: string, fallbackState: GameState): GameState | null {
  const result = loadFromSlotDetailed(slotId, fallbackState);
  return result.state;
}

/**
 * Deletes a designated save slot.
 */
export function deleteSlot(slotId: string): boolean {
  try {
    const container = getSaveContainer();
    if (container.slots[slotId]) {
      delete container.slots[slotId];
      localStorage.setItem(STORAGE_KEY_V3, JSON.stringify(container));
      return true;
    }
    return false;
  } catch (err) {
    console.error(`Failed to delete slot ${slotId}:`, err);
    return false;
  }
}

/**
 * Returns a list of all slots sorted by recency, optionally filtered to a specific campaignId.
 */
export function getSlotList(campaignId?: string): SaveSlot[] {
  const container = getSaveContainer();
  return Object.values(container.slots)
    .filter(slot => !campaignId || slot.campaignId === campaignId)
    .sort((a, b) => b.timestamp - a.timestamp);
}

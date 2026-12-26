import { GameState } from '../types/game';
import { SaveContainer, SaveSlot } from '../types/campaign';
import { validateAndRepairGameState } from './stateValidator';

export const STORAGE_KEY_V2 = 'me_terminus_saves_v2';
export const STORAGE_KEY_V1_LEGACY = 'me_terminus_save_v1';
export const CURRENT_SAVE_VERSION = 2;

export const DEFAULT_SLOTS = ['slot_1', 'slot_2', 'slot_3', 'autosave'] as const;
export type SupportedSlotId = typeof DEFAULT_SLOTS[number] | (string & {});

/**
 * Retrieves the root SaveContainer from localStorage, with automatic migration from v1
 * and corruption safety fallback.
 */
export function getSaveContainer(): SaveContainer {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_V2);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && parsed.version === CURRENT_SAVE_VERSION && parsed.slots) {
        return parsed as SaveContainer;
      }
    }
  } catch (err) {
    console.warn('Failed to parse saves v2, checking fallback or migration:', err);
  }

  // Check for v1 migration
  try {
    const legacy = localStorage.getItem(STORAGE_KEY_V1_LEGACY);
    if (legacy) {
      const parsedLegacy = JSON.parse(legacy);
      if (parsedLegacy && typeof parsedLegacy === 'object') {
        const migratedSlot: SaveSlot = {
          slotId: 'slot_1',
          timestamp: Date.now(),
          label: 'Migrated Mission Record',
          version: CURRENT_SAVE_VERSION,
          campaignId: parsedLegacy.missionId || 'missing_pilgrim_omega',
          campaignTitle: parsedLegacy.missionTitle || 'The Missing Pilgrim',
          locationName: parsedLegacy.currentLocation || 'Omega Station',
          sceneId: parsedLegacy.activeSceneId || 'legacy_scene',
          barriers: typeof parsedLegacy.barriers === 'number' ? parsedLegacy.barriers : 100,
          health: typeof parsedLegacy.health === 'number' ? parsedLegacy.health : 100,
          credits: typeof parsedLegacy.credits === 'number' ? parsedLegacy.credits : 1000,
          state: parsedLegacy,
        };

        const newContainer: SaveContainer = {
          version: CURRENT_SAVE_VERSION,
          activeSlotId: 'slot_1',
          slots: {
            slot_1: migratedSlot,
          },
        };

        localStorage.setItem(STORAGE_KEY_V2, JSON.stringify(newContainer));
        return newContainer;
      }
    }
  } catch (err) {
    console.warn('Legacy migration check failed:', err);
  }

  // Return empty container
  return {
    version: CURRENT_SAVE_VERSION,
    activeSlotId: 'slot_1',
    slots: {},
  };
}

/**
 * Saves a GameState to a designated slot with full metadata and validation.
 */
export function saveToSlot(
  slotId: SupportedSlotId,
  gameState: GameState,
  customLabel?: string
): boolean {
  try {
    const container = getSaveContainer();
    const cleanLabel = customLabel?.trim() || `${gameState.missionTitle} - ${gameState.currentLocation}`;

    const slotData: SaveSlot = {
      slotId,
      timestamp: Date.now(),
      label: cleanLabel,
      version: CURRENT_SAVE_VERSION,
      campaignId: gameState.campaignId || gameState.missionId || 'unknown_campaign',
      campaignTitle: gameState.missionTitle || 'Unknown Campaign',
      locationName: gameState.currentLocation || 'Unknown Location',
      sceneId: gameState.activeSceneId || 'current_turn',
      barriers: gameState.barriers,
      health: gameState.health,
      credits: gameState.credits,
      state: gameState,
    };

    container.slots[slotId] = slotData;
    container.activeSlotId = slotId;

    localStorage.setItem(STORAGE_KEY_V2, JSON.stringify(container));
    // Keep legacy key synced for backward compatibility with external code
    try {
      localStorage.setItem(STORAGE_KEY_V1_LEGACY, JSON.stringify(gameState));
    } catch {
      // Ignore
    }

    return true;
  } catch (err) {
    console.error(`Failed to save to slot ${slotId}:`, err);
    return false;
  }
}

/**
 * Loads a GameState from a specified slot, passing through validation & repair.
 */
export function loadFromSlot(slotId: string, fallbackState: GameState): GameState | null {
  try {
    const container = getSaveContainer();
    const slot = container.slots[slotId];
    if (!slot || !slot.state) {
      return null;
    }

    return validateAndRepairGameState(slot.state, fallbackState);
  } catch (err) {
    console.error(`Failed to load from slot ${slotId}:`, err);
    return null;
  }
}

/**
 * Deletes a designated save slot.
 */
export function deleteSlot(slotId: string): boolean {
  try {
    const container = getSaveContainer();
    if (container.slots[slotId]) {
      delete container.slots[slotId];
      localStorage.setItem(STORAGE_KEY_V2, JSON.stringify(container));
      return true;
    }
    return false;
  } catch (err) {
    console.error(`Failed to delete slot ${slotId}:`, err);
    return false;
  }
}

/**
 * Returns a list of all slots with their metadata for UI rendering.
 */
export function getSlotList(): SaveSlot[] {
  const container = getSaveContainer();
  return Object.values(container.slots).sort((a, b) => b.timestamp - a.timestamp);
}

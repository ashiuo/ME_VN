export type Expression = 'neutral' | 'tense' | 'aiming' | 'suspicious' | 'friendly' | 'injured' | (string & {});
export type SpritePosition = 'left' | 'right';
export type ChoiceAlignment = 'paragon' | 'renegade' | 'investigate' | 'tactical';

export type PlayerSpecies = 'Turian' | 'Quarian' | 'Asari' | 'Salarian' | 'Human' | 'Krogan';
export type PlayerClass =
  | 'Detective'
  | 'Soldier'
  | 'Infiltrator'
  | 'Engineer'
  | 'Sentinel'
  | 'Adept'
  | 'Vanguard'
  | (string & {});

export interface PlayerAttributes {
  combat: number;     // 1-20
  tech: number;       // 1-20
  biotics: number;    // 1-20
  leadership: number; // 1-20
  perception: number; // 1-20
}

export interface PlayerSkills {
  combat: number;        // 0-100
  tech: number;          // 0-100
  charm: number;         // 0-100
  intimidate: number;    // 0-100
  investigation: number; // 0-100
  biotics: number;       // 0-100
}

export type InventoryCategory = 'weapon' | 'armor' | 'consumable' | 'quest' | 'equipment' | 'intel';

export interface InventoryItem {
  id: string;
  name: string;
  category: InventoryCategory;
  description?: string;
  quantity: number;
  equipped?: boolean;
  slot?: 'weapon' | 'armor' | 'omnitool';
  effect?: {
    barriers?: number;
    health?: number;
    sidearmHeat?: number;
  };
  value?: number;
}

export interface NpcMemoryEntry {
  sceneId: string;
  summary: string;
  delta?: number;
}

export interface NpcMemory {
  npcId: string;
  relationship: number; // -100 to 100
  trust: number;        // -100 to 100
  hostility: number;    // 0 to 100
  knownDecisions: string[];
  flags: Record<string, boolean | string | number>;
  history: NpcMemoryEntry[];
}

export type MissionStatus = 'available' | 'active' | 'completed' | 'failed';
export type ObjectiveStatus = 'pending' | 'completed' | 'failed';

export interface MissionProgressState {
  missionId: string;
  status: MissionStatus;
  objectives: Record<string, ObjectiveStatus>;
  startedAt?: number;
  resolvedAt?: number;
}

export interface WorldEventRecord {
  id: string;
  summary: string;
  sceneId?: string;
}

export interface WorldState {
  discoveredLocations: string[];
  exploredAreas: string[];
  factionReputation: Record<string, number>; // -100 to 100
  decisions: string[];
  worldEvents: WorldEventRecord[];
  campaignDiscoveries: string[];
  missionOutcomes: Record<string, 'completed' | 'failed'>;
}

export interface StateChangeFeedback {
  kind:
    | 'credits'
    | 'barriers'
    | 'health'
    | 'item'
    | 'clue'
    | 'mission'
    | 'objective'
    | 'reputation'
    | 'relationship'
    | 'skill'
    | 'attribute'
    | 'location'
    | 'decision'
    | 'warning';
  label: string;
  delta?: number;
  tone: 'positive' | 'negative' | 'neutral';
}

export interface CharacterSprite {
  id: string;
  name: string;
  expression: Expression;
  position: SpritePosition;
  customAvatarUrl?: string;
}

export interface PlayerChoice {
  id: string;
  label: string;
  detail: string;
  alignment?: ChoiceAlignment;
  skillCheckHint?: string;
  lockedReason?: string;
  isDisabled?: boolean;
}

export interface StateChanges {
  barriers?: number;
  health?: number;
  credits?: number;
  addClues?: string[];
  unlockLocations?: string[];
}

export interface TurnState {
  location: string;
  backgroundId: string;
  customBackgroundUrl?: string;
  speaker: string;
  sprites: CharacterSprite[];
  narration: string;
  dialogue: string;
  choices: PlayerChoice[];
  stateChanges?: StateChanges;
}

export interface PlayerCharacter {
  name: string;
  species: PlayerSpecies;
  role: string;
  background: string;
  sidearmName: string;
  playerClass?: PlayerClass;
  attributes?: PlayerAttributes;
  skills?: PlayerSkills;
  level?: number;
  xp?: number;
}

export interface GameState {
  missionId: string;
  missionTitle: string;
  missionEra: string;
  currentLocation: string;
  backgroundId: string;
  customBackgroundUrl?: string;
  player: PlayerCharacter;
  barriers: number; // 0-100
  health: number; // 0-100
  sidearmHeat: number; // 0-100
  credits: number;
  clues: string[];
  unlockedLocations: string[];
  turnHistory: Array<{
    speaker: string;
    text: string;
    action?: string;
    location?: string;
  }>;
  currentTurn: TurnState;
  activeLoreIds: Array<number | string>;
  flags?: Record<string, boolean | string | number>;
  npcRelationships?: Record<string, number>;
  reputation?: { paragon: number; renegade: number };
  inventory?: string[];
  structuredInventory?: InventoryItem[];
  inventoryCapacity?: number;
  npcMemories?: Record<string, NpcMemory>;
  missionStates?: Record<string, MissionProgressState>;
  worldState?: WorldState;
  lastFeedback?: StateChangeFeedback[];
  activeSceneId?: string;
  campaignId?: string;
  campaignVersion?: string;
  saveSchemaVersion?: number;
  reachedEndingId?: string;
}

export interface StoryModule {
  id: string;
  title: string;
  era: string;
  location: string;
  synopsis: string;
  author: string;
  isDlc?: boolean;
  playerDefault: PlayerCharacter;
  initialTurn: TurnState;
  unlockedLocations: string[];
}

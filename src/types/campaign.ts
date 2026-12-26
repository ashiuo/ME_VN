import { CharacterSprite, InventoryCategory, PlayerCharacter, PlayerAttributes, PlayerSkills } from './game';

export type ConditionType =
  | 'has_clue'
  | 'min_credits'
  | 'min_barriers'
  | 'min_health'
  | 'reputation_paragon'
  | 'reputation_renegade'
  | 'has_flag'
  | 'npc_relationship'
  | 'npc_trust'
  | 'npc_flag'
  | 'visited_location'
  | 'location_discovered'
  | 'at_location'
  | 'has_item'
  | 'min_attribute'
  | 'min_skill'
  | 'mission_status'
  | 'objective_status'
  | 'has_decision'
  | 'faction_reputation';

export interface StoryCondition {
  type: ConditionType;
  key: string;
  value?: string | number | boolean;
  operator?: 'eq' | 'gte' | 'lte' | 'neq';
}

export type EffectType =
  | 'add_clue'
  | 'remove_clue'
  | 'modify_credits'
  | 'modify_barriers'
  | 'modify_health'
  | 'modify_heat'
  | 'set_flag'
  | 'clear_flag'
  | 'unlock_location'
  | 'explore_area'
  | 'modify_npc_relationship'
  | 'modify_npc_trust'
  | 'modify_npc_hostility'
  | 'set_npc_flag'
  | 'record_npc_memory'
  | 'modify_reputation'
  | 'modify_faction_reputation'
  | 'modify_attribute'
  | 'modify_skill'
  | 'grant_xp'
  | 'add_inventory'
  | 'remove_inventory'
  | 'equip_item'
  | 'use_consumable'
  | 'accept_mission'
  | 'complete_objective'
  | 'fail_objective'
  | 'complete_mission'
  | 'fail_mission'
  | 'record_decision'
  | 'log_world_event'
  | 'add_discovery'
  | 'trigger_ending';

export interface StoryEffect {
  type: EffectType;
  key?: string;
  value?: string | number | boolean;
  meta?: Record<string, unknown>;
}

export type SkillCheckType =
  | 'combat'
  | 'tech'
  | 'charm'
  | 'intimidate'
  | 'investigation'
  | 'biotics';

export interface SkillCheck {
  type: SkillCheckType;
  difficulty: number; // 1-100 scale
  successSceneId: string;
  failureSceneId: string;
  successNarration?: string;
  failureNarration?: string;
  attributeKey?: keyof PlayerAttributes;
}

export interface DialogueVariant {
  id: string;
  conditions: StoryCondition[];
  speaker?: string;
  narration?: string;
  dialogue?: string;
  sprites?: CharacterSprite[];
}

export interface StoryChoice {
  id: string;
  label: string;
  detail: string;
  alignment?: 'paragon' | 'renegade' | 'investigate' | 'tactical';
  targetSceneId: string;
  conditions?: StoryCondition[];
  effects?: StoryEffect[];
  skillCheck?: SkillCheck;
  showWhenLocked?: boolean;
  lockedHint?: string;
}

export interface StoryScene {
  id: string;
  locationId: string;
  locationName: string;
  backgroundId: string;
  customBackgroundUrl?: string;
  speaker: string;
  sprites: CharacterSprite[];
  narration: string;
  dialogue: string;
  dialogueVariants?: DialogueVariant[];
  choices: StoryChoice[];
  onEnterEffects?: StoryEffect[];
  isEnding?: boolean;
  endingId?: string;
}

export interface ItemDefinition {
  id: string;
  name: string;
  category: InventoryCategory;
  description: string;
  value?: number;
  slot?: 'weapon' | 'armor' | 'omnitool';
  effect?: {
    barriers?: number;
    health?: number;
    sidearmHeat?: number;
  };
}

export interface CampaignNPC {
  id: string;
  name: string;
  species: string;
  faction: string;
  personality: string;
  motivations?: string;
  knowledge?: string[];
  baseDisposition: number; // -100 to 100
  baseTrust?: number;      // -100 to 100
  baseHostility?: number;  // 0 to 100
  loreReferences?: Array<number | string>;
  dialoguesByState?: Record<string, { narration: string; dialogue: string }>;
}

export interface CampaignLocation {
  id: string;
  name: string;
  station: string;
  description: string;
  defaultBackgroundId: string;
  previewUrl: string;
  unlockedByDefault?: boolean;
}

export interface CampaignObjective {
  id: string;
  text: string;
  completed: boolean;
  optional?: boolean;
}

export interface CampaignMission {
  id: string;
  title: string;
  description: string;
  objectives: CampaignObjective[];
  prerequisites?: string[]; // IDs of missions that must be completed first
  requiredFlags?: string[];
  autoStart?: boolean;
  completionConditions?: StoryCondition[];
  failureConditions?: StoryCondition[];
  rewardEffects?: StoryEffect[];
  consequenceEffects?: StoryEffect[];
}

export interface CampaignEnding {
  id: string;
  title: string;
  narrative: string;
  tone: 'triumph' | 'tragedy' | 'compromise' | 'sacrifice';
  conditions?: StoryCondition[];
}

export interface CampaignManifest {
  id: string;
  title: string;
  author: string;
  version: string;
  engineVersion: string;
  synopsis: string;
  era: string;
  startingLocationId: string;
  startingSceneId: string;
  startingCredits?: number;
  maxInventoryCapacity?: number;
  startingItems?: string[];
  tags?: string[];
  createdAt: string;
}

export interface CampaignPackage {
  manifest: CampaignManifest;
  playerDefault: PlayerCharacter & {
    attributes?: PlayerAttributes;
    skills?: PlayerSkills;
  };
  factions: Record<string, { name: string; baseReputation: number }>;
  characters: Record<string, CampaignNPC>;
  locations: Record<string, CampaignLocation>;
  items?: Record<string, ItemDefinition>;
  missions: CampaignMission[];
  scenes: Record<string, StoryScene>;
  endings: Record<string, CampaignEnding>;
  loreReferences: Array<number | string>;
}

export interface SaveSlot {
  slotId: string;
  timestamp: number;
  label: string;
  version: number;
  campaignId: string;
  campaignTitle: string;
  campaignVersion?: string;
  locationName: string;
  sceneId: string;
  barriers: number;
  health: number;
  credits: number;
  isAutosave?: boolean;
  activeMissionCount?: number;
  endingId?: string;
  state: any;
}

export interface SaveContainer {
  version: number;
  activeSlotId: string;
  slots: Record<string, SaveSlot>;
  corruptBackups?: Array<{ key: string; timestamp: number; raw: string; reason: string }>;
}

export interface LoadSlotResult {
  status: 'ok' | 'repaired' | 'corrupted' | 'missing';
  state: any | null;
  slot?: SaveSlot;
  warnings: string[];
  error?: string;
  backupKey?: string;
}

import { CharacterSprite, PlayerCharacter } from './game';

export type ConditionType =
  | 'has_clue'
  | 'min_credits'
  | 'min_barriers'
  | 'min_health'
  | 'reputation_paragon'
  | 'reputation_renegade'
  | 'has_flag'
  | 'npc_relationship'
  | 'visited_location'
  | 'has_item';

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
  | 'set_flag'
  | 'clear_flag'
  | 'unlock_location'
  | 'modify_npc_relationship'
  | 'modify_reputation'
  | 'add_inventory'
  | 'remove_inventory'
  | 'complete_objective'
  | 'trigger_ending';

export interface StoryEffect {
  type: EffectType;
  key?: string;
  value?: string | number | boolean;
}

export interface SkillCheck {
  type: 'combat' | 'tech' | 'charm' | 'intimidate';
  difficulty: number; // 1-100 scale
  successSceneId: string;
  failureSceneId: string;
  successNarration?: string;
  failureNarration?: string;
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
  choices: StoryChoice[];
  onEnterEffects?: StoryEffect[];
  isEnding?: boolean;
  endingId?: string;
}

export interface CampaignNPC {
  id: string;
  name: string;
  species: string;
  faction: string;
  personality: string;
  baseDisposition: number; // -100 to 100
  dialoguesByState?: Record<string, { narration: string; dialogue: string }>;
}

export interface CampaignLocation {
  id: string;
  name: string;
  station: string;
  description: string;
  defaultBackgroundId: string;
  previewUrl: string;
}

export interface CampaignObjective {
  id: string;
  text: string;
  completed: boolean;
}

export interface CampaignMission {
  id: string;
  title: string;
  description: string;
  objectives: CampaignObjective[];
}

export interface CampaignEnding {
  id: string;
  title: string;
  narrative: string;
  tone: 'triumph' | 'tragedy' | 'compromise' | 'sacrifice';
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
  tags?: string[];
  createdAt: string;
}

export interface CampaignPackage {
  manifest: CampaignManifest;
  playerDefault: PlayerCharacter;
  factions: Record<string, { name: string; baseReputation: number }>;
  characters: Record<string, CampaignNPC>;
  locations: Record<string, CampaignLocation>;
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
  locationName: string;
  sceneId: string;
  barriers: number;
  health: number;
  credits: number;
  state: any;
}

export interface SaveContainer {
  version: number;
  activeSlotId: string;
  slots: Record<string, SaveSlot>;
}

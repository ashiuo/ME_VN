export type Expression = 'neutral' | 'tense' | 'aiming' | 'suspicious' | 'friendly' | 'injured' | (string & {});
export type SpritePosition = 'left' | 'right';
export type ChoiceAlignment = 'paragon' | 'renegade' | 'investigate' | 'tactical';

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
  species: 'Turian' | 'Quarian' | 'Asari' | 'Salarian' | 'Human' | 'Krogan';
  role: string;
  background: string;
  sidearmName: string;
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
  activeSceneId?: string;
  campaignId?: string;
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

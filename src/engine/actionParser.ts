import { StoryChoice, StoryScene } from '../types/campaign';
import { GameState } from '../types/game';

export interface ParsedActionResult {
  type: 'match_choice' | 'tactical_scan' | 'travel_intent' | 'unrecognized';
  matchedChoice?: StoryChoice;
  confidence: number;
  responseNarration?: string;
  responseDialogue?: string;
  suggestedChoices?: StoryChoice[];
}

/**
 * Honest Offline Action Parser.
 * Maps natural language player inputs to existing valid choices or contextual tactical analysis.
 */
export function parsePlayerAction(
  actionText: string,
  currentScene: StoryScene,
  availableChoices: StoryChoice[],
  gameState: GameState
): ParsedActionResult {
  const norm = actionText.trim().toLowerCase();
  if (!norm) {
    return {
      type: 'unrecognized',
      confidence: 0,
      responseNarration: 'Specify a command or tactical directive.',
      suggestedChoices: availableChoices,
    };
  }

  // 1. Direct and Keyword matching against available choices
  for (const choice of availableChoices) {
    const choiceLabel = choice.label.toLowerCase();
    const choiceDetail = choice.detail.toLowerCase();

    // Exact label or detail inclusion
    if (choiceLabel.includes(norm) || norm.includes(choiceLabel)) {
      return {
        type: 'match_choice',
        matchedChoice: choice,
        confidence: 0.95,
      };
    }

    // Keyword mapping
    const keywords: string[] = [];
    if (choice.alignment === 'renegade' || choiceLabel.includes('intimidate')) {
      keywords.push('intimidate', 'threaten', 'scare', 'force', 'carnifex', 'gun');
    }
    if (choice.alignment === 'paragon' || choiceLabel.includes('paragon') || choiceLabel.includes('help')) {
      keywords.push('paragon', 'help', 'heal', 'medigel', 'medi-gel', 'save', 'appeal', 'reason', 'convince');
    }
    if (choiceLabel.includes('bribe') || choiceLabel.includes('pay') || choiceLabel.includes('credit')) {
      keywords.push('bribe', 'pay', 'credits', 'money', 'chit', 'buy');
    }
    if (choiceLabel.includes('combat') || choiceLabel.includes('ambush') || choiceLabel.includes('shoot') || choiceLabel.includes('fire')) {
      keywords.push('combat', 'shoot', 'fire', 'attack', 'kill', 'ambush', 'carnifex', 'snipe');
    }
    if (choiceLabel.includes('tech') || choiceLabel.includes('hack') || choiceLabel.includes('bypass') || choiceLabel.includes('steam')) {
      keywords.push('hack', 'bypass', 'tech', 'omnitool', 'omni-tool', 'override', 'vent', 'steam');
    }

    const matchesKeyword = keywords.some(k => norm.includes(k));
    if (matchesKeyword) {
      return {
        type: 'match_choice',
        matchedChoice: choice,
        confidence: 0.85,
      };
    }
  }

  // 2. Tactical Scan / Inspection intent
  if (
    norm.includes('look') ||
    norm.includes('examine') ||
    norm.includes('inspect') ||
    norm.includes('scan') ||
    norm.includes('survey')
  ) {
    const clueCount = gameState.clues.length;
    const desc = currentScene.narration;
    return {
      type: 'tactical_scan',
      confidence: 0.8,
      responseNarration: `[TACTICAL SCAN] Location: ${currentScene.locationName}. Barriers: ${gameState.barriers}%. Weapon thermal level: ${gameState.sidearmHeat}%. Active clues on record: ${clueCount}.\n\nArea observation: ${desc}`,
      responseDialogue: '',
      suggestedChoices: availableChoices,
    };
  }

  // 3. Travel intent
  if (norm.includes('go to') || norm.includes('travel') || norm.includes('head to')) {
    for (const loc of gameState.unlockedLocations) {
      if (norm.includes(loc.toLowerCase())) {
        return {
          type: 'travel_intent',
          confidence: 0.85,
          responseNarration: `Plotting transit vector toward ${loc}. Use the Station Nav Drawer (top right) or proceed via tactical transit.`,
          suggestedChoices: availableChoices,
        };
      }
    }
  }

  // 4. Fallback: Contextual assistance
  return {
    type: 'unrecognized',
    confidence: 0.2,
    responseNarration: `Tactical directive "${actionText}" acknowledged. In this sector, standard protocols recommend choosing an operational vector or initiating a tactical scan.`,
    responseDialogue: '',
    suggestedChoices: availableChoices,
  };
}

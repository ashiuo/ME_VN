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

function matchesKeywordBoundary(input: string, keyword: string): boolean {
  const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`\\b${escaped}\\b`, 'i').test(input);
}

/**
 * Deterministic Offline Action Parser.
 * Authored choices remain the primary gameplay mechanism. This parser only
 * handles exact/keyword matches to available choices, tactical scans, and
 * unlocked-location travel hints—never unrestricted natural-language understanding.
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
      responseNarration: 'Offline parser: choose an authored option, or try "scan" or "go to <location>".',
      suggestedChoices: availableChoices,
    };
  }

  // 1. Direct and keyword matching against available authored choices
  for (const choice of availableChoices) {
    const choiceLabel = choice.label.toLowerCase();

    // Require >= 3 characters for substring inclusion so single letters never trigger choices
    if (norm.length >= 3 && (choiceLabel.includes(norm) || norm.includes(choiceLabel))) {
      return {
        type: 'match_choice',
        matchedChoice: choice,
        confidence: 0.95,
      };
    }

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

    if (keywords.some(k => matchesKeywordBoundary(norm, k))) {
      return {
        type: 'match_choice',
        matchedChoice: choice,
        confidence: 0.85,
      };
    }
  }

  // 2. Tactical Scan / Inspection intent
  if (
    ['look', 'examine', 'inspect', 'scan', 'survey'].some(k => matchesKeywordBoundary(norm, k))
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
          responseNarration: `${loc} is unlocked. Open Menu → Map to travel there.`,
          suggestedChoices: availableChoices,
        };
      }
    }
  }

  // 4. Honest fallback for unrecognized commands
  return {
    type: 'unrecognized',
    confidence: 0.2,
    responseNarration: `Command "${actionText.trim()}" is not recognized offline. Select an authored choice, or try a matching choice keyword, "scan", or "go to <unlocked location>".`,
    responseDialogue: '',
    suggestedChoices: availableChoices,
  };
}

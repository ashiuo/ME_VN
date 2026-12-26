import {
  PlayerAttributes,
  PlayerCharacter,
  PlayerClass,
  PlayerSkills,
  PlayerSpecies,
  GameState,
} from '../types/game';
import { SkillCheckType } from '../types/campaign';

export const MAX_ATTRIBUTE = 20;
export const MIN_ATTRIBUTE = 1;
export const MAX_SKILL = 100;
export const MIN_SKILL = 0;

export const DEFAULT_ATTRIBUTES: PlayerAttributes = {
  combat: 8,
  tech: 8,
  biotics: 5,
  leadership: 8,
  perception: 9,
};

export const CLASS_PRESETS: Record<string, { label: string; description: string; attributes: PlayerAttributes; sidearm: string }> = {
  Detective: {
    label: 'C-Sec Investigator',
    description: 'Balanced field detective focused on perception, interrogation, and tactical sidearms.',
    attributes: { combat: 8, tech: 9, biotics: 4, leadership: 9, perception: 12 },
    sidearm: 'M-6 Carnifex Heavy Pistol',
  },
  Soldier: {
    label: 'Soldier',
    description: 'Heavy weapons and barrier resilience specialist.',
    attributes: { combat: 13, tech: 6, biotics: 3, leadership: 9, perception: 10 },
    sidearm: 'M-8 Avenger / M-6 Carnifex',
  },
  Infiltrator: {
    label: 'Infiltrator',
    description: 'Stealth, electronic sabotage, and precision shots.',
    attributes: { combat: 10, tech: 11, biotics: 3, leadership: 7, perception: 11 },
    sidearm: 'M-92 Mantis / M-5 Phalanx',
  },
  Engineer: {
    label: 'Engineer',
    description: 'Omni-tool mastery, hacking, drone tech, and bypass protocols.',
    attributes: { combat: 6, tech: 14, biotics: 3, leadership: 8, perception: 11 },
    sidearm: 'M-4 Shuriken SMG',
  },
  Sentinel: {
    label: 'Sentinel',
    description: 'Versatile blend of tech shields and biotic disruption.',
    attributes: { combat: 7, tech: 11, biotics: 10, leadership: 8, perception: 6 },
    sidearm: 'M-5 Phalanx Heavy Pistol',
  },
  Adept: {
    label: 'Adept',
    description: 'Dedicated biotic specialist controlling the battlefield with mass effect fields.',
    attributes: { combat: 5, tech: 7, biotics: 14, leadership: 9, perception: 7 },
    sidearm: 'M-3 Predator Heavy Pistol',
  },
  Vanguard: {
    label: 'Vanguard',
    description: 'High-aggression close quarters combat and biotic charge.',
    attributes: { combat: 12, tech: 5, biotics: 11, leadership: 8, perception: 6 },
    sidearm: 'M-23 Katana / Heavy Pistol',
  },
};

export const SPECIES_BONUSES: Record<PlayerSpecies, Partial<PlayerAttributes>> = {
  Turian: { combat: 2, leadership: 2 },
  Quarian: { tech: 3, perception: 1 },
  Salarian: { tech: 2, perception: 2 },
  Asari: { biotics: 3, leadership: 1 },
  Krogan: { combat: 3, leadership: 1 },
  Human: { combat: 1, tech: 1, leadership: 1, perception: 1 },
};

export function clampAttribute(val: number): number {
  if (!Number.isFinite(val)) return MIN_ATTRIBUTE;
  return Math.max(MIN_ATTRIBUTE, Math.min(MAX_ATTRIBUTE, Math.round(val)));
}

export function clampSkill(val: number): number {
  if (!Number.isFinite(val)) return MIN_SKILL;
  return Math.max(MIN_SKILL, Math.min(MAX_SKILL, Math.round(val)));
}

/**
 * Derives baseline skills deterministically from character attributes.
 */
export function deriveSkillsFromAttributes(attrs: PlayerAttributes): PlayerSkills {
  return {
    combat: clampSkill(attrs.combat * 4 + attrs.perception * 1),
    tech: clampSkill(attrs.tech * 4 + attrs.perception * 1),
    biotics: clampSkill(attrs.biotics * 5),
    charm: clampSkill(attrs.leadership * 4 + attrs.perception * 1),
    intimidate: clampSkill(attrs.combat * 2 + attrs.leadership * 3),
    investigation: clampSkill(attrs.perception * 4 + attrs.tech * 1),
  };
}

/**
 * Ensures a PlayerCharacter has complete, valid attributes, skills, level, and XP.
 */
export function ensureCharacterStats(player: PlayerCharacter): Required<Pick<PlayerCharacter, 'playerClass' | 'attributes' | 'skills' | 'level' | 'xp'>> & PlayerCharacter {
  const playerClass: PlayerClass = player.playerClass || 'Detective';
  const preset = CLASS_PRESETS[playerClass]?.attributes || DEFAULT_ATTRIBUTES;
  const speciesBonus = SPECIES_BONUSES[player.species] || {};

  const attributes: PlayerAttributes = player.attributes
    ? {
        combat: clampAttribute(player.attributes.combat),
        tech: clampAttribute(player.attributes.tech),
        biotics: clampAttribute(player.attributes.biotics),
        leadership: clampAttribute(player.attributes.leadership),
        perception: clampAttribute(player.attributes.perception),
      }
    : {
        combat: clampAttribute(preset.combat + (speciesBonus.combat ?? 0)),
        tech: clampAttribute(preset.tech + (speciesBonus.tech ?? 0)),
        biotics: clampAttribute(preset.biotics + (speciesBonus.biotics ?? 0)),
        leadership: clampAttribute(preset.leadership + (speciesBonus.leadership ?? 0)),
        perception: clampAttribute(preset.perception + (speciesBonus.perception ?? 0)),
      };

  const derived = deriveSkillsFromAttributes(attributes);
  const skills: PlayerSkills = player.skills
    ? {
        combat: clampSkill(player.skills.combat),
        tech: clampSkill(player.skills.tech),
        charm: clampSkill(player.skills.charm),
        intimidate: clampSkill(player.skills.intimidate),
        investigation: clampSkill(player.skills.investigation),
        biotics: clampSkill(player.skills.biotics),
      }
    : derived;

  const level = typeof player.level === 'number' && Number.isFinite(player.level) ? Math.max(1, Math.min(50, Math.floor(player.level))) : 1;
  const xp = typeof player.xp === 'number' && Number.isFinite(player.xp) ? Math.max(0, Math.floor(player.xp)) : 0;

  return {
    ...player,
    playerClass,
    attributes,
    skills,
    level,
    xp,
  };
}

/**
 * Computes a custom character with class preset + species bonuses + optional point allocations.
 */
export function buildCustomCharacter(options: {
  name: string;
  species: PlayerSpecies;
  playerClass: PlayerClass;
  background?: string;
  sidearmName?: string;
  attributeOverrides?: Partial<PlayerAttributes>;
}): PlayerCharacter {
  const preset = CLASS_PRESETS[options.playerClass] || CLASS_PRESETS.Detective;
  const speciesBonus = SPECIES_BONUSES[options.species] || {};

  const attributes: PlayerAttributes = {
    combat: clampAttribute(options.attributeOverrides?.combat ?? (preset.attributes.combat + (speciesBonus.combat ?? 0))),
    tech: clampAttribute(options.attributeOverrides?.tech ?? (preset.attributes.tech + (speciesBonus.tech ?? 0))),
    biotics: clampAttribute(options.attributeOverrides?.biotics ?? (preset.attributes.biotics + (speciesBonus.biotics ?? 0))),
    leadership: clampAttribute(options.attributeOverrides?.leadership ?? (preset.attributes.leadership + (speciesBonus.leadership ?? 0))),
    perception: clampAttribute(options.attributeOverrides?.perception ?? (preset.attributes.perception + (speciesBonus.perception ?? 0))),
  };

  return {
    name: options.name.trim() || 'Operative',
    species: options.species,
    playerClass: options.playerClass,
    role: preset.label,
    background: options.background?.trim() || preset.description,
    sidearmName: options.sidearmName?.trim() || preset.sidearm,
    attributes,
    skills: deriveSkillsFromAttributes(attributes),
    level: 1,
    xp: 0,
  };
}

export interface SkillRatingBreakdown {
  total: number;
  baseSkill: number;
  attributeBonus: number;
  situationalBonus: number;
  factors: string[];
}

/**
 * Computes an authoritative, deterministic skill rating using actual character stats,
 * relevant attribute modifiers, reputation, clues, barriers, weapon heat, and level.
 * No universal hardcoded constant base rating is used.
 */
export function computeEffectiveSkillRating(
  skillType: SkillCheckType,
  gameState: GameState,
  attributeKey?: keyof PlayerAttributes
): SkillRatingBreakdown {
  const player = ensureCharacterStats(gameState.player);
  const factors: string[] = [];

  const baseSkill = clampSkill(player.skills[skillType] ?? 0);
  factors.push(`Skill ${skillType}: ${baseSkill}`);

  // Primary attribute contribution
  const primaryAttr: keyof PlayerAttributes =
    attributeKey ||
    (skillType === 'combat'
      ? 'combat'
      : skillType === 'tech'
      ? 'tech'
      : skillType === 'biotics'
      ? 'biotics'
      : skillType === 'investigation'
      ? 'perception'
      : 'leadership');

  const attrValue = player.attributes[primaryAttr];
  const attributeBonus = attrValue; // 1–20 direct modifier from actual attribute
  factors.push(`Attribute ${primaryAttr}: +${attributeBonus}`);

  let situationalBonus = Math.min(10, (player.level - 1) * 2);
  if (situationalBonus > 0) {
    factors.push(`Level ${player.level}: +${situationalBonus}`);
  }

  switch (skillType) {
    case 'charm': {
      const paragonBonus = Math.min(20, Math.floor((gameState.reputation?.paragon ?? 0) / 2));
      if (paragonBonus > 0) {
        situationalBonus += paragonBonus;
        factors.push(`Paragon rep: +${paragonBonus}`);
      }
      break;
    }
    case 'intimidate': {
      const renegadeBonus = Math.min(20, Math.floor((gameState.reputation?.renegade ?? 0) / 2));
      if (renegadeBonus > 0) {
        situationalBonus += renegadeBonus;
        factors.push(`Renegade rep: +${renegadeBonus}`);
      }
      break;
    }
    case 'combat': {
      if (gameState.barriers >= 50) {
        situationalBonus += 5;
        factors.push('Barriers optimal: +5');
      } else if (gameState.barriers <= 15) {
        situationalBonus -= 8;
        factors.push('Barriers critical: -8');
      }
      if (gameState.sidearmHeat >= 80) {
        situationalBonus -= 10;
        factors.push('Weapon overheating: -10');
      } else if (gameState.sidearmHeat <= 30) {
        situationalBonus += 4;
        factors.push('Weapon cooled: +4');
      }
      if (gameState.health < 35) {
        situationalBonus -= 8;
        factors.push('Wounded: -8');
      }
      break;
    }
    case 'tech': {
      const hasOmni =
        (gameState.structuredInventory || []).some(i => i.name.toLowerCase().includes('omni')) ||
        (gameState.inventory || []).some(i => i.toLowerCase().includes('omni'));
      if (hasOmni) {
        situationalBonus += 5;
        factors.push('Omni-tool equipped: +5');
      }
      const dataClues = gameState.clues.filter(c => /core|data|cipher|frequency|transponder|terminal/i.test(c)).length;
      if (dataClues > 0) {
        const clueBonus = Math.min(12, dataClues * 4);
        situationalBonus += clueBonus;
        factors.push(`Intel (${dataClues}): +${clueBonus}`);
      }
      break;
    }
    case 'investigation': {
      const clueBonus = Math.min(15, gameState.clues.length * 2);
      if (clueBonus > 0) {
        situationalBonus += clueBonus;
        factors.push(`Logged clues: +${clueBonus}`);
      }
      break;
    }
    case 'biotics': {
      if (gameState.barriers >= 60) {
        situationalBonus += 4;
        factors.push('Amp resonance: +4');
      }
      if (gameState.health < 35) {
        situationalBonus -= 8;
        factors.push('Fatigued: -8');
      }
      break;
    }
  }

  const total = Math.max(0, Math.min(150, baseSkill + attributeBonus + situationalBonus));
  return {
    total,
    baseSkill,
    attributeBonus,
    situationalBonus,
    factors,
  };
}

export function xpForNextLevel(level: number): number {
  return Math.max(100, level * 150);
}

export function applyXpGain(
  player: PlayerCharacter,
  amount: number
): { player: PlayerCharacter; leveledUp: boolean; levelsGained: number } {
  const stats = ensureCharacterStats(player);
  const safeAmount = Math.max(0, Math.min(5000, Math.round(amount)));
  let xp = stats.xp + safeAmount;
  let level = stats.level;
  let levelsGained = 0;
  let attrs = { ...stats.attributes };
  let skills = { ...stats.skills };

  while (level < 50 && xp >= xpForNextLevel(level)) {
    xp -= xpForNextLevel(level);
    level += 1;
    levelsGained += 1;
    // Grant subtle level-up progression to class primary attribute and all skills
    const className = stats.playerClass;
    if (className === 'Soldier') attrs.combat = clampAttribute(attrs.combat + 1);
    else if (className === 'Engineer') attrs.tech = clampAttribute(attrs.tech + 1);
    else if (className === 'Adept') attrs.biotics = clampAttribute(attrs.biotics + 1);
    else attrs.perception = clampAttribute(attrs.perception + 1);

    skills = {
      combat: clampSkill(skills.combat + 2),
      tech: clampSkill(skills.tech + 2),
      charm: clampSkill(skills.charm + 2),
      intimidate: clampSkill(skills.intimidate + 2),
      investigation: clampSkill(skills.investigation + 2),
      biotics: clampSkill(skills.biotics + 2),
    };
  }

  return {
    player: {
      ...stats,
      level,
      xp,
      attributes: attrs,
      skills,
    },
    leveledUp: levelsGained > 0,
    levelsGained,
  };
}

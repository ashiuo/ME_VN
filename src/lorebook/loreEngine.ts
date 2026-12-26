/**
 * Mass Effect: Terminus Protocol - Lorebook & Codex Engine
 * Parses SillyTavern Lorebook JSON and dynamically injects lore context into the Game Master
 */

export interface LoreEntry {
  id: number | string;
  comment: string;
  content: string;
  constant: boolean;
  keys: string[];
  category?: string;
  order?: number;
}

export interface LorebookData {
  entries: Record<string, {
    id?: number | string;
    comment?: string;
    content?: string;
    constant?: boolean;
    keys?: string[];
    key?: string[];
    enabled?: boolean;
    disable?: boolean;
  }>;
}

const LOREBOOK_PATH = '/assets/aistudio/main_mass-effect-d3f640f0_sillytavern_1ab7a8de.json';

// Categorize entries for rich in-game Codex browsing
function categorizeEntry(comment: string, keys: string[], content: string): string {
  const text = (comment + ' ' + keys.join(' ')).toLowerCase();
  if (text.includes('species') || text.includes('race') || text.includes('biology') || text.includes('culture') || text.includes('language')) {
    return 'Species & Civilizations';
  }
  if (text.includes('planet') || text.includes('world') || text.includes('station') || text.includes('citadel') || text.includes('omega') || text.includes('system')) {
    return 'Worlds & Stations';
  }
  if (text.includes('weapon') || text.includes('armor') || text.includes('barrier') || text.includes('omni-tool') || text.includes('eezo') || text.includes('ftl') || text.includes('ship') || text.includes('gunship')) {
    return 'Technology & Armament';
  }
  if (text.includes('mercenary') || text.includes('military') || text.includes('c-sec') || text.includes('spectre') || text.includes('alliance') || text.includes('cerberus') || text.includes('eclipse') || text.includes('blue sun')) {
    return 'Factions & Organizations';
  }
  if (text.includes('shepard') || text.includes('garrus') || text.includes('tali') || text.includes('wrex') || text.includes('mordin') || text.includes('liara') || text.includes('samara') || text.includes('thane') || text.includes('legion')) {
    return 'Prominent Figures';
  }
  return 'Galactic Codex';
}

/**
 * Load and sanitize SillyTavern Lorebook JSON
 * - Excludes empty content (e.g., id 247)
 * - Excludes explicit NSFW (id 253)
 * - Excludes disabled entries
 */
export async function loadLorebook(customUrl?: string): Promise<LoreEntry[]> {
  try {
    const url = customUrl || LOREBOOK_PATH;
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Failed to load lorebook from ${url}: status ${response.status}`);
    }
    const data: LorebookData = await response.json();
    return parseLorebookData(data);
  } catch (err) {
    console.warn('Could not load lorebook from path, trying fallback fetch or embedded defaults:', err);
    return [];
  }
}

export function parseLorebookData(data: LorebookData): LoreEntry[] {
  if (!data || !data.entries) return [];

  const parsed: LoreEntry[] = [];
  const entriesObj = data.entries;

  for (const [key, raw] of Object.entries(entriesObj)) {
    const entryId = raw.id ?? key;
    const numId = Number(entryId);

    // Rule 1: Exclude empty entries (e.g. entry 247)
    if (!raw.content || raw.content.trim().length === 0 || numId === 247) {
      continue;
    }

    // Rule 2: Exclude explicit NSFW entry 253
    if (numId === 253 || (raw.comment && raw.comment.toLowerCase().includes('species dicks'))) {
      continue;
    }

    // Rule 3: Exclude disabled entries
    if (raw.enabled === false || raw.disable === true) {
      continue;
    }

    const rawKeys = Array.isArray(raw.keys) ? raw.keys : (Array.isArray(raw.key) ? raw.key : []);
    const sanitizedKeys = rawKeys
      .map(k => String(k).trim().toLowerCase())
      .filter(k => k.length > 0);

    const comment = (raw.comment || `Entry ${entryId}`).trim();
    const content = raw.content.trim();
    const isConstant = Boolean(raw.constant);

    parsed.push({
      id: entryId,
      comment,
      content,
      constant: isConstant,
      keys: sanitizedKeys,
      category: categorizeEntry(comment, sanitizedKeys, content),
    });
  }

  // Sort: constant entries first, then alphabetical by title
  return parsed.sort((a, b) => {
    if (a.constant && !b.constant) return -1;
    if (!a.constant && b.constant) return 1;
    return a.comment.localeCompare(b.comment);
  });
}

/**
 * Build dynamic lore context for Game Master API:
 * 1. Always include constant: true entries (core species, Citadel).
 * 2. Match keys (case-insensitive) against current scene, location, active characters, recent turns, and player's latest input.
 * 3. Inject up to 8 matched entries so responses stay fast, accurate, and token-efficient.
 */
export function buildDynamicLoreContext(
  allEntries: LoreEntry[],
  context: {
    location?: string;
    activeCharacters?: string[];
    recentTurns?: string[];
    playerInput?: string;
  },
  maxMatched = 8
): {
  constantEntries: LoreEntry[];
  matchedEntries: LoreEntry[];
  activeEntries: LoreEntry[];
} {
  const constantEntries = allEntries.filter(e => e.constant);
  const candidateEntries = allEntries.filter(e => !e.constant);

  // Build searchable query corpus
  const queryPieces = [
    context.location || '',
    ...(context.activeCharacters || []),
    ...(context.recentTurns || []).slice(-3),
    context.playerInput || ''
  ];
  const queryText = queryPieces.join(' ').toLowerCase();

  // Score candidates
  const scored = candidateEntries.map(entry => {
    let score = 0;
    const titleLower = entry.comment.toLowerCase();

    // Direct title match
    if (queryText.includes(titleLower) && titleLower.length > 2) {
      score += 15;
    }

    // Key matches
    for (const k of entry.keys) {
      if (k.length > 2 && queryText.includes(k)) {
        score += 8;
      }
    }

    return { entry, score };
  });

  const matchedEntries = scored
    .filter(s => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, maxMatched)
    .map(s => s.entry);

  const activeEntries = [...constantEntries, ...matchedEntries];

  return {
    constantEntries,
    matchedEntries,
    activeEntries
  };
}

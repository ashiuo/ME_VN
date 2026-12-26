import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

app.use(express.json({ limit: '10mb' }));

// Shared Gemini client
const apiKey = process.env.GEMINI_API_KEY;
let ai: GoogleGenAI | null = null;
if (apiKey) {
  ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', hasApiKey: !!apiKey });
});

// Gemini Game Master Turn endpoint
app.post('/api/gemini/gm-turn', async (req, res) => {
  const {
    mission,
    playerCharacter,
    turnHistory,
    playerAction,
    activeLoreEntries,
    currentLocation,
    discoveredClues,
  } = req.body;

  const systemInstruction = `You are the Game Master for an authentic, atmospheric Mass Effect Visual Novel titled "Terminus Protocol".
CANON RULES & WORLD BUILDING:
1. Physics & Biology: Turians and Quarians are dextro-amino acid chirality (human/asari levo food triggers lethal anaphylaxis). Quarians live in sealed envirosuits; use Khelish vocabulary naturally (e.g. nar, vas, keelah se'lai, bosh'tet, nedas). Kinetic barriers (shields) deflect hyper-velocity mass-accelerator slugs, but DO NOT block directed thermal heat, radiation, flamethrowers, or toxic chemicals. Mass accelerator firearms shave tiny metal slivers from internal blocks. Light-lag limits deep space sensors.
2. Alien Psychology:
   - Turians: Rigid civic discipline, meritocratic hierarchy, facial colony markings, distinctive acoustic vocal flanging, strong personal accountability.
   - Quarians: Flotilla survival above self, communal interdependence, suit breach panic/protocols, technical genius.
   - Volus: High-pressure ammonia suits, rapid whistling breathers, obsession with contracts, credit exchange, and banking.
   - Krogan: Fatalism under the genophage, blunt humor, overwhelming physical resilience, territorial instincts.
   - Asari: Millennia-long view, calm diplomatic poise or ruthless mercenary commando efficiency.
   - Salarians: Hyper-fast cognition, rapid speech patterns, preemptive strikes ("win before war begins").
3. Narration Style:
   - Gritty, cinematic, neo-noir sci-fi tone (reminiscent of Mass Effect 2's Omega & Illium).
   - Narration must be 2 to 3 vivid, punchy paragraphs ending on an engaging beat or cliffhanger.
   - Dialogue should be in character, punchy, and include alien mannerisms or vocal cues.
4. Output Schema:
   You MUST respond with valid JSON matching the exact schema.
   Choices must present 3 to 4 meaningful, distinct tactical/investigative/dialogue options.
   State changes may modify barriers (-10 to +20), health (-15 to +10), credits, add new clues, or unlock locations.`;

  const formattedLore = (activeLoreEntries || [])
    .map((e: { comment?: string; content?: string }) => `[CODEX: ${e.comment || 'Entry'}]\n${e.content || ''}`)
    .join('\n\n');

  const historyText = (turnHistory || [])
    .slice(-4)
    .map((t: { speaker?: string; text?: string; action?: string }) => 
      t.action ? `[Player Choice / Action]: ${t.action}` : `[${t.speaker || 'Narrator'}]: ${t.text}`
    )
    .join('\n');

  const prompt = `Current Mission:
Title: ${mission?.title || 'The Missing Pilgrim'}
Premise: ${mission?.premise || 'Investigating missing quarian Lia\'Vael on Omega'}
Location: ${currentLocation || 'Omega Station - Goza Dockside'}

Protagonist:
Name: ${playerCharacter?.name || 'Vaelus Kryze'}
Species: ${playerCharacter?.species || 'Turian'} (Ex-C-Sec Detective)
Background: ${playerCharacter?.background || 'Investigation Division veteran'}

Current Discovered Clues:
${(discoveredClues || []).map((c: string) => `- ${c}`).join('\n') || 'None so far.'}

Active Lore Context:
${formattedLore || 'Standard Terminus station rules.'}

Recent Turn History:
${historyText || 'Mission Start.'}

Player's Current Action / Input:
"${playerAction || 'Assess the immediate surroundings.'}"

Generate the next turn in JSON strictly adhering to the schema. Include location, backgroundId (one of: omega_dockside, district4_tunnels, afterlife_bar, citadel_presidium, eclipse_hideout, clinic_dock), speaker, sprites array, narration, dialogue, 3-4 choices, and stateChanges.`;

  if (ai) {
    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: prompt,
        system_instruction: systemInstruction,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              location: { type: 'string' },
              backgroundId: { type: 'string' },
              speaker: { type: 'string' },
              sprites: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    name: { type: 'string' },
                    expression: { type: 'string' },
                    position: { type: 'string' }
                  },
                  required: ['id', 'name', 'expression', 'position']
                }
              },
              narration: { type: 'string' },
              dialogue: { type: 'string' },
              choices: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    label: { type: 'string' },
                    detail: { type: 'string' }
                  },
                  required: ['id', 'label', 'detail']
                }
              },
              stateChanges: {
                type: 'object',
                properties: {
                  barriers: { type: 'number' },
                  health: { type: 'number' },
                  credits: { type: 'number' },
                  addClues: { type: 'array', items: { type: 'string' } },
                  unlockLocations: { type: 'array', items: { type: 'string' } }
                }
              }
            },
            required: ['location', 'backgroundId', 'speaker', 'sprites', 'narration', 'dialogue', 'choices']
          }
        }
      });

      const text = interaction.output_text?.trim() || '{}';
      const parsed = JSON.parse(text);
      return res.json({ success: true, data: parsed, engine: 'gemini' });
    } catch (err: unknown) {
      console.error('Gemini API Error, falling back to narrative engine:', err);
      // Fall through to fallback engine below
    }
  }

  // Standalone Game Master Fallback Engine
  const fallbackResponse = generateProceduralTurn(
    playerAction,
    currentLocation,
    playerCharacter,
    discoveredClues
  );

  return res.json({ success: true, data: fallbackResponse, engine: 'offline-procedural' });
});

// Endpoint to generate new custom missions / DLC stories
app.post('/api/gemini/generate-module', async (req, res) => {
  const { title, era, location, protagonistSpecies, synopsis } = req.body;

  if (ai) {
    try {
      const prompt = `Create a complete Mass Effect Visual Novel Story Module in JSON:
Title: "${title || 'Operation Black Ice'}"
Era: "${era || '2185 CE'}"
Location: "${location || 'Illium'}"
Protagonist Species: "${protagonistSpecies || 'Salarian STG'}"
Synopsis: "${synopsis || 'Corporate espionage involving prototype eezo cores'}"

Return JSON matching this exact structure:
{
  "id": "module_unique_id",
  "title": "string",
  "era": "string",
  "location": "string",
  "synopsis": "string",
  "author": "Gemini Game Master",
  "initialState": {
    "location": "string",
    "backgroundId": "omega_dockside|district4_tunnels|afterlife_bar|citadel_presidium",
    "barriers": 100,
    "health": 100,
    "credits": 850,
    "initialClues": ["string"]
  },
  "firstTurn": {
    "location": "string",
    "backgroundId": "string",
    "speaker": "Narrator",
    "sprites": [
      { "id": "contact", "name": "Informant", "expression": "suspicious", "position": "right" }
    ],
    "narration": "Atmospheric introduction (2 paragraphs)",
    "dialogue": "\"Opening spoken line.\"",
    "choices": [
      { "id": "opt1", "label": "Direct Inquiry", "detail": "Press for immediate answers" },
      { "id": "opt2", "label": "Observe Surroundings", "detail": "Scan perimeter for ambushes" },
      { "id": "opt3", "label": "Offer Credits", "detail": "Grease wheels with 150 credits" }
    ]
  }
}`;

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: prompt,
        system_instruction: 'You are an expert Mass Effect narrative designer who builds episodic story modules adhering strictly to Mass Effect canon lore and JSON schemas.',
        store: false,
        response_format: { type: 'text', mime_type: 'application/json' }
      });

      const text = interaction.output_text?.trim() || '{}';
      const parsed = JSON.parse(text);
      return res.json({ success: true, module: parsed });
    } catch (e) {
      console.error('Module generation error:', e);
    }
  }

  // Fallback module generation
  const fallbackModule = {
    id: `mod_${Date.now()}`,
    title: title || 'Terminus Bounty: Red Sand Syndicate',
    era: era || '2185 CE',
    location: location || 'Omega Lower Wards',
    synopsis: synopsis || 'Infiltrate an Eclipse-guarded red sand processing refinery to recover classified Alliance dossiers.',
    author: 'Citadel Archive',
    initialState: {
      location: location || 'Omega Lower Wards',
      backgroundId: 'district4_tunnels',
      barriers: 100,
      health: 100,
      credits: 1200,
      initialClues: ['Encrypted Blue Suns datapad recovered at the relay gate']
    },
    firstTurn: {
      location: location || 'Omega Lower Wards',
      backgroundId: 'district4_tunnels',
      speaker: 'Narrator',
      sprites: [
        { id: 'eclipse_scout', name: 'Eclipse Operative', expression: 'tense', position: 'right' }
      ],
      narration: 'The stench of sulfur and damp ozone hangs thick in the underpass. Above you, the hum of Omega\'s station-wide eezo dampening field pulses like a dying heart. A lone Eclipse mercenary stands beside a flickering terminal, checking her omni-tool.',
      dialogue: '"Identify yourself, stranger. District 4 is locked down by order of Commander Sederis."',
      choices: [
        { id: 'flash_badge', label: 'Flash C-Sec Crest', detail: 'Demand cooperation under investigator authority' },
        { id: 'bribe', label: 'Slide 200 Credits', detail: 'Offer compensation for safe transit' },
        { id: 'overload', label: 'Overload Terminal', detail: 'Trigger an omni-tool tech burst to blind her' }
      ]
    }
  };

  return res.json({ success: true, module: fallbackModule });
});

function generateProceduralTurn(
  playerAction: string = '',
  currentLoc: string = 'Goza Dockside',
  playerChar: { name?: string; species?: string } = {},
  clues: string[] = []
) {
  const lower = playerAction.toLowerCase();

  // Branching narrative based on input keywords
  if (lower.includes('volus') || lower.includes('doran') || lower.includes('broker') || lower.includes('pawn')) {
    return {
      location: 'Goza Dockside - Merchant Row',
      backgroundId: 'omega_dockside',
      speaker: 'Doran (Volus Broker)',
      sprites: [
        { id: 'volus_doran', name: 'Doran', expression: 'suspicious', position: 'right' }
      ],
      narration: 'The volus clutches his datapad close to his pressurized chestplate, the hissing exhalation of his ammonia breather coming in frantic, rhythmic wheezes. His dark goggles catch the glare of neon signs advertising synthetic amino pastes.',
      dialogue: '"*Hsssssh* Turian! You walk heavy like an enforcement officer. If this is about the quarian girl Lia\'Vael... *ksshh* ...I didn\'t buy the core! The Blue Suns mark was still warm on the serial casing!"',
      choices: [
        { id: 'press_optical_core', label: 'Demand Optical Core Details', detail: 'What made the Blue Suns data so valuable?' },
        { id: 'intimidate_volus', label: 'Lean in With Flanged Growl', detail: 'Remind him that C-Sec tactics work just as well on Omega' },
        { id: 'ask_last_seen', label: 'Track Her Next Movement', detail: 'Ask where she fled when the deal went sour' },
        { id: 'buy_info', label: 'Offer 150 Credits', detail: 'Smooth things over with legal currency' }
      ],
      stateChanges: {
        addClues: ['Doran confirmed Lia\'Vael possessed a military-grade Blue Suns optical drive'],
        unlockLocations: ['District 4 Conduit Tunnels']
      }
    };
  }

  if (lower.includes('conduit') || lower.includes('district 4') || lower.includes('tunnel') || lower.includes('search')) {
    return {
      location: 'District 4 - Maintenance Conduit',
      backgroundId: 'district4_tunnels',
      speaker: 'Narrator',
      sprites: [
        { id: 'quarian_lia', name: 'Lia\'Vael', expression: 'tense', position: 'right' }
      ],
      narration: 'Steam vents hiss through grated floor panels. You round a collapsed bulkhead and your omni-tool ping spikes—a weak biosignature beacon flickering at 12% power. Sheltered beneath an auxiliary power junction is a slender figure in a patchwork purple envirosuit, clutching an M-4 Shuriken submachine gun with shaking three-fingered hands.',
      dialogue: '"Bosh\'tet! Stay back! I... I know how to discharge this capacitor! Keelah... wait, you have Turian colony markings. You\'re not Eclipse, are you?"',
      choices: [
        { id: 'calm_quarian', label: 'Speak Khelish Courtesy', detail: '"Keelah se\'lai, Lia\'Vael. Your aunt on the Rayya sent me."' },
        { id: 'inspect_suit', label: 'Check Suit Integrity', detail: 'Her suit VI is chiming warning alerts for micro-tears' },
        { id: 'warn_eclipse', label: 'Urge Immediate Movement', detail: 'Eclipse comm chatter is echoing down the ventilation shaft' },
        { id: 'holster_sidearm', label: 'Holster Sidearm Openly', detail: 'Demonstrate peaceful intentions with turian discipline' }
      ],
      stateChanges: {
        addClues: ['Located Lia\'Vael nar Idenna hiding in District 4 conduit G-14'],
        unlockLocations: ['Afterlife Lower Level', 'Docking Bay Quarantine Clinic']
      }
    };
  }

  if (lower.includes('eclipse') || lower.includes('shoot') || lower.includes('fire') || lower.includes('overload') || lower.includes('combat')) {
    return {
      location: 'District 4 - Junction Crossfire',
      backgroundId: 'district4_tunnels',
      speaker: 'Eclipse Vanguard',
      sprites: [
        { id: 'asari_merc', name: 'Eclipse Vanguard', expression: 'aiming', position: 'right' }
      ],
      narration: 'A cobalt biotic warp field erupts across the bulkhead, twisting the rusted metal with an agonizing metallic screech. Two Eclipse mercenaries step into view, weapon sights raised, their armor emblazoned with the crescent moon insignia.',
      dialogue: '"Contract bounty is clear: eliminate anyone sniffing around the courier\'s data core. Put down that weapon, turian!"',
      choices: [
        { id: 'overload_shield', label: 'Cast Tech Overload', detail: 'Drain the vanguard\'s kinetic barrier with an omni-tool pulse' },
        { id: 'carnifex_slugs', label: 'Fire Carnifex Heavy Pistol', detail: 'Take cover and fire armor-piercing mass-accelerator rounds' },
        { id: 'tactical_flank', label: 'Signal Lia\'Vael to Flank', detail: 'Coordinate a pincer strike using steam vents for concealment' },
        { id: 'negotiate_toll', label: 'Counter with Commercial Offer', detail: 'Point out Aria\'s rule against unsanctioned firefights in District 4' }
      ],
      stateChanges: {
        barriers: -25,
        addClues: ['Eclipse Mercenaries have standing assassination orders regarding the core']
      }
    };
  }

  // Default atmospheric investigative turn
  return {
    location: currentLoc || 'Omega Station - Goza Dockside',
    backgroundId: 'omega_dockside',
    speaker: 'Narrator',
    sprites: [
      { id: 'turian_detective', name: playerChar.name || 'Vaelus', expression: 'neutral', position: 'left' }
    ],
    narration: 'The neon glare of Goza Dockside casts shimmering amber reflections across oil-slicked metal plates. Transiting freighters rumble through the asteroid core, their mass effect fields vibrating deep in your breastplate.\n\nAccording to the dossier, Lia\'Vael was last seen arguing with a volus salvage broker near the District 4 access hatch after docking her scrap-skimmer 36 hours ago.',
    dialogue: '"Omega doesn\'t give up secrets for free," your sub-vocalizer clicks with familiar turian flanging. "Time to work the angle."',
    choices: [
      { id: 'seek_doran', label: 'Interrogate Doran the Volus', detail: 'The broker\'s stall is nearby under the orange signage' },
      { id: 'scan_transponder', label: 'Calibrate Omni-Tool Scanner', detail: 'Tune receiver to Quarian Pilgrimage distress frequencies' },
      { id: 'district4_descent', label: 'Head into District 4 Tunnels', detail: 'Descend into the lawless industrial underbelly' },
      { id: 'afterlife_inquiry', label: 'Visit Afterlife Club', detail: 'Gather rumors from mercenary regulars and information brokers' }
    ],
    stateChanges: {
      credits: 0
    }
  };
}

// Development or production static serving
async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Mass Effect: Terminus Protocol server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();

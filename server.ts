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

app.use(express.json({ limit: '5mb' }));

// Shared Gemini client
const apiKey = process.env.GEMINI_API_KEY;
let ai: GoogleGenAI | null = null;
if (apiKey) {
  ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

// In-memory sliding window rate limiter to protect against abuse
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();
function apiRateLimiter(req: express.Request, res: express.Response, next: express.NextFunction) {
  const ip = req.ip || req.socket.remoteAddress || 'client_default';
  const now = Date.now();
  const windowMs = 60 * 1000; // 1 minute window
  const maxRequests = 40;

  const record = rateLimitMap.get(ip);
  if (!record || now > record.resetAt) {
    rateLimitMap.set(ip, { count: 1, resetAt: now + windowMs });
    return next();
  }

  if (record.count >= maxRequests) {
    return res.status(429).json({
      success: false,
      error: 'Tactical comms frequency saturated (Rate limit: 40 requests/min). Please standby.',
    });
  }

  record.count++;
  next();
}

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    hasApiKey: !!apiKey,
    serverTime: new Date().toISOString(),
  });
});

// Gemini Game Master Turn endpoint (with rate limiter & validation)
app.post('/api/gemini/gm-turn', apiRateLimiter, async (req, res) => {
  try {
    const {
      mission,
      playerCharacter,
      turnHistory,
      playerAction,
      activeLoreEntries,
      currentLocation,
      discoveredClues,
    } = req.body;

    if (playerAction && typeof playerAction !== 'string') {
      return res.status(400).json({ success: false, error: 'Invalid player action format.' });
    }

    const systemInstruction = `You are the Game Master for an authentic, atmospheric Mass Effect Visual Novel titled "Terminus Protocol".
CANON RULES & WORLD BUILDING:
1. Physics & Biology: Turians and Quarians are dextro-amino acid chirality (human/asari levo food triggers lethal anaphylaxis). Quarians live in sealed envirosuits; use Khelish vocabulary naturally (e.g. nar, vas, keelah se'lai, bosh'tet). Kinetic barriers deflect hyper-velocity mass-accelerator slugs, but DO NOT block heat, flamethrowers, or toxic chemicals.
2. Alien Psychology: Turians (civic duty, flanging, colony markings), Quarians (Flotilla survival, suit etiquette), Volus (ammonia suits, banking), Krogan (genophage fatalism, physical resilience), Asari (centuries-long perspective), Salarians (preemptive logic).
3. Narration: Gritty sci-fi neo-noir. 2-3 vivid paragraphs ending on a tense decision. Output valid JSON adhering to schema.`;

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
Species: ${playerCharacter?.species || 'Turian'}
Background: ${playerCharacter?.background || 'Investigation Division veteran'}

Current Discovered Clues:
${(discoveredClues || []).map((c: string) => `- ${c}`).join('\n') || 'None.'}

Active Lore Context:
${formattedLore || 'Standard Terminus station rules.'}

Recent Turn History:
${historyText || 'Mission Start.'}

Player's Current Action / Input:
"${playerAction || 'Assess the immediate surroundings.'}"

Generate the next turn in JSON. Include location, backgroundId, speaker, sprites array, narration, dialogue, 3-4 choices, and stateChanges.`;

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
        console.error('Gemini GM turn generation failed, falling back:', err);
      }
    }

    // Fallback procedural engine
    const fallbackResponse = generateProceduralTurn(
      playerAction,
      currentLocation,
      playerCharacter,
      discoveredClues
    );
    return res.json({ success: true, data: fallbackResponse, engine: 'offline-procedural' });
  } catch (error: any) {
    console.error('Error handling turn request:', error);
    return res.status(500).json({ success: false, error: 'Internal tactical comms error.' });
  }
});

// Stage A: AI Campaign Studio - Plan Generation
app.post('/api/gemini/campaign-studio/plan', apiRateLimiter, async (req, res) => {
  const { title, era, setting, protagonistSpecies, coreConflict } = req.body;

  if (ai) {
    try {
      const prompt = `As a senior Mass Effect narrative designer, create a Campaign Plan for:
Title: "${title || 'Protocol Omega'}"
Era: "${era || '2185 CE'}"
Setting: "${setting || 'Terminus Systems - Omega'}"
Protagonist: "${protagonistSpecies || 'Turian'} Operative"
Conflict: "${coreConflict || 'Recovering a weaponized prototype eezo core'}"

Return JSON strictly matching:
{
  "manifest": {
    "title": "string",
    "synopsis": "string (2-3 paragraphs)",
    "era": "string",
    "setting": "string",
    "factionsInvolved": ["string"]
  },
  "protagonist": {
    "name": "string",
    "species": "string",
    "role": "string",
    "background": "string",
    "sidearmName": "string"
  },
  "majorNPCs": [
    { "id": "string", "name": "string", "species": "string", "faction": "string", "role": "string", "personality": "string" }
  ],
  "missionOutlines": [
    { "id": "string", "title": "string", "location": "string", "objective": "string" }
  ],
  "plannedEndings": [
    { "id": "string", "title": "string", "tone": "triumph|tragedy|compromise|sacrifice", "summary": "string" }
  ]
}`;

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: prompt,
        system_instruction: 'You are an authentic Mass Effect narrative architect building lore-compliant sci-fi campaigns.',
        store: false,
        response_format: { type: 'text', mime_type: 'application/json' }
      });

      const parsed = JSON.parse(interaction.output_text?.trim() || '{}');
      return res.json({ success: true, plan: parsed, engine: 'gemini' });
    } catch (e) {
      console.error('AI Campaign Plan Error:', e);
    }
  }

  // Fallback Campaign Plan
  const plan = {
    manifest: {
      title: title || 'Shadows of the Terminus',
      synopsis: 'A high-stakes covert extraction across Omega after an Eclipse commando raid steals classified Alliance naval research.',
      era: era || '2185 CE',
      setting: setting || 'Omega Station',
      factionsInvolved: ['Eclipse Mercenaries', 'Blue Suns', 'Aria T\'Loak Enforcers']
    },
    protagonist: {
      name: 'Vaelus Kryze',
      species: protagonistSpecies || 'Turian',
      role: 'Ex-C-Sec Special Investigator',
      background: 'Citadel veteran exiled to the Terminus Systems.',
      sidearmName: 'M-6 Carnifex Heavy Pistol'
    },
    majorNPCs: [
      { id: 'informant_doran', name: 'Doran', species: 'Volus', faction: 'Salvage Brokers', role: 'Fence', personality: 'Anxious, profit-seeking' },
      { id: 'merc_leader', name: 'Captain Vorak', species: 'Batarian', faction: 'Blue Suns', role: 'Strike Commander', personality: 'Ruthless, pragmatic' }
    ],
    missionOutlines: [
      { id: 'm1_recon', title: 'Infiltrate Goza Dockside', location: 'Goza Dockside Market', objective: 'Acquire access codes from the local fence' },
      { id: 'm2_breach', title: 'District 4 Sewer Breach', location: 'District 4 Tunnels', objective: 'Neutralize the mercenary scout team' }
    ],
    plannedEndings: [
      { id: 'end_loyal', title: 'Mission Accomplished', tone: 'triumph', summary: 'Research secured and shipped back to the Alliance.' },
      { id: 'end_renegade', title: 'Terminus Warlord', tone: 'compromise', summary: 'Sold the prototype to Aria for a personal fortune.' }
    ]
  };

  return res.json({ success: true, plan, engine: 'offline-procedural' });
});

// Stage B: AI Campaign Studio - Full Campaign Assembly (Scenes, Choices, Skill Checks)
app.post('/api/gemini/campaign-studio/assemble', apiRateLimiter, async (req, res) => {
  const { plan } = req.body;
  if (!plan) {
    return res.status(400).json({ success: false, error: 'Missing campaign plan.' });
  }

  const campaignId = `campaign_${Date.now()}`;
  const startSceneId = 'scene_start';

  // Construct complete portable CampaignPackage
  const pkg = {
    manifest: {
      id: campaignId,
      title: plan.manifest?.title || 'Custom Campaign',
      author: 'Campaign Studio Architect',
      version: '1.0.0',
      engineVersion: '2.0.0',
      synopsis: plan.manifest?.synopsis || 'A custom Mass Effect campaign.',
      era: plan.manifest?.era || '2185 CE',
      startingLocationId: 'omega_dockside',
      startingSceneId: startSceneId,
      tags: ['custom', 'studio', plan.protagonist?.species?.toLowerCase() || 'turian'],
      createdAt: new Date().toISOString(),
    },
    playerDefault: {
      name: plan.protagonist?.name || 'Operative',
      species: plan.protagonist?.species || 'Turian',
      role: plan.protagonist?.role || 'Investigator',
      background: plan.protagonist?.background || 'Terminus veteran',
      sidearmName: plan.protagonist?.sidearmName || 'M-6 Carnifex',
    },
    factions: {
      eclipse: { name: 'Eclipse Mercenaries', baseReputation: -15 },
      aria_court: { name: 'Aria\'s Syndicate', baseReputation: 10 },
    },
    characters: {},
    locations: {
      omega_dockside: {
        id: 'omega_dockside',
        name: 'Goza Dockside Market',
        station: 'Omega Station',
        description: 'Atmospheric dockside market crowded with scrap peddlers.',
        defaultBackgroundId: 'omega_market',
        previewUrl: '/src/assets/images/omega_dockside_market_1798302407217.jpg',
      },
      district4: {
        id: 'district4',
        name: 'District 4 Waste Tunnels',
        station: 'Omega Station',
        description: 'Tense maintenance conduits under mercenary control.',
        defaultBackgroundId: 'district4_tunnels',
        previewUrl: '/src/assets/images/district4_tunnels_1798302409032.jpg',
      },
      afterlife: {
        id: 'afterlife',
        name: 'Afterlife Upper Level',
        station: 'Omega Station',
        description: 'The pulsing heart of Omega authority.',
        defaultBackgroundId: 'afterlife_bar',
        previewUrl: '/src/assets/images/afterlife_bar_1798302408565.jpg',
      },
    },
    missions: [
      {
        id: 'mission_primary',
        title: plan.manifest?.title || 'Primary Operation',
        description: plan.manifest?.synopsis || 'Execute the directive.',
        objectives: (plan.missionOutlines || []).map((m: any, idx: number) => ({
          id: `obj_${idx}`,
          text: `${m.title}: ${m.objective}`,
          completed: false,
        })),
      },
    ],
    scenes: {
      [startSceneId]: {
        id: startSceneId,
        locationId: 'omega_dockside',
        locationName: 'Goza Dockside Market',
        backgroundId: 'omega_market',
        speaker: 'Narrator',
        sprites: [
          { id: 'contact', name: plan.majorNPCs?.[0]?.name || 'Informant', expression: 'tense', position: 'right' }
        ],
        narration: `The mission begins under the sodium lights of the dockside. ${plan.manifest?.synopsis || 'Your contact waits beside a locked cargo locker.'}`,
        dialogue: `"You made it past the sensor grid. Good. We don't have much time before patrols rotate."`,
        choices: [
          {
            id: 'c1_tactical',
            label: '[Tactical] "Brief me on the perimeter security."',
            detail: 'Review target patrol paths before advancing.',
            alignment: 'tactical',
            targetSceneId: 'scene_infiltrate',
          },
          {
            id: 'c2_renegade',
            label: '[Renegade] "Give me the access pass or I take it."',
            detail: 'Intimidate your contact into compliance.',
            alignment: 'renegade',
            targetSceneId: 'scene_infiltrate',
            skillCheck: {
              type: 'intimidate',
              difficulty: 45,
              successSceneId: 'scene_infiltrate',
              failureSceneId: 'scene_infiltrate',
              successNarration: 'The contact backs down immediately and hands over the keycard.',
              failureNarration: 'The contact scowls but reluctantly unlocks the gate.',
            },
          },
          {
            id: 'c3_bribe',
            label: '[Bribe] "150 credits for safe transit."',
            detail: 'Secure immediate assistance with credits.',
            alignment: 'paragon',
            targetSceneId: 'scene_infiltrate',
            effects: [{ type: 'modify_credits', value: -150 }],
          },
        ],
      },
      scene_infiltrate: {
        id: 'scene_infiltrate',
        locationId: 'district4',
        locationName: 'District 4 Waste Tunnels',
        backgroundId: 'district4_tunnels',
        speaker: 'Narrator',
        sprites: [],
        narration: 'You penetrate the maintenance conduits. Distant gunfire clatters against the steel bulkheads as you reach the objective vault.',
        dialogue: '',
        onEnterEffects: [
          { type: 'add_clue', value: 'Objective vault reached in District 4 conduit grid' },
          { type: 'unlock_location', value: 'District 4 Waste Tunnels' },
        ],
        choices: [
          {
            id: 'c_finish_triumph',
            label: 'Secure the payload for the Alliance',
            detail: 'Complete the contract with honor.',
            alignment: 'paragon',
            targetSceneId: 'scene_ending_triumph',
          },
          {
            id: 'c_finish_compromise',
            label: 'Keep the prototype and fence it on Omega',
            detail: 'Choose wealth over military loyalty.',
            alignment: 'renegade',
            targetSceneId: 'scene_ending_compromise',
          },
        ],
      },
      scene_ending_triumph: {
        id: 'scene_ending_triumph',
        locationId: 'omega_dockside',
        locationName: 'Goza Dockside Market',
        backgroundId: 'omega_market',
        speaker: 'Narrator',
        sprites: [],
        narration: 'With the payload safely secured, your transport cuts eezo power and slips through the mass relay. The mission is an unqualified success.',
        dialogue: '',
        isEnding: true,
        endingId: 'end_loyal',
        choices: [],
      },
      scene_ending_compromise: {
        id: 'scene_ending_compromise',
        locationId: 'afterlife',
        locationName: 'Afterlife Upper Level',
        backgroundId: 'afterlife_bar',
        speaker: 'Narrator',
        sprites: [],
        narration: 'Aria\'s payment chits ping onto your omni-tool in six-digit transfers. You survived the Terminus, richer and more dangerous than before.',
        dialogue: '',
        isEnding: true,
        endingId: 'end_renegade',
        choices: [],
      },
    },
    endings: {
      end_loyal: {
        id: 'end_loyal',
        title: 'Duty Fulfilled',
        narrative: 'You delivered the objective and preserved galactic security.',
        tone: 'triumph',
      },
      end_renegade: {
        id: 'end_renegade',
        title: 'Terminus Opportunist',
        narrative: 'On Omega, you took what was yours and carved your name into the underworld.',
        tone: 'compromise',
      },
    },
    loreReferences: [23, 45, 112],
  };

  return res.json({ success: true, package: pkg });
});

function generateProceduralTurn(
  playerAction: string = '',
  currentLoc: string = 'Goza Dockside',
  playerChar: { name?: string; species?: string } = {},
  clues: string[] = []
) {
  const lower = playerAction.toLowerCase();

  if (lower.includes('volus') || lower.includes('doran') || lower.includes('broker') || lower.includes('pawn')) {
    return {
      location: 'Goza Dockside - Merchant Row',
      backgroundId: 'omega_market',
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
        unlockLocations: ['District 4 Waste Tunnels']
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
        unlockLocations: ['Afterlife Upper Level']
      }
    };
  }

  // Default atmospheric investigative turn
  return {
    location: currentLoc || 'Omega Station - Goza Dockside',
    backgroundId: 'omega_market',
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

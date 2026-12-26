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

app.use(express.json({ limit: '2mb' }));

// Shared Gemini client (kept strictly server-side; never exposed to client bundles)
const apiKey = process.env.GEMINI_API_KEY;
let ai: GoogleGenAI | null = null;
if (apiKey) {
  ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

// Bounded sliding-window rate limiter with periodic stale IP cleanup
const RATE_WINDOW_MS = 60 * 1000;
const RATE_MAX_REQUESTS = 30;
const MAX_TRACKED_CLIENTS = 1000;
const rateLimitLog = new Map<string, number[]>();

function pruneRateLimiter(now: number) {
  for (const [ip, timestamps] of rateLimitLog.entries()) {
    const active = timestamps.filter(ts => now - ts < RATE_WINDOW_MS);
    if (active.length === 0) {
      rateLimitLog.delete(ip);
    } else {
      rateLimitLog.set(ip, active);
    }
  }
  // Evict oldest keys if map still exceeds cap
  if (rateLimitLog.size > MAX_TRACKED_CLIENTS) {
    const overflow = rateLimitLog.size - MAX_TRACKED_CLIENTS;
    let removed = 0;
    for (const key of rateLimitLog.keys()) {
      rateLimitLog.delete(key);
      removed++;
      if (removed >= overflow) break;
    }
  }
}

setInterval(() => pruneRateLimiter(Date.now()), RATE_WINDOW_MS).unref();

function apiRateLimiter(req: express.Request, res: express.Response, next: express.NextFunction) {
  const ip = (req.ip || req.socket.remoteAddress || 'unknown').slice(0, 64);
  const now = Date.now();
  const prev = (rateLimitLog.get(ip) || []).filter(ts => now - ts < RATE_WINDOW_MS);

  if (prev.length >= RATE_MAX_REQUESTS) {
    res.setHeader('Retry-After', String(Math.ceil((RATE_WINDOW_MS - (now - prev[0])) / 1000)));
    return res.status(429).json({
      success: false,
      error: `Rate limit exceeded (${RATE_MAX_REQUESTS} requests per minute). Please wait before retrying.`,
    });
  }

  prev.push(now);
  rateLimitLog.set(ip, prev);
  if (rateLimitLog.size > MAX_TRACKED_CLIENTS) {
    pruneRateLimiter(now);
  }
  next();
}

function clampString(val: unknown, maxLen: number, fallback = ''): string {
  if (typeof val !== 'string') return fallback;
  return val.trim().slice(0, maxLen);
}

// Health check endpoint
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    hasApiKey: !!apiKey,
    rateLimitMode: 'sliding-window',
    offlinePlaySupported: true,
    serverTime: new Date().toISOString(),
  });
});

// Optional Gemini Game Master Turn endpoint (not required for offline campaigns)
app.post('/api/gemini/gm-turn', apiRateLimiter, async (req, res) => {
  try {
    const body = req.body;
    if (!body || typeof body !== 'object') {
      return res.status(400).json({ success: false, error: 'Invalid request body.' });
    }

    const playerAction = clampString(body.playerAction, 600);
    if (!playerAction) {
      return res.status(400).json({ success: false, error: 'playerAction must be a non-empty string.' });
    }

    if (!ai) {
      return res.status(503).json({
        success: false,
        aiAvailable: false,
        error: 'Optional Gemini GM service is not configured on this server. Offline campaign engine remains fully playable.',
      });
    }

    const currentLocation = clampString(body.currentLocation, 120, 'Omega Station');
    const missionTitle = clampString(body.mission?.title, 120, 'Active Mission');
    const missionPremise = clampString(body.mission?.premise, 600, '');
    const playerName = clampString(body.playerCharacter?.name, 80, 'Operative');
    const playerSpecies = clampString(body.playerCharacter?.species, 40, 'Turian');
    const clues = Array.isArray(body.discoveredClues)
      ? body.discoveredClues.filter((c: unknown) => typeof c === 'string').slice(-15).map((c: string) => c.slice(0, 200))
      : [];
    const loreEntries = Array.isArray(body.activeLoreEntries)
      ? body.activeLoreEntries.slice(0, 8)
      : [];
    const history = Array.isArray(body.turnHistory)
      ? body.turnHistory.slice(-4)
      : [];

    const formattedLore = loreEntries
      .map((e: { comment?: string; content?: string }) => `[CODEX: ${clampString(e?.comment, 80, 'Entry')}]\n${clampString(e?.content, 500)}`)
      .join('\n\n');

    const historyText = history
      .map((t: { speaker?: string; text?: string; action?: string }) =>
        t?.action ? `[Player Action]: ${clampString(t.action, 200)}` : `[${clampString(t?.speaker, 60, 'Narrator')}]: ${clampString(t?.text, 300)}`
      )
      .join('\n');

    const systemInstruction = `You are the optional narrative Game Master for "Mass Effect: Terminus Protocol".
Follow Mass Effect canon: dextro/levo amino-acid biology (turians/quarians are dextro), quarian sealed enviro-suits & Khelish terms, kinetic barriers blocking high-velocity slugs but not heat/toxins, alien psychology.
Return valid JSON only. Keep narration gritty, 2 short paragraphs. Do NOT award absurd credits or modify stats outside -20..+20 barriers/health.`;

    const prompt = `Mission: ${missionTitle}\nPremise: ${missionPremise}\nLocation: ${currentLocation}\nProtagonist: ${playerName} (${playerSpecies})\nClues:\n${clues.map((c: string) => `- ${c}`).join('\n') || 'None.'}\nLore:\n${formattedLore || 'Standard Mass Effect canon.'}\nRecent History:\n${historyText || 'Start.'}\nPlayer Action: "${playerAction}"\nRespond in JSON with location, backgroundId, speaker, sprites, narration, dialogue, choices (3-4), and optional stateChanges.`;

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
                  position: { type: 'string' },
                },
                required: ['id', 'name', 'expression', 'position'],
              },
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
                  detail: { type: 'string' },
                },
                required: ['id', 'label', 'detail'],
              },
            },
            stateChanges: {
              type: 'object',
              properties: {
                barriers: { type: 'number' },
                health: { type: 'number' },
                credits: { type: 'number' },
                addClues: { type: 'array', items: { type: 'string' } },
                unlockLocations: { type: 'array', items: { type: 'string' } },
              },
            },
          },
          required: ['location', 'backgroundId', 'speaker', 'sprites', 'narration', 'dialogue', 'choices'],
        },
      },
    });

    const text = interaction.output_text?.trim() || '{}';
    const parsed = JSON.parse(text);
    return res.json({ success: true, data: parsed, engine: 'gemini' });
  } catch (err) {
    console.error('Gemini GM turn error:', err instanceof Error ? err.message : 'unknown');
    return res.status(502).json({
      success: false,
      aiAvailable: !!ai,
      error: 'Unable to generate an AI turn right now. Continue using offline campaign choices.',
    });
  }
});

// Stage A: Optional AI Campaign Studio - Plan Drafting
app.post('/api/gemini/campaign-studio/plan', apiRateLimiter, async (req, res) => {
  try {
    const title = clampString(req.body?.title, 120);
    const era = clampString(req.body?.era, 80, '2185 CE');
    const setting = clampString(req.body?.setting, 140, 'Omega Station');
    const protagonistSpecies = clampString(req.body?.protagonistSpecies, 40, 'Turian');
    const coreConflict = clampString(req.body?.coreConflict, 800);

    if (!title || !coreConflict) {
      return res.status(400).json({
        success: false,
        error: 'Campaign title and core conflict are required.',
      });
    }

    if (!ai) {
      return res.status(503).json({
        success: false,
        aiAvailable: false,
        error: 'Gemini API is not configured. Use the offline Campaign Studio editor to author, validate, and export campaigns directly.',
      });
    }

    const prompt = `As a Mass Effect narrative architect, draft a structured Campaign Plan JSON for:
Title: "${title}"
Era: "${era}"
Setting: "${setting}"
Protagonist Species: "${protagonistSpecies}"
Core Conflict: "${coreConflict}"

Return JSON strictly matching:
{
  "manifest": { "title": "string", "synopsis": "string", "era": "string", "setting": "string" },
  "protagonist": { "name": "string", "species": "string", "role": "string", "background": "string", "sidearmName": "string" },
  "majorNPCs": [{ "id": "safe_id", "name": "string", "species": "string", "faction": "string", "personality": "string", "motivations": "string" }],
  "locations": [{ "id": "safe_id", "name": "string", "station": "string", "description": "string", "defaultBackgroundId": "omega_dockside|district4_tunnels|afterlife_bar|citadel_presidium" }],
  "missionOutlines": [{ "id": "safe_id", "title": "string", "description": "string", "objectives": [{ "id": "safe_id", "text": "string" }] }],
  "plannedEndings": [{ "id": "safe_id", "title": "string", "tone": "triumph|tragedy|compromise|sacrifice", "narrative": "string" }]
}`;

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      system_instruction: 'Return strict Mass Effect canon-compliant JSON only. Use lowercase underscore-safe IDs.',
      store: false,
      response_format: { type: 'text', mime_type: 'application/json' },
    });

    const parsed = JSON.parse(interaction.output_text?.trim() || '{}');
    return res.json({ success: true, plan: parsed, engine: 'gemini' });
  } catch (err) {
    console.error('AI campaign plan error:', err instanceof Error ? err.message : 'unknown');
    return res.status(502).json({
      success: false,
      error: 'AI plan drafting failed. You can continue authoring manually in the offline studio.',
    });
  }
});

// Stage B: Optional AI Campaign Studio - Assemble Scenes & Dialogue Graph from Plan
app.post('/api/gemini/campaign-studio/assemble', apiRateLimiter, async (req, res) => {
  try {
    const plan = req.body?.plan;
    if (!plan || typeof plan !== 'object' || !plan.manifest?.title) {
      return res.status(400).json({ success: false, error: 'A valid campaign plan object is required.' });
    }

    if (!ai) {
      return res.status(503).json({
        success: false,
        aiAvailable: false,
        error: 'Gemini API is not configured. Use the offline Campaign Studio editor to author and assemble your scenes without AI.',
      });
    }

    const prompt = `Convert this Mass Effect Campaign Plan into a COMPLETE, playable CampaignPackage JSON (engineVersion "3.0.0") with 4 to 6 interconnected branching scenes, real dialogue matching each NPC's voice, at least 1 skillCheck using combat/tech/charm/intimidate/investigation/biotics, real effects (add_clue, modify_credits, modify_npc_relationship, complete_objective, record_decision, trigger_ending), and endings referenced by isEnding scenes.

Use ONLY supported backgroundId values: omega_dockside, district4_tunnels, afterlife_bar, citadel_presidium.
Every choice targetSceneId, skillCheck.successSceneId, skillCheck.failureSceneId, and endingId MUST exist in the JSON.
Every scene key in "scenes" MUST equal its internal "id".

Campaign Plan:
${JSON.stringify(plan).slice(0, 6000)}

Return ONLY the CampaignPackage JSON object.`;

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      system_instruction: 'You are an expert Mass Effect RPG systems designer. Output valid, strictly self-consistent CampaignPackage JSON with no markdown fences.',
      store: false,
      response_format: { type: 'text', mime_type: 'application/json' },
    });

    const parsed = JSON.parse(interaction.output_text?.trim() || '{}');
    return res.json({ success: true, package: parsed, engine: 'gemini' });
  } catch (err) {
    console.error('AI campaign assembly error:', err instanceof Error ? err.message : 'unknown');
    return res.status(502).json({
      success: false,
      error: 'AI scene assembly failed. You can edit scenes directly in the offline studio.',
    });
  }
});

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
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Mass Effect: Terminus Protocol server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();

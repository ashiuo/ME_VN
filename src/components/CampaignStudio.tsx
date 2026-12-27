import React, { useState } from 'react';
import {
  Sparkles,
  CheckCircle,
  AlertTriangle,
  Download,
  X,
  Play,
  Plus,
  Trash2,
  Wrench,
} from 'lucide-react';
import {
  CampaignPackage,
  StoryScene,
  StoryChoice,
  EffectType,
  SkillCheckType,
} from '../types/campaign';
import {
  ENGINE_VERSION,
  exportCampaignToJSON,
  validateCampaignPackage,
} from '../engine/campaignPackage';
import { sound } from '../utils/audio';
import { isStandaloneOfflineRuntime } from '../utils/settings';

interface CampaignStudioProps {
  isOpen: boolean;
  onClose: () => void;
  onInstallCampaign: (pkg: CampaignPackage) => { ok: boolean; errors: string[]; warnings: string[] };
}

type StudioTab = 'concept' | 'world' | 'missions' | 'scenes' | 'validate';

function createBlankDraft(): CampaignPackage {
  const id = `custom_${Date.now().toString(36)}`;
  return {
    manifest: {
      id,
      title: 'Untitled Terminus Operation',
      author: 'Independent Author',
      version: '1.0.0',
      engineVersion: ENGINE_VERSION,
      synopsis: 'An operative uncovers a smuggling ring operating out of Omega\'s lower decks.',
      era: 'Terminus Systems, 2185 CE',
      startingLocationId: 'dock_hub',
      startingSceneId: 'scene_opening',
      startingCredits: 800,
      maxInventoryCapacity: 24,
      startingItems: ['Omni-Tool Scanner', 'Medi-Gel', 'M-5 Phalanx'],
      tags: ['custom', 'offline'],
      createdAt: new Date().toISOString(),
    },
    playerDefault: {
      name: 'Kaelen Vey',
      species: 'Turian',
      playerClass: 'Detective',
      role: 'Freelance Investigator',
      background: 'Former Citadel security analyst working off-grid.',
      sidearmName: 'M-5 Phalanx',
    },
    factions: {
      local_syndicate: { name: 'Dockside Syndicate', baseReputation: 0 },
    },
    characters: {
      broker_01: {
        id: 'broker_01',
        name: 'Tarik',
        species: 'Volus',
        faction: 'Dockside Syndicate',
        personality: 'Cautious and transactional.',
        motivations: 'Keep credits flowing without mercenary attention.',
        baseDisposition: 0,
        baseTrust: 0,
        baseHostility: 10,
      },
    },
    locations: {
      dock_hub: {
        id: 'dock_hub',
        name: 'Docking Bay 9',
        station: 'Omega Station',
        description: 'A humid freight berth stacked with unmarked eezo crates.',
        defaultBackgroundId: 'omega_dockside',
        previewUrl: '/src/assets/images/omega_dockside_market_1798302407217.jpg',
        unlockedByDefault: true,
      },
    },
    missions: [
      {
        id: 'main_op',
        title: 'Trace the Cargo',
        description: 'Locate the missing courier manifesto inside Docking Bay 9.',
        autoStart: true,
        objectives: [
          { id: 'obj_contact', text: 'Question the dockside broker', completed: false },
          { id: 'obj_resolve', text: 'Resolve the cargo handover', completed: false },
        ],
      },
    ],
    scenes: {
      scene_opening: {
        id: 'scene_opening',
        locationId: 'dock_hub',
        locationName: 'Docking Bay 9',
        backgroundId: 'omega_dockside',
        speaker: 'Tarik',
        sprites: [{ id: 'broker_01', name: 'Tarik', expression: 'tense', position: 'right' }],
        narration: 'Yellow caution lights sweep across rusted shipping bulkheads. Your contact waits beside a sealed lockbox.',
        dialogue: '"*Hsssh*... You\'re late. Two patrols already swept this deck."',
        choices: [
          {
            id: 'c_resolve',
            label: '[Paragon] Secure the manifest peacefully',
            detail: 'Offer safe passage in exchange for the cargo log.',
            alignment: 'paragon',
            targetSceneId: 'scene_ending_ok',
            effects: [
              { type: 'complete_objective', key: 'main_op:obj_contact' },
              { type: 'add_clue', value: 'Manifest links shipment to District 4' },
            ],
          },
        ],
      },
      scene_ending_ok: {
        id: 'scene_ending_ok',
        locationId: 'dock_hub',
        locationName: 'Docking Bay 9',
        backgroundId: 'omega_dockside',
        speaker: 'Narrator',
        sprites: [],
        narration: 'With the manifest decrypted and stored on your omni-tool, you disappear cleanly into the station crowd.',
        dialogue: '',
        isEnding: true,
        endingId: 'end_resolved',
        onEnterEffects: [
          { type: 'complete_objective', key: 'main_op:obj_resolve' },
          { type: 'modify_credits', value: 500 },
          { type: 'trigger_ending', value: 'end_resolved' },
        ],
        choices: [],
      },
    },
    endings: {
      end_resolved: {
        id: 'end_resolved',
        title: 'Clean Extraction',
        narrative: 'You secured the manifest without firing a single mass-accelerator round.',
        tone: 'triumph',
      },
    },
    loreReferences: [],
  };
}

export function CampaignStudio({ isOpen, onClose, onInstallCampaign }: CampaignStudioProps) {
  const [tab, setTab] = useState<StudioTab>('concept');
  const [draft, setDraft] = useState<CampaignPackage>(() => createBlankDraft());
  const [selectedSceneId, setSelectedSceneId] = useState<string>('scene_opening');
  const [aiStatus, setAiStatus] = useState<string | null>(null);
  const [isAiBusy, setIsAiBusy] = useState<boolean>(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);

  // Quick-add form states
  const [newNpcName, setNewNpcName] = useState('');
  const [newNpcSpecies, setNewNpcSpecies] = useState('Asari');
  const [newLocName, setNewLocName] = useState('');
  const [newLocBg, setNewLocBg] = useState('district4_tunnels');
  const [newMissionTitle, setNewMissionTitle] = useState('');
  const [newEndingTitle, setNewEndingTitle] = useState('');
  const [newSceneIdInput, setNewSceneIdInput] = useState('');

  if (!isOpen) return null;

  const validation = validateCampaignPackage(draft);
  const sceneIds = Object.keys(draft.scenes);
  const activeScene = draft.scenes[selectedSceneId] || draft.scenes[sceneIds[0]];

  const updateManifest = (patch: Partial<CampaignPackage['manifest']>) => {
    setDraft(prev => ({ ...prev, manifest: { ...prev.manifest, ...patch } }));
  };

  const updateScene = (sceneId: string, updater: (s: StoryScene) => StoryScene) => {
    setDraft(prev => ({
      ...prev,
      scenes: { ...prev.scenes, [sceneId]: updater(prev.scenes[sceneId]) },
    }));
  };

  const handleAddScene = () => {
    const cleanId = (newSceneIdInput.trim() || `scene_${sceneIds.length + 1}`).replace(/[^a-zA-Z0-9_-]/g, '_');
    if (draft.scenes[cleanId]) return;
    const firstLoc = Object.values(draft.locations)[0];
    setDraft(prev => ({
      ...prev,
      scenes: {
        ...prev.scenes,
        [cleanId]: {
          id: cleanId,
          locationId: firstLoc?.id || 'dock_hub',
          locationName: firstLoc?.name || 'Sector',
          backgroundId: firstLoc?.defaultBackgroundId || 'omega_dockside',
          speaker: 'Narrator',
          sprites: [],
          narration: 'Describe what happens in this scene.',
          dialogue: '',
          choices: [],
        },
      },
    }));
    setSelectedSceneId(cleanId);
    setNewSceneIdInput('');
  };

  const handleDeleteScene = (id: string) => {
    if (sceneIds.length <= 1 || id === draft.manifest.startingSceneId) return;
    setDraft(prev => {
      const nextScenes = { ...prev.scenes };
      delete nextScenes[id];
      return { ...prev, scenes: nextScenes };
    });
    const nextFirst = sceneIds.find(s => s !== id);
    if (nextFirst) setSelectedSceneId(nextFirst);
  };

  const handleAddChoice = (sceneId: string) => {
    const nextTarget = sceneIds.find(s => s !== sceneId) || sceneId;
    const newChoice: StoryChoice = {
      id: `choice_${Date.now().toString(36)}`,
      label: 'New Choice',
      detail: 'Describe the consequence or tone.',
      alignment: 'tactical',
      targetSceneId: nextTarget,
    };
    updateScene(sceneId, s => ({ ...s, choices: [...s.choices, newChoice] }));
  };

  const handleUpdateChoice = (sceneId: string, idx: number, patch: Partial<StoryChoice>) => {
    updateScene(sceneId, s => ({
      ...s,
      choices: s.choices.map((c, i) => (i === idx ? { ...c, ...patch } : c)),
    }));
  };

  const handleDeleteChoice = (sceneId: string, idx: number) => {
    updateScene(sceneId, s => ({
      ...s,
      choices: s.choices.filter((_, i) => i !== idx),
    }));
  };

  // Optional AI Draft (strictly honest — never fakes AI responses if server/key missing)
  const handleOptionalAiDraft = async () => {
    if (isStandaloneOfflineRuntime()) {
      setAiStatus(
        'Offline / standalone build detected. AI drafting requires running the local server with GEMINI_API_KEY; manual authoring and export work fully offline.'
      );
      return;
    }
    setIsAiBusy(true);
    setAiStatus(null);
    sound.playChoiceSelect();
    try {
      const planRes = await fetch('/api/gemini/campaign-studio/plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: draft.manifest.title,
          era: draft.manifest.era,
          setting: Object.values(draft.locations)[0]?.station || 'Omega Station',
          protagonistSpecies: draft.playerDefault.species,
          coreConflict: draft.manifest.synopsis,
        }),
      });
      const planData = await planRes.json();
      if (!planRes.ok || !planData.success || !planData.plan) {
        setAiStatus(planData.error || 'AI service unavailable. Continue authoring offline in the Studio tabs.');
        return;
      }

      const assembleRes = await fetch('/api/gemini/campaign-studio/assemble', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan: planData.plan }),
      });
      const assembleData = await assembleRes.json();
      if (!assembleRes.ok || !assembleData.success || !assembleData.package) {
        setAiStatus(assembleData.error || 'AI scene assembly failed. Review manually in the Studio tabs.');
        return;
      }

      const pkg = assembleData.package as CampaignPackage;
      setDraft(pkg);
      const firstId = pkg.manifest?.startingSceneId || Object.keys(pkg.scenes || {})[0];
      if (firstId) setSelectedSceneId(firstId);
      setAiStatus('AI drafted a campaign package. Review continuity in Validate before publishing.');
      setTab('validate');
      sound.playCodexPing();
    } catch {
      setAiStatus('Offline / server unreachable. Full manual authoring, validation, and export work locally.');
    } finally {
      setIsAiBusy(false);
    }
  };

  const handleInstallToLibrary = () => {
    if (!validation.valid) {
      setStatusMsg({ type: 'error', text: 'Resolve validation errors before installing.' });
      setTab('validate');
      return;
    }
    const res = onInstallCampaign(draft);
    if (res.ok) {
      sound.playCodexPing();
      setStatusMsg({ type: 'ok', text: `Installed "${draft.manifest.title}" into Campaign Library.` });
      onClose();
    } else {
      setStatusMsg({ type: 'error', text: res.errors[0] || 'Failed to install campaign.' });
    }
  };

  const handleDownload = () => {
    const json = exportCampaignToJSON(draft);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${draft.manifest.id}_v${draft.manifest.version}.campaign.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const tabs: Array<{ id: StudioTab; label: string }> = [
    { id: 'concept', label: 'Concept' },
    { id: 'world', label: 'World & NPCs' },
    { id: 'missions', label: 'Missions' },
    { id: 'scenes', label: 'Scenes' },
    { id: 'validate', label: `Validate (${validation.errors.length})` },
  ];

  return (
    <div className="fixed inset-0 z-[55] flex items-end sm:items-center justify-center bg-black/85 backdrop-blur-sm sm:p-4">
      <div className="relative w-full max-w-5xl h-[92dvh] bg-slate-950 border-t-2 sm:border-2 border-cyan-500/60 rounded-t-xl sm:rounded-none sm:me-corner-clip flex flex-col overflow-hidden text-slate-100 shadow-2xl">
        {/* Header */}
        <div className="px-4 sm:px-6 py-3 border-b border-slate-800 bg-slate-900/95 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Wrench className="w-5 h-5 text-cyan-400 shrink-0" />
            <div className="min-w-0">
              <h2 className="font-display font-bold text-base sm:text-lg tracking-wider text-cyan-300 uppercase truncate">
                Campaign Studio
              </h2>
              <p className="text-[11px] text-slate-400 truncate">
                Offline-first authoring · Live validation · Portable JSON export
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Campaign Studio"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-slate-800 bg-slate-950 overflow-x-auto shrink-0">
          {tabs.map(t => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`min-h-[42px] px-3.5 sm:px-5 text-xs font-mono uppercase whitespace-nowrap border-b-2 transition-colors ${
                tab === t.id
                  ? 'border-cyan-400 text-cyan-300 bg-cyan-950/30 font-bold'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {statusMsg && (
          <div className={`mx-4 mt-3 px-3 py-2 text-xs font-mono rounded border ${statusMsg.type === 'ok' ? 'bg-emerald-950/50 border-emerald-500/50 text-emerald-200' : 'bg-rose-950/50 border-rose-500/50 text-rose-200'}`}>
            {statusMsg.text}
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          {/* 1. CONCEPT */}
          {tab === 'concept' && (
            <div className="space-y-4 max-w-3xl">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-mono text-cyan-400 uppercase mb-1">Campaign ID (safe slug)</label>
                  <input
                    value={draft.manifest.id}
                    onChange={e => updateManifest({ id: e.target.value.replace(/[^a-zA-Z0-9._:-]/g, '_') })}
                    className="w-full min-h-[40px] bg-slate-900 border border-slate-700 rounded px-3 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-mono text-cyan-400 uppercase mb-1">Title</label>
                  <input
                    value={draft.manifest.title}
                    onChange={e => updateManifest({ title: e.target.value })}
                    className="w-full min-h-[40px] bg-slate-900 border border-slate-700 rounded px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-mono text-cyan-400 uppercase mb-1">Era</label>
                  <input
                    value={draft.manifest.era}
                    onChange={e => updateManifest({ era: e.target.value })}
                    className="w-full min-h-[40px] bg-slate-900 border border-slate-700 rounded px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-mono text-cyan-400 uppercase mb-1">Author</label>
                  <input
                    value={draft.manifest.author}
                    onChange={e => updateManifest({ author: e.target.value })}
                    className="w-full min-h-[40px] bg-slate-900 border border-slate-700 rounded px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-mono text-cyan-400 uppercase mb-1">Starting Scene</label>
                  <select
                    value={draft.manifest.startingSceneId}
                    onChange={e => updateManifest({ startingSceneId: e.target.value })}
                    className="w-full min-h-[40px] bg-slate-900 border border-slate-700 rounded px-3 text-sm"
                  >
                    {sceneIds.map(id => <option key={id} value={id}>{id}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-mono text-cyan-400 uppercase mb-1">Starting Credits</label>
                  <input
                    type="number"
                    min={0}
                    max={999999}
                    value={draft.manifest.startingCredits ?? 800}
                    onChange={e => updateManifest({ startingCredits: Math.max(0, parseInt(e.target.value, 10) || 0) })}
                    className="w-full min-h-[40px] bg-slate-900 border border-slate-700 rounded px-3 text-sm font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-mono text-cyan-400 uppercase mb-1">Synopsis / Core Premise</label>
                <textarea
                  rows={3}
                  value={draft.manifest.synopsis}
                  onChange={e => updateManifest({ synopsis: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700 rounded px-3 py-2 text-sm"
                />
              </div>

              <div className="p-3.5 bg-slate-900/70 border border-slate-800 rounded space-y-3">
                <div className="text-xs font-mono text-amber-400 uppercase">Default Protagonist</div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <input
                    placeholder="Name"
                    value={draft.playerDefault.name}
                    onChange={e => setDraft(p => ({ ...p, playerDefault: { ...p.playerDefault, name: e.target.value } }))}
                    className="min-h-[38px] bg-slate-950 border border-slate-700 rounded px-3 text-xs"
                  />
                  <select
                    value={draft.playerDefault.species}
                    onChange={e => setDraft(p => ({ ...p, playerDefault: { ...p.playerDefault, species: e.target.value as any } }))}
                    className="min-h-[38px] bg-slate-950 border border-slate-700 rounded px-3 text-xs"
                  >
                    {['Turian', 'Quarian', 'Salarian', 'Asari', 'Krogan', 'Human'].map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                  <input
                    placeholder="Sidearm"
                    value={draft.playerDefault.sidearmName}
                    onChange={e => setDraft(p => ({ ...p, playerDefault: { ...p.playerDefault, sidearmName: e.target.value } }))}
                    className="min-h-[38px] bg-slate-950 border border-slate-700 rounded px-3 text-xs"
                  />
                </div>
              </div>

              {/* Optional AI Assist */}
              <div className="p-3.5 bg-cyan-950/20 border border-cyan-500/30 rounded space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs text-cyan-200">
                    <strong>Optional AI Assistant:</strong> Draft scenes into the schema using Gemini (server key required).
                  </div>
                  <button
                    type="button"
                    disabled={isAiBusy}
                    onClick={handleOptionalAiDraft}
                    className="min-h-[38px] px-3.5 bg-cyan-700 hover:bg-cyan-600 disabled:opacity-50 text-white rounded text-xs font-mono uppercase flex items-center gap-1.5"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    {isAiBusy ? 'Drafting...' : 'Draft with AI'}
                  </button>
                </div>
                {aiStatus && <p className="text-[11px] font-mono text-amber-300">{aiStatus}</p>}
              </div>
            </div>
          )}

          {/* 2. WORLD & NPCS */}
          {tab === 'world' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* NPCs */}
              <div className="space-y-3">
                <h3 className="text-xs font-mono text-cyan-400 uppercase">NPC Roster ({Object.keys(draft.characters).length})</h3>
                <div className="flex gap-2">
                  <input
                    placeholder="NPC name"
                    value={newNpcName}
                    onChange={e => setNewNpcName(e.target.value)}
                    className="flex-1 min-h-[38px] bg-slate-900 border border-slate-700 rounded px-2.5 text-xs"
                  />
                  <select
                    value={newNpcSpecies}
                    onChange={e => setNewNpcSpecies(e.target.value)}
                    className="min-h-[38px] bg-slate-900 border border-slate-700 rounded px-2 text-xs"
                  >
                    {['Turian', 'Quarian', 'Asari', 'Salarian', 'Volus', 'Krogan', 'Batarian', 'Human'].map(s => <option key={s}>{s}</option>)}
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      if (!newNpcName.trim()) return;
                      const id = newNpcName.toLowerCase().replace(/[^a-z0-9]+/g, '_') || `npc_${Date.now()}`;
                      setDraft(p => ({
                        ...p,
                        characters: {
                          ...p.characters,
                          [id]: {
                            id,
                            name: newNpcName.trim(),
                            species: newNpcSpecies,
                            faction: 'Independent',
                            personality: 'Pragmatic.',
                            baseDisposition: 0,
                          },
                        },
                      }));
                      setNewNpcName('');
                    }}
                    className="min-h-[38px] px-3 bg-cyan-600 rounded text-white"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
                {Object.values(draft.characters).map(npc => (
                  <div key={npc.id} className="p-3 bg-slate-900/70 border border-slate-800 rounded flex items-center justify-between gap-2 text-xs">
                    <div>
                      <div className="font-bold text-slate-100">{npc.name} <span className="font-mono text-[10px] text-slate-400">({npc.id})</span></div>
                      <div className="text-[11px] text-slate-400">{npc.species} · {npc.faction}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDraft(p => {
                        const chars = { ...p.characters };
                        delete chars[npc.id];
                        return { ...p, characters: chars };
                      })}
                      className="p-1.5 text-slate-500 hover:text-rose-400"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              {/* Locations */}
              <div className="space-y-3">
                <h3 className="text-xs font-mono text-amber-400 uppercase">Locations ({Object.keys(draft.locations).length})</h3>
                <div className="flex gap-2">
                  <input
                    placeholder="Location name"
                    value={newLocName}
                    onChange={e => setNewLocName(e.target.value)}
                    className="flex-1 min-h-[38px] bg-slate-900 border border-slate-700 rounded px-2.5 text-xs"
                  />
                  <select
                    value={newLocBg}
                    onChange={e => setNewLocBg(e.target.value)}
                    className="min-h-[38px] bg-slate-900 border border-slate-700 rounded px-2 text-xs"
                  >
                    <option value="omega_dockside">Dockside</option>
                    <option value="district4_tunnels">Tunnels</option>
                    <option value="afterlife_bar">Afterlife</option>
                    <option value="citadel_presidium">Presidium</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      if (!newLocName.trim()) return;
                      const id = newLocName.toLowerCase().replace(/[^a-z0-9]+/g, '_') || `loc_${Date.now()}`;
                      setDraft(p => ({
                        ...p,
                        locations: {
                          ...p.locations,
                          [id]: {
                            id,
                            name: newLocName.trim(),
                            station: 'Omega Station',
                            description: 'Custom campaign sector.',
                            defaultBackgroundId: newLocBg,
                            previewUrl: '',
                            unlockedByDefault: true,
                          },
                        },
                      }));
                      setNewLocName('');
                    }}
                    className="min-h-[38px] px-3 bg-amber-600 rounded text-white"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
                {Object.values(draft.locations).map(loc => (
                  <div key={loc.id} className="p-3 bg-slate-900/70 border border-slate-800 rounded flex items-center justify-between gap-2 text-xs">
                    <div>
                      <div className="font-bold text-slate-100">{loc.name} <span className="font-mono text-[10px] text-slate-400">({loc.id})</span></div>
                      <div className="text-[11px] text-slate-400">{loc.defaultBackgroundId}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDraft(p => {
                        const locs = { ...p.locations };
                        delete locs[loc.id];
                        return { ...p, locations: locs };
                      })}
                      className="p-1.5 text-slate-500 hover:text-rose-400"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 3. MISSIONS & ENDINGS */}
          {tab === 'missions' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-3">
                <h3 className="text-xs font-mono text-amber-400 uppercase">Missions ({draft.missions.length})</h3>
                <div className="flex gap-2">
                  <input
                    placeholder="New mission title"
                    value={newMissionTitle}
                    onChange={e => setNewMissionTitle(e.target.value)}
                    className="flex-1 min-h-[38px] bg-slate-900 border border-slate-700 rounded px-2.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newMissionTitle.trim()) return;
                      const id = newMissionTitle.toLowerCase().replace(/[^a-z0-9]+/g, '_') || `mission_${Date.now()}`;
                      setDraft(p => ({
                        ...p,
                        missions: [
                          ...p.missions,
                          { id, title: newMissionTitle.trim(), description: 'Mission objective details.', autoStart: true, objectives: [{ id: `${id}_obj1`, text: 'Complete primary goal', completed: false }] },
                        ],
                      }));
                      setNewMissionTitle('');
                    }}
                    className="min-h-[38px] px-3 bg-amber-600 rounded text-white"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
                {draft.missions.map((m, idx) => (
                  <div key={m.id} className="p-3 bg-slate-900/70 border border-slate-800 rounded space-y-1 text-xs">
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-slate-100">{m.title}</span>
                      <button
                        type="button"
                        onClick={() => setDraft(p => ({ ...p, missions: p.missions.filter((_, i) => i !== idx) }))}
                        className="text-slate-500 hover:text-rose-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="text-[11px] text-slate-400 font-mono">ID: {m.id} · {m.objectives.length} objectives</div>
                  </div>
                ))}
              </div>

              <div className="space-y-3">
                <h3 className="text-xs font-mono text-cyan-400 uppercase">Endings ({Object.keys(draft.endings).length})</h3>
                <div className="flex gap-2">
                  <input
                    placeholder="New ending title"
                    value={newEndingTitle}
                    onChange={e => setNewEndingTitle(e.target.value)}
                    className="flex-1 min-h-[38px] bg-slate-900 border border-slate-700 rounded px-2.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newEndingTitle.trim()) return;
                      const id = `end_${newEndingTitle.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`;
                      setDraft(p => ({
                        ...p,
                        endings: {
                          ...p.endings,
                          [id]: { id, title: newEndingTitle.trim(), narrative: 'Outcome narrative.', tone: 'triumph' },
                        },
                      }));
                      setNewEndingTitle('');
                    }}
                    className="min-h-[38px] px-3 bg-cyan-600 rounded text-white"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
                {Object.values(draft.endings).map(end => (
                  <div key={end.id} className="p-3 bg-slate-900/70 border border-slate-800 rounded space-y-1 text-xs">
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-slate-100">{end.title}</span>
                      <button
                        type="button"
                        onClick={() => setDraft(p => {
                          const e = { ...p.endings };
                          delete e[end.id];
                          return { ...p, endings: e };
                        })}
                        className="text-slate-500 hover:text-rose-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="text-[11px] font-mono text-slate-400">{end.id} · {end.tone}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 4. SCENES & BRANCHING CHOICES */}
          {tab === 'scenes' && activeScene && (
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              {/* Scene Selector */}
              <div className="space-y-2">
                <div className="flex gap-1.5">
                  <input
                    placeholder="new_scene_id"
                    value={newSceneIdInput}
                    onChange={e => setNewSceneIdInput(e.target.value)}
                    className="flex-1 min-w-0 min-h-[36px] bg-slate-900 border border-slate-700 rounded px-2 text-xs font-mono"
                  />
                  <button
                    type="button"
                    onClick={handleAddScene}
                    className="min-h-[36px] px-2.5 bg-cyan-600 rounded text-white shrink-0"
                    title="Add scene"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
                <div className="space-y-1 max-h-[55dvh] overflow-y-auto">
                  {sceneIds.map(id => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setSelectedSceneId(id)}
                      className={`w-full text-left px-2.5 py-2 rounded text-xs font-mono flex items-center justify-between gap-1 ${
                        activeScene.id === id
                          ? 'bg-cyan-950/60 border border-cyan-500/60 text-cyan-200'
                          : 'bg-slate-900/60 border border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <span className="truncate">{id}</span>
                      {draft.scenes[id].isEnding && <span className="text-[9px] text-amber-400">END</span>}
                    </button>
                  ))}
                </div>
              </div>

              {/* Scene Editor */}
              <div className="md:col-span-3 space-y-3 bg-slate-900/50 border border-slate-800 p-4 rounded">
                <div className="flex items-center justify-between gap-2">
                  <div className="font-mono text-xs text-cyan-300 font-bold">{activeScene.id}</div>
                  {activeScene.id !== draft.manifest.startingSceneId && sceneIds.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleDeleteScene(activeScene.id)}
                      className="text-xs text-rose-400 hover:text-rose-300 flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Delete Scene
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                  <input
                    placeholder="Speaker"
                    value={activeScene.speaker}
                    onChange={e => updateScene(activeScene.id, s => ({ ...s, speaker: e.target.value }))}
                    className="min-h-[38px] bg-slate-950 border border-slate-700 rounded px-2.5"
                  />
                  <select
                    value={activeScene.backgroundId}
                    onChange={e => updateScene(activeScene.id, s => ({ ...s, backgroundId: e.target.value }))}
                    className="min-h-[38px] bg-slate-950 border border-slate-700 rounded px-2.5"
                  >
                    <option value="omega_dockside">Omega Dockside</option>
                    <option value="district4_tunnels">District 4 Tunnels</option>
                    <option value="afterlife_bar">Afterlife Bar</option>
                    <option value="citadel_presidium">Citadel Presidium</option>
                  </select>
                  <label className="min-h-[38px] flex items-center gap-2 px-2.5 bg-slate-950 border border-slate-700 rounded cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(activeScene.isEnding)}
                      onChange={e => updateScene(activeScene.id, s => ({
                        ...s,
                        isEnding: e.target.checked,
                        endingId: e.target.checked ? (s.endingId || Object.keys(draft.endings)[0]) : undefined,
                      }))}
                    />
                    <span>Ending Scene</span>
                  </label>
                </div>

                {activeScene.isEnding && (
                  <select
                    value={activeScene.endingId || ''}
                    onChange={e => updateScene(activeScene.id, s => ({ ...s, endingId: e.target.value }))}
                    className="w-full min-h-[38px] bg-slate-950 border border-amber-500/40 rounded px-2.5 text-xs"
                  >
                    <option value="">Select Ending...</option>
                    {Object.values(draft.endings).map(e => <option key={e.id} value={e.id}>{e.title} ({e.id})</option>)}
                  </select>
                )}

                <div>
                  <label className="block text-[10px] font-mono text-slate-400 uppercase mb-1">Narration</label>
                  <textarea
                    rows={3}
                    value={activeScene.narration}
                    onChange={e => updateScene(activeScene.id, s => ({ ...s, narration: e.target.value }))}
                    className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono text-slate-400 uppercase mb-1">Spoken Dialogue</label>
                  <input
                    value={activeScene.dialogue}
                    onChange={e => updateScene(activeScene.id, s => ({ ...s, dialogue: e.target.value }))}
                    className="w-full min-h-[38px] bg-slate-950 border border-slate-700 rounded px-2.5 text-xs"
                  />
                </div>

                {/* Choices */}
                <div className="space-y-2 pt-2 border-t border-slate-800">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-mono text-amber-400 uppercase">Branching Choices ({activeScene.choices.length})</span>
                    <button
                      type="button"
                      onClick={() => handleAddChoice(activeScene.id)}
                      className="px-2.5 py-1 bg-amber-600 hover:bg-amber-500 text-white text-xs rounded flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Choice
                    </button>
                  </div>
                  {activeScene.choices.map((c, idx) => (
                    <div key={c.id} className="p-2.5 bg-slate-950 border border-slate-800 rounded space-y-2 text-xs">
                      <div className="flex gap-2">
                        <input
                          value={c.label}
                          onChange={e => handleUpdateChoice(activeScene.id, idx, { label: e.target.value })}
                          className="flex-1 min-h-[34px] bg-slate-900 border border-slate-700 rounded px-2"
                        />
                        <button
                          type="button"
                          onClick={() => handleDeleteChoice(activeScene.id, idx)}
                          className="text-slate-500 hover:text-rose-400 px-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <select
                          value={c.targetSceneId}
                          onChange={e => handleUpdateChoice(activeScene.id, idx, { targetSceneId: e.target.value })}
                          className="min-h-[34px] bg-slate-900 border border-slate-700 rounded px-2 font-mono"
                        >
                          {sceneIds.map(sid => <option key={sid} value={sid}>→ {sid}</option>)}
                        </select>
                        <select
                          value={c.skillCheck?.type || ''}
                          onChange={e => {
                            const val = e.target.value as SkillCheckType | '';
                            handleUpdateChoice(activeScene.id, idx, {
                              skillCheck: val
                                ? { type: val, difficulty: c.skillCheck?.difficulty || 55, successSceneId: c.targetSceneId, failureSceneId: activeScene.id }
                                : undefined,
                            });
                          }}
                          className="min-h-[34px] bg-slate-900 border border-slate-700 rounded px-2"
                        >
                          <option value="">No Skill Check</option>
                          <option value="combat">Combat Check</option>
                          <option value="tech">Tech Check</option>
                          <option value="charm">Charm Check</option>
                          <option value="intimidate">Intimidate Check</option>
                          <option value="investigation">Investigation Check</option>
                          <option value="biotics">Biotics Check</option>
                        </select>
                        <select
                          value={c.effects?.[0]?.type || ''}
                          onChange={e => {
                            const val = e.target.value as EffectType | '';
                            handleUpdateChoice(activeScene.id, idx, {
                              effects: val
                                ? [{ type: val, value: val === 'modify_credits' ? 100 : 'Logged clue' }]
                                : undefined,
                            });
                          }}
                          className="min-h-[34px] bg-slate-900 border border-slate-700 rounded px-2"
                        >
                          <option value="">No Effect</option>
                          <option value="add_clue">Add Clue</option>
                          <option value="modify_credits">Modify Credits (+100)</option>
                          <option value="record_decision">Record Decision</option>
                        </select>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 5. VALIDATE & PACKAGE */}
          {tab === 'validate' && (
            <div className="space-y-4 max-w-3xl">
              <div
                className={`p-4 rounded border flex items-start gap-3 ${
                  validation.valid
                    ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-200'
                    : 'bg-rose-950/30 border-rose-500/40 text-rose-200'
                }`}
              >
                {validation.valid ? (
                  <CheckCircle className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
                )}
                <div className="text-xs space-y-1">
                  <div className="font-mono font-bold uppercase">
                    {validation.valid ? 'Continuity Check Passed — Ready to Package' : `${validation.errors.length} Blocking Error(s) Found`}
                  </div>
                  <div className="text-slate-300">
                    {validation.stats.sceneCount} scenes · {validation.stats.missionCount} missions · {validation.stats.npcCount} NPCs · {validation.stats.endingCount} endings
                  </div>
                </div>
              </div>

              {validation.errors.length > 0 && (
                <div className="p-3 bg-rose-950/20 border border-rose-500/30 rounded space-y-1 text-xs text-rose-300 font-mono">
                  {validation.errors.map((err, i) => <div key={i}>• {err}</div>)}
                </div>
              )}

              {validation.warnings.length > 0 && (
                <div className="p-3 bg-amber-950/20 border border-amber-500/30 rounded space-y-1 text-xs text-amber-300 font-mono">
                  {validation.warnings.map((w, i) => <div key={i}>⚠ {w}</div>)}
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <button
                  type="button"
                  disabled={!validation.valid}
                  onClick={handleInstallToLibrary}
                  className="flex-1 min-h-[44px] px-5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-mono text-xs uppercase font-bold rounded flex items-center justify-center gap-2"
                >
                  <Play className="w-4 h-4" /> Install to Campaign Library
                </button>
                <button
                  type="button"
                  onClick={handleDownload}
                  className="min-h-[44px] px-5 bg-slate-800 hover:bg-slate-700 border border-slate-600 text-cyan-300 font-mono text-xs uppercase font-bold rounded flex items-center justify-center gap-2"
                >
                  <Download className="w-4 h-4" /> Export Portable JSON
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default CampaignStudio;

import React, { useState } from 'react';
import { StoryModule, PlayerCharacter } from '../types/game';
import { sound } from '../utils/audio';
import { Sparkles, Download, Upload, PlusCircle, Play, Check, X, Disc3 } from 'lucide-react';

export const DEFAULT_MODULES: StoryModule[] = [
  {
    id: 'missing_pilgrim_omega',
    title: 'The Missing Pilgrim',
    era: '2185 CE',
    location: 'Omega Station - Goza Dockside',
    synopsis: 'Hired by a Migrant Fleet aunt to locate Lia\'Vael nar Idenna, a young quarian whose suit transponder went dark in District 4 after attempting to fence a locked Blue Suns optical core.',
    author: 'BioWare Canon Adapted',
    playerDefault: {
      name: 'Vaelus Kryze',
      species: 'Turian',
      role: 'Ex-C-Sec Detective (Investigation Division)',
      background: 'Hardened veteran who walked away from the Citadel after bureaucratic meddling crippled an arms smuggling case. Now working freelance in the Terminus Systems.',
      sidearmName: 'M-6 Carnifex Hand Cannon'
    },
    unlockedLocations: ['omega_dockside', 'district4_tunnels', 'afterlife_bar'],
    initialTurn: {
      location: 'Omega Station - Goza Dockside',
      backgroundId: 'omega_dockside',
      speaker: 'Narrator',
      sprites: [
        { id: 'turian_detective', name: 'Vaelus Kryze', expression: 'neutral', position: 'left' }
      ],
      narration: 'The neon glare of Goza Dockside casts shimmering amber reflections across oil-slicked titanium deck plates. The low-frequency rumble of a passing cargo skiff rattles your chestplate as red-sand pushers and Vorcha scavengers weave through the crowd.\n\nThirty-six hours ago, Lia\'Vael nar Idenna attempted to fence an encrypted military-grade optical drive to a volus broker named Doran just outside the District 4 security airlock. Her suit transponder went dead twenty minutes later.',
      dialogue: '"Omega doesn\'t give up secrets for free," your sub-vocalizer clicks with familiar turian flanging. "Time to work the angle."',
      choices: [
        { id: 'opt_doran', label: 'Confront Doran the Broker', detail: 'The nervous volus is stationed under the amber market signs' },
        { id: 'opt_scan', label: 'Calibrate Omni-Tool Scanner', detail: 'Tune receiver to Quarian Pilgrimage suit telemetry frequencies' },
        { id: 'opt_tunnels', label: 'Head into District 4 Tunnels', detail: 'Descend straight into the lawless industrial maintenance sectors' },
        { id: 'opt_afterlife', label: 'Inquire at Afterlife Club', detail: 'Check with Aria\'s bouncers for Eclipse mercenary movements' }
      ]
    }
  },
  {
    id: 'ghost_in_citadel',
    title: 'Shadows of the Presidium',
    era: '2183 CE',
    location: 'Citadel - Presidium Ring',
    synopsis: 'A high-level geth network intrusion has been traced to a rogue diplomatic terminal near the Consular docks. STG field reconnaissance must purge the virus before Council security is compromised.',
    author: 'Citadel Archivist',
    playerDefault: {
      name: 'Jondum Raas',
      species: 'Salarian',
      role: 'Special Tasks Group (STG Field Operator)',
      background: 'Photographic memory, fast-talking tactical analyst specializing in electronic counter-warfare and preemptive containment.',
      sidearmName: 'M-4 Shuriken Machine Pistol'
    },
    unlockedLocations: ['citadel_presidium', 'afterlife_bar'],
    initialTurn: {
      location: 'Citadel - Presidium Embassy Gardens',
      backgroundId: 'citadel_presidium',
      speaker: 'Narrator',
      sprites: [
        { id: 'salarian_agent', name: 'Jondum Raas', expression: 'tense', position: 'left' }
      ],
      narration: 'Water cascades gently down the curved terraces of the Presidium, sparkling under the holographic simulated sky. Beneath the tranquil surface of diplomats and keepers, your omni-tool detects anomalous blue-box quantum cycles echoing through the primary communications buoy.',
      dialogue: '"Unacceptable lag in Council firewalls. Geth handshake signals detected. Preemptive action required immediately."',
      choices: [
        { id: 'trace_signal', label: 'Trace Infiltration Vector', detail: 'Isolate the physical relay node behind the Asari Embassy' },
        { id: 'consult_csec', label: 'Alert C-Sec Customs', detail: 'Verify passenger manifests arriving from the Perseus Veil' },
        { id: 'deploy_countermeasures', label: 'Inject STG Logic Trap', detail: 'Deploy a virus purge directly into the terminal stream' }
      ]
    }
  }
];

interface Props {
  isOpen: boolean;
  onClose: () => void;
  modules: StoryModule[];
  currentModuleId: string;
  onSelectModule: (mod: StoryModule) => void;
  onAddNewModule: (mod: StoryModule) => void;
}

export const ModuleManager: React.FC<Props> = ({
  isOpen,
  onClose,
  modules,
  currentModuleId,
  onSelectModule,
  onAddNewModule,
}) => {
  const [activeTab, setActiveTab] = useState<'browse' | 'create' | 'import_export'>('browse');
  
  // Custom Mission Generator Form
  const [title, setTitle] = useState('');
  const [era, setEra] = useState('2185 CE');
  const [species, setSpecies] = useState<PlayerCharacter['species']>('Turian');
  const [protagonistName, setProtagonistName] = useState('');
  const [location, setLocation] = useState('Omega Station - Goza Dockside');
  const [synopsis, setSynopsis] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);

  // Import / Export State
  const [importJsonText, setImportJsonText] = useState('');
  const [copySuccess, setCopySuccess] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleLaunchModule = (mod: StoryModule) => {
    sound.playTransit();
    onSelectModule(mod);
    onClose();
  };

  const handleGenerateCustomMission = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsGenerating(true);
    sound.playChoiceSelect();

    try {
      const response = await fetch('/api/gemini/generate-module', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title || 'Custom Mission',
          era,
          location,
          protagonistSpecies: species,
          synopsis
        })
      });

      const resData = await response.json();
      if (resData.success && resData.module) {
        const generated = resData.module;
        const newMod: StoryModule = {
          id: generated.id || `custom_${Date.now()}`,
          title: generated.title || title || 'New Mission',
          era: generated.era || era,
          location: generated.location || location,
          synopsis: generated.synopsis || synopsis,
          author: generated.author || 'Gemini Game Master',
          isDlc: true,
          playerDefault: {
            name: protagonistName || 'Commander',
            species,
            role: 'Investigator / Field Operative',
            background: 'Custom field background registered with Terminus Protocol',
            sidearmName: 'M-5 Phalanx Heavy Pistol'
          },
          unlockedLocations: ['omega_dockside', 'district4_tunnels'],
          initialTurn: generated.firstTurn || {
            location: location,
            backgroundId: 'omega_dockside',
            speaker: 'Narrator',
            sprites: [{ id: 'protagonist', name: protagonistName || 'Operative', expression: 'neutral', position: 'left' }],
            narration: 'Your mission begins in the crowded corridors. You ready your sidearm and scan the terminals.',
            dialogue: '"We have work to do."',
            choices: [
              { id: 'c1', label: 'Move Forward', detail: 'Advance into the target sector' },
              { id: 'c2', label: 'Inspect Equipment', detail: 'Calibrate kinetic barriers' }
            ]
          }
        };

        onAddNewModule(newMod);
        onSelectModule(newMod);
        onClose();
      }
    } catch (err) {
      console.error('Failed to generate module:', err);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleExportCurrent = () => {
    const current = modules.find(m => m.id === currentModuleId) || modules[0];
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(current, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `${current.id}_module.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();

    navigator.clipboard.writeText(JSON.stringify(current, null, 2)).then(() => {
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2500);
    }).catch(() => {});
  };

  const handleImportJson = () => {
    setImportError(null);
    try {
      const parsed = JSON.parse(importJsonText);
      if (!parsed.title || !parsed.initialTurn) {
        throw new Error('Invalid Story Module structure. Requires title and initialTurn.');
      }
      const newMod: StoryModule = {
        ...parsed,
        id: parsed.id || `imported_${Date.now()}`,
        isDlc: true,
      };
      onAddNewModule(newMod);
      onSelectModule(newMod);
      onClose();
    } catch (err: unknown) {
      setImportError((err as Error).message || 'Failed to parse JSON module');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-md">
      <div className="relative w-full max-w-4xl h-[85vh] bg-slate-950 border-2 border-amber-500/80 shadow-[0_0_50px_rgba(255,153,0,0.25)] me-corner-clip flex flex-col overflow-hidden">
        {/* Top Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/90">
          <div className="flex items-center gap-2">
            <Disc3 className="w-5 h-5 text-amber-400 animate-spin-slow" />
            <h2 className="font-display font-bold text-lg sm:text-xl text-slate-100 tracking-wider uppercase">
              Story Modules, DLC &amp; Mission Builder
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="px-6 py-2 border-b border-slate-800/80 bg-slate-950 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('browse')}
            className={`px-3 py-1.5 text-xs font-display tracking-wider uppercase transition-colors me-corner-clip ${
              activeTab === 'browse'
                ? 'bg-amber-500 text-black font-bold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Browse Modules ({modules.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('create')}
            className={`px-3 py-1.5 text-xs font-display tracking-wider uppercase transition-colors me-corner-clip flex items-center gap-1 ${
              activeTab === 'create'
                ? 'bg-cyan-500 text-black font-bold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>New Custom Mission</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('import_export')}
            className={`px-3 py-1.5 text-xs font-display tracking-wider uppercase transition-colors me-corner-clip ${
              activeTab === 'import_export'
                ? 'bg-purple-600 text-white font-bold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Import / Export DLC
          </button>
        </div>

        {/* Tab Body */}
        <div className="flex-1 p-6 overflow-y-auto">
          {activeTab === 'browse' && (
            <div className="space-y-4">
              <p className="text-xs text-slate-400 font-sans">
                Each module includes complete narrative branches, initial state parameters, active lorebook hooks, and distinct tactical choices.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {modules.map((mod) => {
                  const isActive = mod.id === currentModuleId;
                  return (
                    <div
                      key={mod.id}
                      className={`p-4 border transition-all me-corner-clip flex flex-col justify-between ${
                        isActive
                          ? 'bg-amber-950/20 border-amber-500 shadow-[0_0_20px_rgba(255,153,0,0.15)]'
                          : 'bg-slate-900/60 border-slate-700/80 hover:border-slate-500'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-slate-800 text-amber-300">
                            {mod.era} · {mod.author}
                          </span>
                          {isActive && (
                            <span className="font-display font-bold text-xs text-amber-400 uppercase">
                              Active Mission
                            </span>
                          )}
                        </div>

                        <h3 className="font-display font-bold text-base text-slate-100 tracking-wide mb-1">
                          {mod.title}
                        </h3>
                        <div className="text-[11px] font-mono text-cyan-400 mb-2">
                          Location: {mod.location}
                        </div>
                        <p className="text-xs text-slate-300 leading-relaxed font-sans mb-3">
                          {mod.synopsis}
                        </p>

                        <div className="p-2 bg-slate-950/70 border border-slate-800 rounded text-[11px] text-slate-400 mb-3">
                          <strong className="text-slate-200">Default Operative:</strong>{' '}
                          {mod.playerDefault?.name} ({mod.playerDefault?.species} - {mod.playerDefault?.role})
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleLaunchModule(mod)}
                        className={`w-full py-2 font-display uppercase tracking-wider text-xs font-bold me-corner-clip flex items-center justify-center gap-1.5 transition-colors ${
                          isActive
                            ? 'bg-amber-500 text-black'
                            : 'bg-cyan-600 hover:bg-cyan-500 text-white'
                        }`}
                      >
                        <Play className="w-3.5 h-3.5" />
                        <span>{isActive ? 'Resume Mission' : 'Deploy Mission'}</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'create' && (
            <form onSubmit={handleGenerateCustomMission} className="max-w-xl mx-auto space-y-4">
              <div className="p-3 bg-cyan-950/30 border border-cyan-800/80 rounded text-xs text-cyan-200 flex items-start gap-2">
                <Sparkles className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                <span>
                  Configure your custom Mass Effect assignment. The Gemini Game Master generates opening scenes, choices, and initial clues adhering strictly to canon rules.
                </span>
              </div>

              <div>
                <label className="block text-xs font-mono text-slate-300 uppercase mb-1">
                  Mission Operation Title
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Operation Sovereign Echo"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded px-3 py-2 text-sm text-slate-100"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-mono text-slate-300 uppercase mb-1">
                    Era
                  </label>
                  <select
                    value={era}
                    onChange={(e) => setEra(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded px-3 py-2 text-sm text-slate-100"
                  >
                    <option value="2183 CE">2183 CE (Saren / Geth Attack)</option>
                    <option value="2185 CE">2185 CE (Terminus / Collectors)</option>
                    <option value="2186 CE">2186 CE (Reaper Invasion)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-mono text-slate-300 uppercase mb-1">
                    Protagonist Species
                  </label>
                  <select
                    value={species}
                    onChange={(e) => setSpecies(e.target.value as PlayerCharacter['species'])}
                    className="w-full bg-slate-900 border border-slate-700 rounded px-3 py-2 text-sm text-slate-100"
                  >
                    <option value="Turian">Turian (Hierarchy / C-Sec)</option>
                    <option value="Quarian">Quarian (Pilgrim / Tech Expert)</option>
                    <option value="Salarian">Salarian (STG Operative)</option>
                    <option value="Asari">Asari (Huntress / Biotic)</option>
                    <option value="Krogan">Krogan (Battlemaster)</option>
                    <option value="Human">Human (Systems Alliance / N7)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-mono text-slate-300 uppercase mb-1">
                    Operative Name
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Garrus, Tali, or Custom"
                    value={protagonistName}
                    onChange={(e) => setProtagonistName(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded px-3 py-2 text-sm text-slate-100"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono text-slate-300 uppercase mb-1">
                    Deployment Location
                  </label>
                  <select
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded px-3 py-2 text-sm text-slate-100"
                  >
                    <option value="Omega Station - Goza Dockside">Omega - Goza Dockside</option>
                    <option value="Omega Station - District 4 Tunnels">Omega - District 4 Tunnels</option>
                    <option value="Omega Station - Afterlife Lounge">Omega - Afterlife Bar</option>
                    <option value="Citadel - Presidium Ring">Citadel - Presidium Ring</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-mono text-slate-300 uppercase mb-1">
                  Mission Synopsis &amp; Threat Briefing
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="Describe the objective, target, or conspiracy you are investigating..."
                  value={synopsis}
                  onChange={(e) => setSynopsis(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded px-3 py-2 text-sm text-slate-100"
                />
              </div>

              <button
                type="submit"
                disabled={isGenerating}
                className="w-full py-2.5 bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white font-display uppercase tracking-wider text-sm font-bold me-corner-clip flex items-center justify-center gap-2 transition-colors shadow-lg"
              >
                <Sparkles className={`w-4 h-4 ${isGenerating ? 'animate-spin' : ''}`} />
                <span>{isGenerating ? 'Synthesizing Story with Gemini...' : 'Generate & Launch Mission'}</span>
              </button>
            </form>
          )}

          {activeTab === 'import_export' && (
            <div className="space-y-6 max-w-xl mx-auto">
              {/* Export */}
              <div className="p-4 bg-slate-900/60 border border-slate-800 rounded me-corner-clip">
                <h3 className="font-display font-bold text-sm text-amber-400 uppercase mb-1">
                  Export Active Mission Module
                </h3>
                <p className="text-xs text-slate-400 mb-3 font-sans">
                  Export the active story module to JSON for backup or distribution as custom DLC.
                </p>
                <button
                  type="button"
                  onClick={handleExportCurrent}
                  className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-black font-display uppercase tracking-wider text-xs font-bold me-corner-clip flex items-center gap-1.5 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Module JSON</span>
                </button>
                {copySuccess && (
                  <span className="ml-3 text-xs font-mono text-emerald-400 inline-flex items-center gap-1">
                    <Check className="w-3.5 h-3.5" /> Copied to Clipboard
                  </span>
                )}
              </div>

              {/* Import */}
              <div className="p-4 bg-slate-900/60 border border-slate-800 rounded me-corner-clip">
                <h3 className="font-display font-bold text-sm text-purple-400 uppercase mb-1">
                  Import Story Module / DLC Pack
                </h3>
                <p className="text-xs text-slate-400 mb-3 font-sans">
                  Paste any custom Story Module JSON to install and play immediately.
                </p>

                <textarea
                  rows={6}
                  placeholder="Paste StoryModule JSON here..."
                  value={importJsonText}
                  onChange={(e) => setImportJsonText(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 font-mono text-xs text-slate-200 p-2.5 rounded mb-3"
                />

                {importError && (
                  <div className="p-2 mb-3 bg-red-950/80 border border-red-500 text-red-300 text-xs font-mono">
                    {importError}
                  </div>
                )}

                <button
                  type="button"
                  disabled={!importJsonText.trim()}
                  onClick={handleImportJson}
                  className="px-4 py-2 bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white font-display uppercase tracking-wider text-xs font-bold me-corner-clip flex items-center gap-1.5 transition-colors"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Import &amp; Play Module</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

import React, { useState, useRef } from 'react';
import { StoryModule } from '../types/game';
import { CampaignPackage } from '../types/campaign';
import {
  exportCampaignToJSON,
  importCampaignFromJSON,
  convertLegacyModuleToCampaign,
} from '../engine/campaignPackage';
import { isBuiltInCampaign } from '../engine/campaignStore';
import { sound } from '../utils/audio';
import { Download, Upload, Play, X, Disc3, Trash2, UserPlus, Wrench, CheckCircle2, AlertTriangle } from 'lucide-react';

// Preserved legacy export for existing tests/compatibility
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
      background: 'Hardened veteran who walked away from the Citadel after bureaucratic meddling crippled an arms smuggling case.',
      sidearmName: 'M-6 Carnifex Hand Cannon'
    },
    unlockedLocations: ['omega_dockside', 'district4_tunnels', 'afterlife_bar'],
    initialTurn: {
      location: 'Omega Station - Goza Dockside',
      backgroundId: 'omega_dockside',
      speaker: 'Narrator',
      sprites: [{ id: 'turian_detective', name: 'Vaelus Kryze', expression: 'neutral', position: 'left' }],
      narration: 'The neon glare of Goza Dockside casts shimmering amber reflections across oil-slicked titanium deck plates.',
      dialogue: '"Omega doesn\'t give up secrets for free."',
      choices: [
        { id: 'opt_doran', label: 'Confront Doran the Broker', detail: 'The nervous volus is stationed under the amber market signs' },
      ]
    }
  },
];

interface Props {
  isOpen: boolean;
  onClose: () => void;
  campaigns: CampaignPackage[];
  currentCampaignId: string;
  onLaunchCampaign: (pkg: CampaignPackage, customizeCharacter: boolean) => void;
  onInstallCampaign: (pkg: CampaignPackage) => { ok: boolean; errors: string[]; warnings: string[] };
  onRemoveCampaign: (campaignId: string) => void;
  onOpenStudio: () => void;
}

export const ModuleManager: React.FC<Props> = ({
  isOpen,
  onClose,
  campaigns,
  currentCampaignId,
  onLaunchCampaign,
  onInstallCampaign,
  onRemoveCampaign,
  onOpenStudio,
}) => {
  const [activeTab, setActiveTab] = useState<'browse' | 'import_export'>('browse');
  const [importJsonText, setImportJsonText] = useState('');
  const [importStatus, setImportStatus] = useState<{ type: 'ok' | 'error'; message: string; details?: string[] } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!isOpen) return null;

  const handleExportCampaign = (pkg: CampaignPackage) => {
    sound.playChoiceSelect();
    const json = exportCampaignToJSON(pkg);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${pkg.manifest.id}_v${pkg.manifest.version}.campaign.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const processImportText = (raw: string) => {
    setImportStatus(null);
    const res = importCampaignFromJSON(raw);
    if (res.success && res.package) {
      const installRes = onInstallCampaign(res.package);
      if (installRes.ok) {
        sound.playCodexPing();
        setImportJsonText('');
        setImportStatus({
          type: 'ok',
          message: `Installed "${res.package.manifest.title}" v${res.package.manifest.version} (${res.validation.stats.sceneCount} scenes, offline-ready).`,
          details: installRes.warnings,
        });
      } else {
        setImportStatus({ type: 'error', message: 'Failed to install campaign.', details: installRes.errors });
      }
      return;
    }

    // Legacy StoryModule JSON fallback adapter
    try {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.title && parsed.initialTurn) {
        const converted = convertLegacyModuleToCampaign({
          ...parsed,
          id: parsed.id || `legacy_${Date.now()}`,
          isDlc: true,
        });
        const installRes = onInstallCampaign(converted);
        if (installRes.ok) {
          sound.playCodexPing();
          setImportJsonText('');
          setImportStatus({
            type: 'ok',
            message: `Converted and installed legacy module "${converted.manifest.title}".`,
          });
          return;
        }
      }
    } catch {
      // Fall through to validation error report
    }

    setImportStatus({
      type: 'error',
      message: 'Campaign validation failed:',
      details: res.validation.errors,
    });
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setImportStatus({ type: 'error', message: 'File exceeds maximum allowed size (2 MB).' });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      processImportText(text);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/85 backdrop-blur-sm sm:p-4">
      <div className="relative w-full max-w-4xl max-h-[90dvh] bg-slate-950 border-t-2 sm:border-2 border-amber-500/80 rounded-t-xl sm:rounded-none sm:me-corner-clip flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="px-4 sm:px-6 py-3.5 border-b border-slate-800 flex items-center justify-between bg-slate-900/90 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Disc3 className="w-5 h-5 text-amber-400 shrink-0" />
            <h2 className="font-display font-bold text-base sm:text-xl text-slate-100 tracking-wider uppercase truncate">
              Campaigns &amp; Portable DLC
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close campaigns"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-4 sm:px-6 py-2 border-b border-slate-800/80 bg-slate-950 flex items-center gap-2 overflow-x-auto shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('browse')}
            className={`min-h-[38px] px-3 py-1.5 text-xs font-display tracking-wider uppercase rounded-sm whitespace-nowrap ${
              activeTab === 'browse' ? 'bg-amber-500 text-black font-bold' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Installed ({campaigns.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('import_export')}
            className={`min-h-[38px] px-3 py-1.5 text-xs font-display tracking-wider uppercase rounded-sm whitespace-nowrap ${
              activeTab === 'import_export' ? 'bg-purple-600 text-white font-bold' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Import / Export
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenStudio();
            }}
            className="ml-auto min-h-[38px] px-3 py-1.5 text-xs font-display tracking-wider uppercase bg-cyan-950/60 hover:bg-cyan-900/70 border border-cyan-500/50 text-cyan-300 rounded-sm flex items-center gap-1.5 whitespace-nowrap"
          >
            <Wrench className="w-3.5 h-3.5" />
            <span>Campaign Studio</span>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 p-4 sm:p-6 overflow-y-auto">
          {activeTab === 'browse' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {campaigns.map(pkg => {
                const isActive = pkg.manifest.id === currentCampaignId;
                const builtIn = isBuiltInCampaign(pkg.manifest.id);
                return (
                  <div
                    key={pkg.manifest.id}
                    className={`p-4 border me-corner-clip flex flex-col justify-between gap-3 ${
                      isActive
                        ? 'bg-amber-950/20 border-amber-500'
                        : 'bg-slate-900/70 border-slate-700/80'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-slate-800 text-amber-300 truncate">
                          {pkg.manifest.era} · v{pkg.manifest.version}
                        </span>
                        <span className="font-mono text-[10px] text-emerald-400 shrink-0">
                          {builtIn ? 'BUILT-IN' : 'DLC'}
                        </span>
                      </div>
                      <h3 className="font-display font-bold text-base text-slate-100">{pkg.manifest.title}</h3>
                      <p className="text-xs text-slate-300 leading-relaxed mt-1 mb-2.5 line-clamp-3">
                        {pkg.manifest.synopsis}
                      </p>
                      <div className="flex flex-wrap gap-2 text-[10px] font-mono text-slate-400">
                        <span>{Object.keys(pkg.scenes).length} scenes</span>
                        <span>· {pkg.missions.length} missions</span>
                        <span>· {Object.keys(pkg.endings).length} endings</span>
                        <span>· Offline</span>
                      </div>
                    </div>

                    <div className="space-y-2 pt-2 border-t border-slate-800/80">
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            sound.playTransit();
                            onLaunchCampaign(pkg, false);
                            onClose();
                          }}
                          className={`min-h-[40px] px-3 py-2 text-xs font-display uppercase tracking-wider font-bold rounded flex items-center justify-center gap-1.5 ${
                            isActive ? 'bg-amber-500 text-black' : 'bg-cyan-600 hover:bg-cyan-500 text-white'
                          }`}
                        >
                          <Play className="w-3.5 h-3.5" />
                          <span>{isActive ? 'New Run' : 'Play'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            sound.playChoiceSelect();
                            onLaunchCampaign(pkg, true);
                            onClose();
                          }}
                          className="min-h-[40px] px-3 py-2 text-xs font-display uppercase tracking-wider font-bold bg-slate-800 hover:bg-slate-700 border border-slate-600 text-cyan-200 rounded flex items-center justify-center gap-1.5"
                        >
                          <UserPlus className="w-3.5 h-3.5" />
                          <span>Customize</span>
                        </button>
                      </div>

                      <div className="flex items-center justify-between text-[11px] font-mono">
                        <button
                          type="button"
                          onClick={() => handleExportCampaign(pkg)}
                          className="text-slate-400 hover:text-amber-300 flex items-center gap-1 py-1"
                        >
                          <Download className="w-3.5 h-3.5" /> Export JSON
                        </button>
                        {!builtIn && (
                          <button
                            type="button"
                            onClick={() => onRemoveCampaign(pkg.manifest.id)}
                            className="text-slate-500 hover:text-rose-400 flex items-center gap-1 py-1"
                          >
                            <Trash2 className="w-3.5 h-3.5" /> Remove
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {activeTab === 'import_export' && (
            <div className="max-w-xl mx-auto space-y-5">
              {importStatus && (
                <div
                  className={`p-3.5 rounded border text-xs space-y-1 ${
                    importStatus.type === 'ok'
                      ? 'bg-emerald-950/40 border-emerald-500/50 text-emerald-200'
                      : 'bg-rose-950/40 border-rose-500/50 text-rose-200'
                  }`}
                >
                  <div className="flex items-center gap-2 font-bold">
                    {importStatus.type === 'ok' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                    )}
                    <span>{importStatus.message}</span>
                  </div>
                  {importStatus.details && importStatus.details.length > 0 && (
                    <ul className="list-disc list-inside text-[11px] opacity-90 pl-1">
                      {importStatus.details.slice(0, 8).map((d, i) => (
                        <li key={i}>{d}</li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              <div className="p-4 bg-slate-900/70 border border-slate-800 rounded space-y-3">
                <h3 className="font-display font-bold text-sm text-cyan-300 uppercase">Import Campaign File (.json)</h3>
                <p className="text-xs text-slate-400">
                  Packages are validated strictly for schema version, safe IDs, valid effects/conditions, and scene integrity before installation.
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,application/json"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full min-h-[44px] px-4 py-2.5 bg-cyan-600 hover:bg-cyan-500 text-white font-display uppercase tracking-wider text-xs font-bold rounded flex items-center justify-center gap-2"
                >
                  <Upload className="w-4 h-4" />
                  <span>Choose Campaign JSON File</span>
                </button>
              </div>

              <div className="p-4 bg-slate-900/70 border border-slate-800 rounded space-y-3">
                <h3 className="font-display font-bold text-sm text-purple-300 uppercase">Or Paste Campaign JSON</h3>
                <textarea
                  rows={6}
                  placeholder="Paste CampaignPackage or legacy StoryModule JSON here..."
                  value={importJsonText}
                  onChange={e => setImportJsonText(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 font-mono text-xs text-slate-200 p-2.5 rounded"
                />
                <button
                  type="button"
                  disabled={!importJsonText.trim()}
                  onClick={() => processImportText(importJsonText)}
                  className="min-h-[44px] px-5 py-2 bg-purple-600 hover:bg-purple-500 disabled:opacity-45 text-white font-display uppercase tracking-wider text-xs font-bold rounded flex items-center gap-1.5"
                >
                  <Upload className="w-4 h-4" />
                  <span>Validate &amp; Install</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

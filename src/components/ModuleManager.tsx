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
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm sm:p-4">
      <button
        type="button"
        aria-label="Close campaign library backdrop"
        className="absolute inset-0 cursor-default"
        onClick={onClose}
      />
      <div className="relative w-full max-w-4xl max-h-[90dvh] bg-[#0a101b] border-t sm:border border-slate-800 rounded-t-2xl sm:rounded-lg flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-800/80 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <Disc3 className="w-5 h-5 text-amber-400 shrink-0" />
            <h2 className="font-display font-bold text-lg text-slate-100 tracking-wide truncate">
              Campaign Library
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close campaign library"
            className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-md text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-5 py-2 border-b border-slate-800/80 flex items-center gap-1.5 overflow-x-auto shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('browse')}
            className={`min-h-[40px] px-3.5 text-xs font-display font-semibold tracking-wide rounded-md whitespace-nowrap transition-colors cursor-pointer ${
              activeTab === 'browse'
                ? 'bg-slate-800 text-amber-300'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Installed ({campaigns.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('import_export')}
            className={`min-h-[40px] px-3.5 text-xs font-display font-semibold tracking-wide rounded-md whitespace-nowrap transition-colors cursor-pointer ${
              activeTab === 'import_export'
                ? 'bg-slate-800 text-amber-300'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Import / Export
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 p-5 overflow-y-auto">
          {activeTab === 'browse' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {campaigns.map(pkg => {
                const isActive = pkg.manifest.id === currentCampaignId;
                const builtIn = isBuiltInCampaign(pkg.manifest.id);
                return (
                  <div
                    key={pkg.manifest.id}
                    className={`p-4 rounded-md border flex flex-col justify-between gap-4 ${
                      isActive
                        ? 'bg-slate-900/90 border-amber-500/60'
                        : 'bg-slate-900/50 border-slate-800'
                    }`}
                  >
                    <div>
                      <div className="text-[11px] font-mono text-slate-400 mb-1.5 truncate">
                        {pkg.manifest.era} · v{pkg.manifest.version} · {builtIn ? 'Built-in' : 'DLC'}
                      </div>
                      <h3 className="font-display font-bold text-base text-slate-100">
                        {pkg.manifest.title}
                      </h3>
                      <p className="text-xs text-slate-300 leading-relaxed mt-1.5 line-clamp-3">
                        {pkg.manifest.synopsis}
                      </p>
                      <div className="text-[11px] font-mono text-slate-500 mt-2.5">
                        {Object.keys(pkg.scenes).length} scenes · {pkg.missions.length} missions ·{' '}
                        {Object.keys(pkg.endings).length} endings · Offline
                      </div>
                    </div>

                    <div className="space-y-2.5 pt-3 border-t border-slate-800/80">
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            sound.playTransit();
                            onLaunchCampaign(pkg, false);
                            onClose();
                          }}
                          className={`min-h-[42px] px-3 py-2 text-xs font-display font-semibold tracking-wide rounded-md flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                            isActive
                              ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                              : 'bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700'
                          }`}
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                          <span>{isActive ? 'New Run' : 'Play'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            sound.playChoiceSelect();
                            onLaunchCampaign(pkg, true);
                            onClose();
                          }}
                          className="min-h-[42px] px-3 py-2 text-xs font-display font-medium tracking-wide bg-transparent hover:bg-slate-800/80 border border-slate-700/80 text-slate-200 rounded-md flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <UserPlus className="w-3.5 h-3.5" />
                          <span>Customize</span>
                        </button>
                      </div>

                      <div className="flex items-center justify-between text-xs">
                        <button
                          type="button"
                          onClick={() => handleExportCampaign(pkg)}
                          className="text-slate-400 hover:text-amber-300 flex items-center gap-1.5 py-1 cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" /> Export JSON
                        </button>
                        {!builtIn && (
                          <button
                            type="button"
                            onClick={() => onRemoveCampaign(pkg.manifest.id)}
                            className="text-slate-500 hover:text-rose-400 flex items-center gap-1.5 py-1 cursor-pointer"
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
                  className={`p-3.5 rounded-md border text-xs space-y-1 ${
                    importStatus.type === 'ok'
                      ? 'bg-emerald-950/40 border-emerald-500/50 text-emerald-200'
                      : 'bg-rose-950/40 border-rose-500/50 text-rose-200'
                  }`}
                >
                  <div className="flex items-center gap-2 font-semibold">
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

              <div className="p-4 bg-slate-900/60 border border-slate-800 rounded-md space-y-3">
                <h3 className="font-display font-semibold text-sm text-slate-100">
                  Import Campaign File (.json)
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed">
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
                  className="w-full min-h-[44px] px-4 py-2.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 font-display font-semibold tracking-wide text-xs rounded-md flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Upload className="w-4 h-4 text-amber-400" />
                  <span>Choose Campaign JSON File</span>
                </button>
              </div>

              <div className="p-4 bg-slate-900/60 border border-slate-800 rounded-md space-y-3">
                <h3 className="font-display font-semibold text-sm text-slate-100">
                  Paste Campaign JSON
                </h3>
                <textarea
                  rows={6}
                  placeholder="Paste CampaignPackage or legacy StoryModule JSON here..."
                  value={importJsonText}
                  onChange={e => setImportJsonText(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 font-mono text-xs text-slate-200 p-2.5 rounded-md focus:outline-none focus:border-amber-500/60"
                />
                <button
                  type="button"
                  disabled={!importJsonText.trim()}
                  onClick={() => processImportText(importJsonText)}
                  className="min-h-[44px] px-5 py-2 bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 font-display font-semibold tracking-wide text-xs rounded-md flex items-center gap-1.5 cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  <span>Validate &amp; Install</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Separated Secondary Authoring Footer */}
        <div className="px-5 py-3 border-t border-slate-800/80 bg-[#070b12]/90 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="text-xs text-slate-500">
            Authoring &amp; Development · Create or validate custom campaign packages
          </div>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenStudio();
            }}
            className="min-h-[40px] px-3.5 text-xs font-display font-medium tracking-wide bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-slate-300 rounded-md flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Wrench className="w-3.5 h-3.5 text-slate-400" />
            <span>Open Campaign Studio</span>
          </button>
        </div>
      </div>
    </div>
  );
};

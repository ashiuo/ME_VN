import React from 'react';
import { X, Volume2, VolumeX, Radio, Wrench } from 'lucide-react';
import { AppSettings, TextSize, isStandaloneOfflineRuntime } from '../utils/settings';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  settings: AppSettings;
  onUpdateSettings: (next: AppSettings) => void;
  onOpenStudio?: () => void;
}

export const SettingsModal: React.FC<Props> = ({
  isOpen,
  onClose,
  settings,
  onUpdateSettings,
  onOpenStudio,
}) => {
  if (!isOpen) return null;

  const offlineOnly = isStandaloneOfflineRuntime();

  const update = (patch: Partial<AppSettings>) => {
    onUpdateSettings({ ...settings, ...patch });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm sm:p-4">
      <button
        type="button"
        aria-label="Close settings backdrop"
        className="absolute inset-0 cursor-default"
        onClick={onClose}
      />
      <div className="relative w-full max-w-md bg-[#0a101b] border-t sm:border border-slate-800 rounded-t-2xl sm:rounded-lg shadow-2xl overflow-hidden flex flex-col max-h-[85dvh]">
        <div className="px-5 py-4 border-b border-slate-800/80 flex items-center justify-between">
          <h2 className="font-display font-bold text-lg text-slate-100 tracking-wide">Settings</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center text-slate-400 hover:text-white rounded-md"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5 overflow-y-auto">
          {/* Reading */}
          <div className="space-y-3">
            <h3 className="text-xs font-mono text-amber-400 uppercase tracking-wider">Reading</h3>

            <label className="flex items-center justify-between gap-4 min-h-[44px] cursor-pointer">
              <div>
                <div className="text-sm text-slate-100">Typing animation</div>
                <div className="text-xs text-slate-400">Turn off to display scene text instantly</div>
              </div>
              <input
                type="checkbox"
                checked={settings.typingEnabled}
                onChange={e => update({ typingEnabled: e.target.checked })}
                className="w-5 h-5 accent-amber-500 shrink-0"
              />
            </label>

            <div className="space-y-1.5">
              <div className="text-sm text-slate-100">Text size</div>
              <div className="grid grid-cols-3 gap-1.5 bg-slate-950 p-1 rounded-md border border-slate-800/80">
                {(['compact', 'standard', 'large'] as TextSize[]).map(size => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => update({ textSize: size })}
                    className={`min-h-[40px] text-xs font-medium capitalize rounded transition-colors cursor-pointer ${
                      settings.textSize === size
                        ? 'bg-slate-800 text-amber-300'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Audio */}
          <div className="space-y-3 pt-4 border-t border-slate-800/80">
            <h3 className="text-xs font-mono text-amber-400 uppercase tracking-wider">Audio</h3>

            <button
              type="button"
              onClick={() => update({ soundMuted: !settings.soundMuted })}
              className="w-full min-h-[44px] px-3 py-2 bg-slate-900/70 hover:bg-slate-900 border border-slate-800 rounded-md flex items-center justify-between text-sm text-slate-200 cursor-pointer"
            >
              <span className="flex items-center gap-2.5">
                {settings.soundMuted ? (
                  <VolumeX className="w-4 h-4 text-rose-400" />
                ) : (
                  <Volume2 className="w-4 h-4 text-cyan-400" />
                )}
                Sound effects
              </span>
              <span className="text-xs font-mono text-slate-400">
                {settings.soundMuted ? 'Muted' : 'On'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => update({ ambientOn: !settings.ambientOn })}
              className="w-full min-h-[44px] px-3 py-2 bg-slate-900/70 hover:bg-slate-900 border border-slate-800 rounded-md flex items-center justify-between text-sm text-slate-200 cursor-pointer"
            >
              <span className="flex items-center gap-2.5">
                <Radio className={`w-4 h-4 ${settings.ambientOn ? 'text-cyan-400' : 'text-slate-500'}`} />
                Ambient drone
              </span>
              <span className="text-xs font-mono text-slate-400">
                {settings.ambientOn ? 'On' : 'Off'}
              </span>
            </button>
          </div>

          {/* Offline Runtime Info */}
          <div className="pt-4 border-t border-slate-800/80 space-y-1.5">
            <h3 className="text-xs font-mono text-slate-400 uppercase tracking-wider">Connectivity</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              {offlineOnly
                ? 'Running in standalone offline mode. Story gameplay, campaigns, lorebook, and local saves work with no server or AI service required.'
                : 'Story gameplay runs locally offline. Optional server AI drafting is only used when explicitly requested and configured.'}
            </p>
          </div>

          {/* Secondary Developer Access */}
          {onOpenStudio && (
            <div className="pt-4 border-t border-slate-800/80">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenStudio();
                }}
                className="w-full min-h-[44px] px-3 py-2 bg-slate-900/50 hover:bg-slate-900 border border-slate-800 rounded-md flex items-center justify-between text-sm text-slate-300 cursor-pointer"
              >
                <span className="flex items-center gap-2.5">
                  <Wrench className="w-4 h-4 text-slate-400" />
                  Campaign Studio (Authoring Tool)
                </span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

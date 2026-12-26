import React, { useState } from 'react';
import { CampaignLocation } from '../types/campaign';
import { BACKGROUND_MAP } from './StageBackground';
import { sound } from '../utils/audio';
import { MapPin, Navigation, Lock, CheckCircle2, Image as ImageIcon, X } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  locations: CampaignLocation[];
  currentLocationName: string;
  currentLocationId: string;
  unlockedLocations: string[];
  exploredAreas?: string[];
  onTravelToLocation: (loc: CampaignLocation) => void;
  onSetCustomBackground: (locId: string, url: string) => void;
}

export const MapDrawer: React.FC<Props> = ({
  isOpen,
  onClose,
  locations,
  currentLocationName,
  currentLocationId,
  unlockedLocations,
  exploredAreas = [],
  onTravelToLocation,
  onSetCustomBackground,
}) => {
  const [customUrlInput, setCustomUrlInput] = useState<{ locId: string; url: string } | null>(null);

  if (!isOpen) return null;

  const handleTravel = (loc: CampaignLocation) => {
    sound.playTransit();
    onTravelToLocation(loc);
    onClose();
  };

  const handleSaveCustomBackground = (locId: string) => {
    const trimmed = customUrlInput?.url.trim() || '';
    if (trimmed && /^https?:\/\//i.test(trimmed)) {
      onSetCustomBackground(locId, trimmed);
      setCustomUrlInput(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm sm:p-4">
      <div className="relative w-full max-w-4xl max-h-[88dvh] bg-slate-950 border-t-2 sm:border-2 border-amber-500/70 shadow-2xl sm:me-corner-clip flex flex-col rounded-t-xl sm:rounded-none overflow-hidden">
        {/* Header */}
        <div className="px-4 sm:px-6 py-3.5 border-b border-slate-800 flex items-center justify-between bg-slate-900/90 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <MapPin className="w-5 h-5 text-amber-400 shrink-0" />
            <h2 className="font-display font-bold text-base sm:text-xl text-slate-100 tracking-wider uppercase truncate">
              Navigation &amp; Sectors
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-4">
          <p className="text-xs sm:text-sm text-slate-400 font-sans">
            Select an unlocked sector in this campaign to transit directly. Coordinates unlock as you uncover leads.
          </p>

          {locations.length === 0 ? (
            <div className="p-6 text-center text-sm text-slate-400 bg-slate-900/60 border border-slate-800 rounded">
              No sector map entries defined in this campaign.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {locations.map((loc) => {
                const isUnlocked =
                  Boolean(loc.unlockedByDefault) ||
                  unlockedLocations.some(
                    u =>
                      u.toLowerCase() === loc.name.toLowerCase() ||
                      u.toLowerCase() === loc.id.toLowerCase() ||
                      u.toLowerCase().includes(loc.name.toLowerCase()) ||
                      loc.name.toLowerCase().includes(u.toLowerCase())
                  );
                const isExplored = exploredAreas.includes(loc.id);
                const isCurrent =
                  currentLocationName.toLowerCase() === loc.name.toLowerCase() ||
                  currentLocationId === loc.defaultBackgroundId && currentLocationName.toLowerCase().includes(loc.name.toLowerCase().split(' ')[0]);
                const imgUrl = loc.previewUrl || BACKGROUND_MAP[loc.defaultBackgroundId] || BACKGROUND_MAP.omega_dockside;

                return (
                  <div
                    key={loc.id}
                    className={`relative p-3.5 border transition-all me-corner-clip flex flex-col justify-between ${
                      isCurrent
                        ? 'bg-amber-950/20 border-amber-500'
                        : isUnlocked
                        ? 'bg-slate-900/70 border-slate-700/80 hover:border-slate-500'
                        : 'bg-slate-950/50 border-slate-800 opacity-65'
                    }`}
                  >
                    <div>
                      <div className="relative w-full h-28 sm:h-32 rounded overflow-hidden mb-2.5 bg-slate-900 border border-slate-800">
                        <img
                          src={imgUrl}
                          alt={loc.name}
                          className="w-full h-full object-cover"
                          onError={(e) => { (e.target as HTMLElement).style.display = 'none'; }}
                        />
                        <div className="absolute top-2 left-2 px-2 py-0.5 bg-black/80 font-mono text-[10px] text-amber-300 rounded">
                          {loc.station}
                        </div>
                        {isCurrent ? (
                          <div className="absolute top-2 right-2 px-2 py-0.5 bg-amber-500 text-black font-display font-bold text-[10px] rounded uppercase flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" /> Current
                          </div>
                        ) : isExplored ? (
                          <div className="absolute top-2 right-2 px-2 py-0.5 bg-cyan-950/90 text-cyan-300 font-mono text-[10px] rounded border border-cyan-500/40">
                            Explored
                          </div>
                        ) : null}
                      </div>

                      <h3 className="font-display font-bold text-base text-slate-100 tracking-wide mb-1 flex items-center justify-between gap-2">
                        <span>{loc.name}</span>
                        {!isUnlocked && <Lock className="w-3.5 h-3.5 text-slate-500 shrink-0" />}
                      </h3>
                      <p className="text-xs text-slate-400 font-sans leading-relaxed mb-3">
                        {loc.description}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800/80">
                      <button
                        type="button"
                        disabled={!isUnlocked || isCurrent}
                        onClick={() => handleTravel(loc)}
                        className={`min-h-[40px] px-3.5 py-2 text-xs font-display tracking-wider uppercase font-semibold flex items-center gap-1.5 me-corner-clip transition-colors ${
                          isCurrent
                            ? 'bg-slate-800 text-slate-400 cursor-default'
                            : isUnlocked
                            ? 'bg-cyan-600 hover:bg-cyan-500 text-white'
                            : 'bg-slate-800 text-slate-600 cursor-not-allowed'
                        }`}
                      >
                        <Navigation className="w-3.5 h-3.5" />
                        <span>{isCurrent ? 'Here' : isUnlocked ? 'Transit' : 'Locked'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setCustomUrlInput({ locId: loc.defaultBackgroundId, url: '' })}
                        className="min-h-[40px] px-2 text-xs font-mono text-slate-400 hover:text-amber-400 flex items-center gap-1"
                        title="Set custom background URL"
                      >
                        <ImageIcon className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Custom Image</span>
                      </button>
                    </div>

                    {customUrlInput?.locId === loc.defaultBackgroundId && (
                      <div className="mt-2 p-2.5 bg-slate-900 border border-slate-700 rounded text-xs space-y-2">
                        <input
                          type="url"
                          placeholder="Paste image URL (https://...)"
                          value={customUrlInput.url}
                          onChange={(e) => setCustomUrlInput({ locId: loc.defaultBackgroundId, url: e.target.value })}
                          className="w-full bg-slate-950 border border-slate-800 px-2.5 py-2 text-slate-200 text-xs rounded"
                        />
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setCustomUrlInput(null)}
                            className="px-3 py-1.5 text-slate-400 hover:text-slate-200 text-xs"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSaveCustomBackground(loc.defaultBackgroundId)}
                            className="px-3 py-1.5 bg-amber-600 hover:bg-amber-500 text-white rounded text-xs font-semibold"
                          >
                            Apply
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import { sound } from '../utils/audio';
import { MapPin, Navigation, Lock, CheckCircle2, Image as ImageIcon, X } from 'lucide-react';

interface LocationInfo {
  id: string;
  name: string;
  station: string;
  description: string;
  defaultBackgroundId: string;
  previewUrl: string;
}

const STATION_LOCATIONS: LocationInfo[] = [
  {
    id: 'omega_dockside',
    name: 'Goza Dockside & Market',
    station: 'Omega Station',
    description: 'Bustling transit port crowded with freelance freighters, volus pawnbrokers, and Vorcha scavengers.',
    defaultBackgroundId: 'omega_dockside',
    previewUrl: '/src/assets/images/omega_dockside_market_1798302407217.jpg'
  },
  {
    id: 'district4_tunnels',
    name: 'District 4 Maintenance Tunnels',
    station: 'Omega Station',
    description: 'Hazardous industrial underbelly riddled with high-voltage conduits, steam vents, and Eclipse ambush points.',
    defaultBackgroundId: 'district4_tunnels',
    previewUrl: '/src/assets/images/district4_tunnels_1798302409032.jpg'
  },
  {
    id: 'afterlife_bar',
    name: 'Afterlife Club & Lower Ward',
    station: 'Omega Station',
    description: 'Aria T\'Loak\'s domain. Pounding techno beats, private booths for merc captains, and contraband deals.',
    defaultBackgroundId: 'afterlife_bar',
    previewUrl: '/src/assets/images/afterlife_bar_1798302408565.jpg'
  },
  {
    id: 'citadel_presidium',
    name: 'Citadel Presidium Ring',
    station: 'Citadel',
    description: 'The political heart of galactic civilization. Serene artificial waterways and Embassy suites.',
    defaultBackgroundId: 'citadel_presidium',
    previewUrl: '/src/assets/images/citadel_presidium_1798302407968.jpg'
  }
];

interface Props {
  isOpen: boolean;
  onClose: () => void;
  currentLocationId: string;
  unlockedLocations: string[];
  onTravelToLocation: (loc: LocationInfo) => void;
  onSetCustomBackground: (locId: string, url: string) => void;
}

export const MapDrawer: React.FC<Props> = ({
  isOpen,
  onClose,
  currentLocationId,
  unlockedLocations,
  onTravelToLocation,
  onSetCustomBackground,
}) => {
  const [customUrlInput, setCustomUrlInput] = useState<{ locId: string; url: string } | null>(null);

  if (!isOpen) return null;

  const handleTravel = (loc: LocationInfo) => {
    sound.playTransit();
    onTravelToLocation(loc);
    onClose();
  };

  const handleSaveCustomBackground = (locId: string) => {
    if (customUrlInput && customUrlInput.url.trim()) {
      onSetCustomBackground(locId, customUrlInput.url.trim());
      setCustomUrlInput(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div className="relative w-full max-w-4xl bg-slate-950 border-2 border-amber-500/70 shadow-[0_0_50px_rgba(255,153,0,0.2)] me-corner-clip flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/80">
          <div className="flex items-center gap-2">
            <MapPin className="w-5 h-5 text-amber-400" />
            <h2 className="font-display font-bold text-lg sm:text-xl text-slate-100 tracking-wider uppercase">
              Galactic Nav &amp; Station Sectors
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

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-4">
          <p className="text-xs text-slate-400 font-sans">
            Select an unlocked destination to plot a direct course. Discovered coordinates update automatically as you investigate leads across the station.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {STATION_LOCATIONS.map((loc) => {
              // Always unlock starting locations or explicitly unlocked
              const isUnlocked =
                loc.id === 'omega_dockside' ||
                loc.id === 'district4_tunnels' ||
                unlockedLocations.some(u => u.toLowerCase().includes(loc.id.replace('_', ' ')) || u.toLowerCase().includes(loc.name.toLowerCase()));
              const isCurrent = currentLocationId.includes(loc.id) || currentLocationId.toLowerCase().includes(loc.name.toLowerCase());

              return (
                <div
                  key={loc.id}
                  className={`relative p-3.5 border transition-all me-corner-clip flex flex-col justify-between ${
                    isCurrent
                      ? 'bg-amber-950/20 border-amber-500 shadow-[0_0_15px_rgba(255,153,0,0.15)]'
                      : isUnlocked
                      ? 'bg-slate-900/60 border-slate-700/80 hover:border-slate-500'
                      : 'bg-slate-950/40 border-slate-800 opacity-60'
                  }`}
                >
                  <div>
                    {/* Location Image Preview */}
                    <div className="relative w-full h-32 rounded overflow-hidden mb-2.5 bg-slate-950 border border-slate-800">
                      <img
                        src={loc.previewUrl}
                        alt={loc.name}
                        className="w-full h-full object-cover filter contrast-[1.1]"
                      />
                      <div className="absolute top-2 left-2 px-2 py-0.5 bg-black/80 font-mono text-[10px] text-amber-300 rounded">
                        {loc.station}
                      </div>
                      {isCurrent && (
                        <div className="absolute top-2 right-2 px-2 py-0.5 bg-amber-500 text-black font-display font-bold text-[10px] rounded uppercase flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" /> Current
                        </div>
                      )}
                    </div>

                    <h3 className="font-display font-bold text-sm sm:text-base text-slate-100 tracking-wide mb-1 flex items-center justify-between">
                      <span>{loc.name}</span>
                      {!isUnlocked && <Lock className="w-3.5 h-3.5 text-slate-500" />}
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
                      className={`px-3 py-1.5 text-xs font-display tracking-wider uppercase font-semibold flex items-center gap-1.5 me-corner-clip transition-colors ${
                        isCurrent
                          ? 'bg-slate-800 text-slate-400 cursor-default'
                          : isUnlocked
                          ? 'bg-cyan-600 hover:bg-cyan-500 text-white shadow-md'
                          : 'bg-slate-800 text-slate-600 cursor-not-allowed'
                      }`}
                    >
                      <Navigation className="w-3 h-3" />
                      <span>{isCurrent ? 'Present Location' : isUnlocked ? 'Transit Here' : 'Coordinates Locked'}</span>
                    </button>

                    {/* Custom Background URL Button */}
                    <button
                      type="button"
                      onClick={() => setCustomUrlInput({ locId: loc.id, url: '' })}
                      className="text-[11px] font-mono text-slate-400 hover:text-amber-400 flex items-center gap-1"
                      title="Set custom background image for this location"
                    >
                      <ImageIcon className="w-3 h-3" /> Custom Scene
                    </button>
                  </div>

                  {/* Custom URL Input overlay */}
                  {customUrlInput?.locId === loc.id && (
                    <div className="mt-2 p-2 bg-slate-900 border border-slate-700 rounded text-xs space-y-1.5">
                      <input
                        type="url"
                        placeholder="Paste image URL (https://...)"
                        value={customUrlInput.url}
                        onChange={(e) => setCustomUrlInput({ locId: loc.id, url: e.target.value })}
                        className="w-full bg-slate-950 border border-slate-800 px-2 py-1 text-slate-200 text-xs rounded"
                      />
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setCustomUrlInput(null)}
                          className="px-2 py-0.5 text-slate-400 hover:text-slate-200 text-[10px]"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSaveCustomBackground(loc.id)}
                          className="px-2 py-0.5 bg-amber-600 text-white rounded text-[10px]"
                        >
                          Apply Image
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

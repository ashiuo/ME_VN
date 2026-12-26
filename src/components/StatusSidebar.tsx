import React, { useState, useEffect } from 'react';
import { GameState } from '../types/game';
import { sound } from '../utils/audio';
import { 
  Shield, 
  Heart, 
  Zap, 
  Coins, 
  FileText, 
  Save, 
  RotateCcw, 
  Volume2, 
  VolumeX, 
  ChevronRight, 
  ChevronLeft,
  Radio,
  UserCheck,
  Award
} from 'lucide-react';
import { getSlotList } from '../engine/saveManager';
import { SaveSlot } from '../types/campaign';

interface Props {
  gameState: GameState;
  onSaveGame: (slotId?: string) => void;
  onLoadGame: (slotId?: string) => void;
  onRestartMission: () => void;
  hasSavedGame: boolean;
}

export const StatusSidebar: React.FC<Props> = ({
  gameState,
  onSaveGame,
  onLoadGame,
  onRestartMission,
  hasSavedGame,
}) => {
  const [isOpen, setIsOpen] = useState<boolean>(true);
  const [isMuted, setIsMuted] = useState<boolean>(sound.getMuted());
  const [isAmbientOn, setIsAmbientOn] = useState<boolean>(sound.isAmbientOn());
  const [saveToast, setSaveToast] = useState<string | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<string>('slot_1');
  const [slots, setSlots] = useState<SaveSlot[]>([]);

  useEffect(() => {
    setSlots(getSlotList());
  }, [gameState, saveToast]);

  const toggleSound = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    sound.setMuted(nextMuted);
  };

  const toggleAmbient = () => {
    sound.toggleAmbientDrone();
    setIsAmbientOn(sound.isAmbientOn());
  };

  const handleSave = () => {
    sound.playChoiceSelect();
    onSaveGame(selectedSlot);
    setSaveToast(`SAVED TO ${selectedSlot.toUpperCase()}`);
    setSlots(getSlotList());
    setTimeout(() => setSaveToast(null), 2200);
  };

  const handleLoad = () => {
    sound.playChoiceSelect();
    onLoadGame(selectedSlot);
    setSaveToast(`LOADED ${selectedSlot.toUpperCase()}`);
    setTimeout(() => setSaveToast(null), 2200);
  };

  const paragon = gameState.reputation?.paragon ?? 0;
  const renegade = gameState.reputation?.renegade ?? 0;

  return (
    <div className="fixed top-14 sm:top-16 right-0 z-40 transition-transform duration-300 flex items-start">
      {/* Toggle button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="mt-4 px-2 py-3 bg-slate-950/90 border-l border-y border-amber-500/60 text-amber-400 hover:text-amber-300 hover:bg-slate-900 transition-colors shadow-lg me-corner-clip-top"
        title={isOpen ? 'Collapse Tactical HUD' : 'Expand Tactical HUD'}
      >
        {isOpen ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
      </button>

      {/* Main Panel */}
      {isOpen && (
        <div className="w-72 sm:w-80 bg-slate-950/95 border-l-2 border-b-2 border-slate-800 shadow-[0_15px_40px_rgba(0,0,0,0.85)] backdrop-blur-xl p-4 text-xs font-sans text-slate-200 me-corner-clip-bottom max-h-[85vh] overflow-y-auto">
          {/* Header */}
          <div className="flex items-center justify-between pb-3 border-b border-slate-800/80 mb-3">
            <div>
              <span className="font-display font-bold tracking-widest text-sm text-amber-400 uppercase">
                TACTICAL HUD
              </span>
              <div className="text-[11px] font-mono text-slate-400">
                {gameState.missionEra} · {gameState.currentLocation.split('-')[0] || 'OMEGA'}
              </div>
            </div>

            {/* Quick Audio Toggles */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={toggleAmbient}
                className={`p-1.5 rounded transition-colors ${
                  isAmbientOn ? 'bg-cyan-500/20 text-cyan-300' : 'text-slate-500 hover:text-slate-300'
                }`}
                title="Toggle Reactor Ambient Sound"
              >
                <Radio className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={toggleSound}
                className={`p-1.5 rounded transition-colors ${
                  isMuted ? 'text-red-400' : 'text-slate-400 hover:text-slate-200'
                }`}
                title={isMuted ? 'Unmute Audio' : 'Mute Audio'}
              >
                {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          {/* Toast Notification */}
          {saveToast && (
            <div className="mb-2 py-1 px-2 bg-emerald-950/80 border border-emerald-500 text-emerald-300 font-mono text-center tracking-wider animate-pulse">
              {saveToast}
            </div>
          )}

          {/* Combat Vitals: Kinetic Barriers & Health */}
          <div className="space-y-2.5 mb-4 p-2.5 bg-slate-900/60 border border-slate-800/90 rounded me-corner-clip">
            {/* Kinetic Barriers */}
            <div>
              <div className="flex items-center justify-between font-display font-semibold tracking-wide text-cyan-300 mb-1">
                <span className="flex items-center gap-1">
                  <Shield className="w-3.5 h-3.5 text-cyan-400" />
                  Kinetic Barriers
                </span>
                <span className="font-mono text-[11px] tabular-nums">{Math.max(0, gameState.barriers)}%</span>
              </div>
              <div className="w-full h-2 bg-slate-950 rounded-full overflow-hidden border border-cyan-900/60">
                <div
                  className="h-full bg-gradient-to-r from-blue-600 via-cyan-500 to-cyan-300 transition-all duration-300 shadow-[0_0_8px_rgba(0,229,255,0.6)]"
                  style={{ width: `${Math.max(0, Math.min(100, gameState.barriers))}%` }}
                />
              </div>
            </div>

            {/* Health */}
            <div>
              <div className="flex items-center justify-between font-display font-semibold tracking-wide text-rose-300 mb-1">
                <span className="flex items-center gap-1">
                  <Heart className="w-3.5 h-3.5 text-rose-500" />
                  Physical Health
                </span>
                <span className="font-mono text-[11px] tabular-nums">{Math.max(0, gameState.health)}%</span>
              </div>
              <div className="w-full h-2 bg-slate-950 rounded-full overflow-hidden border border-rose-950/60">
                <div
                  className="h-full bg-gradient-to-r from-red-700 to-rose-500 transition-all duration-300"
                  style={{ width: `${Math.max(0, Math.min(100, gameState.health))}%` }}
                />
              </div>
            </div>

            {/* Sidearm Heat */}
            <div>
              <div className="flex items-center justify-between font-display tracking-wide text-amber-300 mb-1">
                <span className="flex items-center gap-1">
                  <Zap className="w-3.5 h-3.5 text-amber-400" />
                  {gameState.player.sidearmName || 'Carnifex Heavy Pistol'}
                </span>
                <span className="font-mono text-[11px] tabular-nums">{gameState.sidearmHeat}% Heat</span>
              </div>
              <div className="w-full h-1.5 bg-slate-950 rounded-full overflow-hidden border border-amber-950">
                <div
                  className="h-full bg-gradient-to-r from-amber-600 to-orange-400 transition-all duration-300"
                  style={{ width: `${Math.max(0, Math.min(100, gameState.sidearmHeat))}%` }}
                />
              </div>
            </div>
          </div>

          {/* Reputation: Paragon & Renegade */}
          {(paragon > 0 || renegade > 0) && (
            <div className="mb-4 p-2 bg-slate-900/60 border border-slate-800 rounded space-y-1.5">
              <div className="text-[10px] font-mono text-slate-400 uppercase flex items-center gap-1">
                <Award className="w-3 h-3 text-cyan-400" />
                Morality Alignment
              </div>
              <div className="grid grid-cols-2 gap-2 text-[10px] font-mono">
                <div>
                  <div className="flex justify-between text-cyan-400 mb-0.5">
                    <span>Paragon</span>
                    <span>{paragon}</span>
                  </div>
                  <div className="w-full h-1 bg-slate-950 rounded overflow-hidden">
                    <div className="h-full bg-cyan-400" style={{ width: `${Math.min(100, paragon * 5)}%` }} />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-rose-400 mb-0.5">
                    <span>Renegade</span>
                    <span>{renegade}</span>
                  </div>
                  <div className="w-full h-1 bg-slate-950 rounded overflow-hidden">
                    <div className="h-full bg-rose-500" style={{ width: `${Math.min(100, renegade * 5)}%` }} />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Credits & Agent Dossier */}
          <div className="mb-4 grid grid-cols-2 gap-2">
            <div className="p-2 bg-slate-900/60 border border-slate-800 rounded">
              <div className="text-[10px] font-mono text-slate-400 uppercase flex items-center gap-1">
                <Coins className="w-3 h-3 text-amber-400" />
                Credits
              </div>
              <div className="font-display font-bold text-base text-amber-300 tabular-nums">
                ₵ {gameState.credits.toLocaleString()}
              </div>
            </div>

            <div className="p-2 bg-slate-900/60 border border-slate-800 rounded">
              <div className="text-[10px] font-mono text-slate-400 uppercase flex items-center gap-1">
                <UserCheck className="w-3 h-3 text-cyan-400" />
                Protagonist
              </div>
              <div className="font-display font-semibold text-xs text-slate-100 truncate">
                {gameState.player.name}
              </div>
              <div className="text-[10px] text-slate-400 truncate">
                {gameState.player.species} · {gameState.player.role}
              </div>
            </div>
          </div>

          {/* Active Clues & Detective Notebook */}
          <div className="mb-4">
            <div className="flex items-center justify-between font-display font-semibold tracking-wider text-amber-400 uppercase mb-1.5">
              <span className="flex items-center gap-1">
                <FileText className="w-3.5 h-3.5" />
                Active Clues &amp; Leads
              </span>
              <span className="font-mono text-[10px] bg-slate-800 px-1.5 py-0.5 rounded text-slate-300">
                {gameState.clues.length}
              </span>
            </div>

            <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
              {gameState.clues.length === 0 ? (
                <div className="text-[11px] text-slate-500 italic p-2 bg-slate-900/40 rounded border border-dashed border-slate-800">
                  No confirmed clues logged yet. Interrogate witnesses or inspect terminals.
                </div>
              ) : (
                gameState.clues.map((clue, idx) => (
                  <div
                    key={idx}
                    className="p-2 bg-slate-900/80 border-l-2 border-amber-500 rounded text-[11px] text-slate-300 leading-snug"
                  >
                    {clue}
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Save / Load / Multi-Slot Management */}
          <div className="pt-3 border-t border-slate-800/80 space-y-2">
            <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 uppercase">
              <span>Save Slot:</span>
              <div className="flex items-center gap-1">
                {(['slot_1', 'slot_2', 'slot_3'] as const).map(s => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSelectedSlot(s)}
                    className={`px-1.5 py-0.5 rounded border ${
                      selectedSlot === s
                        ? 'border-amber-400 bg-amber-950/60 text-amber-300 font-bold'
                        : 'border-slate-800 text-slate-500 hover:text-slate-300'
                    }`}
                  >
                    {s.replace('slot_', 'S')}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleSave}
                className="w-full px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-700 hover:border-amber-400/70 text-slate-200 font-display uppercase tracking-wider text-xs flex items-center justify-center gap-1.5 transition-colors me-corner-clip"
              >
                <Save className="w-3.5 h-3.5 text-amber-400" />
                <span>Save</span>
              </button>

              <button
                type="button"
                onClick={handleLoad}
                disabled={!hasSavedGame && slots.length === 0}
                className="w-full px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-40 border border-slate-700 hover:border-cyan-400/70 text-slate-200 font-display uppercase tracking-wider text-xs flex items-center justify-center gap-1.5 transition-colors me-corner-clip"
              >
                <RotateCcw className="w-3.5 h-3.5 text-cyan-400" />
                <span>Load</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onRestartMission}
              className="w-full px-2 py-1 text-slate-400 hover:text-rose-400 font-display uppercase tracking-wider text-[11px] transition-colors"
            >
              Restart Mission
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

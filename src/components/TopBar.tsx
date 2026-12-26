import React from 'react';
import { Compass, BookOpen, Layers, Wrench, User, Shield, Heart } from 'lucide-react';

interface Props {
  onOpenMap: () => void;
  onOpenCodex: () => void;
  onOpenModules: () => void;
  onOpenStudio?: () => void;
  onToggleHud: () => void;
  barriers: number;
  health: number;
  activeMissionCount?: number;
  loreCount: number;
}

export const TopBar: React.FC<Props> = ({
  onOpenMap,
  onOpenCodex,
  onOpenModules,
  onOpenStudio,
  onToggleHud,
  barriers,
  health,
  activeMissionCount = 0,
  loreCount,
}) => {
  return (
    <header className="fixed top-0 left-0 right-0 z-40 h-14 bg-slate-950/92 border-b border-slate-800/90 backdrop-blur-md flex items-center justify-between gap-2 px-3 sm:px-5">
      {/* Zone 1: Brand mark */}
      <div className="flex items-center gap-2 min-w-0 shrink">
        <span className="w-2 h-2 bg-amber-500 rotate-45 inline-block shrink-0 shadow-[0_0_8px_rgba(255,153,0,0.8)]" />
        <span className="text-sm sm:text-base font-display font-bold tracking-widest text-slate-100 uppercase truncate">
          <span className="sm:hidden">Terminus</span>
          <span className="hidden sm:inline">Terminus Protocol</span>
        </span>
      </div>

      {/* Zone 2: Clean navigation (icons + short labels, never overflows on mobile) */}
      <nav className="flex items-center gap-1 sm:gap-2 text-xs font-display tracking-wider uppercase text-slate-300 shrink-0">
        <button
          type="button"
          onClick={onOpenMap}
          aria-label="Navigation map"
          className="min-w-[38px] min-h-[38px] px-2 sm:px-2.5 flex items-center justify-center gap-1.5 rounded hover:bg-slate-800/80 hover:text-amber-400 transition-colors cursor-pointer"
        >
          <Compass className="w-4 h-4 text-amber-500 shrink-0" />
          <span className="hidden md:inline">Map</span>
        </button>

        <button
          type="button"
          onClick={onOpenCodex}
          aria-label="Codex"
          className="min-w-[38px] min-h-[38px] px-2 sm:px-2.5 flex items-center justify-center gap-1.5 rounded hover:bg-slate-800/80 hover:text-cyan-400 transition-colors cursor-pointer"
        >
          <BookOpen className="w-4 h-4 text-cyan-400 shrink-0" />
          <span className="hidden md:inline">Codex</span>
          <span className="hidden lg:inline text-[10px] font-mono text-slate-400">({loreCount})</span>
        </button>

        <button
          type="button"
          onClick={onOpenModules}
          aria-label="Campaigns and DLC"
          className="min-w-[38px] min-h-[38px] px-2 sm:px-2.5 flex items-center justify-center gap-1.5 rounded hover:bg-slate-800/80 hover:text-purple-400 transition-colors cursor-pointer"
        >
          <Layers className="w-4 h-4 text-purple-400 shrink-0" />
          <span className="hidden md:inline">Campaigns</span>
        </button>

        {onOpenStudio && (
          <button
            type="button"
            onClick={onOpenStudio}
            aria-label="Campaign Studio"
            className="min-w-[38px] min-h-[38px] px-2 sm:px-2.5 flex items-center justify-center gap-1.5 rounded hover:bg-slate-800/80 hover:text-cyan-300 transition-colors cursor-pointer"
          >
            <Wrench className="w-4 h-4 text-cyan-400 shrink-0" />
            <span className="hidden lg:inline">Studio</span>
          </button>
        )}
      </nav>

      {/* Zone 3: Compact vitals + hideable RPG Menu button */}
      <button
        type="button"
        onClick={onToggleHud}
        aria-label="Open RPG menu"
        className="min-h-[38px] px-2.5 sm:px-3 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/60 text-amber-300 font-display font-bold text-xs uppercase tracking-wider flex items-center gap-2 me-corner-clip shrink-0 transition-colors cursor-pointer"
      >
        <span className="hidden sm:flex items-center gap-1 font-mono text-[11px] text-cyan-300 tabular-nums">
          <Shield className="w-3 h-3" />{barriers}
        </span>
        <span className="hidden sm:flex items-center gap-1 font-mono text-[11px] text-rose-300 tabular-nums">
          <Heart className="w-3 h-3" />{health}
        </span>
        <User className="w-4 h-4" />
        <span>Menu</span>
        {activeMissionCount > 0 && (
          <span className="w-4 h-4 rounded-full bg-amber-500 text-black text-[10px] font-mono font-bold flex items-center justify-center">
            {activeMissionCount}
          </span>
        )}
      </button>
    </header>
  );
};

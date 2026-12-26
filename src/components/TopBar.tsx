import React from 'react';
import { Compass, BookOpen, Layers, Plus } from 'lucide-react';

interface Props {
  onOpenMap: () => void;
  onOpenCodex: () => void;
  onOpenModules: () => void;
  onOpenStudio?: () => void;
  onNewMission: () => void;
  loreCount: number;
}

export const TopBar: React.FC<Props> = ({
  onOpenMap,
  onOpenCodex,
  onOpenModules,
  onOpenStudio,
  onNewMission,
  loreCount,
}) => {
  return (
    <header className="fixed top-0 left-0 right-0 z-40 h-14 bg-slate-950/90 border-b border-slate-800 backdrop-blur-md flex items-center justify-between gap-8 px-4 sm:px-6">
      {/* Zone 1: Single text element wordmark */}
      <div className="flex items-center gap-2 shrink-0">
        <span className="w-2.5 h-2.5 bg-amber-500 rotate-45 inline-block shadow-[0_0_8px_rgba(255,153,0,0.8)]" />
        <span className="text-base sm:text-lg font-display font-bold tracking-widest text-slate-100 uppercase whitespace-nowrap">
          Mass Effect: Terminus Protocol
        </span>
      </div>

      {/* Zone 2: 4-5 clean single-line text navigation links */}
      <nav className="hidden md:flex items-center gap-6 text-xs font-display tracking-wider uppercase text-slate-300">
        <button
          type="button"
          onClick={onOpenMap}
          className="hover:text-amber-400 transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer"
        >
          <Compass className="w-3.5 h-3.5 text-amber-500" />
          <span>Station Nav</span>
        </button>

        <button
          type="button"
          onClick={onOpenCodex}
          className="hover:text-cyan-400 transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer"
        >
          <BookOpen className="w-3.5 h-3.5 text-cyan-400" />
          <span>Codex ({loreCount})</span>
        </button>

        <button
          type="button"
          onClick={onOpenModules}
          className="hover:text-purple-400 transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer"
        >
          <Layers className="w-3.5 h-3.5 text-purple-400" />
          <span>Modules &amp; DLC</span>
        </button>

        {onOpenStudio && (
          <button
            type="button"
            onClick={onOpenStudio}
            className="hover:text-amber-400 transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer"
          >
            <span className="w-2 h-2 rounded-full bg-cyan-400 shadow-[0_0_6px_#22d3ee]" />
            <span>AI Studio</span>
          </button>
        )}
      </nav>

      {/* Zone 3: 1 primary action */}
      <div className="flex items-center gap-3 shrink-0">
        <button
          type="button"
          onClick={onNewMission}
          className="px-3.5 py-1.5 text-xs font-display font-bold uppercase tracking-wider text-black bg-amber-500 hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0 me-corner-clip flex items-center gap-1 cursor-pointer shadow-md"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Mission</span>
        </button>
      </div>
    </header>
  );
};

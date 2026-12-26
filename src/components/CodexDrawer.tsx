import React, { useState } from 'react';
import { LoreEntry } from '../lorebook/loreEngine';
import { sound } from '../utils/audio';
import { BookOpen, Search, Sparkles, X, ChevronRight, ArrowLeft } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  allEntries: LoreEntry[];
  activeEntryIds: Array<number | string>;
}

export const CodexDrawer: React.FC<Props> = ({
  isOpen,
  onClose,
  allEntries,
  activeEntryIds,
}) => {
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedEntry, setSelectedEntry] = useState<LoreEntry | null>(allEntries[0] || null);
  const [mobileReading, setMobileReading] = useState<boolean>(false);

  if (!isOpen) return null;

  const categories = ['All', 'Active Context', 'Species & Civilizations', 'Technology & Armament', 'Factions & Organizations', 'Worlds & Stations', 'Prominent Figures'];

  const filteredEntries = allEntries.filter(e => {
    const isAct = activeEntryIds.includes(e.id);
    if (selectedCategory === 'Active Context' && !isAct) return false;
    if (selectedCategory !== 'All' && selectedCategory !== 'Active Context' && e.category !== selectedCategory) {
      return false;
    }
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      return (
        e.comment.toLowerCase().includes(q) ||
        e.content.toLowerCase().includes(q) ||
        e.keys.some(k => k.includes(q))
      );
    }
    return true;
  });

  const handleSelect = (e: LoreEntry) => {
    sound.playChoiceSelect();
    setSelectedEntry(e);
    setMobileReading(true);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm sm:p-4">
      <div className="relative w-full max-w-5xl h-[90dvh] bg-slate-950 border-t-2 sm:border-2 border-cyan-500/70 rounded-t-xl sm:rounded-none sm:me-corner-clip flex flex-col overflow-hidden shadow-2xl">
        {/* Top Bar */}
        <div className="px-4 sm:px-6 py-3.5 border-b border-slate-800 flex items-center justify-between bg-slate-900/90 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            {mobileReading && (
              <button
                type="button"
                onClick={() => setMobileReading(false)}
                className="md:hidden min-w-[36px] min-h-[36px] flex items-center justify-center rounded bg-slate-800 text-cyan-300"
                aria-label="Back to entry list"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <BookOpen className="w-5 h-5 text-cyan-400 shrink-0" />
            <h2 className="font-display font-bold text-base sm:text-xl text-slate-100 tracking-wider uppercase truncate">
              Galactic Codex
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close codex"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search & Filter */}
        <div className={`${mobileReading ? 'hidden md:flex' : 'flex'} px-4 sm:px-6 py-2.5 border-b border-slate-800/80 bg-slate-950/70 flex-wrap items-center gap-2.5 justify-between shrink-0`}>
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search species, tech, stations..."
              className="w-full min-h-[38px] bg-slate-900 border border-slate-800 focus:border-cyan-400 focus:outline-none pl-9 pr-3 py-1.5 text-xs text-slate-200 rounded"
            />
          </div>

          <div className="flex items-center gap-1 overflow-x-auto pb-0.5 max-w-full">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`min-h-[32px] px-2.5 py-1 text-[11px] font-display tracking-wider uppercase whitespace-nowrap rounded transition-colors ${
                  selectedCategory === cat
                    ? 'bg-cyan-500 text-slate-950 font-bold'
                    : 'text-slate-400 hover:text-slate-200 bg-slate-900/80 border border-slate-800'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Master-Detail */}
        <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
          <div className={`${mobileReading ? 'hidden md:block' : 'block'} w-full md:w-80 border-r border-slate-800 overflow-y-auto bg-slate-950/80 divide-y divide-slate-900`}>
            <div className="p-2.5 text-[10px] font-mono text-slate-500 uppercase flex items-center justify-between">
              <span>{filteredEntries.length} Offline Records</span>
              <span className="flex items-center gap-1 text-amber-400">
                <Sparkles className="w-3 h-3" /> Synced
              </span>
            </div>

            {filteredEntries.map((entry) => {
              const isSelected = selectedEntry?.id === entry.id;
              const isActive = activeEntryIds.includes(entry.id);
              return (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => handleSelect(entry)}
                  className={`w-full min-h-[54px] text-left p-3 transition-colors flex items-center justify-between ${
                    isSelected
                      ? 'bg-cyan-950/40 border-l-4 border-cyan-400 text-cyan-200'
                      : 'hover:bg-slate-900 text-slate-300'
                  }`}
                >
                  <div className="min-w-0 flex-1 pr-2">
                    <div className="font-display font-bold text-sm tracking-wide truncate">{entry.comment}</div>
                    <div className="flex items-center gap-1.5 text-[10px] text-slate-500 mt-0.5">
                      <span>{entry.category}</span>
                      {entry.constant && <span className="text-amber-400">· Core</span>}
                    </div>
                  </div>
                  {isActive && (
                    <span className="px-1.5 py-0.5 bg-amber-500/20 text-amber-300 text-[10px] font-mono rounded shrink-0">
                      Active
                    </span>
                  )}
                  <ChevronRight className="w-3.5 h-3.5 text-slate-600 shrink-0 ml-1" />
                </button>
              );
            })}
          </div>

          <div className={`${mobileReading ? 'block' : 'hidden md:block'} flex-1 p-5 sm:p-6 overflow-y-auto bg-slate-900/30`}>
            {selectedEntry ? (
              <div className="max-w-2xl space-y-4">
                <div className="border-b border-slate-800 pb-3">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className="text-xs font-mono text-cyan-400 uppercase">CODEX #{selectedEntry.id}</span>
                    {selectedEntry.constant && (
                      <span className="text-[10px] font-mono px-2 py-0.5 bg-amber-500/20 text-amber-300 rounded">
                        CORE CANON
                      </span>
                    )}
                  </div>
                  <h1 className="text-xl sm:text-2xl font-display font-bold text-slate-100">{selectedEntry.comment}</h1>
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {selectedEntry.keys.map((k, i) => (
                      <span key={i} className="px-2 py-0.5 bg-slate-800 text-slate-400 text-[10px] font-mono rounded">
                        {k}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="font-sans text-sm sm:text-base leading-relaxed text-slate-200 whitespace-pre-wrap select-text">
                  {selectedEntry.content}
                </div>
              </div>
            ) : (
              <div className="h-full flex items-center justify-center text-slate-500 text-sm">
                Select a codex entry to read offline.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

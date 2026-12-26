import React, { useState } from 'react';
import { LoreEntry } from '../lorebook/loreEngine';
import { sound } from '../utils/audio';
import { BookOpen, Search, Sparkles, X, ChevronRight } from 'lucide-react';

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
  const [showActiveOnly, setShowActiveOnly] = useState<boolean>(false);

  if (!isOpen) return null;

  const categories = ['All', 'Active Context', 'Species & Civilizations', 'Technology & Armament', 'Factions & Organizations', 'Worlds & Stations', 'Prominent Figures'];

  const filteredEntries = allEntries.filter(e => {
    const isAct = activeEntryIds.includes(e.id);
    if (showActiveOnly && !isAct) return false;
    if (selectedCategory === 'Active Context' && !isAct) return false;
    if (selectedCategory !== 'All' && selectedCategory !== 'Active Context' && e.category !== selectedCategory) {
      return false;
    }
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      const matchComment = e.comment.toLowerCase().includes(q);
      const matchContent = e.content.toLowerCase().includes(q);
      const matchKeys = e.keys.some(k => k.includes(q));
      return matchComment || matchContent || matchKeys;
    }
    return true;
  });

  const handleSelect = (e: LoreEntry) => {
    sound.playChoiceSelect();
    setSelectedEntry(e);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-md">
      <div className="relative w-full max-w-5xl h-[88vh] bg-slate-950 border-2 border-cyan-500/70 shadow-[0_0_50px_rgba(0,229,255,0.2)] me-corner-clip flex flex-col overflow-hidden">
        {/* Top Bar */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/80">
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-cyan-400" />
            <h2 className="font-display font-bold text-lg sm:text-xl text-slate-100 tracking-wider uppercase">
              Citadel Galactic Codex &amp; Lore Engine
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

        {/* Search & Filter Strip */}
        <div className="px-6 py-3 border-b border-slate-800/80 bg-slate-950/60 flex flex-wrap items-center gap-3 justify-between">
          {/* Search Box */}
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search codex by title, species, tech, or keywords..."
              className="w-full bg-slate-900 border border-slate-800 focus:border-cyan-400 focus:outline-none pl-9 pr-3 py-1.5 text-xs text-slate-200 rounded"
            />
          </div>

          {/* Category Chips */}
          <div className="flex items-center gap-1 overflow-x-auto pb-1 max-w-full">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setSelectedCategory(cat);
                  if (cat === 'Active Context') setShowActiveOnly(true);
                  else setShowActiveOnly(false);
                }}
                className={`px-2.5 py-1 text-xs font-display tracking-wider uppercase whitespace-nowrap rounded transition-colors ${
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

        {/* Master-Detail Columns */}
        <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
          {/* Entry List */}
          <div className="w-full md:w-80 border-r border-slate-800 overflow-y-auto bg-slate-950/80 divide-y divide-slate-900">
            <div className="p-2 text-[10px] font-mono text-slate-500 uppercase flex items-center justify-between">
              <span>{filteredEntries.length} Records</span>
              <span className="flex items-center gap-1 text-amber-400">
                <Sparkles className="w-3 h-3" /> Live Context Synced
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
                  className={`w-full text-left p-3 transition-colors flex items-center justify-between ${
                    isSelected
                      ? 'bg-cyan-950/40 border-l-4 border-cyan-400 text-cyan-200'
                      : 'hover:bg-slate-900 text-slate-300'
                  }`}
                >
                  <div className="min-w-0 flex-1 pr-2">
                    <div className="font-display font-bold text-sm tracking-wide truncate">
                      {entry.comment}
                    </div>
                    <div className="flex items-center gap-1.5 text-[10px] text-slate-500 mt-0.5">
                      <span>{entry.category}</span>
                      {entry.constant && <span className="text-amber-400">· Core Canon</span>}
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

          {/* Entry Reader */}
          <div className="flex-1 p-6 overflow-y-auto bg-slate-900/30">
            {selectedEntry ? (
              <div className="max-w-2xl space-y-4">
                <div className="border-b border-slate-800 pb-3">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-mono text-cyan-400 tracking-wider uppercase">
                      CODEX FILE #{selectedEntry.id}
                    </span>
                    {selectedEntry.constant && (
                      <span className="text-xs font-mono px-2 py-0.5 bg-amber-500/20 text-amber-300 rounded">
                        CONSTANT CANON CONTEXT
                      </span>
                    )}
                  </div>
                  <h1 className="text-2xl font-display font-bold text-slate-100 tracking-wide">
                    {selectedEntry.comment}
                  </h1>
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {selectedEntry.keys.map((k, i) => (
                      <span
                        key={i}
                        className="px-2 py-0.5 bg-slate-800 text-slate-400 text-[10px] font-mono rounded"
                      >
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
              <div className="h-full flex items-center justify-center text-slate-500 font-sans text-sm">
                Select an entry from the left navigation to open the audio-visual codex report.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

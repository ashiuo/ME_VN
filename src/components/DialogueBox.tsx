import React, { useState, useEffect, useRef } from 'react';
import { PlayerChoice } from '../types/game';
import { sound } from '../utils/audio';
import { Send, FastForward, Sparkles, Crosshair, HelpCircle, ShieldAlert } from 'lucide-react';

interface Props {
  speaker: string;
  narration: string;
  dialogue: string;
  choices: PlayerChoice[];
  isThinking: boolean;
  onSelectChoice: (choice: PlayerChoice) => void;
  onSubmitFreeform: (actionText: string) => void;
}

export const DialogueBox: React.FC<Props> = ({
  speaker,
  narration,
  dialogue,
  choices,
  isThinking,
  onSelectChoice,
  onSubmitFreeform,
}) => {
  const fullText = (narration ? narration + (dialogue ? '\n\n' + dialogue : '') : dialogue) || '';
  const [displayedLength, setDisplayedLength] = useState<number>(0);
  const [isTyping, setIsTyping] = useState<boolean>(true);
  const [freeformText, setFreeformText] = useState<string>('');
  const [activeTab, setActiveTab] = useState<'choices' | 'freeform'>('choices');
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Typewriter effect
  useEffect(() => {
    setDisplayedLength(0);
    setIsTyping(true);

    if (timerRef.current) clearInterval(timerRef.current);

    let currentLen = 0;
    timerRef.current = setInterval(() => {
      currentLen += 2;
      if (currentLen >= fullText.length) {
        setDisplayedLength(fullText.length);
        setIsTyping(false);
        if (timerRef.current) clearInterval(timerRef.current);
      } else {
        setDisplayedLength(currentLen);
        if (currentLen % 12 === 0) {
          sound.playTypewriterBlip();
        }
      }
    }, 20);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [fullText]);

  // Click to skip typewriter
  const handleSkipTyping = () => {
    if (isTyping) {
      if (timerRef.current) clearInterval(timerRef.current);
      setDisplayedLength(fullText.length);
      setIsTyping(false);
    }
  };

  const handleChoiceClick = (choice: PlayerChoice) => {
    sound.playChoiceSelect();
    onSelectChoice(choice);
  };

  const handleFreeformSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!freeformText.trim() || isThinking) return;
    sound.playChoiceSelect();
    onSubmitFreeform(freeformText.trim());
    setFreeformText('');
  };

  // Color code speaker badge by species/faction
  const getSpeakerStyle = (name: string) => {
    const s = name.toLowerCase();
    if (s.includes('turian') || s.includes('vaelus') || s.includes('garrus') || s.includes('c-sec')) {
      return { border: 'border-cyan-500/80', bg: 'bg-cyan-950/80', text: 'text-cyan-300' };
    }
    if (s.includes('quarian') || s.includes('lia') || s.includes('tali')) {
      return { border: 'border-purple-500/80', bg: 'bg-purple-950/80', text: 'text-purple-300' };
    }
    if (s.includes('asari') || s.includes('eclipse') || s.includes('samara')) {
      return { border: 'border-blue-500/80', bg: 'bg-blue-950/80', text: 'text-blue-300' };
    }
    if (s.includes('krogan') || s.includes('wrex') || s.includes('blood pack')) {
      return { border: 'border-red-600/80', bg: 'bg-red-950/80', text: 'text-red-300' };
    }
    if (s.includes('volus') || s.includes('doran')) {
      return { border: 'border-amber-500/80', bg: 'bg-amber-950/80', text: 'text-amber-300' };
    }
    if (s.includes('salarian') || s.includes('mordin') || s.includes('stg')) {
      return { border: 'border-emerald-500/80', bg: 'bg-emerald-950/80', text: 'text-emerald-300' };
    }
    if (s.includes('narrator')) {
      return { border: 'border-amber-600/60', bg: 'bg-slate-900/90', text: 'text-amber-400' };
    }
    return { border: 'border-slate-500/80', bg: 'bg-slate-900/90', text: 'text-slate-200' };
  };

  const speakerStyle = getSpeakerStyle(speaker);
  const displayedContent = fullText.slice(0, displayedLength);

  return (
    <div className="relative z-30 w-full max-w-5xl mx-auto px-3 sm:px-6 pb-4">
      {/* Speaker Nameplate & Quick Tab Switch */}
      <div className="flex items-center justify-between mb-1">
        <div className={`px-4 py-1.5 border-t border-x ${speakerStyle.border} ${speakerStyle.bg} backdrop-blur-md me-corner-clip-top flex items-center gap-2`}>
          <span className="w-1.5 h-1.5 bg-amber-400 rotate-45 inline-block" />
          <span className={`font-display text-sm sm:text-base tracking-widest uppercase font-bold ${speakerStyle.text}`}>
            {speaker || 'MISSION COMM'}
          </span>
        </div>

        {/* Action Mode Toggle (Dialogue Choices vs Freeform Input) */}
        <div className="flex items-center gap-1 bg-slate-950/80 border border-slate-800 p-0.5 rounded me-corner-clip">
          <button
            type="button"
            onClick={() => setActiveTab('choices')}
            className={`px-3 py-1 text-xs font-display tracking-wider uppercase transition-colors ${
              activeTab === 'choices'
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/50'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Tactical Choices
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('freeform')}
            className={`px-3 py-1 text-xs font-display tracking-wider uppercase transition-colors ${
              activeTab === 'freeform'
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/50'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Direct Action / Dialogue
          </button>
        </div>
      </div>

      {/* Main Dialogue Frame */}
      <div
        onClick={handleSkipTyping}
        className="relative bg-slate-950/90 border-2 border-slate-800/90 hover:border-slate-700/90 shadow-[0_10px_35px_rgba(0,0,0,0.8)] backdrop-blur-xl p-4 sm:p-6 me-corner-clip transition-all cursor-pointer min-h-[140px] flex flex-col justify-between"
      >
        {/* Holographic Mass Effect corner accents */}
        <div className="absolute top-0 right-0 w-8 h-8 border-t-2 border-r-2 border-amber-500/50 pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-8 h-8 border-b-2 border-l-2 border-cyan-500/50 pointer-events-none" />

        {/* Narrative & Spoken Text */}
        <div className="font-sans text-sm sm:text-base leading-relaxed text-slate-100 whitespace-pre-wrap select-text">
          {displayedContent}
          {isTyping && (
            <span className="inline-block w-2 h-4 bg-amber-400 ml-1 animate-pulse align-middle" />
          )}
        </div>

        {/* Skip indicator button */}
        {isTyping && (
          <div className="mt-3 flex items-center justify-end gap-1 text-[11px] font-mono text-amber-400/80">
            <FastForward className="w-3.5 h-3.5 animate-pulse" />
            <span>CLICK ANYWHERE TO REVEAL FULL TEXT</span>
          </div>
        )}
      </div>

      {/* Thinking Indicator */}
      {isThinking && (
        <div className="mt-2 flex items-center justify-center gap-2 py-3 bg-slate-950/80 border border-cyan-500/40 text-cyan-300 font-mono text-xs tracking-wider uppercase animate-pulse me-corner-clip">
          <Sparkles className="w-4 h-4 animate-spin text-amber-400" />
          <span>GAME MASTER COMPILING CANON STATE &amp; LORE CONTEXT...</span>
        </div>
      )}

      {/* Controls Container: Choices or Freeform */}
      {!isThinking && (
        <div className="mt-3">
          {activeTab === 'choices' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {choices.map((choice, index) => {
                const isParagon = choice.label.toLowerCase().includes('paragon') || choice.label.toLowerCase().includes('calm') || choice.label.toLowerCase().includes('courtesy');
                const isRenegade = choice.label.toLowerCase().includes('renegade') || choice.label.toLowerCase().includes('shoot') || choice.label.toLowerCase().includes('intimidate');
                const isTactical = choice.label.toLowerCase().includes('overload') || choice.label.toLowerCase().includes('flank') || choice.label.toLowerCase().includes('carnifex');

                return (
                  <button
                    key={choice.id || index}
                    type="button"
                    onClick={() => handleChoiceClick(choice)}
                    className={`group text-left px-4 py-2.5 bg-slate-900/85 hover:bg-slate-800/90 border border-slate-700/80 hover:border-amber-500/80 transition-all me-corner-clip flex items-start gap-3 backdrop-blur`}
                  >
                    <span className="font-mono text-xs px-1.5 py-0.5 rounded bg-slate-800 text-amber-400 group-hover:bg-amber-500 group-hover:text-black font-bold shrink-0 transition-colors">
                      0{index + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 text-sm font-display font-semibold tracking-wide text-slate-100 group-hover:text-amber-300 transition-colors">
                        {isParagon && <HelpCircle className="w-3.5 h-3.5 text-blue-400 shrink-0" />}
                        {isRenegade && <ShieldAlert className="w-3.5 h-3.5 text-red-400 shrink-0" />}
                        {isTactical && <Crosshair className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
                        <span className="truncate">{choice.label}</span>
                      </div>
                      <div className="text-xs text-slate-400 truncate mt-0.5">
                        {choice.detail}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <form onSubmit={handleFreeformSubmit} className="flex gap-2">
              <input
                type="text"
                value={freeformText}
                onChange={(e) => setFreeformText(e.target.value)}
                placeholder="Improvise action or dialogue (e.g. 'Draw my Carnifex and ask about the quarantined core in Khelish')..."
                className="flex-1 bg-slate-900/90 border border-slate-700/80 focus:border-cyan-400 focus:outline-none px-4 py-2 text-sm text-slate-100 font-sans me-corner-clip placeholder-slate-500 backdrop-blur"
              />
              <button
                type="submit"
                disabled={!freeformText.trim()}
                className="px-5 py-2 bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white font-display uppercase tracking-wider text-xs font-bold me-corner-clip flex items-center gap-1.5 transition-colors shrink-0"
              >
                <span>Transmit</span>
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
};

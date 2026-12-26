import React, { useState, useEffect, useRef } from 'react';
import { PlayerChoice, StateChangeFeedback } from '../types/game';
import { sound } from '../utils/audio';
import { Send, FastForward, Sparkles, Crosshair, HelpCircle, ShieldAlert, Lock } from 'lucide-react';

interface Props {
  speaker: string;
  narration: string;
  dialogue: string;
  choices: PlayerChoice[];
  isThinking: boolean;
  feedback?: StateChangeFeedback[];
  onSelectChoice: (choice: PlayerChoice) => void;
  onSubmitFreeform: (actionText: string) => void;
}

export const DialogueBox: React.FC<Props> = ({
  speaker,
  narration,
  dialogue,
  choices,
  isThinking,
  feedback = [],
  onSelectChoice,
  onSubmitFreeform,
}) => {
  const fullText = (narration ? narration + (dialogue ? '\n\n' + dialogue : '') : dialogue) || '';
  const [displayedLength, setDisplayedLength] = useState<number>(0);
  const [isTyping, setIsTyping] = useState<boolean>(true);
  const [freeformText, setFreeformText] = useState<string>('');
  const [activeTab, setActiveTab] = useState<'choices' | 'freeform'>('choices');
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    setDisplayedLength(0);
    setIsTyping(true);

    if (timerRef.current) clearInterval(timerRef.current);

    let currentLen = 0;
    timerRef.current = setInterval(() => {
      currentLen += 3;
      if (currentLen >= fullText.length) {
        setDisplayedLength(fullText.length);
        setIsTyping(false);
        if (timerRef.current) clearInterval(timerRef.current);
      } else {
        setDisplayedLength(currentLen);
        if (currentLen % 18 === 0) {
          sound.playTypewriterBlip();
        }
      }
    }, 18);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [fullText]);

  const handleSkipTyping = () => {
    if (isTyping) {
      if (timerRef.current) clearInterval(timerRef.current);
      setDisplayedLength(fullText.length);
      setIsTyping(false);
    }
  };

  const handleChoiceClick = (choice: PlayerChoice) => {
    if (choice.isDisabled) return;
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

  const getSpeakerStyle = (name: string) => {
    const s = name.toLowerCase();
    if (s.includes('turian') || s.includes('vaelus') || s.includes('vandus') || s.includes('valen') || s.includes('c-sec')) {
      return { border: 'border-cyan-500/80', bg: 'bg-cyan-950/85', text: 'text-cyan-300' };
    }
    if (s.includes('quarian') || s.includes('lia') || s.includes('tali')) {
      return { border: 'border-purple-500/80', bg: 'bg-purple-950/85', text: 'text-purple-300' };
    }
    if (s.includes('asari') || s.includes('nyra') || s.includes('eclipse')) {
      return { border: 'border-blue-500/80', bg: 'bg-blue-950/85', text: 'text-blue-300' };
    }
    if (s.includes('krogan') || s.includes('blood pack')) {
      return { border: 'border-red-600/80', bg: 'bg-red-950/85', text: 'text-red-300' };
    }
    if (s.includes('volus') || s.includes('doran')) {
      return { border: 'border-amber-500/80', bg: 'bg-amber-950/85', text: 'text-amber-300' };
    }
    if (s.includes('salarian') || s.includes('jondum') || s.includes('stg')) {
      return { border: 'border-emerald-500/80', bg: 'bg-emerald-950/85', text: 'text-emerald-300' };
    }
    if (s.includes('narrator')) {
      return { border: 'border-amber-600/60', bg: 'bg-slate-900/92', text: 'text-amber-400' };
    }
    return { border: 'border-slate-500/80', bg: 'bg-slate-900/92', text: 'text-slate-200' };
  };

  const speakerStyle = getSpeakerStyle(speaker);
  const displayedContent = fullText.slice(0, displayedLength);

  return (
    <div className="relative z-30 w-full max-w-4xl mx-auto px-3 sm:px-5 pb-3 sm:pb-5">
      {/* Consequence Feedback Strip (compact, non-blocking) */}
      {feedback.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-2">
          {feedback.slice(-4).map((item, i) => (
            <span
              key={i}
              className={`px-2 py-0.5 text-[11px] font-mono border backdrop-blur-sm ${
                item.tone === 'positive'
                  ? 'bg-emerald-950/80 border-emerald-500/50 text-emerald-300'
                  : item.tone === 'negative'
                  ? 'bg-rose-950/80 border-rose-500/50 text-rose-300'
                  : 'bg-slate-900/80 border-slate-700 text-slate-300'
              }`}
            >
              {item.label}
            </span>
          ))}
        </div>
      )}

      {/* Speaker Nameplate & Mode Switch */}
      <div className="flex items-end justify-between gap-2 mb-0.5">
        <div className={`px-3.5 py-1.5 border-t border-x ${speakerStyle.border} ${speakerStyle.bg} backdrop-blur-md me-corner-clip-top flex items-center gap-2 min-w-0`}>
          <span className="w-1.5 h-1.5 bg-amber-400 rotate-45 inline-block shrink-0" />
          <span className={`font-display text-xs sm:text-sm tracking-widest uppercase font-bold truncate ${speakerStyle.text}`}>
            {speaker || 'MISSION COMM'}
          </span>
        </div>

        <div className="flex items-center gap-1 bg-slate-950/85 border border-slate-800 p-0.5 rounded shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('choices')}
            className={`min-h-[30px] px-2.5 py-1 text-[11px] font-display tracking-wider uppercase transition-colors rounded-sm ${
              activeTab === 'choices'
                ? 'bg-amber-500/20 text-amber-300 font-bold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Choices
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('freeform')}
            className={`min-h-[30px] px-2.5 py-1 text-[11px] font-display tracking-wider uppercase transition-colors rounded-sm ${
              activeTab === 'freeform'
                ? 'bg-cyan-500/20 text-cyan-300 font-bold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Action
          </button>
        </div>
      </div>

      {/* Main Dialogue Frame */}
      <div
        onClick={handleSkipTyping}
        className="relative bg-slate-950/92 border border-slate-700/80 shadow-[0_10px_35px_rgba(0,0,0,0.8)] backdrop-blur-xl p-3.5 sm:p-5 me-corner-clip cursor-pointer max-h-[34dvh] overflow-y-auto"
      >
        <div className="font-sans text-sm sm:text-[15px] leading-relaxed text-slate-100 whitespace-pre-wrap select-text">
          {displayedContent}
          {isTyping && (
            <span className="inline-block w-2 h-4 bg-amber-400 ml-1 animate-pulse align-middle" />
          )}
        </div>

        {isTyping && (
          <div className="mt-2 flex items-center justify-end gap-1 text-[10px] font-mono text-amber-400/80">
            <FastForward className="w-3 h-3" />
            <span>Tap to skip</span>
          </div>
        )}
      </div>

      {/* Thinking State */}
      {isThinking && (
        <div className="mt-2.5 flex items-center justify-center gap-2 py-3 bg-slate-950/90 border border-cyan-500/40 text-cyan-300 font-mono text-xs tracking-wider uppercase me-corner-clip">
          <Sparkles className="w-4 h-4 animate-spin text-amber-400" />
          <span>Processing directive...</span>
        </div>
      )}

      {/* Controls Container */}
      {!isThinking && (
        <div className="mt-2.5">
          {activeTab === 'choices' ? (
            choices.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-[32dvh] overflow-y-auto">
                {choices.map((choice, index) => {
                  const isParagon = choice.alignment === 'paragon' || choice.label.toLowerCase().includes('paragon');
                  const isRenegade = choice.alignment === 'renegade' || choice.label.toLowerCase().includes('renegade') || choice.label.toLowerCase().includes('intimidate');
                  const isTactical = choice.alignment === 'tactical' || choice.label.toLowerCase().includes('combat');
                  const disabled = Boolean(choice.isDisabled);

                  return (
                    <button
                      key={choice.id || index}
                      type="button"
                      disabled={disabled}
                      onClick={() => handleChoiceClick(choice)}
                      className={`group text-left min-h-[52px] px-3.5 py-2.5 border transition-all me-corner-clip flex items-start gap-2.5 backdrop-blur ${
                        disabled
                          ? 'bg-slate-950/75 border-slate-800/80 opacity-55 cursor-not-allowed'
                          : 'bg-slate-900/90 hover:bg-slate-800/95 border-slate-700/80 hover:border-amber-500/80 cursor-pointer'
                      }`}
                    >
                      <span
                        className={`font-mono text-[11px] px-1.5 py-0.5 rounded font-bold shrink-0 mt-0.5 ${
                          disabled
                            ? 'bg-slate-800 text-slate-500'
                            : 'bg-slate-800 text-amber-400 group-hover:bg-amber-500 group-hover:text-black'
                        }`}
                      >
                        {disabled ? <Lock className="w-3 h-3" /> : `0${index + 1}`}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 text-sm font-display font-semibold tracking-wide text-slate-100 group-hover:text-amber-300 leading-snug">
                          {isParagon && !disabled && <HelpCircle className="w-3.5 h-3.5 text-cyan-400 shrink-0" />}
                          {isRenegade && !disabled && <ShieldAlert className="w-3.5 h-3.5 text-rose-400 shrink-0" />}
                          {isTactical && !disabled && <Crosshair className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
                          <span className="line-clamp-2">{choice.label}</span>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-400 mt-0.5">
                          <span className="truncate">{disabled ? choice.lockedReason : choice.detail}</span>
                          {choice.skillCheckHint && !disabled && (
                            <span className="font-mono text-[10px] text-cyan-300 shrink-0">[{choice.skillCheckHint}]</span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="py-2.5 text-center text-xs font-mono text-slate-400 bg-slate-950/75 border border-slate-800 rounded">
                End of branch — open Menu to load a save or restart campaign.
              </div>
            )
          ) : (
            <form onSubmit={handleFreeformSubmit} className="flex gap-2">
              <input
                type="text"
                value={freeformText}
                onChange={(e) => setFreeformText(e.target.value)}
                maxLength={400}
                placeholder="Type an action (e.g. 'scan area', 'intimidate', 'pay 200 credits')..."
                className="flex-1 min-h-[44px] bg-slate-900/92 border border-slate-700/80 focus:border-cyan-400 focus:outline-none px-3.5 py-2 text-sm text-slate-100 font-sans me-corner-clip placeholder-slate-500"
              />
              <button
                type="submit"
                disabled={!freeformText.trim()}
                className="min-h-[44px] px-4 bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white font-display uppercase tracking-wider text-xs font-bold me-corner-clip flex items-center gap-1.5 shrink-0"
              >
                <span className="hidden sm:inline">Send</span>
                <Send className="w-4 h-4" />
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
};

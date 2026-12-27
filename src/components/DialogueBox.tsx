import React, { useState, useEffect, useRef } from 'react';
import { PlayerChoice, StateChangeFeedback } from '../types/game';
import { sound } from '../utils/audio';
import { TextSize } from '../utils/settings';
import { Lock, Send, ChevronDown, ChevronUp } from 'lucide-react';

interface Props {
  speaker: string;
  narration: string;
  dialogue: string;
  choices: PlayerChoice[];
  isThinking: boolean;
  feedback?: StateChangeFeedback[];
  typingEnabled?: boolean;
  textSize?: TextSize;
  offlineOnly?: boolean;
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
  typingEnabled = true,
  textSize = 'standard',
  offlineOnly = false,
  onSelectChoice,
  onSubmitFreeform,
}) => {
  const fullText = (narration ? narration + (dialogue ? '\n\n' + dialogue : '') : dialogue) || '';
  const [displayedLength, setDisplayedLength] = useState<number>(typingEnabled ? 0 : fullText.length);
  const [isTyping, setIsTyping] = useState<boolean>(typingEnabled && fullText.length > 0);
  const [showCustomInput, setShowCustomInput] = useState<boolean>(false);
  const [freeformText, setFreeformText] = useState<string>('');
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (timerRef.current) clearInterval(timerRef.current);

    if (!typingEnabled || fullText.length === 0) {
      setDisplayedLength(fullText.length);
      setIsTyping(false);
      return;
    }

    setDisplayedLength(0);
    setIsTyping(true);

    let currentLen = 0;
    timerRef.current = setInterval(() => {
      currentLen += 4;
      if (currentLen >= fullText.length) {
        setDisplayedLength(fullText.length);
        setIsTyping(false);
        if (timerRef.current) clearInterval(timerRef.current);
      } else {
        setDisplayedLength(currentLen);
      }
    }, 16);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [fullText, typingEnabled]);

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
    setShowCustomInput(false);
  };

  const getSpeakerColor = (name: string): string => {
    const s = name.toLowerCase();
    if (s.includes('turian') || s.includes('vaelus') || s.includes('vandus') || s.includes('valen') || s.includes('c-sec')) {
      return 'text-cyan-300';
    }
    if (s.includes('quarian') || s.includes('lia') || s.includes('tali')) {
      return 'text-purple-300';
    }
    if (s.includes('asari') || s.includes('nyra') || s.includes('eclipse')) {
      return 'text-blue-300';
    }
    if (s.includes('krogan') || s.includes('blood pack')) {
      return 'text-rose-300';
    }
    if (s.includes('volus') || s.includes('doran')) {
      return 'text-amber-300';
    }
    if (s.includes('salarian') || s.includes('jondum') || s.includes('stg')) {
      return 'text-emerald-300';
    }
    if (s.includes('narrator')) {
      return 'text-amber-400/90';
    }
    return 'text-slate-200';
  };

  const textClass =
    textSize === 'compact'
      ? 'text-[13px] leading-relaxed'
      : textSize === 'large'
      ? 'text-[16px] sm:text-[17px] leading-relaxed'
      : 'text-[14px] sm:text-[15px] leading-relaxed';

  const displayedContent = fullText.slice(0, displayedLength);
  const recentFeedback = feedback.slice(-3);

  return (
    <section
      aria-label="Story dialogue and choices"
      className="relative z-20 w-full max-w-3xl mx-auto px-3 sm:px-6 pb-3 sm:pb-5"
    >
      {/* Quiet unboxed consequence summary */}
      {recentFeedback.length > 0 && (
        <div className="mb-1.5 px-1 text-xs text-slate-300/90 flex flex-wrap items-center gap-x-2 gap-y-0.5">
          {recentFeedback.map((item, i) => (
            <React.Fragment key={i}>
              {i > 0 && <span aria-hidden="true" className="text-slate-600">·</span>}
              <span
                className={
                  item.tone === 'positive'
                    ? 'text-emerald-300/95'
                    : item.tone === 'negative'
                    ? 'text-rose-300/95'
                    : 'text-slate-300'
                }
              >
                {item.label}
              </span>
            </React.Fragment>
          ))}
        </div>
      )}

      {/* Main readable dialogue surface — calm dark veil, single hairline border */}
      <div
        onClick={handleSkipTyping}
        className="bg-[#070b12]/88 border border-slate-800/90 rounded-lg backdrop-blur-md px-4 py-3.5 sm:px-6 sm:py-4 shadow-2xl cursor-pointer"
      >
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <span className={`font-display font-semibold text-sm tracking-wider ${getSpeakerColor(speaker)}`}>
            {speaker || 'Narrator'}
          </span>
          {isTyping && (
            <span className="text-[11px] font-mono text-amber-400/80">Tap to skip</span>
          )}
        </div>

        <p className={`font-sans text-slate-100 whitespace-pre-wrap select-text ${textClass}`}>
          {displayedContent}
          {isTyping && (
            <span className="inline-block w-1.5 h-3.5 bg-amber-400/90 ml-0.5 align-middle" />
          )}
        </p>

        {/* Story Choices — clean vertical stack on mobile, 2-col on desktop */}
        {!isThinking ? (
          <div className="mt-3.5 pt-3 border-t border-slate-800/80 space-y-2">
            {choices.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {choices.map((choice, index) => {
                  const disabled = Boolean(choice.isDisabled);
                  const isSpecial =
                    !disabled &&
                    (Boolean(choice.skillCheckHint) ||
                      choice.alignment === 'paragon' ||
                      choice.alignment === 'renegade');

                  const borderStyle = disabled
                    ? 'border-slate-800/60 bg-slate-950/50 text-slate-500 cursor-not-allowed'
                    : choice.alignment === 'paragon'
                    ? 'border-cyan-500/40 bg-cyan-950/20 hover:bg-cyan-950/40 text-slate-100 cursor-pointer'
                    : choice.alignment === 'renegade'
                    ? 'border-rose-500/40 bg-rose-950/20 hover:bg-rose-950/40 text-slate-100 cursor-pointer'
                    : isSpecial
                    ? 'border-amber-500/40 bg-amber-950/15 hover:bg-amber-950/30 text-slate-100 cursor-pointer'
                    : 'border-slate-700/70 bg-slate-900/60 hover:bg-slate-800/85 hover:border-amber-500/60 text-slate-100 cursor-pointer';

                  return (
                    <button
                      key={choice.id || index}
                      type="button"
                      disabled={disabled}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleChoiceClick(choice);
                      }}
                      className={`text-left min-h-[48px] px-3.5 py-2.5 rounded-md border transition-colors duration-150 flex items-start gap-2.5 ${borderStyle}`}
                    >
                      {disabled ? (
                        <Lock className="w-3.5 h-3.5 text-slate-500 shrink-0 mt-1" />
                      ) : (
                        <span className="font-mono text-[11px] text-amber-400/90 tabular-nums shrink-0 mt-0.5">
                          {index + 1}.
                        </span>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-medium leading-snug">
                          {choice.label}
                        </div>
                        {(disabled ? choice.lockedReason : choice.detail || choice.skillCheckHint) && (
                          <div className="text-xs text-slate-400 mt-0.5 leading-snug">
                            {disabled ? (
                              choice.lockedReason
                            ) : (
                              <>
                                {choice.detail}
                                {choice.skillCheckHint && (
                                  <span className="text-cyan-300/90 font-mono text-[11px]">
                                    {choice.detail ? ' · ' : ''}
                                    {choice.skillCheckHint}
                                  </span>
                                )}
                              </>
                            )}
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-slate-400 text-center py-1">
                End of branch — open Menu to load a save or start a new campaign.
              </p>
            )}

            {/* Discreet secondary custom command toggle (demoted below authored choices) */}
            <div className="pt-1 flex flex-col gap-2">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowCustomInput(prev => !prev);
                }}
                className="self-start min-h-[36px] text-xs text-slate-400 hover:text-slate-200 flex items-center gap-1 cursor-pointer"
              >
                {showCustomInput ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                <span>{showCustomInput ? 'Hide command input' : 'Type a command'}</span>
              </button>

              {showCustomInput && (
                <form
                  onSubmit={handleFreeformSubmit}
                  onClick={(e) => e.stopPropagation()}
                  className="space-y-1.5"
                >
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={freeformText}
                      onChange={e => setFreeformText(e.target.value)}
                      maxLength={300}
                      placeholder={
                        offlineOnly
                          ? 'Type "scan" or match a choice label...'
                          : 'Type "scan", match a choice, or improvise...'
                      }
                      className="flex-1 min-h-[44px] bg-slate-950/90 border border-slate-700/80 focus:border-amber-500/80 focus:outline-none rounded-md px-3 text-sm text-slate-100 placeholder-slate-500"
                    />
                    <button
                      type="submit"
                      disabled={!freeformText.trim()}
                      aria-label="Submit command"
                      className="min-h-[44px] min-w-[44px] px-3.5 bg-slate-800 hover:bg-amber-500 hover:text-slate-950 disabled:opacity-40 text-slate-200 rounded-md transition-colors flex items-center justify-center cursor-pointer"
                    >
                      <Send className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    {offlineOnly
                      ? 'Offline parser recognizes choice text and basic commands like "scan".'
                      : 'Runs offline parser first; only falls back to server AI if configured.'}
                  </p>
                </form>
              )}
            </div>
          </div>
        ) : (
          <div className="mt-3 pt-3 border-t border-slate-800/80 text-xs font-mono text-cyan-300/90 text-center">
            Waiting for response...
          </div>
        )}
      </div>
    </section>
  );
};

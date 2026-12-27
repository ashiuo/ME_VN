import React from 'react';
import { Play, Plus, FolderOpen, Library, Settings } from 'lucide-react';
import { SaveSlot } from '../types/campaign';
import { StageBackground } from './StageBackground';

interface Props {
  latestSave: SaveSlot | null;
  backgroundId: string;
  campaignTitle: string;
  onContinue: () => void;
  onNewCampaign: () => void;
  onOpenLoadGame: () => void;
  onOpenCampaignLibrary: () => void;
  onOpenSettings: () => void;
}

export const MainMenu: React.FC<Props> = ({
  latestSave,
  backgroundId,
  campaignTitle,
  onContinue,
  onNewCampaign,
  onOpenLoadGame,
  onOpenCampaignLibrary,
  onOpenSettings,
}) => {
  return (
    <div className="relative w-screen h-[100dvh] overflow-hidden bg-[#070b12] text-slate-100 flex flex-col">
      {/* Full-bleed atmospheric backdrop */}
      <StageBackground backgroundId={backgroundId} />
      <div className="absolute inset-0 bg-gradient-to-t from-[#070b12] via-[#070b12]/55 to-[#070b12]/40 pointer-events-none" />

      <div className="relative z-10 flex-1 w-full max-w-2xl mx-auto px-6 sm:px-10 py-10 sm:py-16 flex flex-col justify-between">
        {/* Title Lockup */}
        <div className="pt-8 sm:pt-14 space-y-3">
          <p className="text-xs font-mono tracking-[0.22em] text-amber-400/90 uppercase">
            Mass Effect
          </p>
          <h1
            className="text-4xl sm:text-6xl font-display font-bold tracking-wide text-slate-50 leading-none"
            style={{ textWrap: 'balance' }}
          >
            Terminus Protocol
          </h1>
          <p className="text-sm sm:text-base text-slate-300/90 max-w-md leading-relaxed">
            Interactive narrative RPG set in the Terminus Systems and Citadel space. Plays fully offline.
          </p>
        </div>

        {/* Focused Primary Navigation */}
        <nav
          aria-label="Main Menu"
          className="pb-4 sm:pb-6 flex flex-col gap-2.5 max-w-sm w-full"
        >
          {latestSave && (
            <button
              type="button"
              onClick={onContinue}
              className="group w-full min-h-[56px] px-5 py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-md flex items-center justify-between gap-3 transition-colors duration-150 cursor-pointer text-left"
            >
              <div className="min-w-0">
                <div className="font-display font-bold text-base tracking-wide leading-tight">
                  Continue
                </div>
                <div className="text-xs text-slate-900/80 truncate mt-0.5">
                  {latestSave.campaignTitle} · {latestSave.locationName}
                </div>
              </div>
              <Play className="w-5 h-5 shrink-0 fill-current" />
            </button>
          )}

          <button
            type="button"
            onClick={onNewCampaign}
            className={`w-full min-h-[48px] px-5 py-3 rounded-md flex items-center justify-between gap-3 transition-colors duration-150 cursor-pointer text-left border ${
              latestSave
                ? 'bg-slate-950/70 hover:bg-slate-900/90 border-slate-700/70 text-slate-100'
                : 'bg-amber-500 hover:bg-amber-400 border-amber-400 text-slate-950'
            }`}
          >
            <div className="min-w-0">
              <div className="font-display font-semibold text-base tracking-wide leading-tight">
                New Campaign
              </div>
              {!latestSave && (
                <div className="text-xs text-slate-900/80 truncate mt-0.5">{campaignTitle}</div>
              )}
            </div>
            <Plus className="w-4 h-4 shrink-0" />
          </button>

          <button
            type="button"
            onClick={onOpenLoadGame}
            className="w-full min-h-[46px] px-5 py-2.5 bg-slate-950/60 hover:bg-slate-900/85 border border-slate-800/80 text-slate-200 rounded-md flex items-center justify-between transition-colors duration-150 cursor-pointer"
          >
            <span className="font-display font-medium text-sm tracking-wide">Load Game</span>
            <FolderOpen className="w-4 h-4 text-slate-400 shrink-0" />
          </button>

          <button
            type="button"
            onClick={onOpenCampaignLibrary}
            className="w-full min-h-[46px] px-5 py-2.5 bg-slate-950/60 hover:bg-slate-900/85 border border-slate-800/80 text-slate-200 rounded-md flex items-center justify-between transition-colors duration-150 cursor-pointer"
          >
            <span className="font-display font-medium text-sm tracking-wide">Campaign Library</span>
            <Library className="w-4 h-4 text-slate-400 shrink-0" />
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="w-full min-h-[46px] px-5 py-2.5 bg-slate-950/60 hover:bg-slate-900/85 border border-slate-800/80 text-slate-200 rounded-md flex items-center justify-between transition-colors duration-150 cursor-pointer"
          >
            <span className="font-display font-medium text-sm tracking-wide">Settings</span>
            <Settings className="w-4 h-4 text-slate-400 shrink-0" />
          </button>
        </nav>
      </div>
    </div>
  );
};

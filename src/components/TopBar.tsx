import React from 'react';
import { Menu } from 'lucide-react';

interface Props {
  campaignTitle?: string;
  onToggleMenu: () => void;
  onGoToMenu?: () => void;
}

export const TopBar: React.FC<Props> = ({
  campaignTitle,
  onToggleMenu,
  onGoToMenu,
}) => {
  return (
    <header className="fixed top-0 left-0 right-0 z-30 h-12 px-3 sm:px-5 flex items-center justify-between gap-4 bg-gradient-to-b from-[#070b12]/85 via-[#070b12]/45 to-transparent pointer-events-none">
      {/* Small quiet identity */}
      <button
        type="button"
        onClick={onGoToMenu}
        className="pointer-events-auto min-h-[40px] pr-2 flex items-center gap-2 text-left text-slate-200/85 hover:text-amber-300 transition-colors cursor-pointer min-w-0"
      >
        <span className="font-display font-semibold text-sm tracking-wider whitespace-nowrap shrink-0">
          Terminus Protocol
        </span>
        {campaignTitle && (
          <span className="hidden sm:inline text-xs text-slate-400 truncate max-w-[200px]">
            · {campaignTitle}
          </span>
        )}
      </button>

      {/* Single unobtrusive menu control */}
      <button
        type="button"
        onClick={onToggleMenu}
        aria-label="Open gameplay menu"
        className="pointer-events-auto min-h-[40px] min-w-[44px] px-3 bg-[#0a101b]/75 hover:bg-slate-900/95 border border-slate-700/60 text-slate-100 rounded-md backdrop-blur-md flex items-center justify-center gap-2 text-xs font-display font-medium tracking-wide transition-colors cursor-pointer shrink-0"
      >
        <Menu className="w-4 h-4 text-amber-400" />
        <span>Menu</span>
      </button>
    </header>
  );
};

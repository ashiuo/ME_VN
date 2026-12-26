import React, { useState, useMemo } from 'react';
import { PlayerAttributes, PlayerCharacter, PlayerClass, PlayerSpecies } from '../types/game';
import { CampaignPackage } from '../types/campaign';
import {
  buildCustomCharacter,
  CLASS_PRESETS,
  deriveSkillsFromAttributes,
  SPECIES_BONUSES,
  clampAttribute,
} from '../engine/characterSystem';
import { UserPlus, Play, X, Plus, Minus, Sparkles } from 'lucide-react';
import { sound } from '../utils/audio';

interface Props {
  isOpen: boolean;
  campaign: CampaignPackage | null;
  onClose: () => void;
  onStartWithCharacter: (campaign: CampaignPackage, character: PlayerCharacter) => void;
}

const SPECIES_LIST: PlayerSpecies[] = ['Turian', 'Quarian', 'Salarian', 'Asari', 'Krogan', 'Human'];
const CLASS_LIST: PlayerClass[] = ['Detective', 'Soldier', 'Infiltrator', 'Engineer', 'Sentinel', 'Adept', 'Vanguard'];
const BONUS_POOL = 6;

export const CharacterCreatorModal: React.FC<Props> = ({
  isOpen,
  campaign,
  onClose,
  onStartWithCharacter,
}) => {
  const defaultPlayer = campaign?.playerDefault;
  const [name, setName] = useState(defaultPlayer?.name || '');
  const [species, setSpecies] = useState<PlayerSpecies>(defaultPlayer?.species || 'Turian');
  const [playerClass, setPlayerClass] = useState<PlayerClass>(defaultPlayer?.playerClass || 'Detective');
  const [sidearmName, setSidearmName] = useState(defaultPlayer?.sidearmName || 'M-6 Carnifex Heavy Pistol');
  const [background, setBackground] = useState(defaultPlayer?.background || '');
  const [bonusAlloc, setBonusAlloc] = useState<PlayerAttributes>({
    combat: 0,
    tech: 0,
    biotics: 0,
    leadership: 0,
    perception: 0,
  });

  // Sync defaults whenever a new campaign is chosen
  React.useEffect(() => {
    if (campaign) {
      setName(campaign.playerDefault.name);
      setSpecies(campaign.playerDefault.species);
      setPlayerClass(campaign.playerDefault.playerClass || 'Detective');
      setSidearmName(campaign.playerDefault.sidearmName);
      setBackground(campaign.playerDefault.background);
      setBonusAlloc({ combat: 0, tech: 0, biotics: 0, leadership: 0, perception: 0 });
    }
  }, [campaign]);

  const spent = bonusAlloc.combat + bonusAlloc.tech + bonusAlloc.biotics + bonusAlloc.leadership + bonusAlloc.perception;
  const remaining = BONUS_POOL - spent;

  const computedAttributes = useMemo<PlayerAttributes>(() => {
    const preset = CLASS_PRESETS[playerClass]?.attributes || CLASS_PRESETS.Detective.attributes;
    const spec = SPECIES_BONUSES[species] || {};
    return {
      combat: clampAttribute(preset.combat + (spec.combat ?? 0) + bonusAlloc.combat),
      tech: clampAttribute(preset.tech + (spec.tech ?? 0) + bonusAlloc.tech),
      biotics: clampAttribute(preset.biotics + (spec.biotics ?? 0) + bonusAlloc.biotics),
      leadership: clampAttribute(preset.leadership + (spec.leadership ?? 0) + bonusAlloc.leadership),
      perception: clampAttribute(preset.perception + (spec.perception ?? 0) + bonusAlloc.perception),
    };
  }, [playerClass, species, bonusAlloc]);

  const derivedSkills = useMemo(() => deriveSkillsFromAttributes(computedAttributes), [computedAttributes]);

  if (!isOpen || !campaign) return null;

  const adjustAttr = (key: keyof PlayerAttributes, delta: number) => {
    if (delta > 0 && remaining <= 0) return;
    if (delta < 0 && bonusAlloc[key] <= 0) return;
    setBonusAlloc(prev => ({ ...prev, [key]: prev[key] + delta }));
  };

  const handleDeployCustom = (e: React.FormEvent) => {
    e.preventDefault();
    sound.playTransit();
    const char = buildCustomCharacter({
      name: name || campaign.playerDefault.name,
      species,
      playerClass,
      sidearmName: sidearmName || CLASS_PRESETS[playerClass]?.sidearm,
      background: background || CLASS_PRESETS[playerClass]?.description,
      attributeOverrides: computedAttributes,
    });
    onStartWithCharacter(campaign, char);
    onClose();
  };

  const handleQuickDeploy = () => {
    sound.playTransit();
    onStartWithCharacter(campaign, { ...campaign.playerDefault });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-black/85 backdrop-blur-sm sm:p-4">
      <form
        onSubmit={handleDeployCustom}
        className="w-full max-w-2xl max-h-[92dvh] bg-slate-950 border-t-2 sm:border-2 border-cyan-500/80 rounded-t-xl sm:rounded-none sm:me-corner-clip flex flex-col overflow-hidden text-slate-100 shadow-2xl"
      >
        <div className="px-4 sm:px-6 py-3.5 bg-slate-900/90 border-b border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <UserPlus className="w-5 h-5 text-cyan-400 shrink-0" />
            <div className="min-w-0">
              <h2 className="font-display font-bold text-base sm:text-lg uppercase tracking-wider truncate">
                Protagonist Dossier
              </h2>
              <p className="text-[11px] font-mono text-amber-400 truncate">
                {campaign.manifest.title} · {campaign.manifest.era}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close character creator"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          {/* Quick Default Button */}
          <button
            type="button"
            onClick={handleQuickDeploy}
            className="w-full min-h-[44px] px-4 py-2.5 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/60 text-amber-300 font-display text-xs sm:text-sm uppercase tracking-wider font-bold flex items-center justify-center gap-2 rounded transition-colors"
          >
            <Sparkles className="w-4 h-4" />
            <span>Deploy Default ({campaign.playerDefault.name} · {campaign.playerDefault.species})</span>
          </button>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-[11px] font-mono text-cyan-400 uppercase mb-1">Callsign / Name</label>
              <input
                type="text"
                value={name}
                onChange={e => setName(e.target.value)}
                maxLength={60}
                className="w-full min-h-[42px] bg-slate-900 border border-slate-700 focus:border-cyan-400 rounded px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-mono text-cyan-400 uppercase mb-1">Sidearm</label>
              <input
                type="text"
                value={sidearmName}
                onChange={e => setSidearmName(e.target.value)}
                maxLength={60}
                className="w-full min-h-[42px] bg-slate-900 border border-slate-700 focus:border-cyan-400 rounded px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-mono text-cyan-400 uppercase mb-1.5">Species</label>
            <div className="grid grid-cols-3 gap-2">
              {SPECIES_LIST.map(sp => (
                <button
                  key={sp}
                  type="button"
                  onClick={() => setSpecies(sp)}
                  className={`min-h-[42px] px-2 py-2 text-xs font-display uppercase tracking-wider rounded border transition-colors ${
                    species === sp
                      ? 'border-cyan-400 bg-cyan-950/60 text-cyan-200 font-bold'
                      : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:border-slate-600'
                  }`}
                >
                  {sp}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-mono text-cyan-400 uppercase mb-1.5">Specialization / Class</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {CLASS_LIST.map(cls => (
                <button
                  key={cls}
                  type="button"
                  onClick={() => {
                    setPlayerClass(cls);
                    setSidearmName(CLASS_PRESETS[cls]?.sidearm || sidearmName);
                  }}
                  className={`min-h-[42px] px-2 py-2 text-xs font-display uppercase tracking-wider rounded border transition-colors ${
                    playerClass === cls
                      ? 'border-amber-400 bg-amber-950/50 text-amber-200 font-bold'
                      : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:border-slate-600'
                  }`}
                >
                  {cls}
                </button>
              ))}
            </div>
            <p className="text-xs text-slate-400 mt-1.5">{CLASS_PRESETS[playerClass]?.description}</p>
          </div>

          {/* Attribute Allocation */}
          <div className="p-3.5 bg-slate-900/70 border border-slate-800 rounded space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono text-amber-400 uppercase">Attributes</span>
              <span className="text-xs font-mono text-cyan-300">Bonus Points: {remaining}</span>
            </div>
            {(['combat', 'tech', 'biotics', 'leadership', 'perception'] as const).map(attr => (
              <div key={attr} className="flex items-center justify-between gap-3">
                <span className="text-xs font-display uppercase tracking-wider text-slate-200 w-28">{attr}</span>
                <div className="flex-1 h-2 bg-slate-950 rounded overflow-hidden">
                  <div className="h-full bg-cyan-500 transition-all" style={{ width: `${(computedAttributes[attr] / 20) * 100}%` }} />
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={bonusAlloc[attr] <= 0}
                    onClick={() => adjustAttr(attr, -1)}
                    className="w-8 h-8 rounded bg-slate-800 disabled:opacity-30 flex items-center justify-center hover:bg-slate-700"
                    aria-label={`Decrease ${attr}`}
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="font-mono text-sm font-bold text-slate-100 w-6 text-center tabular-nums">
                    {computedAttributes[attr]}
                  </span>
                  <button
                    type="button"
                    disabled={remaining <= 0 || computedAttributes[attr] >= 20}
                    onClick={() => adjustAttr(attr, 1)}
                    className="w-8 h-8 rounded bg-slate-800 disabled:opacity-30 flex items-center justify-center hover:bg-slate-700"
                    aria-label={`Increase ${attr}`}
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Derived Skills Preview */}
          <div className="grid grid-cols-3 gap-2 text-center font-mono text-[11px]">
            {Object.entries(derivedSkills).map(([k, v]) => (
              <div key={k} className="p-2 bg-slate-900/50 border border-slate-800 rounded">
                <div className="text-slate-400 uppercase text-[10px]">{k}</div>
                <div className="text-cyan-300 font-bold text-sm tabular-nums">{v}</div>
              </div>
            ))}
          </div>

          <div>
            <label className="block text-[11px] font-mono text-cyan-400 uppercase mb-1">Service Background</label>
            <textarea
              rows={2}
              value={background}
              onChange={e => setBackground(e.target.value)}
              maxLength={320}
              className="w-full bg-slate-900 border border-slate-700 focus:border-cyan-400 rounded px-3 py-2 text-xs text-slate-200"
            />
          </div>
        </div>

        <div className="px-4 sm:px-6 py-3 bg-slate-900/90 border-t border-slate-800 flex items-center justify-end gap-2 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-4 py-2 text-xs font-mono text-slate-400 hover:text-slate-200"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="min-h-[44px] px-5 py-2.5 bg-cyan-600 hover:bg-cyan-500 text-white font-display uppercase tracking-wider text-xs sm:text-sm font-bold me-corner-clip flex items-center gap-2 transition-colors"
          >
            <Play className="w-4 h-4" />
            <span>Launch Campaign</span>
          </button>
        </div>
      </form>
    </div>
  );
};

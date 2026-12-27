import React, { useState, useEffect } from 'react';
import { GameState } from '../types/game';
import { CampaignPackage, SaveSlot } from '../types/campaign';
import { sound } from '../utils/audio';
import { AppSettings } from '../utils/settings';
import {
  X,
  User,
  Package,
  ScrollText,
  BookOpen,
  Compass,
  Save,
  Settings,
  Trash2,
  RotateCcw,
  Home,
  CheckCircle2,
  AlertTriangle,
  Circle,
} from 'lucide-react';
import { deleteSlot, getSlotList } from '../engine/saveManager';
import { ensureCharacterStats, xpForNextLevel } from '../engine/characterSystem';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  gameState: GameState;
  campaign: CampaignPackage;
  settings: AppSettings;
  onOpenCodex: () => void;
  onOpenMap: () => void;
  onOpenSettings: () => void;
  onSaveGame: (slotId: string) => void;
  onLoadGame: (slotId: string) => void;
  onRestartMission: () => void;
  onReturnToMainMenu: () => void;
  onUseConsumable: (itemIdOrName: string) => void;
  onEquipItem: (itemIdOrName: string) => void;
}

type MenuView = 'home' | 'character' | 'inventory' | 'missions' | 'saves';

export const StatusSidebar: React.FC<Props> = ({
  isOpen,
  onClose,
  gameState,
  campaign,
  onOpenCodex,
  onOpenMap,
  onOpenSettings,
  onSaveGame,
  onLoadGame,
  onRestartMission,
  onReturnToMainMenu,
  onUseConsumable,
  onEquipItem,
}) => {
  const [view, setView] = useState<MenuView>('home');
  const [toast, setToast] = useState<string | null>(null);
  const [slots, setSlots] = useState<SaveSlot[]>([]);
  const [filterByCampaign, setFilterByCampaign] = useState<boolean>(false);

  useEffect(() => {
    if (isOpen) {
      setSlots(getSlotList(filterByCampaign ? gameState.campaignId : undefined));
    } else {
      setView('home');
    }
  }, [isOpen, gameState.campaignId, filterByCampaign, toast]);

  if (!isOpen) return null;

  const stats = ensureCharacterStats(gameState.player);
  const nextXp = xpForNextLevel(stats.level);
  const paragon = gameState.reputation?.paragon ?? 0;
  const renegade = gameState.reputation?.renegade ?? 0;
  const inventory = gameState.structuredInventory || [];
  const capacity = gameState.inventoryCapacity ?? 30;
  const activeMissionCount = Object.values(gameState.missionStates || {}).filter(m => m.status === 'active').length;

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(prev => (prev === msg ? null : prev)), 2200);
  };

  const handleSaveSlot = (slotId: string) => {
    sound.playChoiceSelect();
    onSaveGame(slotId);
    showToast(`Saved to ${slotId.replace('slot_', 'Slot ')}`);
  };

  const handleLoadSlot = (slotId: string) => {
    sound.playChoiceSelect();
    onLoadGame(slotId);
    onClose();
  };

  const handleDeleteSlot = (slotId: string) => {
    deleteSlot(slotId);
    setSlots(getSlotList(filterByCampaign ? gameState.campaignId : undefined));
    showToast('Save deleted');
  };

  const viewTitle: Record<MenuView, string> = {
    home: 'Menu',
    character: 'Character',
    inventory: 'Inventory',
    missions: 'Missions',
    saves: 'Save / Load',
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm">
      <button
        type="button"
        aria-label="Close menu backdrop"
        className="flex-1 h-full cursor-default"
        onClick={onClose}
      />

      <aside className="w-full max-w-sm h-full bg-[#0a101b] border-l border-slate-800/90 shadow-2xl flex flex-col overflow-hidden text-slate-100">
        {/* Header */}
        <div className="px-4 py-3 border-b border-slate-800/80 flex items-center justify-between gap-2 shrink-0">
          <div className="min-w-0 flex items-center gap-2">
            {view !== 'home' && (
              <button
                type="button"
                onClick={() => setView('home')}
                className="min-h-[38px] px-2 -ml-2 text-xs font-mono text-amber-400 hover:text-amber-300 cursor-pointer"
              >
                ← Back
              </button>
            )}
            <h2 className="font-display font-bold text-lg tracking-wide text-slate-100 truncate">
              {viewTitle[view]}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close gameplay menu"
            className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center text-slate-400 hover:text-white rounded-md cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {toast && (
          <div className="mx-4 mt-3 px-3 py-2 bg-emerald-950/60 border border-emerald-500/40 text-emerald-200 text-xs rounded-md text-center">
            {toast}
          </div>
        )}

        {/* Single scrollable body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-5">
          {/* ROOT MENU */}
          {view === 'home' && (
            <div className="space-y-4">
              {/* Quiet current context summary */}
              <div className="pb-3 border-b border-slate-800/80 space-y-1">
                <div className="text-sm font-medium text-slate-100 truncate">{gameState.missionTitle}</div>
                <div className="text-xs text-slate-400 truncate">
                  {gameState.currentLocation} · HP {gameState.health}% · Barriers {gameState.barriers}% · ₵{gameState.credits}
                </div>
              </div>

              <nav aria-label="Gameplay menu options" className="flex flex-col divide-y divide-slate-800/70">
                <MenuRow icon={<User className="w-4 h-4 text-cyan-300" />} label="Character" detail={`${stats.name} · Level ${stats.level}`} onClick={() => setView('character')} />
                <MenuRow icon={<Package className="w-4 h-4 text-amber-300" />} label="Inventory" detail={`${inventory.length} / ${capacity} items`} onClick={() => setView('inventory')} />
                <MenuRow
                  icon={<ScrollText className="w-4 h-4 text-amber-300" />}
                  label="Missions"
                  detail={activeMissionCount > 0 ? `${activeMissionCount} active` : 'View objectives'}
                  onClick={() => setView('missions')}
                />
                <MenuRow
                  icon={<BookOpen className="w-4 h-4 text-cyan-300" />}
                  label="Codex"
                  detail="Lore & discoveries"
                  onClick={() => {
                    onClose();
                    onOpenCodex();
                  }}
                />
                <MenuRow
                  icon={<Compass className="w-4 h-4 text-amber-300" />}
                  label="Map"
                  detail={gameState.currentLocation}
                  onClick={() => {
                    onClose();
                    onOpenMap();
                  }}
                />
                <MenuRow icon={<Save className="w-4 h-4 text-slate-300" />} label="Save / Load" detail="Local slots" onClick={() => setView('saves')} />
                <MenuRow
                  icon={<Settings className="w-4 h-4 text-slate-300" />}
                  label="Settings"
                  detail="Text, audio, offline info"
                  onClick={() => {
                    onClose();
                    onOpenSettings();
                  }}
                />
              </nav>

              <div className="pt-3 border-t border-slate-800/80">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onReturnToMainMenu();
                  }}
                  className="w-full min-h-[44px] px-3 py-2 text-sm text-slate-300 hover:text-amber-300 hover:bg-slate-900/70 rounded-md flex items-center gap-2.5 cursor-pointer transition-colors"
                >
                  <Home className="w-4 h-4" />
                  <span>Return to Main Menu</span>
                </button>
              </div>
            </div>
          )}

          {/* CHARACTER (Stats, Contacts & Clues) */}
          {view === 'character' && (
            <div className="space-y-5">
              <div className="space-y-1">
                <div className="text-base font-display font-bold text-slate-100">{stats.name}</div>
                <div className="text-xs text-slate-400">
                  {stats.species} · {stats.playerClass} · Level {stats.level} ({stats.xp}/{nextXp} XP)
                </div>
                <div className="w-full h-1.5 bg-slate-900 rounded-full overflow-hidden mt-2">
                  <div className="h-full bg-amber-400" style={{ width: `${Math.min(100, (stats.xp / nextXp) * 100)}%` }} />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 text-xs pt-3 border-t border-slate-800/80">
                <div>
                  <div className="text-slate-500">Barriers</div>
                  <div className="text-sm font-mono text-cyan-300 tabular-nums">{gameState.barriers}%</div>
                </div>
                <div>
                  <div className="text-slate-500">Health</div>
                  <div className="text-sm font-mono text-rose-300 tabular-nums">{gameState.health}%</div>
                </div>
                <div>
                  <div className="text-slate-500">Credits</div>
                  <div className="text-sm font-mono text-amber-300 tabular-nums">₵{gameState.credits}</div>
                </div>
                <div>
                  <div className="text-slate-500">Paragon</div>
                  <div className="text-sm font-mono text-cyan-200 tabular-nums">{paragon}</div>
                </div>
                <div>
                  <div className="text-slate-500">Renegade</div>
                  <div className="text-sm font-mono text-rose-200 tabular-nums">{renegade}</div>
                </div>
                <div>
                  <div className="text-slate-500">Heat</div>
                  <div className="text-sm font-mono text-amber-200 tabular-nums">{gameState.sidearmHeat}%</div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 pt-3 border-t border-slate-800/80 text-xs">
                <div className="space-y-1.5">
                  <div className="font-mono text-amber-400/90 uppercase text-[11px]">Attributes</div>
                  {Object.entries(stats.attributes).map(([k, v]) => (
                    <div key={k} className="flex justify-between">
                      <span className="text-slate-300 capitalize">{k}</span>
                      <span className="font-mono text-slate-100 tabular-nums">{v}</span>
                    </div>
                  ))}
                </div>
                <div className="space-y-1.5">
                  <div className="font-mono text-cyan-400/90 uppercase text-[11px]">Skills</div>
                  {Object.entries(stats.skills).map(([k, v]) => (
                    <div key={k} className="flex justify-between">
                      <span className="text-slate-300 capitalize">{k}</span>
                      <span className="font-mono text-cyan-300 tabular-nums">{v}</span>
                    </div>
                  ))}
                </div>
              </div>

              {Object.keys(campaign.factions || {}).length > 0 && (
                <div className="space-y-2 pt-3 border-t border-slate-800/80">
                  <div className="font-mono text-amber-400/90 uppercase text-[11px]">Faction Standing</div>
                  {Object.entries(campaign.factions).map(([fId, fDef]) => {
                    const rep = gameState.worldState?.factionReputation?.[fId] ?? fDef.baseReputation;
                    return (
                      <div key={fId} className="flex justify-between text-xs">
                        <span className="text-slate-300">{fDef.name}</span>
                        <span className={`font-mono tabular-nums ${rep >= 0 ? 'text-cyan-300' : 'text-rose-400'}`}>
                          {rep > 0 ? `+${rep}` : rep}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}

              {Object.keys(campaign.characters || {}).length > 0 && (
                <div className="space-y-2.5 pt-3 border-t border-slate-800/80">
                  <div className="font-mono text-cyan-400/90 uppercase text-[11px]">Contacts</div>
                  {Object.values(campaign.characters).map(npc => {
                    const mem = gameState.npcMemories?.[npc.id];
                    const rel = mem?.relationship ?? gameState.npcRelationships?.[npc.id] ?? npc.baseDisposition;
                    return (
                      <div key={npc.id} className="space-y-0.5 pb-2 border-b border-slate-800/50 last:border-b-0">
                        <div className="flex justify-between text-xs">
                          <span className="text-slate-100 font-medium">{npc.name}</span>
                          <span className={`font-mono tabular-nums ${rel >= 0 ? 'text-emerald-300' : 'text-rose-400'}`}>
                            {rel > 0 ? `+${rel}` : rel}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-400">{npc.species} · {npc.faction}</div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="space-y-2 pt-3 border-t border-slate-800/80">
                <div className="font-mono text-amber-400/90 uppercase text-[11px]">
                  Logged Clues ({gameState.clues.length})
                </div>
                {gameState.clues.length === 0 ? (
                  <p className="text-xs text-slate-500">No clues logged yet.</p>
                ) : (
                  <ul className="space-y-1.5 text-xs text-slate-300">
                    {gameState.clues.map((c, idx) => (
                      <li key={idx} className="pb-1.5 border-b border-slate-800/50 last:border-b-0 leading-relaxed">
                        {c}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}

          {/* INVENTORY */}
          {view === 'inventory' && (
            <div className="space-y-3">
              <div className="text-xs text-slate-400 flex justify-between">
                <span>Carried gear</span>
                <span className="font-mono tabular-nums">{inventory.length} / {capacity}</span>
              </div>

              {inventory.length === 0 ? (
                <p className="text-sm text-slate-500 py-6 text-center">Inventory empty.</p>
              ) : (
                <div className="divide-y divide-slate-800/70">
                  {inventory.map(item => (
                    <div key={item.id} className="py-3 space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-sm font-medium text-slate-100">
                            {item.name}
                            {item.quantity > 1 && <span className="text-xs text-amber-300 ml-1.5">×{item.quantity}</span>}
                          </div>
                          <div className="text-xs text-slate-400">
                            {item.category}
                            {item.equipped ? ' · Equipped' : ''}
                            {item.value !== undefined ? ` · ₵${item.value}` : ''}
                          </div>
                        </div>
                      </div>
                      {item.description && <p className="text-xs text-slate-400 leading-relaxed">{item.description}</p>}
                      <div className="flex gap-2 pt-1">
                        {item.category === 'consumable' && (
                          <button
                            type="button"
                            onClick={() => {
                              sound.playChoiceSelect();
                              onUseConsumable(item.id);
                              showToast(`Used ${item.name}`);
                            }}
                            className="min-h-[40px] px-3.5 bg-slate-800 hover:bg-emerald-600 text-slate-100 rounded-md text-xs font-medium cursor-pointer"
                          >
                            Use
                          </button>
                        )}
                        {(item.category === 'weapon' || item.category === 'armor' || item.category === 'equipment') && !item.equipped && (
                          <button
                            type="button"
                            onClick={() => {
                              sound.playChoiceSelect();
                              onEquipItem(item.id);
                              showToast(`Equipped ${item.name}`);
                            }}
                            className="min-h-[40px] px-3.5 bg-slate-800 hover:bg-amber-500 hover:text-slate-950 text-slate-100 rounded-md text-xs font-medium cursor-pointer"
                          >
                            Equip
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* MISSIONS */}
          {view === 'missions' && (
            <div className="space-y-4">
              {(campaign.missions || []).length === 0 ? (
                <p className="text-sm text-slate-500 py-6 text-center">No structured missions in this campaign.</p>
              ) : (
                campaign.missions.map(mission => {
                  const prog = gameState.missionStates?.[mission.id];
                  const status = prog?.status || 'available';
                  return (
                    <div key={mission.id} className="pb-4 border-b border-slate-800/80 last:border-b-0 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-semibold text-slate-100">{mission.title}</h3>
                        <span className="text-xs font-mono capitalize text-amber-300 shrink-0">{status}</span>
                      </div>
                      <p className="text-xs text-slate-400 leading-relaxed">{mission.description}</p>
                      <div className="space-y-1.5 pt-1">
                        {mission.objectives.map(obj => {
                          const objStatus = prog?.objectives?.[obj.id] || 'pending';
                          return (
                            <div key={obj.id} className="flex items-start gap-2 text-xs">
                              {objStatus === 'completed' ? (
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                              ) : objStatus === 'failed' ? (
                                <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
                              ) : (
                                <Circle className="w-3.5 h-3.5 text-slate-500 shrink-0 mt-0.5" />
                              )}
                              <span className={objStatus === 'completed' ? 'text-slate-500 line-through' : 'text-slate-200'}>
                                {obj.text}
                                {obj.optional ? ' (Optional)' : ''}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* SAVES */}
          {view === 'saves' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400">Local saves</span>
                <button
                  type="button"
                  onClick={() => setFilterByCampaign(prev => !prev)}
                  className="text-xs text-cyan-300 hover:text-cyan-200 cursor-pointer"
                >
                  {filterByCampaign ? 'Showing current campaign' : 'Showing all campaigns'}
                </button>
              </div>

              <div className="divide-y divide-slate-800/70">
                {(['slot_1', 'slot_2', 'slot_3', 'autosave'] as const).map(slotId => {
                  const slot = slots.find(s => s.slotId === slotId);
                  return (
                    <div key={slotId} className="py-3 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-slate-100">
                            {slotId === 'autosave' ? 'Autosave' : `Slot ${slotId.replace('slot_', '')}`}
                          </div>
                          {slot ? (
                            <>
                              <div className="text-xs text-slate-300 truncate">{slot.campaignTitle}</div>
                              <div className="text-[11px] text-slate-400 truncate">
                                {slot.locationName} · ₵{slot.credits} · HP {slot.health}%
                              </div>
                            </>
                          ) : (
                            <div className="text-xs text-slate-500">Empty</div>
                          )}
                        </div>
                        {slot && slotId !== 'autosave' && (
                          <button
                            type="button"
                            onClick={() => handleDeleteSlot(slotId)}
                            aria-label={`Delete ${slotId}`}
                            className="min-w-[38px] min-h-[38px] flex items-center justify-center text-slate-500 hover:text-rose-400 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>

                      <div className="flex gap-2">
                        {slotId !== 'autosave' && (
                          <button
                            type="button"
                            onClick={() => handleSaveSlot(slotId)}
                            className="flex-1 min-h-[40px] bg-slate-800 hover:bg-slate-700 text-amber-300 text-xs font-medium rounded-md cursor-pointer"
                          >
                            Save
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={!slot}
                          onClick={() => handleLoadSlot(slotId)}
                          className="flex-1 min-h-[40px] bg-slate-900 hover:bg-slate-800 disabled:opacity-35 border border-slate-700 text-slate-100 text-xs font-medium rounded-md flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          Load
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => {
                  onRestartMission();
                  onClose();
                }}
                className="w-full min-h-[44px] mt-2 border border-rose-500/30 text-rose-300 hover:bg-rose-950/30 text-xs font-medium rounded-md cursor-pointer"
              >
                Restart Active Campaign
              </button>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
};

const MenuRow: React.FC<{
  icon: React.ReactNode;
  label: string;
  detail: string;
  onClick: () => void;
}> = ({ icon, label, detail, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="w-full min-h-[54px] px-1 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-slate-900/50 transition-colors cursor-pointer"
  >
    <div className="flex items-center gap-3 min-w-0">
      <span className="shrink-0">{icon}</span>
      <div className="min-w-0">
        <div className="text-sm font-medium text-slate-100">{label}</div>
        <div className="text-xs text-slate-400 truncate">{detail}</div>
      </div>
    </div>
    <span className="text-slate-500 text-sm shrink-0">›</span>
  </button>
);

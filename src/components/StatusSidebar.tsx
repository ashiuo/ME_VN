import React, { useState, useEffect } from 'react';
import { GameState } from '../types/game';
import { CampaignPackage, SaveSlot } from '../types/campaign';
import { sound } from '../utils/audio';
import {
  Shield,
  Heart,
  Zap,
  Coins,
  FileText,
  Save,
  RotateCcw,
  Volume2,
  VolumeX,
  Radio,
  Award,
  X,
  Package,
  Users,
  ScrollText,
  Trash2,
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
  onSaveGame: (slotId: string) => void;
  onLoadGame: (slotId: string) => void;
  onRestartMission: () => void;
  onUseConsumable: (itemIdOrName: string) => void;
  onEquipItem: (itemIdOrName: string) => void;
  hasSavedGame: boolean;
}

type DrawerTab = 'dossier' | 'gear' | 'missions' | 'contacts' | 'saves';

export const StatusSidebar: React.FC<Props> = ({
  isOpen,
  onClose,
  gameState,
  campaign,
  onSaveGame,
  onLoadGame,
  onRestartMission,
  onUseConsumable,
  onEquipItem,
}) => {
  const [activeTab, setActiveTab] = useState<DrawerTab>('dossier');
  const [isMuted, setIsMuted] = useState<boolean>(sound.getMuted());
  const [isAmbientOn, setIsAmbientOn] = useState<boolean>(sound.isAmbientOn());
  const [toast, setToast] = useState<string | null>(null);
  const [slots, setSlots] = useState<SaveSlot[]>([]);
  const [filterByCampaign, setFilterByCampaign] = useState<boolean>(false);

  useEffect(() => {
    if (isOpen) {
      setSlots(getSlotList(filterByCampaign ? gameState.campaignId : undefined));
    }
  }, [isOpen, gameState, filterByCampaign, toast]);

  if (!isOpen) return null;

  const stats = ensureCharacterStats(gameState.player);
  const nextXp = xpForNextLevel(stats.level);
  const paragon = gameState.reputation?.paragon ?? 0;
  const renegade = gameState.reputation?.renegade ?? 0;
  const inventory = gameState.structuredInventory || [];
  const capacity = gameState.inventoryCapacity ?? 30;

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2200);
  };

  const handleSaveSlot = (slotId: string) => {
    sound.playChoiceSelect();
    onSaveGame(slotId);
    showToast(`Saved to ${slotId.toUpperCase()}`);
    setSlots(getSlotList(filterByCampaign ? gameState.campaignId : undefined));
  };

  const handleLoadSlot = (slotId: string) => {
    sound.playChoiceSelect();
    onLoadGame(slotId);
    showToast(`Loaded ${slotId.toUpperCase()}`);
  };

  const handleDeleteSlot = (slotId: string) => {
    deleteSlot(slotId);
    setSlots(getSlotList(filterByCampaign ? gameState.campaignId : undefined));
    showToast(`Deleted ${slotId.toUpperCase()}`);
  };

  const tabs: Array<{ id: DrawerTab; label: string; icon: React.ReactNode }> = [
    { id: 'dossier', label: 'Dossier', icon: <Shield className="w-3.5 h-3.5" /> },
    { id: 'gear', label: 'Gear', icon: <Package className="w-3.5 h-3.5" /> },
    { id: 'missions', label: 'Missions', icon: <ScrollText className="w-3.5 h-3.5" /> },
    { id: 'contacts', label: 'Contacts', icon: <Users className="w-3.5 h-3.5" /> },
    { id: 'saves', label: 'Saves', icon: <Save className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm">
      {/* Tap outside to dismiss */}
      <button
        type="button"
        aria-label="Dismiss menu backdrop"
        className="flex-1 h-full cursor-default"
        onClick={onClose}
      />

      <aside className="w-full max-w-md h-full bg-slate-950/98 border-l-2 border-amber-500/70 shadow-2xl flex flex-col overflow-hidden text-slate-200">
        {/* Header */}
        <div className="px-4 py-3 border-b border-slate-800 bg-slate-900/90 flex items-center justify-between shrink-0">
          <div className="min-w-0">
            <h2 className="font-display font-bold tracking-widest text-base text-amber-400 uppercase truncate">
              Field Terminal
            </h2>
            <div className="text-[11px] font-mono text-slate-400 truncate">
              {gameState.missionTitle} · {gameState.missionEra}
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => {
                sound.toggleAmbientDrone();
                setIsAmbientOn(sound.isAmbientOn());
              }}
              className={`min-w-[36px] min-h-[36px] flex items-center justify-center rounded ${
                isAmbientOn ? 'bg-cyan-500/20 text-cyan-300' : 'text-slate-500 hover:text-slate-300'
              }`}
              title="Toggle ambient audio"
            >
              <Radio className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                const next = !isMuted;
                setIsMuted(next);
                sound.setMuted(next);
              }}
              className={`min-w-[36px] min-h-[36px] flex items-center justify-center rounded ${
                isMuted ? 'text-rose-400' : 'text-slate-400 hover:text-slate-200'
              }`}
              title={isMuted ? 'Unmute' : 'Mute'}
            >
              {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close field terminal"
              className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded text-slate-400 hover:text-white hover:bg-slate-800"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tab Bar */}
        <div className="grid grid-cols-5 border-b border-slate-800 bg-slate-950 shrink-0">
          {tabs.map(t => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`min-h-[46px] flex flex-col items-center justify-center gap-0.5 text-[10px] font-display uppercase tracking-wider border-b-2 transition-colors ${
                activeTab === t.id
                  ? 'border-amber-400 text-amber-300 bg-amber-500/10 font-bold'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          ))}
        </div>

        {/* Toast */}
        {toast && (
          <div className="mx-4 mt-3 py-1.5 px-3 bg-emerald-950/90 border border-emerald-500/70 text-emerald-300 font-mono text-xs text-center rounded">
            {toast}
          </div>
        )}

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* TAB 1: DOSSIER */}
          {activeTab === 'dossier' && (
            <>
              <div className="p-3 bg-slate-900/70 border border-slate-800 rounded space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-display font-bold text-base text-slate-100">{stats.name}</div>
                    <div className="text-xs text-cyan-300 font-mono">{stats.species} · {stats.playerClass}</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">{stats.role}</div>
                  </div>
                  <div className="text-right font-mono">
                    <div className="text-xs text-amber-300 font-bold">LVL {stats.level}</div>
                    <div className="text-[10px] text-slate-400 tabular-nums">{stats.xp}/{nextXp} XP</div>
                  </div>
                </div>
                <div className="w-full h-1.5 bg-slate-950 rounded overflow-hidden">
                  <div className="h-full bg-amber-400" style={{ width: `${Math.min(100, (stats.xp / nextXp) * 100)}%` }} />
                </div>
              </div>

              {/* Vitals */}
              <div className="space-y-2.5 p-3 bg-slate-900/70 border border-slate-800 rounded">
                <div>
                  <div className="flex justify-between text-xs text-cyan-300 mb-1">
                    <span className="flex items-center gap-1 font-display uppercase"><Shield className="w-3.5 h-3.5" /> Barriers</span>
                    <span className="font-mono tabular-nums">{gameState.barriers}%</span>
                  </div>
                  <div className="w-full h-2 bg-slate-950 rounded-full overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-blue-600 to-cyan-400 transition-all" style={{ width: `${gameState.barriers}%` }} />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-xs text-rose-300 mb-1">
                    <span className="flex items-center gap-1 font-display uppercase"><Heart className="w-3.5 h-3.5" /> Health</span>
                    <span className="font-mono tabular-nums">{gameState.health}%</span>
                  </div>
                  <div className="w-full h-2 bg-slate-950 rounded-full overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-red-700 to-rose-400 transition-all" style={{ width: `${gameState.health}%` }} />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-xs text-amber-300 mb-1">
                    <span className="flex items-center gap-1 font-display uppercase truncate pr-2"><Zap className="w-3.5 h-3.5 shrink-0" /> {stats.sidearmName}</span>
                    <span className="font-mono tabular-nums shrink-0">{gameState.sidearmHeat}% Heat</span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-950 rounded-full overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-amber-600 to-orange-400 transition-all" style={{ width: `${gameState.sidearmHeat}%` }} />
                  </div>
                </div>
              </div>

              {/* Credits & Morality */}
              <div className="grid grid-cols-3 gap-2">
                <div className="p-2.5 bg-slate-900/70 border border-slate-800 rounded">
                  <div className="text-[10px] font-mono text-slate-400 flex items-center gap-1"><Coins className="w-3 h-3 text-amber-400" /> Credits</div>
                  <div className="font-display font-bold text-sm text-amber-300 tabular-nums mt-0.5">₵ {gameState.credits.toLocaleString()}</div>
                </div>
                <div className="p-2.5 bg-slate-900/70 border border-slate-800 rounded">
                  <div className="text-[10px] font-mono text-cyan-400 flex items-center gap-1"><Award className="w-3 h-3" /> Paragon</div>
                  <div className="font-display font-bold text-sm text-cyan-200 tabular-nums mt-0.5">{paragon}</div>
                </div>
                <div className="p-2.5 bg-slate-900/70 border border-slate-800 rounded">
                  <div className="text-[10px] font-mono text-rose-400 flex items-center gap-1"><Award className="w-3 h-3" /> Renegade</div>
                  <div className="font-display font-bold text-sm text-rose-200 tabular-nums mt-0.5">{renegade}</div>
                </div>
              </div>

              {/* Attributes & Skills */}
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 bg-slate-900/60 border border-slate-800 rounded space-y-1.5">
                  <div className="text-[10px] font-mono text-amber-400 uppercase mb-1">Attributes</div>
                  {Object.entries(stats.attributes).map(([k, v]) => (
                    <div key={k} className="flex justify-between text-xs">
                      <span className="text-slate-300 capitalize">{k}</span>
                      <span className="font-mono font-bold text-slate-100 tabular-nums">{v}</span>
                    </div>
                  ))}
                </div>
                <div className="p-3 bg-slate-900/60 border border-slate-800 rounded space-y-1.5">
                  <div className="text-[10px] font-mono text-cyan-400 uppercase mb-1">Skills</div>
                  {Object.entries(stats.skills).map(([k, v]) => (
                    <div key={k} className="flex justify-between text-xs">
                      <span className="text-slate-300 capitalize">{k}</span>
                      <span className="font-mono font-bold text-cyan-300 tabular-nums">{v}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Clues */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-display uppercase tracking-wider text-amber-400">
                  <span className="flex items-center gap-1.5"><FileText className="w-3.5 h-3.5" /> Logged Clues</span>
                  <span className="font-mono text-[10px] text-slate-400">{gameState.clues.length}</span>
                </div>
                {gameState.clues.length === 0 ? (
                  <p className="text-xs text-slate-500 italic p-3 bg-slate-900/40 rounded border border-dashed border-slate-800">
                    No clues logged yet.
                  </p>
                ) : (
                  gameState.clues.map((c, idx) => (
                    <div key={idx} className="p-2.5 bg-slate-900/80 border-l-2 border-amber-500 rounded text-xs text-slate-300 leading-snug">
                      {c}
                    </div>
                  ))
                )}
              </div>
            </>
          )}

          {/* TAB 2: GEAR / INVENTORY */}
          {activeTab === 'gear' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs font-mono text-slate-400">
                <span>INVENTORY CAPACITY</span>
                <span className="text-cyan-300 font-bold tabular-nums">{inventory.length} / {capacity}</span>
              </div>
              {inventory.length === 0 ? (
                <p className="text-xs text-slate-500 italic p-4 bg-slate-900/50 border border-dashed border-slate-800 rounded text-center">
                  Equipment locker empty.
                </p>
              ) : (
                inventory.map(item => (
                  <div key={item.id} className="p-3 bg-slate-900/75 border border-slate-800 rounded space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-display font-bold text-sm text-slate-100 flex items-center gap-2">
                          <span>{item.name}</span>
                          {item.quantity > 1 && (
                            <span className="text-[10px] font-mono text-amber-300">x{item.quantity}</span>
                          )}
                          {item.equipped && (
                            <span className="text-[10px] font-mono text-cyan-300 border border-cyan-500/50 px-1.5 py-0.2 rounded">EQUIPPED</span>
                          )}
                        </div>
                        <div className="text-[10px] font-mono text-slate-400 uppercase mt-0.5">{item.category}</div>
                      </div>
                      {item.value !== undefined && (
                        <span className="text-xs font-mono text-amber-400 shrink-0">₵{item.value}</span>
                      )}
                    </div>
                    {item.description && <p className="text-xs text-slate-400">{item.description}</p>}
                    <div className="flex gap-2">
                      {item.category === 'consumable' && (
                        <button
                          type="button"
                          onClick={() => {
                            sound.playChoiceSelect();
                            onUseConsumable(item.id);
                            showToast(`Used ${item.name}`);
                          }}
                          className="min-h-[36px] px-3 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-xs font-display uppercase tracking-wider font-bold"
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
                          className="min-h-[36px] px-3 py-1 bg-cyan-600 hover:bg-cyan-500 text-white rounded text-xs font-display uppercase tracking-wider font-bold"
                        >
                          Equip
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* TAB 3: MISSIONS */}
          {activeTab === 'missions' && (
            <div className="space-y-3">
              {(campaign.missions || []).length === 0 ? (
                <p className="text-xs text-slate-500 italic p-4 bg-slate-900/50 border border-dashed border-slate-800 rounded">
                  No structured missions in this campaign.
                </p>
              ) : (
                campaign.missions.map(mission => {
                  const prog = gameState.missionStates?.[mission.id];
                  const status = prog?.status || 'available';
                  return (
                    <div key={mission.id} className="p-3 bg-slate-900/75 border border-slate-800 rounded space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-display font-bold text-sm text-slate-100">{mission.title}</h3>
                        <span
                          className={`text-[10px] font-mono uppercase px-1.5 py-0.5 rounded shrink-0 ${
                            status === 'completed'
                              ? 'bg-emerald-950 text-emerald-300 border border-emerald-500/40'
                              : status === 'failed'
                              ? 'bg-rose-950 text-rose-300 border border-rose-500/40'
                              : status === 'active'
                              ? 'bg-amber-950 text-amber-300 border border-amber-500/40'
                              : 'bg-slate-800 text-slate-400'
                          }`}
                        >
                          {status}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400">{mission.description}</p>
                      <div className="space-y-1.5 pt-1 border-t border-slate-800/80">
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
                              <span className={objStatus === 'completed' ? 'text-slate-400 line-through' : 'text-slate-200'}>
                                {obj.text} {obj.optional && <span className="text-[10px] font-mono text-slate-500">(Optional)</span>}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })
              )}

              {/* World Events */}
              {(gameState.worldState?.worldEvents?.length ?? 0) > 0 && (
                <div className="space-y-1.5 pt-2">
                  <div className="text-[10px] font-mono text-cyan-400 uppercase">World Consequences</div>
                  {gameState.worldState!.worldEvents.map(evt => (
                    <div key={evt.id} className="p-2 bg-slate-900/60 border-l-2 border-cyan-500 text-xs text-slate-300 rounded">
                      {evt.summary}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: CONTACTS & FACTIONS */}
          {activeTab === 'contacts' && (
            <div className="space-y-4">
              {/* Factions */}
              {Object.keys(campaign.factions || {}).length > 0 && (
                <div className="space-y-2">
                  <div className="text-[10px] font-mono text-amber-400 uppercase">Faction Standing</div>
                  {Object.entries(campaign.factions).map(([fId, fDef]) => {
                    const rep = gameState.worldState?.factionReputation?.[fId] ?? fDef.baseReputation;
                    return (
                      <div key={fId} className="p-2.5 bg-slate-900/70 border border-slate-800 rounded space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="text-slate-200 font-semibold">{fDef.name}</span>
                          <span className={`font-mono font-bold tabular-nums ${rep >= 0 ? 'text-cyan-300' : 'text-rose-400'}`}>
                            {rep > 0 ? `+${rep}` : rep}
                          </span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-950 rounded overflow-hidden">
                          <div
                            className={`h-full ${rep >= 0 ? 'bg-cyan-400' : 'bg-rose-500'}`}
                            style={{ width: `${Math.min(100, Math.abs(rep))}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* NPCs & Memory */}
              <div className="space-y-2">
                <div className="text-[10px] font-mono text-cyan-400 uppercase">Contacts &amp; Memory</div>
                {Object.entries(campaign.characters || {}).length === 0 ? (
                  <p className="text-xs text-slate-500 italic">No contacts recorded.</p>
                ) : (
                  Object.values(campaign.characters).map(npc => {
                    const mem = gameState.npcMemories?.[npc.id];
                    const rel = mem?.relationship ?? gameState.npcRelationships?.[npc.id] ?? npc.baseDisposition;
                    const trust = mem?.trust ?? npc.baseTrust ?? 0;
                    const hostility = mem?.hostility ?? npc.baseHostility ?? 0;
                    return (
                      <div key={npc.id} className="p-3 bg-slate-900/75 border border-slate-800 rounded space-y-1.5">
                        <div className="flex justify-between items-start gap-2">
                          <div>
                            <div className="font-display font-bold text-sm text-slate-100">{npc.name}</div>
                            <div className="text-[10px] font-mono text-slate-400">{npc.species} · {npc.faction}</div>
                          </div>
                          <span className={`text-xs font-mono font-bold ${rel >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                            {rel > 0 ? `+${rel}` : rel}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 italic">{npc.personality}</p>
                        <div className="flex gap-3 text-[10px] font-mono text-slate-300 pt-1">
                          <span>Trust: <strong className="text-cyan-300">{trust}</strong></span>
                          <span>Hostility: <strong className="text-rose-300">{hostility}</strong></span>
                        </div>
                        {mem && mem.history.length > 0 && (
                          <div className="pt-1.5 border-t border-slate-800/80 space-y-1">
                            {mem.history.slice(-3).map((h, i) => (
                              <div key={i} className="text-[11px] text-slate-300">• {h.summary}</div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* TAB 5: SAVES */}
          {activeTab === 'saves' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono text-slate-400 uppercase text-[10px]">Local Offline Saves (v3)</span>
                <button
                  type="button"
                  onClick={() => setFilterByCampaign(prev => !prev)}
                  className={`text-[10px] font-mono px-2 py-1 rounded border ${
                    filterByCampaign ? 'border-cyan-500 text-cyan-300 bg-cyan-950/40' : 'border-slate-700 text-slate-400'
                  }`}
                >
                  {filterByCampaign ? 'This Campaign Only' : 'All Campaigns'}
                </button>
              </div>

              {(['slot_1', 'slot_2', 'slot_3', 'autosave'] as const).map(slotId => {
                const slot = slots.find(s => s.slotId === slotId);
                return (
                  <div key={slotId} className="p-3 bg-slate-900/75 border border-slate-800 rounded space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-display font-bold text-xs text-amber-300 uppercase">
                          {slotId === 'autosave' ? 'Autosave' : `Slot ${slotId.replace('slot_', '')}`}
                        </div>
                        {slot ? (
                          <>
                            <div className="text-xs text-slate-200 truncate">{slot.campaignTitle}</div>
                            <div className="text-[10px] font-mono text-slate-400 truncate">
                              {slot.locationName} · ₵{slot.credits} · HP {slot.health}%
                            </div>
                            <div className="text-[10px] font-mono text-slate-500">
                              {new Date(slot.timestamp).toLocaleString()}
                            </div>
                          </>
                        ) : (
                          <div className="text-xs text-slate-500 italic">Empty</div>
                        )}
                      </div>
                      {slot && slotId !== 'autosave' && (
                        <button
                          type="button"
                          onClick={() => handleDeleteSlot(slotId)}
                          aria-label={`Delete ${slotId}`}
                          className="p-1.5 text-slate-500 hover:text-rose-400"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {slotId !== 'autosave' && (
                        <button
                          type="button"
                          onClick={() => handleSaveSlot(slotId)}
                          className="min-h-[38px] bg-slate-800 hover:bg-slate-700 border border-slate-600 text-amber-300 text-xs font-display uppercase tracking-wider font-bold rounded flex items-center justify-center gap-1"
                        >
                          <Save className="w-3.5 h-3.5" /> Save
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={!slot}
                        onClick={() => handleLoadSlot(slotId)}
                        className={`min-h-[38px] bg-cyan-950/60 hover:bg-cyan-900/70 disabled:opacity-35 border border-cyan-500/50 text-cyan-200 text-xs font-display uppercase tracking-wider font-bold rounded flex items-center justify-center gap-1 ${
                          slotId === 'autosave' ? 'col-span-2' : ''
                        }`}
                      >
                        <RotateCcw className="w-3.5 h-3.5" /> Load
                      </button>
                    </div>
                  </div>
                );
              })}

              <button
                type="button"
                onClick={() => {
                  onRestartMission();
                  onClose();
                }}
                className="w-full min-h-[42px] mt-2 border border-rose-500/40 bg-rose-950/20 hover:bg-rose-950/40 text-rose-300 font-display uppercase tracking-wider text-xs font-bold rounded"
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

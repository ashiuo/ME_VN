import { useState, useEffect, useCallback, lazy, Suspense } from 'react';
import { GameState, PlayerCharacter, PlayerChoice } from './types/game';
import { CampaignPackage, CampaignEnding, CampaignLocation, SaveSlot } from './types/campaign';
import { LoreEntry, loadLorebook, buildDynamicLoreContext } from './lorebook/loreEngine';
import { MainMenu } from './components/MainMenu';
import { ModuleManager } from './components/ModuleManager';
import { TopBar } from './components/TopBar';
import { StageBackground } from './components/StageBackground';
import { CharacterSpriteRenderer } from './components/CharacterSpriteRenderer';
import { DialogueBox } from './components/DialogueBox';
import { StatusSidebar } from './components/StatusSidebar';
import { MapDrawer } from './components/MapDrawer';
import { CodexDrawer } from './components/CodexDrawer';
import { CharacterCreatorModal } from './components/CharacterCreatorModal';
import { SettingsModal } from './components/SettingsModal';
import { LoadGameModal } from './components/LoadGameModal';
import { sound } from './utils/audio';
import {
  AppSettings,
  canAttemptServerAi,
  isStandaloneOfflineRuntime,
  loadSettings,
  saveSettings,
} from './utils/settings';

import { OMEGA_CAMPAIGN } from './engine/defaultCampaigns';
import {
  getAllInstalledCampaigns,
  installCampaignPackage,
  removeCustomCampaign,
} from './engine/campaignStore';
import {
  createInitialCampaignState,
  equipInventoryItem,
  executeSceneTransition,
  findSceneForLocation,
  useInventoryConsumable,
} from './engine/storyGraph';
import { parsePlayerAction } from './engine/actionParser';
import {
  saveToSlot,
  saveAutosave,
  loadFromSlotDetailed,
  getSlotList,
} from './engine/saveManager';
import { Award, RotateCcw } from 'lucide-react';

// Lazy-load Campaign Studio so ordinary gameplay remains lightweight on mobile
const CampaignStudio = lazy(() =>
  import('./components/CampaignStudio').then(m => ({ default: m.CampaignStudio }))
);

function findLatestValidSave(): SaveSlot | null {
  try {
    return getSlotList().find(slot => Boolean(slot && slot.state)) ?? null;
  } catch {
    return null;
  }
}

export default function App() {
  const [loreEntries, setLoreEntries] = useState<LoreEntry[]>([]);
  const [loreLoaded, setLoreLoaded] = useState<boolean>(false);

  // Installed Campaigns (built-in + validated local DLC packages)
  const [campaigns, setCampaigns] = useState<CampaignPackage[]>(() => getAllInstalledCampaigns());
  const [activeCampaign, setActiveCampaign] = useState<CampaignPackage>(() => getAllInstalledCampaigns()[0] || OMEGA_CAMPAIGN);
  const [currentEnding, setCurrentEnding] = useState<CampaignEnding | null>(null);

  // Authoritative GameState initialized cleanly via the engine
  const [gameState, setGameState] = useState<GameState>(() =>
    createInitialCampaignState(getAllInstalledCampaigns()[0] || OMEGA_CAMPAIGN)
  );

  const [screen, setScreen] = useState<'menu' | 'play'>('menu');
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [isThinking, setIsThinking] = useState<boolean>(false);
  const [latestSave, setLatestSave] = useState<SaveSlot | null>(() => findLatestValidSave());
  const [systemNotice, setSystemNotice] = useState<string | null>(null);

  // Hideable Panels & Drawers (all start closed so the scene owns the viewport)
  const [isHudOpen, setIsHudOpen] = useState<boolean>(false);
  const [isMapOpen, setIsMapOpen] = useState<boolean>(false);
  const [isCodexOpen, setIsCodexOpen] = useState<boolean>(false);
  const [isModulesOpen, setIsModulesOpen] = useState<boolean>(false);
  const [isStudioOpen, setIsStudioOpen] = useState<boolean>(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [isLoadOpen, setIsLoadOpen] = useState<boolean>(false);
  const [creatorCampaign, setCreatorCampaign] = useState<CampaignPackage | null>(null);

  const [customBackgrounds, setCustomBackgrounds] = useState<Record<string, string>>({});

  const refreshLatestSave = useCallback(() => {
    setLatestSave(findLatestValidSave());
  }, []);

  const flashNotice = useCallback((msg: string) => {
    setSystemNotice(msg);
    setTimeout(() => setSystemNotice(prev => (prev === msg ? null : prev)), 3200);
  }, []);

  const handleUpdateSettings = useCallback((next: AppSettings) => {
    setSettings(prev => {
      if (prev.ambientOn !== next.ambientOn) {
        sound.toggleAmbientDrone(next.ambientOn);
      }
      sound.setMuted(next.soundMuted);
      saveSettings(next);
      return next;
    });
  }, []);

  // Sync mute state on initial load (avoid starting AudioContext automatically)
  useEffect(() => {
    sound.setMuted(settings.soundMuted);
  }, [settings.soundMuted]);

  // 1. Load offline lorebook & detect valid existing saves
  useEffect(() => {
    let cancelled = false;
    loadLorebook().then(entries => {
      if (!cancelled) {
        setLoreEntries(entries);
        setLoreLoaded(true);
      }
    });
    refreshLatestSave();
    return () => {
      cancelled = true;
    };
  }, [refreshLatestSave]);

  // 2. Dynamic Codex context sync
  useEffect(() => {
    if (!loreLoaded || loreEntries.length === 0) return;
    const activeChars = (gameState.currentTurn.sprites || []).map(s => s.name);
    const recent = gameState.turnHistory.slice(-3).map(t => t.text);
    const { activeEntries } = buildDynamicLoreContext(loreEntries, {
      location: gameState.currentLocation,
      activeCharacters: activeChars,
      recentTurns: recent,
      playerInput: gameState.turnHistory[gameState.turnHistory.length - 1]?.action || '',
    });

    const nextIds = activeEntries.map(e => e.id);
    setGameState(prev => {
      const same =
        prev.activeLoreIds.length === nextIds.length &&
        prev.activeLoreIds.every((id, idx) => id === nextIds[idx]);
      return same ? prev : { ...prev, activeLoreIds: nextIds };
    });
  }, [gameState.activeSceneId, gameState.currentLocation, loreLoaded, loreEntries]);

  // 3. Safe background/suspend autosave (only while actively playing)
  useEffect(() => {
    const persistNow = () => {
      if (screen !== 'play') return;
      try {
        saveAutosave(gameState);
        refreshLatestSave();
      } catch {
        // Ignore quota errors
      }
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') persistNow();
    };
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pagehide', persistNow);
    window.addEventListener('app-background', persistNow);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pagehide', persistNow);
      window.removeEventListener('app-background', persistNow);
    };
  }, [gameState, screen, refreshLatestSave]);

  const handleReturnToMainMenu = useCallback(() => {
    if (screen === 'play') {
      try {
        saveAutosave(gameState);
      } catch {
        // Ignore quota errors
      }
    }
    setIsHudOpen(false);
    setIsMapOpen(false);
    setIsCodexOpen(false);
    setIsModulesOpen(false);
    setCurrentEnding(null);
    refreshLatestSave();
    setScreen('menu');
  }, [screen, gameState, refreshLatestSave]);

  // 4. Android back button & Escape dismissal hierarchy
  const closeTopOverlay = useCallback((): boolean => {
    if (creatorCampaign) { setCreatorCampaign(null); return true; }
    if (isStudioOpen) { setIsStudioOpen(false); return true; }
    if (isSettingsOpen) { setIsSettingsOpen(false); return true; }
    if (isLoadOpen) { setIsLoadOpen(false); refreshLatestSave(); return true; }
    if (isCodexOpen) { setIsCodexOpen(false); return true; }
    if (isMapOpen) { setIsMapOpen(false); return true; }
    if (isModulesOpen) { setIsModulesOpen(false); return true; }
    if (isHudOpen) { setIsHudOpen(false); refreshLatestSave(); return true; }
    if (currentEnding) { setCurrentEnding(null); return true; }
    if (screen === 'play') { handleReturnToMainMenu(); return true; }
    return false;
  }, [
    creatorCampaign,
    isStudioOpen,
    isSettingsOpen,
    isLoadOpen,
    isCodexOpen,
    isMapOpen,
    isModulesOpen,
    isHudOpen,
    currentEnding,
    screen,
    handleReturnToMainMenu,
    refreshLatestSave,
  ]);

  useEffect(() => {
    const onAndroidBack = (e: Event) => {
      if (closeTopOverlay()) {
        e.preventDefault();
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeTopOverlay();
    };
    window.addEventListener('android-back', onAndroidBack);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('android-back', onAndroidBack);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [closeTopOverlay]);

  // Deterministic Offline Choice Execution
  const handleSelectChoice = useCallback((choice: PlayerChoice) => {
    const currentSceneId = gameState.activeSceneId || activeCampaign.manifest.startingSceneId;
    const currentScene = activeCampaign.scenes[currentSceneId];
    const matchingStoryChoice = currentScene?.choices.find(c => c.id === choice.id) || null;
    const targetSceneId = matchingStoryChoice?.targetSceneId || '';

    const result = executeSceneTransition(
      activeCampaign,
      targetSceneId,
      matchingStoryChoice,
      choice.label,
      gameState
    );

    if (!result.ok) {
      flashNotice(result.error || 'Action could not be completed.');
      return;
    }

    if (result.nextGameState.barriers < gameState.barriers || result.nextGameState.health < gameState.health) {
      sound.playBarrierFlare();
    }
    if (result.nextGameState.clues.length > gameState.clues.length) {
      sound.playCodexPing();
    }

    setGameState(result.nextGameState);
    saveAutosave(result.nextGameState);
    refreshLatestSave();

    if (result.ending) {
      setCurrentEnding(result.ending);
    }
  }, [activeCampaign, gameState, flashNotice, refreshLatestSave]);

  // Honest Offline Action Parser (+ optional server GM enhancement only if unrecognized & available)
  const handleSubmitFreeform = useCallback(async (actionText: string) => {
    const currentSceneId = gameState.activeSceneId || activeCampaign.manifest.startingSceneId;
    const currentScene = activeCampaign.scenes[currentSceneId];
    if (!currentScene) return;

    const parsedAction = parsePlayerAction(actionText, currentScene, currentScene.choices, gameState);

    if (parsedAction.type === 'match_choice' && parsedAction.matchedChoice) {
      handleSelectChoice({
        id: parsedAction.matchedChoice.id,
        label: parsedAction.matchedChoice.label,
        detail: parsedAction.matchedChoice.detail,
        alignment: parsedAction.matchedChoice.alignment,
      });
      return;
    }

    if (parsedAction.type === 'tactical_scan') {
      sound.playChoiceSelect();
      setGameState(prev => ({
        ...prev,
        currentTurn: {
          ...prev.currentTurn,
          narration: parsedAction.responseNarration || prev.currentTurn.narration,
        },
        turnHistory: [
          ...prev.turnHistory,
          { speaker: prev.player.name, text: '', action: actionText, location: prev.currentLocation },
        ].slice(-80),
      }));
      return;
    }

    if (parsedAction.type === 'travel_intent') {
      sound.playChoiceSelect();
      flashNotice(parsedAction.responseNarration || 'Open Menu → Map to travel.');
      return;
    }

    // Attempt optional server GM only when running on a live web server
    if (canAttemptServerAi()) {
      setIsThinking(true);
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 8000);
      try {
        const res = await fetch('/api/gemini/gm-turn', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            mission: {
              title: gameState.missionTitle,
              era: gameState.missionEra,
              premise: activeCampaign.manifest.synopsis,
            },
            playerCharacter: gameState.player,
            turnHistory: gameState.turnHistory,
            playerAction: actionText,
            currentLocation: gameState.currentLocation,
            discoveredClues: gameState.clues,
          }),
        });
        const data = await res.json();
        if (res.ok && data.success && data.data) {
          setGameState(prev => ({
            ...prev,
            currentTurn: {
              ...prev.currentTurn,
              narration: data.data.narration || prev.currentTurn.narration,
              dialogue: data.data.dialogue || '',
            },
            turnHistory: [
              ...prev.turnHistory,
              { speaker: prev.player.name, text: '', action: actionText, location: prev.currentLocation },
            ].slice(-80),
          }));
          return;
        }
      } catch {
        // Offline, timed out, or API unconfigured — fall through safely without mutating the scene
      } finally {
        clearTimeout(timeoutId);
        setIsThinking(false);
      }
    }

    // Preserve the current scene narration and report honestly via a transient notice
    flashNotice(
      parsedAction.responseNarration ||
        'Command not recognized offline. Select an authored choice, or try "scan" or "go to <location>".'
    );
  }, [activeCampaign, gameState, handleSelectChoice, flashNotice]);

  // Explicit Location Travel synced cleanly with story graph
  const handleTravelToLocation = useCallback((loc: CampaignLocation) => {
    sound.playTransit();
    setIsMapOpen(false);
    const destScene = findSceneForLocation(activeCampaign, loc.name, gameState);

    if (destScene) {
      const result = executeSceneTransition(
        activeCampaign,
        destScene.id,
        null,
        `Transited to ${loc.name}`,
        { ...gameState, currentLocation: loc.name, backgroundId: loc.defaultBackgroundId }
      );
      if (result.ok) {
        setGameState(result.nextGameState);
        saveAutosave(result.nextGameState);
        if (result.ending) setCurrentEnding(result.ending);
      }
    } else {
      setGameState(prev => ({
        ...prev,
        currentLocation: loc.name,
        backgroundId: loc.defaultBackgroundId,
      }));
    }
  }, [activeCampaign, gameState]);

  const handleSetCustomBackground = (locId: string, url: string) => {
    setCustomBackgrounds(prev => ({ ...prev, [locId]: url }));
    if (gameState.backgroundId === locId) {
      setGameState(prev => ({ ...prev, customBackgroundUrl: url }));
    }
  };

  // Authoritative Inventory Actions
  const handleUseConsumable = useCallback((itemId: string) => {
    const res = useInventoryConsumable(activeCampaign, gameState, itemId);
    if (res.ok) {
      setGameState(res.nextGameState);
      saveAutosave(res.nextGameState);
    } else if (res.error) {
      flashNotice(res.error);
    }
  }, [activeCampaign, gameState, flashNotice]);

  const handleEquipItem = useCallback((itemId: string) => {
    const res = equipInventoryItem(activeCampaign, gameState, itemId);
    if (res.ok) {
      setGameState(res.nextGameState);
      saveAutosave(res.nextGameState);
    } else if (res.error) {
      flashNotice(res.error);
    }
  }, [activeCampaign, gameState, flashNotice]);

  // Launch campaign (quick default OR open Character Creator)
  const startCampaign = useCallback((pkg: CampaignPackage, customPlayer?: PlayerCharacter) => {
    setActiveCampaign(pkg);
    setCurrentEnding(null);
    setIsHudOpen(false);
    setIsMapOpen(false);
    setIsCodexOpen(false);
    const freshState = createInitialCampaignState(pkg, customPlayer);
    setGameState(freshState);
    saveAutosave(freshState);
    refreshLatestSave();
    setScreen('play');
  }, [refreshLatestSave]);

  const handleLaunchCampaign = useCallback((pkg: CampaignPackage, customize: boolean) => {
    if (customize) {
      setCreatorCampaign(pkg);
    } else {
      startCampaign(pkg);
    }
  }, [startCampaign]);

  const handleInstallCampaign = useCallback((pkg: CampaignPackage) => {
    const res = installCampaignPackage(pkg);
    if (res.ok) {
      const refreshed = getAllInstalledCampaigns();
      setCampaigns(refreshed);
      flashNotice(`Installed "${pkg.manifest.title}" into Campaign Library.`);
    }
    return res;
  }, [flashNotice]);

  const handleRemoveCampaign = useCallback((campaignId: string) => {
    if (removeCustomCampaign(campaignId)) {
      const refreshed = getAllInstalledCampaigns();
      setCampaigns(refreshed);
      if (activeCampaign.manifest.id === campaignId && refreshed[0]) {
        setActiveCampaign(refreshed[0]);
        setGameState(createInitialCampaignState(refreshed[0]));
      }
      flashNotice('Custom campaign removed.');
    }
  }, [activeCampaign, flashNotice]);

  // Save / Load handlers with corruption & repair diagnostics
  const handleSaveGame = (slotId: string = 'slot_1') => {
    if (saveToSlot(slotId, gameState)) {
      refreshLatestSave();
    } else {
      flashNotice('Could not save game state.');
    }
  };

  const handleLoadGame = (slotId: string = 'slot_1') => {
    const result = loadFromSlotDetailed(slotId, gameState);
    if (result.status === 'missing') {
      flashNotice(`Slot ${slotId} is empty.`);
      return;
    }
    if (result.status === 'corrupted' || !result.state) {
      flashNotice(result.error || 'Save file corrupted. Original data preserved.');
      return;
    }

    // Switch active campaign if loaded save belongs to another installed campaign
    const savedCampaignId = result.state.campaignId || result.state.missionId;
    const matchedCampaign = campaigns.find(c => c.manifest.id === savedCampaignId);
    if (matchedCampaign) {
      setActiveCampaign(matchedCampaign);
    }
    setGameState(result.state);
    setCurrentEnding(null);
    setIsHudOpen(false);
    setIsLoadOpen(false);
    setScreen('play');
    refreshLatestSave();
    if (result.status === 'repaired') {
      flashNotice('Save loaded with minor integrity repairs.');
    }
  };

  const handleContinueFromMenu = () => {
    if (!latestSave) return;
    handleLoadGame(latestSave.slotId);
  };

  const handleRestartMission = () => {
    startCampaign(activeCampaign);
  };

  const currentBgSrc = customBackgrounds[gameState.backgroundId] || gameState.customBackgroundUrl;
  const campaignLocations = Object.values(activeCampaign.locations || {});
  const offlineOnly = isStandaloneOfflineRuntime();

  return (
    <div className="relative w-screen h-[100dvh] overflow-hidden bg-[#070b12] text-slate-100 flex flex-col select-none">
      {screen === 'menu' ? (
        <MainMenu
          latestSave={latestSave}
          backgroundId={activeCampaign.locations[activeCampaign.manifest.startingLocationId]?.defaultBackgroundId || 'omega_dockside'}
          campaignTitle={activeCampaign.manifest.title}
          onContinue={handleContinueFromMenu}
          onNewCampaign={() => setCreatorCampaign(activeCampaign)}
          onOpenLoadGame={() => {
            refreshLatestSave();
            setIsLoadOpen(true);
          }}
          onOpenCampaignLibrary={() => setIsModulesOpen(true)}
          onOpenSettings={() => setIsSettingsOpen(true)}
        />
      ) : (
        <>
          {/* Minimal Gameplay Header */}
          <TopBar
            campaignTitle={activeCampaign.manifest.title}
            onToggleMenu={() => setIsHudOpen(prev => !prev)}
            onGoToMenu={handleReturnToMainMenu}
          />

          {/* Full-Viewport Narrative Stage */}
          <main className="relative flex-1 w-full pt-12 overflow-hidden flex flex-col justify-end">
            <StageBackground
              backgroundId={gameState.backgroundId}
              customBackgroundUrl={currentBgSrc}
            />

            <CharacterSpriteRenderer sprites={gameState.currentTurn.sprites || []} />

            {systemNotice && (
              <div className="relative z-40 mx-auto mb-2 px-3.5 py-1.5 bg-amber-950/90 border border-amber-500/70 text-amber-200 font-mono text-xs rounded shadow-lg max-w-[92vw] text-center">
                {systemNotice}
              </div>
            )}

            <DialogueBox
              speaker={gameState.currentTurn.speaker}
              narration={gameState.currentTurn.narration}
              dialogue={gameState.currentTurn.dialogue}
              choices={gameState.currentTurn.choices || []}
              isThinking={isThinking}
              feedback={gameState.lastFeedback}
              typingEnabled={settings.typingEnabled}
              textSize={settings.textSize}
              offlineOnly={offlineOnly}
              onSelectChoice={handleSelectChoice}
              onSubmitFreeform={handleSubmitFreeform}
            />

            {/* Ending Debrief Overlay */}
            {currentEnding && (
              <div className="absolute inset-0 z-40 flex items-center justify-center p-4 bg-black/82 backdrop-blur-md">
                <div className="w-full max-w-lg bg-[#0a101b] border border-amber-500/70 rounded-lg p-5 sm:p-6 shadow-2xl space-y-4">
                  <div className="flex items-center gap-2 text-amber-400 font-mono text-xs uppercase tracking-wider">
                    <Award className="w-4 h-4 shrink-0" />
                    <span>Campaign Ending · {currentEnding.tone}</span>
                  </div>
                  <h2 className="text-xl font-display font-bold tracking-wide text-amber-300">
                    {currentEnding.title}
                  </h2>
                  <p className="text-sm text-slate-300 leading-relaxed">{currentEnding.narrative}</p>
                  <div className="pt-3 border-t border-slate-800 flex flex-wrap justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setCurrentEnding(null)}
                      className="min-h-[42px] px-4 py-2 text-xs font-mono text-slate-400 hover:text-slate-200 cursor-pointer"
                    >
                      Inspect State
                    </button>
                    <button
                      type="button"
                      onClick={handleReturnToMainMenu}
                      className="min-h-[42px] px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-display font-semibold text-xs rounded-md cursor-pointer"
                    >
                      Main Menu
                    </button>
                    <button
                      type="button"
                      onClick={handleRestartMission}
                      className="min-h-[42px] flex items-center gap-1.5 px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-semibold text-xs rounded-md cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Replay
                    </button>
                  </div>
                </div>
              </div>
            )}
          </main>

          {/* Consolidated Slide-In Gameplay Menu */}
          <StatusSidebar
            isOpen={isHudOpen}
            onClose={() => {
              setIsHudOpen(false);
              refreshLatestSave();
            }}
            gameState={gameState}
            campaign={activeCampaign}
            settings={settings}
            onOpenCodex={() => setIsCodexOpen(true)}
            onOpenMap={() => setIsMapOpen(true)}
            onOpenSettings={() => setIsSettingsOpen(true)}
            onSaveGame={handleSaveGame}
            onLoadGame={handleLoadGame}
            onRestartMission={handleRestartMission}
            onReturnToMainMenu={handleReturnToMainMenu}
            onUseConsumable={handleUseConsumable}
            onEquipItem={handleEquipItem}
          />

          <MapDrawer
            isOpen={isMapOpen}
            onClose={() => setIsMapOpen(false)}
            locations={campaignLocations}
            currentLocationName={gameState.currentLocation}
            currentLocationId={gameState.backgroundId}
            unlockedLocations={gameState.unlockedLocations}
            exploredAreas={gameState.worldState?.exploredAreas}
            onTravelToLocation={handleTravelToLocation}
            onSetCustomBackground={handleSetCustomBackground}
          />

          <CodexDrawer
            isOpen={isCodexOpen}
            onClose={() => setIsCodexOpen(false)}
            allEntries={loreEntries}
            activeEntryIds={gameState.activeLoreIds}
          />
        </>
      )}

      {/* Shared Modals Accessible from Main Menu & Gameplay */}
      <LoadGameModal
        isOpen={isLoadOpen}
        onClose={() => {
          setIsLoadOpen(false);
          refreshLatestSave();
        }}
        onLoadSlot={handleLoadGame}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        settings={settings}
        onUpdateSettings={handleUpdateSettings}
        onOpenStudio={() => setIsStudioOpen(true)}
      />

      <ModuleManager
        isOpen={isModulesOpen}
        onClose={() => setIsModulesOpen(false)}
        campaigns={campaigns}
        currentCampaignId={activeCampaign.manifest.id}
        onLaunchCampaign={handleLaunchCampaign}
        onInstallCampaign={handleInstallCampaign}
        onRemoveCampaign={handleRemoveCampaign}
        onOpenStudio={() => setIsStudioOpen(true)}
      />

      <CharacterCreatorModal
        isOpen={Boolean(creatorCampaign)}
        campaign={creatorCampaign}
        onClose={() => setCreatorCampaign(null)}
        onStartWithCharacter={startCampaign}
      />

      {isStudioOpen && (
        <Suspense
          fallback={
            <div className="fixed inset-0 z-[55] flex items-center justify-center bg-black/80 text-amber-300 font-mono text-xs uppercase">
              Loading Campaign Studio...
            </div>
          }
        >
          <CampaignStudio
            isOpen={isStudioOpen}
            onClose={() => setIsStudioOpen(false)}
            onInstallCampaign={pkg => {
              const res = handleInstallCampaign(pkg);
              if (res.ok) {
                setIsModulesOpen(true);
              }
              return res;
            }}
          />
        </Suspense>
      )}
    </div>
  );
}

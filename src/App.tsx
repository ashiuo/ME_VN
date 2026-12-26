import { useState, useEffect, useCallback, lazy, Suspense } from 'react';
import { GameState, PlayerCharacter, PlayerChoice } from './types/game';
import { CampaignPackage, CampaignEnding, CampaignLocation } from './types/campaign';
import { LoreEntry, loadLorebook, buildDynamicLoreContext } from './lorebook/loreEngine';
import { ModuleManager } from './components/ModuleManager';
import { TopBar } from './components/TopBar';
import { StageBackground } from './components/StageBackground';
import { CharacterSpriteRenderer } from './components/CharacterSpriteRenderer';
import { DialogueBox } from './components/DialogueBox';
import { StatusSidebar } from './components/StatusSidebar';
import { MapDrawer } from './components/MapDrawer';
import { CodexDrawer } from './components/CodexDrawer';
import { CharacterCreatorModal } from './components/CharacterCreatorModal';
import { sound } from './utils/audio';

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
  getSaveContainer,
} from './engine/saveManager';
import { Award, RotateCcw } from 'lucide-react';

// Lazy-load Campaign Studio so ordinary gameplay remains lightweight on mobile
const CampaignStudio = lazy(() =>
  import('./components/CampaignStudio').then(m => ({ default: m.CampaignStudio }))
);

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

  const [isThinking, setIsThinking] = useState<boolean>(false);
  const [hasSavedGame, setHasSavedGame] = useState<boolean>(false);
  const [systemNotice, setSystemNotice] = useState<string | null>(null);

  // Hideable Panels & Drawers (all start closed so the story owns the screen on mobile)
  const [isHudOpen, setIsHudOpen] = useState<boolean>(false);
  const [isMapOpen, setIsMapOpen] = useState<boolean>(false);
  const [isCodexOpen, setIsCodexOpen] = useState<boolean>(false);
  const [isModulesOpen, setIsModulesOpen] = useState<boolean>(false);
  const [isStudioOpen, setIsStudioOpen] = useState<boolean>(false);
  const [creatorCampaign, setCreatorCampaign] = useState<CampaignPackage | null>(null);

  const [customBackgrounds, setCustomBackgrounds] = useState<Record<string, string>>({});

  const flashNotice = useCallback((msg: string) => {
    setSystemNotice(msg);
    setTimeout(() => setSystemNotice(prev => (prev === msg ? null : prev)), 3200);
  }, []);

  // 1. Load offline lorebook & detect existing saves
  useEffect(() => {
    let cancelled = false;
    loadLorebook().then(entries => {
      if (!cancelled) {
        setLoreEntries(entries);
        setLoreLoaded(true);
      }
    });
    try {
      const container = getSaveContainer();
      if (Object.keys(container.slots).length > 0) {
        setHasSavedGame(true);
      }
    } catch {
      // Ignore
    }
    return () => {
      cancelled = true;
    };
  }, []);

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

  // 3. Safe background/suspend autosave (browser tabs & Android WebView lifecycle)
  useEffect(() => {
    const persistNow = () => {
      try {
        saveAutosave(gameState);
        setHasSavedGame(true);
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
  }, [gameState]);

  // 4. Android back button & browser back dismissal for drawers/modals
  const closeTopOverlay = useCallback((): boolean => {
    if (creatorCampaign) { setCreatorCampaign(null); return true; }
    if (isStudioOpen) { setIsStudioOpen(false); return true; }
    if (isCodexOpen) { setIsCodexOpen(false); return true; }
    if (isMapOpen) { setIsMapOpen(false); return true; }
    if (isModulesOpen) { setIsModulesOpen(false); return true; }
    if (isHudOpen) { setIsHudOpen(false); return true; }
    if (currentEnding) { setCurrentEnding(null); return true; }
    return false;
  }, [creatorCampaign, isStudioOpen, isCodexOpen, isMapOpen, isModulesOpen, isHudOpen, currentEnding]);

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
    setHasSavedGame(true);

    if (result.ending) {
      setCurrentEnding(result.ending);
    }
  }, [activeCampaign, gameState, flashNotice]);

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

    if (parsedAction.type === 'tactical_scan' || parsedAction.type === 'travel_intent') {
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

    // Attempt optional Gemini GM only when browser is online
    if (typeof navigator !== 'undefined' && navigator.onLine) {
      setIsThinking(true);
      try {
        const res = await fetch('/api/gemini/gm-turn', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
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
        // Offline / API unconfigured — fall through to honest offline parser response
      } finally {
        setIsThinking(false);
      }
    }

    setGameState(prev => ({
      ...prev,
      currentTurn: {
        ...prev.currentTurn,
        narration: parsedAction.responseNarration || 'Action not recognized by offline parser. Choose an available option or type "scan".',
      },
    }));
  }, [activeCampaign, gameState, handleSelectChoice]);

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
    const freshState = createInitialCampaignState(pkg, customPlayer);
    setGameState(freshState);
    saveAutosave(freshState);
    setHasSavedGame(true);
  }, []);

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
      startCampaign(pkg);
    }
    return res;
  }, [startCampaign]);

  const handleRemoveCampaign = useCallback((campaignId: string) => {
    if (removeCustomCampaign(campaignId)) {
      const refreshed = getAllInstalledCampaigns();
      setCampaigns(refreshed);
      if (activeCampaign.manifest.id === campaignId && refreshed[0]) {
        startCampaign(refreshed[0]);
      }
      flashNotice('Custom campaign removed.');
    }
  }, [activeCampaign, startCampaign, flashNotice]);

  // Save / Load handlers with corruption & repair diagnostics
  const handleSaveGame = (slotId: string = 'slot_1') => {
    if (saveToSlot(slotId, gameState)) {
      setHasSavedGame(true);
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
    if (result.status === 'repaired') {
      flashNotice('Save loaded with minor integrity repairs.');
    }
  };

  const handleRestartMission = () => {
    startCampaign(activeCampaign);
  };

  const activeMissionCount = Object.values(gameState.missionStates || {}).filter(m => m.status === 'active').length;
  const currentBgSrc = customBackgrounds[gameState.backgroundId] || gameState.customBackgroundUrl;
  const campaignLocations = Object.values(activeCampaign.locations || {});

  return (
    <div className="relative w-screen h-[100dvh] overflow-hidden bg-[#070b12] text-slate-100 flex flex-col select-none">
      {/* Compact Mobile-First Top Bar */}
      <TopBar
        onOpenMap={() => setIsMapOpen(true)}
        onOpenCodex={() => setIsCodexOpen(true)}
        onOpenModules={() => setIsModulesOpen(true)}
        onOpenStudio={() => setIsStudioOpen(true)}
        onToggleHud={() => setIsHudOpen(prev => !prev)}
        barriers={gameState.barriers}
        health={gameState.health}
        activeMissionCount={activeMissionCount}
        loreCount={loreEntries.length}
      />

      {/* Full-Viewport Narrative Stage */}
      <main className="relative flex-1 w-full pt-14 overflow-hidden flex flex-col justify-end">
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
          onSelectChoice={handleSelectChoice}
          onSubmitFreeform={handleSubmitFreeform}
        />

        {/* Ending Debrief Overlay */}
        {currentEnding && (
          <div className="absolute inset-0 z-40 flex items-center justify-center p-4 bg-black/82 backdrop-blur-md">
            <div className="w-full max-w-lg bg-slate-950 border-2 border-amber-500 rounded p-5 sm:p-6 shadow-2xl space-y-4">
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
                  className="min-h-[42px] px-4 py-2 text-xs font-mono text-slate-400 hover:text-slate-200"
                >
                  Inspect State
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCurrentEnding(null);
                    setIsModulesOpen(true);
                  }}
                  className="min-h-[42px] px-4 py-2 bg-slate-800 hover:bg-slate-700 text-cyan-300 font-mono text-xs uppercase font-bold rounded"
                >
                  Campaigns
                </button>
                <button
                  type="button"
                  onClick={handleRestartMission}
                  className="min-h-[42px] flex items-center gap-1.5 px-4 py-2 bg-amber-500 hover:bg-amber-400 text-black font-mono text-xs uppercase font-bold rounded"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Replay
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Hideable Mobile-First Field Terminal Drawer */}
      <StatusSidebar
        isOpen={isHudOpen}
        onClose={() => setIsHudOpen(false)}
        gameState={gameState}
        campaign={activeCampaign}
        onSaveGame={handleSaveGame}
        onLoadGame={handleLoadGame}
        onRestartMission={handleRestartMission}
        onUseConsumable={handleUseConsumable}
        onEquipItem={handleEquipItem}
        hasSavedGame={hasSavedGame}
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
            <div className="fixed inset-0 z-[55] flex items-center justify-center bg-black/80 text-cyan-300 font-mono text-xs uppercase">
              Loading Campaign Studio...
            </div>
          }
        >
          <CampaignStudio
            isOpen={isStudioOpen}
            onClose={() => setIsStudioOpen(false)}
            onInstallCampaign={handleInstallCampaign}
          />
        </Suspense>
      )}
    </div>
  );
}

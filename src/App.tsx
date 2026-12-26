import { useState, useEffect, useCallback } from 'react';
import { GameState, StoryModule, PlayerChoice } from './types/game';
import { CampaignPackage, CampaignEnding } from './types/campaign';
import { LoreEntry, loadLorebook, buildDynamicLoreContext } from './lorebook/loreEngine';
import { DEFAULT_MODULES, ModuleManager } from './components/ModuleManager';
import { TopBar } from './components/TopBar';
import { StageBackground } from './components/StageBackground';
import { CharacterSpriteRenderer } from './components/CharacterSpriteRenderer';
import { DialogueBox } from './components/DialogueBox';
import { StatusSidebar } from './components/StatusSidebar';
import { MapDrawer } from './components/MapDrawer';
import { CodexDrawer } from './components/CodexDrawer';
import { CampaignStudio } from './components/CampaignStudio';
import { sound } from './utils/audio';

import { OMEGA_CAMPAIGN } from './engine/defaultCampaigns';
import { executeSceneTransition, findSceneForLocation } from './engine/storyGraph';
import { parsePlayerAction } from './engine/actionParser';
import { saveToSlot, loadFromSlot, getSaveContainer } from './engine/saveManager';
import { convertCampaignToLegacyModule, convertLegacyModuleToCampaign } from './engine/campaignPackage';
import { Award, RotateCcw } from 'lucide-react';

const STORAGE_KEY_MODULES = 'me_terminus_modules_v1';

export default function App() {
  // Lorebook entries
  const [loreEntries, setLoreEntries] = useState<LoreEntry[]>([]);
  const [loreLoaded, setLoreLoaded] = useState<boolean>(false);

  // Active Offline Campaign Package
  const [activeCampaign, setActiveCampaign] = useState<CampaignPackage>(OMEGA_CAMPAIGN);

  // Active Campaign Ending (if reached)
  const [currentEnding, setCurrentEnding] = useState<CampaignEnding | null>(null);

  // Story Modules (for legacy compatibility and DLC listing)
  const [modules, setModules] = useState<StoryModule[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_MODULES);
      if (saved) {
        const parsed = JSON.parse(saved);
        return [...DEFAULT_MODULES, ...parsed];
      }
    } catch {
      // Ignore
    }
    return DEFAULT_MODULES;
  });

  const [currentModuleId, setCurrentModuleId] = useState<string>(OMEGA_CAMPAIGN.manifest.id);

  // Game State initialization from active campaign starting scene
  const [gameState, setGameState] = useState<GameState>(() => {
    const startScene = OMEGA_CAMPAIGN.scenes[OMEGA_CAMPAIGN.manifest.startingSceneId];
    return {
      missionId: OMEGA_CAMPAIGN.manifest.id,
      campaignId: OMEGA_CAMPAIGN.manifest.id,
      missionTitle: OMEGA_CAMPAIGN.manifest.title,
      missionEra: OMEGA_CAMPAIGN.manifest.era,
      currentLocation: startScene.locationName,
      backgroundId: startScene.backgroundId,
      player: { ...OMEGA_CAMPAIGN.playerDefault },
      barriers: 100,
      health: 100,
      sidearmHeat: 15,
      credits: 950,
      clues: [
        'Lia\'Vael nar Idenna arrived on Omega 48 hours ago on a scrap shuttle',
        'Tried to fence a locked Blue Suns optical core to volus broker Doran',
        'Suit transponder died 36 hours ago in District 4 conduit G-14'
      ],
      unlockedLocations: ['Goza Dockside Market'],
      turnHistory: [],
      currentTurn: {
        location: startScene.locationName,
        backgroundId: startScene.backgroundId,
        speaker: startScene.speaker,
        sprites: startScene.sprites,
        narration: startScene.narration,
        dialogue: startScene.dialogue,
        choices: startScene.choices.map(c => ({
          id: c.id,
          label: c.label,
          detail: c.detail,
          alignment: c.alignment || 'tactical'
        })),
      },
      activeLoreIds: [],
      activeSceneId: startScene.id,
      flags: {},
      npcRelationships: { doran: 0, lia_vael: 30 },
      reputation: { paragon: 0, renegade: 0 },
      inventory: ['Omni-Tool Scanner', 'M-6 Carnifex'],
    };
  });

  const [isThinking, setIsThinking] = useState<boolean>(false);
  const [hasSavedGame, setHasSavedGame] = useState<boolean>(false);

  // Drawers & Modals
  const [isMapOpen, setIsMapOpen] = useState<boolean>(false);
  const [isCodexOpen, setIsCodexOpen] = useState<boolean>(false);
  const [isModulesOpen, setIsModulesOpen] = useState<boolean>(false);
  const [isStudioOpen, setIsStudioOpen] = useState<boolean>(false);

  // Custom location background overrides
  const [customBackgrounds, setCustomBackgrounds] = useState<Record<string, string>>({});

  // 1. Load SillyTavern lorebook and saved games on mount
  useEffect(() => {
    async function initLore() {
      const entries = await loadLorebook();
      setLoreEntries(entries);
      setLoreLoaded(true);
    }
    initLore();

    // Check saved game in multi-slot container
    try {
      const container = getSaveContainer();
      if (Object.keys(container.slots).length > 0) {
        setHasSavedGame(true);
      }
    } catch {
      // Ignore
    }
  }, []);

  // Compute active lore context whenever turn changes
  useEffect(() => {
    if (!loreLoaded || loreEntries.length === 0) return;

    const activeChars = gameState.currentTurn.sprites.map(s => s.name);
    const recent = gameState.turnHistory.slice(-3).map(t => t.text);
    const { activeEntries } = buildDynamicLoreContext(loreEntries, {
      location: gameState.currentLocation,
      activeCharacters: activeChars,
      recentTurns: recent,
      playerInput: gameState.turnHistory[gameState.turnHistory.length - 1]?.action || '',
    });

    setGameState(prev => ({
      ...prev,
      activeLoreIds: activeEntries.map(e => e.id)
    }));
  }, [gameState.currentTurn, loreLoaded, loreEntries]);

  // Choice Selection (100% Deterministic Offline Story Graph Execution)
  const handleSelectChoice = useCallback((choice: PlayerChoice) => {
    sound.playChoiceSelect();
    const currentSceneId = gameState.activeSceneId || activeCampaign.manifest.startingSceneId;
    const currentScene = activeCampaign.scenes[currentSceneId];

    const matchingStoryChoice = currentScene?.choices.find(c => c.id === choice.id) || null;
    const targetSceneId = matchingStoryChoice?.targetSceneId || currentSceneId;

    const result = executeSceneTransition(
      activeCampaign,
      targetSceneId,
      matchingStoryChoice,
      choice.label,
      gameState
    );

    // Audio SFX cues based on results
    if (result.nextGameState.barriers < gameState.barriers || result.nextGameState.health < gameState.health) {
      sound.playBarrierFlare();
    }
    if (result.nextGameState.clues.length > gameState.clues.length) {
      sound.playCodexPing();
    }

    setGameState(result.nextGameState);
    if (result.ending) {
      setCurrentEnding(result.ending);
    }
  }, [activeCampaign, gameState]);

  // Freeform Input Execution: Honest Offline Action Parser with optional AI enhancement
  const handleSubmitFreeform = useCallback(async (actionText: string) => {
    const currentSceneId = gameState.activeSceneId || activeCampaign.manifest.startingSceneId;
    const currentScene = activeCampaign.scenes[currentSceneId];
    if (!currentScene) return;

    const parsedAction = parsePlayerAction(
      actionText,
      currentScene,
      currentScene.choices,
      gameState
    );

    // If matches a high-confidence choice, execute it deterministically!
    if (parsedAction.type === 'match_choice' && parsedAction.matchedChoice) {
      handleSelectChoice({
        id: parsedAction.matchedChoice.id,
        label: parsedAction.matchedChoice.label,
        detail: parsedAction.matchedChoice.detail,
        alignment: parsedAction.matchedChoice.alignment,
      });
      return;
    }

    // If tactical scan or travel intent, render the observation without breaking state
    if (parsedAction.type === 'tactical_scan' || parsedAction.type === 'travel_intent') {
      sound.playSelect();
      setGameState(prev => ({
        ...prev,
        currentTurn: {
          ...prev.currentTurn,
          narration: parsedAction.responseNarration || prev.currentTurn.narration,
        },
        turnHistory: [
          ...prev.turnHistory,
          {
            speaker: prev.player.name,
            text: '',
            action: actionText,
            location: prev.currentLocation,
          },
        ],
      }));
      return;
    }

    // Fallback: Query server GM endpoint if available, or apply contextual response
    setIsThinking(true);
    try {
      const response = await fetch('/api/gemini/gm-turn', {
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

      const resJson = await response.json();
      if (resJson.success && resJson.data) {
        const nextTurn = resJson.data;
        setGameState(prev => ({
          ...prev,
          currentTurn: {
            location: nextTurn.location || prev.currentLocation,
            backgroundId: nextTurn.backgroundId || prev.backgroundId,
            speaker: nextTurn.speaker || 'Narrator',
            sprites: nextTurn.sprites || [],
            narration: nextTurn.narration,
            dialogue: nextTurn.dialogue || '',
            choices: nextTurn.choices || prev.currentTurn.choices,
          },
          turnHistory: [
            ...prev.turnHistory,
            { speaker: prev.currentTurn.speaker, text: prev.currentTurn.narration },
            { speaker: prev.player.name, text: '', action: actionText },
          ],
        }));
      } else {
        throw new Error('Fallback to parser guidance');
      }
    } catch {
      // Offline fallback narration
      setGameState(prev => ({
        ...prev,
        currentTurn: {
          ...prev.currentTurn,
          narration: parsedAction.responseNarration || `Directive noted. Choose an action vector to advance.`,
        },
      }));
    } finally {
      setIsThinking(false);
    }
  }, [activeCampaign, gameState, handleSelectChoice]);

  // Travel via Station Nav Drawer (Explicit destination synchronization)
  const handleTravelToLocation = useCallback((loc: { id: string; name: string; defaultBackgroundId: string }) => {
    sound.playTransit();
    setIsMapOpen(false);

    // Explicitly pass destination location into story engine
    const destinationScene = findSceneForLocation(activeCampaign, loc.name, gameState);

    if (destinationScene) {
      const result = executeSceneTransition(
        activeCampaign,
        destinationScene.id,
        null,
        `Transited to ${loc.name}`,
        {
          ...gameState,
          currentLocation: loc.name,
          backgroundId: loc.defaultBackgroundId,
        }
      );
      setGameState(result.nextGameState);
      if (result.ending) setCurrentEnding(result.ending);
    } else {
      // Direct update if no specific scene mapped
      setGameState(prev => ({
        ...prev,
        currentLocation: loc.name,
        backgroundId: loc.defaultBackgroundId,
      }));
    }
  }, [activeCampaign, gameState]);

  // Custom scene background assignment
  const handleSetCustomBackground = (locId: string, url: string) => {
    setCustomBackgrounds(prev => ({ ...prev, [locId]: url }));
    if (gameState.backgroundId === locId) {
      setGameState(prev => ({ ...prev, customBackgroundUrl: url }));
    }
  };

  // Switch Story Module
  const handleSelectModule = (mod: StoryModule) => {
    setCurrentModuleId(mod.id);
    const converted = convertLegacyModuleToCampaign(mod);
    setActiveCampaign(converted);
    setCurrentEnding(null);

    const startScene = converted.scenes[converted.manifest.startingSceneId];
    setGameState({
      missionId: mod.id,
      campaignId: mod.id,
      missionTitle: mod.title,
      missionEra: mod.era,
      currentLocation: mod.location,
      backgroundId: mod.initialTurn.backgroundId,
      player: { ...mod.playerDefault },
      barriers: 100,
      health: 100,
      sidearmHeat: 10,
      credits: 1000,
      clues: [
        `Deployment briefing: ${mod.synopsis}`,
        `Operational zone confirmed: ${mod.location}`
      ],
      unlockedLocations: [...mod.unlockedLocations],
      turnHistory: [],
      currentTurn: { ...mod.initialTurn },
      activeLoreIds: [],
      activeSceneId: startScene?.id || 'scene_start',
      flags: {},
      npcRelationships: {},
      reputation: { paragon: 0, renegade: 0 },
      inventory: ['Omni-Tool Scanner', mod.playerDefault.sidearmName],
    });
  };

  // Install custom CampaignPackage from CampaignStudio
  const handleInstallCampaign = (pkg: CampaignPackage) => {
    setActiveCampaign(pkg);
    setCurrentModuleId(pkg.manifest.id);
    setCurrentEnding(null);

    const legacy = convertCampaignToLegacyModule(pkg);
    setModules(prev => [legacy, ...prev.filter(m => m.id !== legacy.id)]);

    const startScene = pkg.scenes[pkg.manifest.startingSceneId] || Object.values(pkg.scenes)[0];
    const newChoices = (startScene?.choices || []).map(c => ({
      id: c.id,
      label: c.label,
      detail: c.detail,
      alignment: c.alignment || 'tactical',
    }));

    setGameState({
      missionId: pkg.manifest.id,
      campaignId: pkg.manifest.id,
      missionTitle: pkg.manifest.title,
      missionEra: pkg.manifest.era,
      currentLocation: startScene.locationName,
      backgroundId: startScene.backgroundId,
      player: { ...pkg.playerDefault },
      barriers: 100,
      health: 100,
      sidearmHeat: 10,
      credits: 1000,
      clues: [`Briefing: ${pkg.manifest.synopsis}`],
      unlockedLocations: Object.values(pkg.locations).map(l => l.name),
      turnHistory: [],
      currentTurn: {
        location: startScene.locationName,
        backgroundId: startScene.backgroundId,
        speaker: startScene.speaker,
        sprites: startScene.sprites,
        narration: startScene.narration,
        dialogue: startScene.dialogue,
        choices: newChoices,
      },
      activeLoreIds: [],
      activeSceneId: startScene.id,
      flags: {},
      npcRelationships: {},
      reputation: { paragon: 0, renegade: 0 },
      inventory: [pkg.playerDefault.sidearmName],
    });
  };

  // Add new Custom Module / DLC
  const handleAddNewModule = (newMod: StoryModule) => {
    const updated = [newMod, ...modules.filter(m => m.id !== newMod.id)];
    setModules(updated);
    try {
      const customOnes = updated.filter(m => m.isDlc);
      localStorage.setItem(STORAGE_KEY_MODULES, JSON.stringify(customOnes));
    } catch {
      // Ignore
    }
  };

  // Multi-slot Save / Load Game handlers
  const handleSaveGame = (slotId: string = 'slot_1') => {
    const success = saveToSlot(slotId, gameState);
    if (success) setHasSavedGame(true);
  };

  const handleLoadGame = (slotId: string = 'slot_1') => {
    const loaded = loadFromSlot(slotId, gameState);
    if (loaded) {
      setGameState(loaded);
      setCurrentEnding(null);
    }
  };

  const handleRestartMission = () => {
    if (activeCampaign.manifest.id === OMEGA_CAMPAIGN.manifest.id) {
      const startScene = OMEGA_CAMPAIGN.scenes[OMEGA_CAMPAIGN.manifest.startingSceneId];
      setCurrentEnding(null);
      setGameState({
        missionId: OMEGA_CAMPAIGN.manifest.id,
        campaignId: OMEGA_CAMPAIGN.manifest.id,
        missionTitle: OMEGA_CAMPAIGN.manifest.title,
        missionEra: OMEGA_CAMPAIGN.manifest.era,
        currentLocation: startScene.locationName,
        backgroundId: startScene.backgroundId,
        player: { ...OMEGA_CAMPAIGN.playerDefault },
        barriers: 100,
        health: 100,
        sidearmHeat: 15,
        credits: 950,
        clues: [
          'Lia\'Vael nar Idenna arrived on Omega 48 hours ago on a scrap shuttle',
          'Tried to fence a locked Blue Suns optical core to volus broker Doran',
          'Suit transponder died 36 hours ago in District 4 conduit G-14'
        ],
        unlockedLocations: ['Goza Dockside Market'],
        turnHistory: [],
        currentTurn: {
          location: startScene.locationName,
          backgroundId: startScene.backgroundId,
          speaker: startScene.speaker,
          sprites: startScene.sprites,
          narration: startScene.narration,
          dialogue: startScene.dialogue,
          choices: startScene.choices.map(c => ({
            id: c.id,
            label: c.label,
            detail: c.detail,
            alignment: c.alignment || 'tactical'
          })),
        },
        activeLoreIds: [],
        activeSceneId: startScene.id,
        flags: {},
        npcRelationships: { doran: 0, lia_vael: 30 },
        reputation: { paragon: 0, renegade: 0 },
        inventory: ['Omni-Tool Scanner', 'M-6 Carnifex'],
      });
    } else {
      const mod = modules.find(m => m.id === currentModuleId) || modules[0];
      handleSelectModule(mod);
    }
  };

  const currentBgSrc = customBackgrounds[gameState.backgroundId] || gameState.customBackgroundUrl;

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#070b12] text-slate-100 flex flex-col select-none">
      {/* 3-Zone Top Bar */}
      <TopBar
        onOpenMap={() => setIsMapOpen(true)}
        onOpenCodex={() => setIsCodexOpen(true)}
        onOpenModules={() => setIsModulesOpen(true)}
        onOpenStudio={() => setIsStudioOpen(true)}
        onNewMission={() => setIsStudioOpen(true)}
        loreCount={loreEntries.length}
      />

      {/* Main Visual Novel Full-Viewport Stage */}
      <main className="relative flex-1 w-full h-[calc(100vh-3.5rem)] mt-14 overflow-hidden flex flex-col justify-end">
        {/* Dynamic Scene Background with Cross-fade */}
        <StageBackground
          backgroundId={gameState.backgroundId}
          customBackgroundUrl={currentBgSrc}
        />

        {/* Layered Character Sprites (Left & Right) with Expression States */}
        <CharacterSpriteRenderer sprites={gameState.currentTurn.sprites || []} />

        {/* Bottom Dialogue Box with Species Nameplate, Typewriter, Choices & Freeform Input */}
        <DialogueBox
          speaker={gameState.currentTurn.speaker}
          narration={gameState.currentTurn.narration}
          dialogue={gameState.currentTurn.dialogue}
          choices={gameState.currentTurn.choices || []}
          isThinking={isThinking}
          onSelectChoice={handleSelectChoice}
          onSubmitFreeform={handleSubmitFreeform}
        />

        {/* Collapsible Tactical HUD / Status Sidebar with Multi-Slot Saves & Alignment */}
        <StatusSidebar
          gameState={gameState}
          onSaveGame={handleSaveGame}
          onLoadGame={handleLoadGame}
          onRestartMission={handleRestartMission}
          hasSavedGame={hasSavedGame}
        />

        {/* Ending Debrief Modal */}
        {currentEnding && (
          <div className="absolute inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
            <div className="relative w-full max-w-xl bg-slate-950 border-2 border-amber-500 rounded p-6 shadow-2xl text-slate-100 space-y-4">
              <div className="flex items-center gap-2 text-amber-400 font-mono text-xs uppercase tracking-wider">
                <Award className="w-4 h-4" />
                <span>Mission Debriefing · {currentEnding.tone.toUpperCase()} ENDING</span>
              </div>
              <h2 className="text-xl font-bold font-mono tracking-wide text-amber-300">
                {currentEnding.title}
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                {currentEnding.narrative}
              </p>
              <div className="pt-3 border-t border-slate-800 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setCurrentEnding(null)}
                  className="px-4 py-2 rounded text-xs font-mono text-slate-400 hover:text-slate-200"
                >
                  Continue Free Roam
                </button>
                <button
                  type="button"
                  onClick={handleRestartMission}
                  className="flex items-center gap-1.5 px-4 py-2 rounded bg-amber-500 hover:bg-amber-400 text-black font-mono text-xs uppercase font-bold tracking-wider transition"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Restart Mission
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Galactic Nav & Station Sectors Drawer */}
      <MapDrawer
        isOpen={isMapOpen}
        onClose={() => setIsMapOpen(false)}
        currentLocationId={gameState.backgroundId}
        unlockedLocations={gameState.unlockedLocations}
        onTravelToLocation={handleTravelToLocation}
        onSetCustomBackground={handleSetCustomBackground}
      />

      {/* Citadel Galactic Codex & Lorebook Drawer */}
      <CodexDrawer
        isOpen={isCodexOpen}
        onClose={() => setIsCodexOpen(false)}
        allEntries={loreEntries}
        activeEntryIds={gameState.activeLoreIds}
      />

      {/* Story Modules, DLC & Custom Mission Builder */}
      <ModuleManager
        isOpen={isModulesOpen}
        onClose={() => setIsModulesOpen(false)}
        modules={modules}
        currentModuleId={currentModuleId}
        onSelectModule={handleSelectModule}
        onAddNewModule={handleAddNewModule}
      />

      {/* AI Campaign Studio Modal */}
      <CampaignStudio
        isOpen={isStudioOpen}
        onClose={() => setIsStudioOpen(false)}
        onInstallCampaign={handleInstallCampaign}
      />
    </div>
  );
}

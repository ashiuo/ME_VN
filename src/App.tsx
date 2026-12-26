import { useState, useEffect, useCallback } from 'react';
import { GameState, StoryModule, PlayerChoice } from './types/game';
import { LoreEntry, loadLorebook, buildDynamicLoreContext } from './lorebook/loreEngine';
import { DEFAULT_MODULES, ModuleManager } from './components/ModuleManager';
import { TopBar } from './components/TopBar';
import { StageBackground } from './components/StageBackground';
import { CharacterSpriteRenderer } from './components/CharacterSpriteRenderer';
import { DialogueBox } from './components/DialogueBox';
import { StatusSidebar } from './components/StatusSidebar';
import { MapDrawer } from './components/MapDrawer';
import { CodexDrawer } from './components/CodexDrawer';
import { sound } from './utils/audio';

const STORAGE_KEY_SAVE = 'me_terminus_save_v1';
const STORAGE_KEY_MODULES = 'me_terminus_modules_v1';

export default function App() {
  // Lorebook entries
  const [loreEntries, setLoreEntries] = useState<LoreEntry[]>([]);
  const [loreLoaded, setLoreLoaded] = useState<boolean>(false);

  // Story Modules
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

  const [currentModuleId, setCurrentModuleId] = useState<string>('missing_pilgrim_omega');

  // Game State
  const defaultMod = DEFAULT_MODULES[0];
  const [gameState, setGameState] = useState<GameState>(() => ({
    missionId: defaultMod.id,
    missionTitle: defaultMod.title,
    missionEra: defaultMod.era,
    currentLocation: defaultMod.location,
    backgroundId: defaultMod.initialTurn.backgroundId,
    player: { ...defaultMod.playerDefault },
    barriers: 100,
    health: 100,
    sidearmHeat: 15,
    credits: 950,
    clues: [
      'Lia\'Vael nar Idenna arrived on Omega 48 hours ago on a scrap shuttle',
      'Tried to fence a locked Blue Suns optical core to volus broker Doran',
      'Suit transponder died 36 hours ago in District 4 conduit G-14'
    ],
    unlockedLocations: [...defaultMod.unlockedLocations],
    turnHistory: [],
    currentTurn: { ...defaultMod.initialTurn },
    activeLoreIds: [],
  }));

  const [isThinking, setIsThinking] = useState<boolean>(false);
  const [hasSavedGame, setHasSavedGame] = useState<boolean>(false);

  // Modals
  const [isMapOpen, setIsMapOpen] = useState<boolean>(false);
  const [isCodexOpen, setIsCodexOpen] = useState<boolean>(false);
  const [isModulesOpen, setIsModulesOpen] = useState<boolean>(false);

  // Custom location background overrides
  const [customBackgrounds, setCustomBackgrounds] = useState<Record<string, string>>({});

  // 1. Load SillyTavern lorebook on mount
  useEffect(() => {
    async function initLore() {
      const entries = await loadLorebook();
      setLoreEntries(entries);
      setLoreLoaded(true);
    }
    initLore();

    // Check saved game in localStorage
    try {
      const saved = localStorage.getItem(STORAGE_KEY_SAVE);
      if (saved) setHasSavedGame(true);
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

  // Turn Execution Handler
  const handleTurnExecution = useCallback(async (actionText: string) => {
    setIsThinking(true);

    // Calculate dynamic lore entries for this prompt
    const activeChars = gameState.currentTurn.sprites.map(s => s.name);
    const recent = gameState.turnHistory.slice(-3).map(t => t.text);
    const { activeEntries } = buildDynamicLoreContext(loreEntries, {
      location: gameState.currentLocation,
      activeCharacters: activeChars,
      recentTurns: recent,
      playerInput: actionText,
    });

    const activeLoreData = activeEntries.map(e => ({
      comment: e.comment,
      content: e.content
    }));

    try {
      const response = await fetch('/api/gemini/gm-turn', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mission: {
            title: gameState.missionTitle,
            era: gameState.missionEra,
            premise: modules.find(m => m.id === gameState.missionId)?.synopsis
          },
          playerCharacter: gameState.player,
          turnHistory: gameState.turnHistory,
          playerAction: actionText,
          activeLoreEntries: activeLoreData,
          currentLocation: gameState.currentLocation,
          discoveredClues: gameState.clues
        })
      });

      const resJson = await response.json();
      if (resJson.success && resJson.data) {
        const nextTurn = resJson.data;

        // Apply state changes
        const changes = nextTurn.stateChanges || {};
        let newBarriers = gameState.barriers;
        let newHealth = gameState.health;
        let newCredits = gameState.credits;
        const newClues = [...gameState.clues];
        const newUnlockedLocations = [...gameState.unlockedLocations];

        if (typeof changes.barriers === 'number') {
          newBarriers = Math.max(0, Math.min(100, newBarriers + changes.barriers));
          if (changes.barriers < 0) sound.playBarrierFlare();
        }

        if (typeof changes.health === 'number') {
          newHealth = Math.max(0, Math.min(100, newHealth + changes.health));
          if (changes.health < 0) sound.playBarrierFlare();
        }

        if (typeof changes.credits === 'number') {
          newCredits = Math.max(0, newCredits + changes.credits);
        }

        if (Array.isArray(changes.addClues) && changes.addClues.length > 0) {
          changes.addClues.forEach((c: string) => {
            if (!newClues.includes(c)) {
              newClues.push(c);
              sound.playCodexPing();
            }
          });
        }

        if (Array.isArray(changes.unlockLocations) && changes.unlockLocations.length > 0) {
          changes.unlockLocations.forEach((loc: string) => {
            if (!newUnlockedLocations.includes(loc)) {
              newUnlockedLocations.push(loc);
            }
          });
        }

        // Weapon heat calculation
        let newHeat = Math.max(5, gameState.sidearmHeat - 10);
        if (actionText.toLowerCase().includes('shoot') || actionText.toLowerCase().includes('fire') || actionText.toLowerCase().includes('carnifex')) {
          newHeat = Math.min(100, newHeat + 35);
        }

        setGameState(prev => ({
          ...prev,
          currentLocation: nextTurn.location || prev.currentLocation,
          backgroundId: nextTurn.backgroundId || prev.backgroundId,
          barriers: newBarriers,
          health: newHealth,
          credits: newCredits,
          clues: newClues,
          sidearmHeat: newHeat,
          unlockedLocations: newUnlockedLocations,
          turnHistory: [
            ...prev.turnHistory,
            { speaker: prev.currentTurn.speaker, text: prev.currentTurn.narration || prev.currentTurn.dialogue },
            { speaker: prev.player.name, text: '', action: actionText }
          ],
          currentTurn: nextTurn
        }));
      }
    } catch (err) {
      console.error('Turn error:', err);
    } finally {
      setIsThinking(false);
    }
  }, [gameState, loreEntries, modules]);

  // Choice Selection
  const handleSelectChoice = (choice: PlayerChoice) => {
    handleTurnExecution(choice.label + ': ' + choice.detail);
  };

  // Freeform Input
  const handleSubmitFreeform = (actionText: string) => {
    handleTurnExecution(actionText);
  };

  // Travel via Station Nav Drawer
  const handleTravelToLocation = (loc: { id: string; name: string; defaultBackgroundId: string }) => {
    sound.playTransit();
    setGameState(prev => ({
      ...prev,
      currentLocation: loc.name,
      backgroundId: loc.defaultBackgroundId
    }));
    handleTurnExecution(`Traveled to ${loc.name}. Survey the new area.`);
  };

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
    setGameState({
      missionId: mod.id,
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
      activeLoreIds: []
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

  // Save / Load Game handlers
  const handleSaveGame = () => {
    try {
      localStorage.setItem(STORAGE_KEY_SAVE, JSON.stringify(gameState));
      setHasSavedGame(true);
    } catch (e) {
      console.error('Save failed:', e);
    }
  };

  const handleLoadGame = () => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_SAVE);
      if (saved) {
        const parsed = JSON.parse(saved);
        setGameState(parsed);
      }
    } catch (e) {
      console.error('Load failed:', e);
    }
  };

  const handleRestartMission = () => {
    const mod = modules.find(m => m.id === currentModuleId) || modules[0];
    handleSelectModule(mod);
  };

  const currentBgSrc = customBackgrounds[gameState.backgroundId] || gameState.customBackgroundUrl;

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#070b12] text-slate-100 flex flex-col select-none">
      {/* 3-Zone Top Bar Contract */}
      <TopBar
        onOpenMap={() => setIsMapOpen(true)}
        onOpenCodex={() => setIsCodexOpen(true)}
        onOpenModules={() => setIsModulesOpen(true)}
        onNewMission={() => setIsModulesOpen(true)}
        loreCount={loreEntries.length}
      />

      {/* Main Visual Novel Full-Viewport Stage */}
      <main className="relative flex-1 w-full h-[calc(100vh-3.5rem)] mt-14 overflow-hidden flex flex-col justify-end">
        {/* Dynamic Scene Background with Cross-fade & Mass Effect Post-Processing */}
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

        {/* Collapsible Tactical HUD / Status Sidebar */}
        <StatusSidebar
          gameState={gameState}
          onSaveGame={handleSaveGame}
          onLoadGame={handleLoadGame}
          onRestartMission={handleRestartMission}
          hasSavedGame={hasSavedGame}
        />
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
    </div>
  );
}

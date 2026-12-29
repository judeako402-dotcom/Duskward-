/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import { ErrorBoundary } from './components/ErrorBoundary';
import { TitleScreen } from './components/TitleScreen';
import { TouchControls } from './components/TouchControls';

const ArmoryModal = lazy(() =>
  import('./components/ArmoryModal').then((m) => ({ default: m.ArmoryModal }))
);
const FieldGuideModal = lazy(() =>
  import('./components/FieldGuideModal').then((m) => ({ default: m.FieldGuideModal }))
);
const GameOverModal = lazy(() =>
  import('./components/GameOverModal').then((m) => ({ default: m.GameOverModal }))
);
const LeaderboardPanel = lazy(() =>
  import('./components/LeaderboardPanel').then((m) => ({ default: m.LeaderboardPanel }))
);
const PauseModal = lazy(() =>
  import('./components/PauseModal').then((m) => ({ default: m.PauseModal }))
);
const SurvivorSelectModal = lazy(() =>
  import('./components/SurvivorSelectModal').then((m) => ({ default: m.SurvivorSelectModal }))
);
const UpgradeModal = lazy(() =>
  import('./components/UpgradeModal').then((m) => ({ default: m.UpgradeModal }))
);
const WorldMapModal = lazy(() =>
  import('./components/WorldMapModal').then((m) => ({ default: m.WorldMapModal }))
);
const OpeningStoryModal = lazy(() =>
  import('./components/OpeningStoryModal').then((m) => ({ default: m.OpeningStoryModal }))
);
const ControlsSlide = lazy(() =>
  import('./components/ControlsSlide').then((m) => ({ default: m.ControlsSlide }))
);
const BoatCrossingModal = lazy(() =>
  import('./components/BoatCrossingModal').then((m) => ({ default: m.BoatCrossingModal }))
);
import type { RegionId } from './game/regions';
import { gameAudio } from './game/audio';
import { DuskwardEngine } from './game/engine';
import {
  clearLeaderboard,
  getBestScore,
  loadAchievements,
  loadAudioSettings,
  loadCodex,
  loadLastCallsign,
  loadLeaderboard,
  loadMetaProfile,
  loadMuted,
  loadTouchSettings,
  saveLeaderboardEntry,
  saveTouchSettings,
  selectSurvivorClass,
  unlockOrSelectSkin,
} from './game/storage';
import type {
  AudioSettings,
  HudSnapshot,
  LeaderboardEntry,
  MetaProfile,
  PerkId,
  SurvivorClassId,
  SurvivorSkinId,
  TouchSettings,
} from './game/types';
import { PERKS } from './game/weapons';

const INITIAL_HUD: HudSnapshot = {
  state: 'TITLE_MENU',
  mapId: 'square',
  hp: 100,
  maxHp: 100,
  ammo: 0,
  maxAmmo: 0,
  reserveAmmo: 0,
  unarmed: true,
  reloading: false,
  reloadProgress: 1,
  dashReady: true,
  dashCooldownRatio: 1,
  weaponId: null,
  weaponName: 'Unarmed',
  weaponTier: 0,
  slots: [null, null],
  activeSlot: 0,
  molotovs: 2,
  maxMolotovs: 2,
  molotovCooldownRatio: 1,
  score: 0,
  bestScore: 0,
  wave: 1,
  waveKills: 0,
  waveKillTarget: 12,
  waveThreat: 0,
  waveMutationTier: 0,
  enemiesRemaining: 0,
  kills: 0,
  combo: 0,
  comboTimerRatio: 0,
  bestCombo: 0,
  overdriveTime: 0,
  bossHpRatio: null,
  bossName: null,
  mutation: null,
  perks: {},
  upgradeChoices: [],
  waveBonus: 0,
  runShards: 0,
  totalShards: 0,
  muted: false,
  isNewBest: false,
  lowHp: false,
  toast: null,
  mapEventLabel: null,
  runAchievements: [],
  runWeapons: [],
  evolutionsEarned: [],
  bloodMoonActive: false,
  bloodMoonTimeLeft: 0,
  cutscene: null,
  classId: 'vanguard',
  stashesFound: 0,
  totalStashes: 4,
  killCamText: null,
  turrets: 1,
  maxTurrets: 2,
  mines: 2,
  maxMines: 3,
  weatherKind: 'clear',
  weatherLabel: null,
  inShelter: false,
  shoveReady: true,
  shoveCooldownRatio: 1,
  meleeId: 'knife',
  meleeName: 'Combat Knife',
  meleeTier: 1,
  relics: [],
  companionsCount: 0,
  survivorsRescued: 0,
  flares: 2,
  maxFlares: 3,
  squadStance: 'follow',
  rerollsLeft: 2,
  banishesLeft: 2,
  worldMapOpen: false,
  worldMap: null,
  playerHitFlash: 0,
  holdoutProgress: null,
  holdoutLabel: null,
  interactionHint: null,
  subtitle: null,
  currentRegion: 'luzon_purok',
};

function detectTouchDevice(): boolean {
  if (typeof window === 'undefined') return false;
  const coarsePointer = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  const noHover = window.matchMedia?.('(hover: none)').matches ?? false;
  const compactScreen = window.matchMedia?.('(max-width: 900px)').matches ?? false;
  const touchCapable = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;

  return coarsePointer || (touchCapable && (noHover || compactScreen));
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<DuskwardEngine | null>(null);

  const [meta, setMeta] = useState<MetaProfile>(() => loadMetaProfile());
  const [hud, setHud] = useState<HudSnapshot>(() => ({
    ...INITIAL_HUD,
    bestScore: getBestScore(),
    totalShards: loadMetaProfile().shards,
    muted: loadMuted(),
  }));
  const [audioSettings, setAudioSettings] = useState<AudioSettings>(() => loadAudioSettings());
  const [touchSettings, setTouchSettings] = useState<TouchSettings>(() => loadTouchSettings());
  const [isTouchDevice, setIsTouchDevice] = useState<boolean>(() => detectTouchDevice());
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>(() => loadLeaderboard());
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [showArmory, setShowArmory] = useState(false);
  const [showSurvivors, setShowSurvivors] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
const [showOpeningStory, setShowOpeningStory] = useState(false);
const [openingSeen, setOpeningSeen] = useState<boolean>(() => {
  try { return localStorage.getItem('duskward_opening_seen') === '1'; } catch { return false; }
});
const [showControlsSlide, setShowControlsSlide] = useState(false);
const [controlsSeen, setControlsSeen] = useState<boolean>(() => {
  try { return localStorage.getItem('duskward_controls_seen') === '1'; } catch { return false; }
});
const [gamepadConnected, setGamepadConnected] = useState(false);
  const [crossingTarget, setCrossingTarget] = useState<RegionId | null>(null);
  const currentRegion = hud.currentRegion;
  const [savedRunId, setSavedRunId] = useState<string | null>(null);
  const [lastCallsign, setLastCallsign] = useState<string>(() => loadLastCallsign());

  useEffect(() => {
    const update = () => setIsTouchDevice(detectTouchDevice());
    const pointerQuery = window.matchMedia?.('(pointer: coarse)');
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    pointerQuery?.addEventListener?.('change', update);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
      pointerQuery?.removeEventListener?.('change', update);
    };
  }, []);

  useEffect(() => {
    const checkGamepads = () => {
      const gps = navigator.getGamepads?.() ?? [];
      const connected = Array.from(gps).some((gp) => gp !== null);
      setGamepadConnected(connected);
    };
    checkGamepads();
    window.addEventListener('gamepadconnected', checkGamepads);
    window.addEventListener('gamepaddisconnected', checkGamepads);
    const interval = setInterval(checkGamepads, 2000);
    return () => {
      window.removeEventListener('gamepadconnected', checkGamepads);
      window.removeEventListener('gamepaddisconnected', checkGamepads);
      clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new DuskwardEngine(canvas, (snapshot) => {
      setHud(snapshot);
      if (snapshot.state === 'GAME_OVER') {
        setMeta(loadMetaProfile());
      }
    });
    engineRef.current = engine;
    engine.setTouchSettings(loadTouchSettings());
    engine.start();

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  const handleStart = useCallback(() => {
    setShowLeaderboard(false);
    setShowArmory(false);
    setSavedRunId(null);
    if (!controlsSeen) {
      setShowControlsSlide(true);
      return;
    }
    if (!openingSeen) {
      setShowOpeningStory(true);
      return;
    }
    engineRef.current?.startNewGame();
  }, [controlsSeen, openingSeen]);

  const handleSailToRegion = useCallback((dest: RegionId) => {
    engineRef.current?.setPaused(true);
    setCrossingTarget(dest);
  }, []);

  const handleCrossingArrive = useCallback((dest: RegionId, hullPenalty: number) => {
    setCrossingTarget(null);
    engineRef.current?.travelToRegion(dest, hullPenalty);
  }, []);

  const handleCrossingCancel = useCallback((hullPenalty: number) => {
    setCrossingTarget(null);
    engineRef.current?.applyCrossingAbortPenalty(hullPenalty);
    engineRef.current?.setPaused(false);
  }, []);

  const handleOpeningComplete = useCallback(() => {
    setOpeningSeen(true);
    try { localStorage.setItem('duskward_opening_seen', '1'); } catch {}
    setShowOpeningStory(false);
    engineRef.current?.startNewGame();
  }, []);

  const handleControlsComplete = useCallback(() => {
    setControlsSeen(true);
    try { localStorage.setItem('duskward_controls_seen', '1'); } catch {}
    setShowControlsSlide(false);
    if (!openingSeen) {
      setShowOpeningStory(true);
      return;
    }
    engineRef.current?.startNewGame();
  }, [openingSeen]);

  const handlePause = useCallback(() => {
    engineRef.current?.togglePause();
  }, []);

  const handleTitle = useCallback(() => {
    setShowLeaderboard(false);
    setShowArmory(false);
    setShowSurvivors(false);
    setSavedRunId(null);
    setMeta(loadMetaProfile());
    engineRef.current?.returnToTitle();
  }, []);

  const handleToggleMute = useCallback(() => {
    engineRef.current?.toggleMute();
    setAudioSettings(gameAudio.getSettings());
  }, []);

  const handleSfxVolumeChange = useCallback((vol: number) => {
    gameAudio.unlock();
    gameAudio.setSfxVolume(vol);
    setAudioSettings(gameAudio.getSettings());
  }, []);

  const handleAmbienceVolumeChange = useCallback((vol: number) => {
    gameAudio.unlock();
    gameAudio.setAmbienceVolume(vol);
    setAudioSettings(gameAudio.getSettings());
  }, []);

  const handleTouchSettingsChange = useCallback((patch: Partial<TouchSettings>) => {
    setTouchSettings((prev) => {
      const next: TouchSettings = { ...prev, ...patch };
      saveTouchSettings(next);
      engineRef.current?.setTouchSettings(next);
      return next;
    });
  }, []);

  const handleToggleSwap = useCallback(() => {
    if (!hud.slots[0] || !hud.slots[1]) return;
    const nextSlot: 0 | 1 = hud.activeSlot === 0 ? 1 : 0;
    engineRef.current?.swapWeaponSlot(nextSlot);
  }, [hud.activeSlot, hud.slots]);

  const handlePickUpgrade = useCallback((index: number) => {
    engineRef.current?.selectUpgrade(index);
  }, []);

  const handleOpenArmory = useCallback(() => {
    setShowLeaderboard(false);
    setShowSurvivors(false);
    setShowGuide(false);
    setMeta(loadMetaProfile());
    setShowArmory(true);
  }, []);

  const handleOpenGuide = useCallback(() => {
    setShowLeaderboard(false);
    setShowArmory(false);
    setShowSurvivors(false);
    setShowGuide(true);
  }, []);

  const handleOpenSurvivors = useCallback(() => {
    setShowLeaderboard(false);
    setShowArmory(false);
    setShowGuide(false);
    setShowSurvivors(true);
  }, []);

  const handleUnlockOrSelectSkin = useCallback((id: SurvivorSkinId) => {
    const next = unlockOrSelectSkin(id);
    setMeta(next);
  }, []);

  const handleSelectClass = useCallback((id: SurvivorClassId) => {
    const next = selectSurvivorClass(id);
    setMeta(next);
    engineRef.current?.refreshMeta();
  }, []);

  const handleSaveScore = useCallback(
    (name: string) => {
      const perkTags = (Object.entries(hud.perks) as Array<[PerkId, number]>)
        .filter(([id, lv]) => id !== 'medkit' && lv > 0 && PERKS[id])
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([id, lv]) => `${PERKS[id].name}${lv > 1 ? ` ×${lv}` : ''}`);
      const buildTags = [...hud.evolutionsEarned.map((n) => `★ ${n}`), ...perkTags].slice(0, 3);

      const { entries, savedId } = saveLeaderboardEntry({
        name,
        score: hud.score,
        wave: hud.wave,
        kills: hud.kills,
        weapon: hud.weaponName,
        bestCombo: hud.bestCombo,
        mapId: hud.mapId,
        buildTags,
      });
      setLeaderboard(entries);
      setSavedRunId(savedId);
      setLastCallsign(name.trim().slice(0, 14) || 'Survivor');
      engineRef.current?.refreshBestScore();
    },
    [hud.score, hud.wave, hud.kills, hud.weaponName, hud.bestCombo, hud.mapId, hud.perks, hud.evolutionsEarned]
  );

  const handleClearLeaderboard = useCallback(() => {
    clearLeaderboard();
    setLeaderboard([]);
    setSavedRunId(null);
    engineRef.current?.refreshBestScore();
  }, []);

  const handleOpenLeaderboard = useCallback(() => {
    setShowArmory(false);
    setShowSurvivors(false);
    setShowGuide(false);
    setLeaderboard(loadLeaderboard());
    setShowLeaderboard(true);
  }, []);

  const handleTouchMove = useCallback((x: number, y: number) => {
    engineRef.current?.setTouchMove(x, y);
  }, []);

  const handleTouchAim = useCallback((x: number, y: number, active: boolean, firing: boolean) => {
    engineRef.current?.setTouchAim(x, y, active, firing);
  }, []);

  const handleTouchDash = useCallback(() => {
    engineRef.current?.triggerDash();
  }, []);

  const handleTouchMolotov = useCallback(() => {
    engineRef.current?.triggerMolotov();
  }, []);

  const handleTouchTurret = useCallback(() => {
    engineRef.current?.triggerTurret();
  }, []);

  const handleTouchMine = useCallback(() => {
    engineRef.current?.triggerMine();
  }, []);

  const handleTouchReload = useCallback(() => {
    engineRef.current?.triggerReload();
  }, []);

  const handleTouchInteract = useCallback((held: boolean) => {
    engineRef.current?.setInteractHeld(held);
  }, []);

  const handleTouchShove = useCallback(() => {
    engineRef.current?.triggerShove();
  }, []);

  const handleSkipCutscene = useCallback(() => {
    engineRef.current?.skipCutscene();
  }, []);

  const handleToggleWorldMap = useCallback(() => {
    engineRef.current?.toggleWorldMap();
  }, []);

  const handleRerollUpgrades = useCallback(() => {
    engineRef.current?.rerollUpgrades();
  }, []);

  const handleBanishUpgrade = useCallback((index: number) => {
    engineRef.current?.banishUpgrade(index);
  }, []);

  const overlayOpen = showLeaderboard || showArmory || showSurvivors || showGuide;
  const touchInputEnabled =
    touchSettings.mode === 'on' || (touchSettings.mode === 'auto' && isTouchDevice);
  const showTouchControls =
    hud.state === 'PLAYING' &&
    !overlayOpen &&
    !hud.cutscene &&
    !crossingTarget &&
    !showOpeningStory &&
    !showControlsSlide &&
    touchInputEnabled;

  return (
    <main className="relative h-full w-full overflow-hidden bg-[#11141e]">
      <div className={`fixed inset-0 h-full w-full ${hud.state === 'PLAYING' && !showTouchControls ? 'cursor-none' : ''}`}>
        <canvas ref={canvasRef} className="pixelated block h-full w-full" />
      </div>

      {hud.state === 'TITLE_MENU' && !overlayOpen ? (
        <TitleScreen
          bestScore={hud.bestScore}
          shards={meta.shards}
          muted={hud.muted}
          selectedClass={meta.selectedClass}
          touchInputEnabled={touchInputEnabled}
          onStart={handleStart}
          onOpenArmory={handleOpenArmory}
          onOpenSurvivors={handleOpenSurvivors}
          onOpenGuide={handleOpenGuide}
          onOpenLeaderboard={handleOpenLeaderboard}
          onToggleMute={handleToggleMute}
        />
      ) : null}

      {hud.state === 'PLAYING' || hud.state === 'WAVE_UPGRADE' || hud.state === 'PAUSED' ? (
        <GameHud
          hud={hud}
          onPause={handlePause}
          onToggleMute={handleToggleMute}
          onToggleMap={handleToggleWorldMap}
          onSkipCutscene={handleSkipCutscene}
        />
      ) : null}

      {showTouchControls ? (
        <TouchControls
          molotovs={hud.molotovs}
          turrets={hud.turrets}
          mines={hud.mines}
          dashReady={hud.dashReady}
          shoveReady={hud.shoveReady}
          reloading={hud.reloading}
          canSwap={hud.slots[0] !== null && hud.slots[1] !== null}
          size={touchSettings.size}
          opacity={touchSettings.opacity}
          onMove={handleTouchMove}
          onAim={handleTouchAim}
          onDash={handleTouchDash}
          onShove={handleTouchShove}
          onMolotov={handleTouchMolotov}
          onTurret={handleTouchTurret}
          onMine={handleTouchMine}
          onReload={handleTouchReload}
          onSwap={handleToggleSwap}
          interactionHint={hud.interactionHint}
          onInteractHold={handleTouchInteract}
        />
      ) : null}

      <ErrorBoundary>
        <Suspense fallback={null}>
        {hud.state === 'WAVE_UPGRADE' ? (
          <UpgradeModal
            wave={hud.wave}
            waveBonus={hud.waveBonus}
            choices={hud.upgradeChoices}
            rerollsLeft={hud.rerollsLeft}
            banishesLeft={hud.banishesLeft}
            onPick={handlePickUpgrade}
            onReroll={handleRerollUpgrades}
            onBanish={handleBanishUpgrade}
          />
        ) : null}

        {hud.worldMapOpen && hud.worldMap && hud.state === 'PLAYING' ? (
          <WorldMapModal
            map={hud.worldMap}
            currentRegion={currentRegion}
            onSailToRegion={(dest) => {
              handleToggleWorldMap();
              handleSailToRegion(dest);
            }}
            onClose={handleToggleWorldMap}
          />
        ) : null}

        {hud.state === 'PAUSED' && !overlayOpen && !crossingTarget ? (
          <PauseModal
            wave={hud.wave}
            score={hud.score}
            kills={hud.kills}
            muted={hud.muted}
            sfxVolume={audioSettings.sfxVolume}
            ambienceVolume={audioSettings.ambienceVolume}
            touchSettings={touchSettings}
            onResume={handlePause}
            onRestart={handleStart}
            onOpenLeaderboard={handleOpenLeaderboard}
            onToggleMute={handleToggleMute}
            onSfxVolumeChange={handleSfxVolumeChange}
            onAmbienceVolumeChange={handleAmbienceVolumeChange}
            onTouchSettingsChange={handleTouchSettingsChange}
            onTitle={handleTitle}
          />
        ) : null}

        {hud.state === 'GAME_OVER' && !overlayOpen ? (
          <GameOverModal
            hud={hud}
            defaultName={lastCallsign}
            savedId={savedRunId}
            onSaveScore={handleSaveScore}
            onPlayAgain={handleStart}
            onOpenArmory={handleOpenArmory}
            onOpenLeaderboard={handleOpenLeaderboard}
            onTitle={handleTitle}
          />
        ) : null}

        {showArmory ? (
          <ArmoryModal
            profile={meta}
            onUnlockOrSelectSkin={handleUnlockOrSelectSkin}
            onClose={() => setShowArmory(false)}
          />
        ) : null}

        {showSurvivors ? (
          <SurvivorSelectModal
            selectedClass={meta.selectedClass}
            onSelectClass={handleSelectClass}
            onClose={() => setShowSurvivors(false)}
          />
        ) : null}

        {showGuide ? (
          <FieldGuideModal
            codex={loadCodex()}
            unlockedAchievements={loadAchievements()}
            onClose={() => setShowGuide(false)}
          />
        ) : null}

        {showLeaderboard ? (
          <LeaderboardPanel
            entries={leaderboard}
            highlightId={savedRunId}
            onClose={() => setShowLeaderboard(false)}
            onClear={handleClearLeaderboard}
          />
        ) : null}

        {showOpeningStory ? (
          <OpeningStoryModal onComplete={handleOpeningComplete} />
        ) : null}

        {showControlsSlide ? (
          <ControlsSlide onComplete={handleControlsComplete} gamepadConnected={gamepadConnected} />
        ) : null}

        {crossingTarget ? (
          <BoatCrossingModal
            fromRegion={currentRegion}
            toRegion={crossingTarget}
            onArrive={handleCrossingArrive}
            onCancel={handleCrossingCancel}
          />
        ) : null}
      </Suspense>
      </ErrorBoundary>
    </main>
  );
}

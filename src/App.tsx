/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { ArmoryModal } from './components/ArmoryModal';
import { FieldGuideModal } from './components/FieldGuideModal';
import { GameHud } from './components/GameHud';
import { GameOverModal } from './components/GameOverModal';
import { LeaderboardPanel } from './components/LeaderboardPanel';
import { PauseModal } from './components/PauseModal';
import { TitleScreen } from './components/TitleScreen';
import { TouchControls } from './components/TouchControls';
import { UpgradeModal } from './components/UpgradeModal';
import { WorldMapModal } from './components/WorldMapModal';
import { gameAudio } from './game/audio';
import { DuskwardEngine } from './game/engine';
import { SURVIVOR_CLASS_MAP } from './game/meta';
import {
  buyMetaUpgrade,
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
  unlockOrSelectStarter,
} from './game/storage';
import type {
  AudioSettings,
  HudSnapshot,
  LeaderboardEntry,
  MetaProfile,
  MetaUpgradeId,
  PerkId,
  SurvivorClassId,
  TouchSettings,
  WeaponId,
} from './game/types';
import { PERKS } from './game/weapons';

const INITIAL_HUD: HudSnapshot = {
  state: 'TITLE_MENU',
  mapId: 'square',
  hp: 100,
  maxHp: 100,
  ammo: 12,
  maxAmmo: 12,
  reloading: false,
  reloadProgress: 1,
  activeReloadWindow: null,
  activeReloadFailed: false,
  empoweredMag: false,
  dashReady: true,
  dashCooldownRatio: 1,
  weaponId: 'pistol',
  weaponName: 'Service Pistol',
  weaponTier: 1,
  slots: [
    { id: 'pistol', name: 'Service Pistol', tier: 1, ammo: 12, maxAmmo: 12, reloading: false, empowered: false },
    null,
  ],
  activeSlot: 0,
  molotovs: 2,
  maxMolotovs: 2,
  molotovCooldownRatio: 1,
  score: 0,
  bestScore: 0,
  wave: 1,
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
  ultCharge: 0,
  ultReady: false,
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
};

function detectTouchDevice(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia?.('(pointer: coarse)').matches ||
    navigator.maxTouchPoints > 0
  );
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
  const [showGuide, setShowGuide] = useState(false);
  const [savedRunId, setSavedRunId] = useState<string | null>(null);
  const [lastCallsign, setLastCallsign] = useState<string>(() => loadLastCallsign());

  useEffect(() => {
    const mq = window.matchMedia?.('(pointer: coarse)');
    if (!mq) return;
    const update = () => setIsTouchDevice(detectTouchDevice());
    mq.addEventListener?.('change', update);
    return () => mq.removeEventListener?.('change', update);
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
    engineRef.current?.startNewGame();
  }, []);

  const handlePause = useCallback(() => {
    engineRef.current?.togglePause();
  }, []);

  const handleTitle = useCallback(() => {
    setShowLeaderboard(false);
    setShowArmory(false);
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

  const handleSwapSlot = useCallback((slot: 0 | 1) => {
    engineRef.current?.swapWeaponSlot(slot);
  }, []);

  const handleToggleSwap = useCallback(() => {
    if (!hud.slots[1]) return;
    const nextSlot: 0 | 1 = hud.activeSlot === 0 ? 1 : 0;
    engineRef.current?.swapWeaponSlot(nextSlot);
  }, [hud.activeSlot, hud.slots]);

  const handlePickUpgrade = useCallback((index: number) => {
    engineRef.current?.selectUpgrade(index);
  }, []);

  const handleOpenArmory = useCallback(() => {
    setShowLeaderboard(false);
    setShowGuide(false);
    setMeta(loadMetaProfile());
    setShowArmory(true);
  }, []);

  const handleOpenGuide = useCallback(() => {
    setShowLeaderboard(false);
    setShowArmory(false);
    setShowGuide(true);
  }, []);

  const handleBuyUpgrade = useCallback((id: MetaUpgradeId) => {
    const next = buyMetaUpgrade(id);
    setMeta(next);
    engineRef.current?.refreshMeta();
  }, []);

  const handleSelectOrUnlockWeapon = useCallback((id: WeaponId) => {
    const next = unlockOrSelectStarter(id);
    setMeta(next);
    engineRef.current?.refreshMeta();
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

  const handleTouchUlt = useCallback(() => {
    engineRef.current?.triggerUltimate();
  }, []);

  const handleTouchShove = useCallback(() => {
    engineRef.current?.triggerShove();
  }, []);

  const handleSkipCutscene = useCallback(() => {
    engineRef.current?.skipCutscene();
  }, []);

  const handleFlare = useCallback(() => {
    engineRef.current?.triggerFlare();
  }, []);

  const handleCycleSquad = useCallback(() => {
    engineRef.current?.cycleSquadStance();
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

  const overlayOpen = showLeaderboard || showArmory || showGuide;
  const showTouchControls =
    hud.state === 'PLAYING' &&
    !overlayOpen &&
    !hud.cutscene &&
    (touchSettings.mode === 'on' || (touchSettings.mode === 'auto' && isTouchDevice));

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
          onStart={handleStart}
          onOpenArmory={handleOpenArmory}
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
          onSwapSlot={handleSwapSlot}
          onShove={handleTouchShove}
          onFlare={handleFlare}
          onCycleSquad={handleCycleSquad}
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
          canSwap={hud.slots[1] !== null}
          ultCharge={hud.ultCharge}
          ultReady={hud.ultReady}
          ultAccent={SURVIVOR_CLASS_MAP[hud.classId].accent}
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
          onUlt={handleTouchUlt}
        />
      ) : null}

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
        <WorldMapModal map={hud.worldMap} onClose={handleToggleWorldMap} />
      ) : null}

      {hud.state === 'PAUSED' && !overlayOpen ? (
        <PauseModal
          wave={hud.wave}
          score={hud.score}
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
          onBuyUpgrade={handleBuyUpgrade}
          onSelectOrUnlockWeapon={handleSelectOrUnlockWeapon}
          onSelectClass={handleSelectClass}
          onClose={() => setShowArmory(false)}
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
    </main>
  );
}

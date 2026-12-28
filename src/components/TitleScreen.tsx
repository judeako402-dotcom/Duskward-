import { BookOpen, Keyboard, Play, Shield, Skull, Trophy, UserRound, Volume2, VolumeX } from 'lucide-react';
import { useEffect, useState } from 'react';
import { SURVIVOR_CLASS_MAP } from '../game/meta';
import { getPickupIconDataUrl } from '../game/pixelArt';
import type { SurvivorClassId } from '../game/types';

interface TitleScreenProps {
  bestScore: number;
  shards: number;
  muted: boolean;
  selectedClass: SurvivorClassId;
  touchInputEnabled: boolean;
  onStart: () => void;
  onOpenArmory: () => void;
  onOpenSurvivors: () => void;
  onOpenGuide: () => void;
  onOpenLeaderboard: () => void;
  onToggleMute: () => void;
}

const KEYBINDS: Array<[string, string]> = [
  ['WASD', 'Move'],
  ['LMB', 'Fire'],
  ['T', 'Shove / Melee'],
  ['Space', 'Dash'],
  ['R', 'Reload'],
  ['Q', 'Swap Slot'],
  ['F', 'Molotov'],
  ['X', 'Decoy Flare'],
  ['C / V', 'Turret / Mine'],
  ['E', 'Interact'],
  ['G', 'Squad Order'],
  ['Tab', 'Sector Map'],
];

const TOUCH_GUIDE: Array<[string, string]> = [
  ['Left stick', 'Move'],
  ['Right stick', 'Aim and fire'],
  ['Sword button', 'Melee shove'],
  ['Flame button', 'Throw Molotov'],
  ['Crosshair buttons', 'Turret / Mine'],
  ['Wind button', 'Dash'],
  ['RLD / swap', 'Reload / weapon swap'],
];

export function TitleScreen({
  bestScore,
  shards,
  muted,
  selectedClass,
  touchInputEnabled,
  onStart,
  onOpenArmory,
  onOpenSurvivors,
  onOpenGuide,
  onOpenLeaderboard,
  onToggleMute,
}: TitleScreenProps) {
  const [showControls, setShowControls] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        onStart();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onStart]);

  const shardIcon = getPickupIconDataUrl('shard');
  const controlHints = touchInputEnabled ? TOUCH_GUIDE : KEYBINDS;

  return (
    <div className="title-screen-layout pointer-events-none fixed inset-0 z-20 flex flex-col items-center justify-between bg-[#0a0d10]/28 px-4 py-5 sm:px-6 sm:py-7">
      {/* Top Bar: Compact translucent stat strip & audio toggle */}
      <div className="title-screen-topbar flex w-full max-w-6xl items-center justify-between gap-2">
        <div className="pixel-panel-hud flex items-center gap-3 px-3 py-1.5">
          <div className="flex items-center gap-1.5">
            <Trophy className="h-3.5 w-3.5 text-[#e0b25c]" />
            <span className="font-num text-[10px] font-semibold tracking-wider text-[#b2ada0] uppercase">Best</span>
            <span className="font-num text-xs font-bold text-[#f2efe4] tabular-nums">
              {bestScore.toLocaleString()}
            </span>
          </div>
          <span className="h-3.5 w-px bg-white/14" />
          <div className="flex items-center gap-1.5">
            <img src={shardIcon} alt="Shards" className="pixelated h-3.5 w-3.5" />
            <span className="font-num text-xs font-bold text-[#e8bc68] tabular-nums">
              {shards.toLocaleString()}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? 'Unmute audio' : 'Mute audio'}
          className="pixel-btn-secondary pointer-events-auto flex h-9 w-9 cursor-pointer items-center justify-center"
        >
          {muted ? (
            <VolumeX className="h-4 w-4 text-[#a8a498]" />
          ) : (
            <Volume2 className="h-4 w-4 text-[#e0b25c]" />
          )}
        </button>
      </div>

      {/* Center Solid Title + Translucent Command Stack */}
      <div className="title-screen-content flex w-full max-w-md flex-col items-center text-center">
        <div className="mb-2.5 flex items-center gap-3">
          <span className="h-px w-10 bg-white/25" />
          <div className="ui-icon-tile h-9 w-9 rounded-full">
            <Skull className="h-4.5 w-4.5" />
          </div>
          <span className="h-px w-10 bg-white/25" />
        </div>

        <h1 className="title-screen-heading font-pixel ui-title text-[clamp(2.65rem,7.5vw,4.6rem)] leading-[0.94] font-bold tracking-[-0.02em] uppercase">
          Duskward
        </h1>

        <div className="mt-2.5 h-[2px] w-44 bg-gradient-to-r from-transparent via-[#e0b25c] to-transparent" />

        <p
          className="title-screen-tagline mt-2.5 mb-5 text-xs font-medium tracking-wide text-[#ece8dc] sm:text-sm"
          style={{ textShadow: '0 2px 10px rgba(0,0,0,0.85)' }}
        >
          Scavenge weapons · Survive escalating waves
        </p>

        <div className="title-screen-menu pixel-panel pointer-events-auto flex w-full max-w-sm flex-col gap-2.5 p-4">
          <button
            type="button"
            onClick={onStart}
            className="pixel-btn-primary font-pixel w-full cursor-pointer py-3 text-base font-bold tracking-[0.08em] uppercase whitespace-nowrap"
          >
            <Play className="h-4 w-4 fill-current" aria-hidden="true" />
            Play
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onOpenArmory}
              className="pixel-btn-secondary font-pixel flex cursor-pointer items-center justify-center gap-1 py-2.5 text-[11px] font-bold tracking-tight uppercase whitespace-nowrap"
            >
              <Shield className="h-3.5 w-3.5 shrink-0 text-[#e0b25c]" />
              Armory
            </button>
            <button
              type="button"
              onClick={onOpenSurvivors}
              className="pixel-btn-secondary font-pixel flex cursor-pointer items-center justify-center gap-1 py-2.5 text-[11px] font-bold tracking-tight uppercase whitespace-nowrap"
            >
              <UserRound className="h-3.5 w-3.5 shrink-0 text-[#69b8ae]" />
              {SURVIVOR_CLASS_MAP[selectedClass].name}
            </button>
            <button
              type="button"
              onClick={onOpenLeaderboard}
              className="pixel-btn-secondary font-pixel flex cursor-pointer items-center justify-center gap-1 py-2.5 text-[11px] font-bold tracking-tight uppercase whitespace-nowrap"
            >
              <Trophy className="h-3.5 w-3.5 shrink-0 text-[#e0b25c]" />
              Scores
            </button>
            <button
              type="button"
              onClick={onOpenGuide}
              className="pixel-btn-secondary font-pixel flex cursor-pointer items-center justify-center gap-1 py-2.5 text-[11px] font-bold tracking-tight uppercase whitespace-nowrap"
            >
              <BookOpen className="h-3.5 w-3.5 shrink-0 text-[#69b8ae]" />
              Guide
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowControls((v) => !v)}
            className="font-num mt-0.5 flex cursor-pointer items-center justify-center gap-1.5 rounded-[4px] border border-white/10 bg-white/[0.03] py-1.5 text-[10px] font-semibold tracking-wider text-[#b9b4a6] uppercase transition-colors hover:border-white/20 hover:text-[#f2efe4]"
          >
            <Keyboard className="h-3 w-3 text-[#e0b25c]" />
            {showControls ? 'Hide Controls' : 'Controls'}
          </button>

          {showControls ? (
            <div className="title-screen-controls ink-well grid grid-cols-2 gap-x-3 gap-y-1.5 p-2.5 text-left">
              {controlHints.map(([key, action]) => (
                <div key={key} className="flex items-center justify-between gap-2 text-[10px]">
                  <span className="font-num font-bold text-[#e8bc68]">{key}</span>
                  <span className="truncate text-[#c8c3b5]">{action}</span>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      </div>

      {/* Uncluttered bottom hint */}
      <div className="title-screen-footer font-num text-[10px] tracking-wider text-[#d8d4c8]/85 uppercase" style={{ textShadow: '0 1px 6px rgba(0,0,0,0.85)' }}>
        {touchInputEnabled ? 'Tap Play to start' : 'Press Enter or Space to start'}
      </div>
    </div>
  );
}

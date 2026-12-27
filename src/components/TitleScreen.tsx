import { BookOpen, Shield, Skull, Trophy, Volume2, VolumeX } from 'lucide-react';
import { useEffect } from 'react';
import { getPickupIconDataUrl } from '../game/pixelArt';

interface TitleScreenProps {
  bestScore: number;
  shards: number;
  muted: boolean;
  onStart: () => void;
  onOpenArmory: () => void;
  onOpenGuide: () => void;
  onOpenLeaderboard: () => void;
  onToggleMute: () => void;
}

export function TitleScreen({
  bestScore,
  shards,
  muted,
  onStart,
  onOpenArmory,
  onOpenGuide,
  onOpenLeaderboard,
  onToggleMute,
}: TitleScreenProps) {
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

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col items-center justify-between px-4 py-5 sm:px-6 sm:py-7">
      {/* Top Bar: Best / Shards pill-free plaque on Left, Mute on Right (Image 3 layout) */}
      <div className="flex w-full max-w-6xl items-center justify-between gap-2">
        <div className="pixel-panel-hud flex items-center gap-3 px-3 py-1.5">
          <div className="flex items-center gap-1.5">
            <Trophy className="h-3.5 w-3.5 text-[#c89643]" />
            <span className="font-num text-[10px] font-bold tracking-wider text-[#9e998b] uppercase">Best</span>
            <span className="font-num text-xs font-bold text-[#ddd9cc] tabular-nums">
              {bestScore.toLocaleString()}
            </span>
          </div>
          <span className="h-3.5 w-px bg-[#3b4240]" />
          <div className="flex items-center gap-1">
            <img src={shardIcon} alt="Shards" className="pixelated h-3.5 w-3.5" />
            <span className="font-num text-xs font-bold text-[#e0b25c] tabular-nums">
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
            <VolumeX className="h-4 w-4 text-[#9e998b]" />
          ) : (
            <Volume2 className="h-4 w-4 text-[#c89643]" />
          )}
        </button>
      </div>

      {/* Center Weathered Command Menu with Restored Original Silkscreen Headline */}
      <div className="flex w-full max-w-lg flex-col items-center text-center">
        <div className="mb-2 flex items-center gap-3 text-[#9e998b]">
          <span className="h-[1.5px] w-12 bg-[#565c5a]" />
          <div className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#c89643] bg-[#1a1d1f]/90 shadow-lg">
            <Skull className="h-5 w-5 text-[#ddd9cc]" />
          </div>
          <span className="h-[1.5px] w-12 bg-[#565c5a]" />
        </div>

        <h1
          className="font-pixel text-[clamp(2.5rem,7.2vw,4.35rem)] leading-[0.95] font-bold tracking-[-0.02em] text-[#e6e1d3] uppercase"
          style={{
            textShadow: '0 4px 0 #101215, 0 8px 26px rgba(0,0,0,0.88)',
          }}
        >
          Duskward
        </h1>

        <div className="mt-2.5 h-[3px] w-52 bg-gradient-to-r from-transparent via-[#c89643] to-transparent" />

        <p
          className="mt-3 mb-6 max-w-sm text-xs font-medium tracking-wide text-[#e0dcd0] sm:text-sm"
          style={{ textShadow: '0 2px 8px rgba(0,0,0,0.95)' }}
        >
          Endless survival · Four sprawling biomes
        </p>

        <div className="pixel-panel pointer-events-auto flex w-full max-w-sm flex-col gap-2.5 p-4">
          <button
            type="button"
            onClick={onStart}
            className="pixel-btn-primary font-pixel w-full cursor-pointer py-3 text-base font-bold tracking-[0.08em] uppercase whitespace-nowrap"
          >
            Play
          </button>

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={onOpenArmory}
              className="pixel-btn-secondary font-pixel flex cursor-pointer items-center justify-center gap-1 py-2.5 text-[11px] font-bold tracking-tight uppercase whitespace-nowrap"
            >
              <Shield className="h-3.5 w-3.5 shrink-0 text-[#c89643]" />
              Armory
            </button>
            <button
              type="button"
              onClick={onOpenGuide}
              className="pixel-btn-secondary font-pixel flex cursor-pointer items-center justify-center gap-1 py-2.5 text-[11px] font-bold tracking-tight uppercase whitespace-nowrap"
            >
              <BookOpen className="h-3.5 w-3.5 shrink-0 text-[#5c9c94]" />
              Guide
            </button>
            <button
              type="button"
              onClick={onOpenLeaderboard}
              className="pixel-btn-secondary font-pixel flex cursor-pointer items-center justify-center gap-1 py-2.5 text-[11px] font-bold tracking-tight uppercase whitespace-nowrap"
            >
              <Trophy className="h-3.5 w-3.5 shrink-0 text-[#c89643]" />
              Scores
            </button>
          </div>
        </div>
      </div>

      {/* Slim Keybind Strip */}
      <div className="pixel-panel-hud px-3.5 py-1.5">
        <p className="font-num text-center text-[10px] tracking-wide text-[#cbc6b8]">
          <span className="hidden sm:inline">
            WASD Move · LMB Fire · T Shove · F Molotov · X Flare · C Turret · V Mine · E Ult · G Squad · Tab Map · Q Swap · Space Dash · R Reload
          </span>
          <span className="sm:hidden">Twin-stick aim · Dash, Shove, Ult, Molotov, Turret & Mine</span>
        </p>
      </div>
    </div>
  );
}

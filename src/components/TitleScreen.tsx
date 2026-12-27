import { BookOpen, Shield, Skull, Trophy, Volume2, VolumeX } from 'lucide-react';
import { useEffect } from 'react';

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

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col items-center justify-between px-5 py-6 sm:px-6 sm:py-9">
      {/* Subtle top-right audio control */}
      <div className="flex w-full max-w-6xl items-center justify-end">
        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? 'Unmute audio' : 'Mute audio'}
          className="pixel-btn-secondary pointer-events-auto flex h-10 w-10 cursor-pointer items-center justify-center"
        >
          {muted ? (
            <VolumeX className="h-4 w-4 text-[#9e998b]" />
          ) : (
            <Volume2 className="h-4 w-4 text-[#c89643]" />
          )}
        </button>
      </div>

      {/* Center Weathered Hand-Inked Command Menu (Image 2 style) */}
      <div className="flex w-full max-w-lg flex-col items-center text-center">
        {/* Emblem crest */}
        <div className="mb-2 flex items-center gap-3 text-[#9e998b]">
          <span className="h-[1.5px] w-12 bg-[#565c5a]" />
          <div className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#c89643] bg-[#1a1d1f]/90 shadow-lg">
            <Skull className="h-5 w-5 text-[#ddd9cc]" />
          </div>
          <span className="h-[1.5px] w-12 bg-[#565c5a]" />
        </div>

        {/* Bold weathered display title */}
        <h1
          className="font-pixel text-[clamp(3.2rem,9vw,5.4rem)] leading-[0.9] font-extrabold tracking-[0.08em] text-[#ddd9cc] uppercase"
          style={{
            textShadow: '0 4px 0 #0e1012, 0 8px 24px rgba(0,0,0,0.85)',
          }}
        >
          Duskward
        </h1>

        <div className="mt-2 h-[3px] w-48 bg-gradient-to-r from-transparent via-[#c89643] to-transparent" />

        <p
          className="mt-3 mb-7 max-w-sm text-xs font-medium tracking-wide text-[#c8c3b5] sm:text-sm"
          style={{ textShadow: '0 2px 8px rgba(0,0,0,0.95)' }}
        >
          Endless randomized world · Four sprawling biomes
          {bestScore > 0 ? (
            <>
              {' · '}
              <span className="font-num font-bold text-[#e0b25c]">Best {bestScore.toLocaleString()}</span>
            </>
          ) : null}
        </p>

        {/* Weathered command plate */}
        <div className="pixel-panel pointer-events-auto flex w-full max-w-sm flex-col gap-2.5 p-4">
          <button
            type="button"
            onClick={onStart}
            className="pixel-btn-primary font-pixel w-full cursor-pointer py-3 text-lg font-extrabold tracking-[0.12em] uppercase whitespace-nowrap"
          >
            Play
          </button>

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={onOpenArmory}
              className="pixel-btn-secondary font-pixel flex cursor-pointer items-center justify-center gap-1.5 py-2.5 text-sm font-bold tracking-wide uppercase whitespace-nowrap"
            >
              <Shield className="h-3.5 w-3.5 text-[#c89643]" />
              Armory
            </button>
            <button
              type="button"
              onClick={onOpenGuide}
              className="pixel-btn-secondary font-pixel flex cursor-pointer items-center justify-center gap-1.5 py-2.5 text-sm font-bold tracking-wide uppercase whitespace-nowrap"
            >
              <BookOpen className="h-3.5 w-3.5 text-[#5c9c94]" />
              Guide
            </button>
            <button
              type="button"
              onClick={onOpenLeaderboard}
              className="pixel-btn-secondary font-pixel flex cursor-pointer items-center justify-center gap-1.5 py-2.5 text-sm font-bold tracking-wide uppercase whitespace-nowrap"
            >
              <Trophy className="h-3.5 w-3.5 text-[#c89643]" />
              Scores
            </button>
          </div>

          <div className="font-num flex items-center justify-between border-t border-[#3b4240] pt-2 text-[10px] text-[#9e998b]">
            <span>Dusk Shards</span>
            <span className="font-bold text-[#e0b25c]">{shards.toLocaleString()}</span>
          </div>
        </div>
      </div>

      {/* Minimal keybind legend */}
      <p
        className="font-num text-center text-[10px] tracking-wide text-[#bdb8aa] sm:text-[11px]"
        style={{ textShadow: '0 2px 6px rgba(0,0,0,0.95)' }}
      >
        <span className="hidden sm:inline">
          WASD Move · LMB Fire · F Molotov · C Turret · V Mine · E Ult · Q Swap · Space Dash · R Reload · Esc Pause
        </span>
        <span className="sm:hidden">Twin-stick aim · Dash, Ult, Molotov, Turret & Mine controls</span>
      </p>
    </div>
  );
}

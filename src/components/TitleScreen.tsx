import { BookOpen, Trophy, Volume2, VolumeX } from 'lucide-react';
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
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col items-center justify-between px-5 py-6 sm:px-6 sm:py-10">
      <div className="flex w-full max-w-6xl items-center justify-end">
        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? 'Unmute audio' : 'Mute audio'}
          className="pixel-btn-secondary pointer-events-auto flex h-10 w-10 cursor-pointer items-center justify-center rounded-sm"
        >
          {muted ? <VolumeX className="h-4 w-4 text-[#9aa3ba]" /> : <Volume2 className="h-4 w-4 text-[#f5a623]" />}
        </button>
      </div>

      <div className="flex w-full max-w-2xl flex-col items-center text-center">
        <div
          className="mb-3 flex items-center justify-center"
          style={{ filter: 'drop-shadow(0 6px 0 rgba(10,12,18,0.85))' }}
        >
          <svg
            width="420"
            height="92"
            viewBox="0 0 420 92"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="h-auto w-[min(86vw,460px)]"
            role="img"
            aria-label="Duskward"
          >
            <rect x="200" y="2" width="20" height="4" fill="#475c4b" />
            <rect x="204" y="6" width="12" height="12" fill="#f5a623" stroke="#141722" strokeWidth="2" />
            <rect x="207" y="9" width="6" height="6" fill="#fff1c2" />
            <rect x="132" y="11" width="62" height="2" fill="#596485" />
            <rect x="226" y="11" width="62" height="2" fill="#596485" />
            <text
              x="210"
              y="72"
              textAnchor="middle"
              fill="#141722"
              fontFamily="Silkscreen, monospace"
              fontWeight="700"
              fontSize="56"
              letterSpacing="4"
              dx="4"
              dy="4"
            >
              DUSKWARD
            </text>
            <text
              x="210"
              y="72"
              textAnchor="middle"
              fill="#eef0f6"
              stroke="#141722"
              strokeWidth="4"
              paintOrder="stroke fill"
              fontFamily="Silkscreen, monospace"
              fontWeight="700"
              fontSize="56"
              letterSpacing="4"
            >
              DUSKWARD
            </text>
            <rect x="86" y="83" width="248" height="4" fill="#f5a623" />
            <rect x="86" y="87" width="248" height="2" fill="#9c5a10" />
          </svg>
        </div>

        <p
          className="mb-7 max-w-md text-xs font-medium text-[#d6dbea] sm:text-sm"
          style={{ textShadow: '0 2px 6px rgba(0,0,0,0.9)' }}
        >
          Four connected biomes. Random drop every run.
          {bestScore > 0 ? (
            <>
              {' '}
              <span className="text-[#9aa3ba]">·</span>{' '}
              <span className="font-pixel text-xs text-[#ffd166]">Best {bestScore.toLocaleString()}</span>
            </>
          ) : null}
        </p>

        <div className="pointer-events-auto grid w-full max-w-sm grid-cols-2 gap-3 sm:flex sm:w-auto sm:max-w-none sm:flex-wrap sm:items-center sm:justify-center">
          <button
            type="button"
            onClick={onStart}
            className="pixel-btn-primary font-pixel col-span-2 cursor-pointer px-8 py-3.5 text-sm font-bold tracking-wider whitespace-nowrap sm:col-span-1 sm:min-w-[148px]"
          >
            Play
          </button>
          <button
            type="button"
            onClick={onOpenArmory}
            className="pixel-btn-secondary font-pixel col-span-2 cursor-pointer px-5 py-3.5 text-xs font-bold tracking-wide whitespace-nowrap sm:col-span-1 sm:min-w-[136px]"
          >
            Armory ({shards})
          </button>
          <button
            type="button"
            onClick={onOpenGuide}
            className="pixel-btn-secondary font-pixel flex cursor-pointer items-center justify-center gap-2 px-4 py-3 text-xs font-bold tracking-wide whitespace-nowrap sm:min-w-[126px] sm:px-5 sm:py-3.5"
          >
            <BookOpen className="h-4 w-4 text-[#7ce8da]" />
            Guide
          </button>
          <button
            type="button"
            onClick={onOpenLeaderboard}
            className="pixel-btn-secondary font-pixel flex cursor-pointer items-center justify-center gap-2 px-4 py-3 text-xs font-bold tracking-wide whitespace-nowrap sm:min-w-[126px] sm:px-5 sm:py-3.5"
          >
            <Trophy className="h-4 w-4 text-[#f5a623]" />
            Scores
          </button>
        </div>
      </div>

      <p
        className="text-center font-sans text-[11px] font-medium tracking-wide text-[#cfd5e6] sm:text-xs"
        style={{ textShadow: '0 2px 6px rgba(0,0,0,0.95)' }}
      >
        <span className="hidden sm:inline">
          WASD Move · LMB Fire · RMB / F Molotov · E Ult · Q Swap · Space Dash · R Reload · Esc Pause
        </span>
        <span className="sm:hidden">Twin-stick aim · Dash, Ult, Molotov & Reload controls</span>
      </p>
    </div>
  );
}

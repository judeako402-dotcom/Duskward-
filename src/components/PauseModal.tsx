import { Trophy, Volume2, VolumeX } from 'lucide-react';
import type { TouchMode } from '../game/types';

interface PauseModalProps {
  wave: number;
  score: number;
  muted: boolean;
  sfxVolume: number;
  ambienceVolume: number;
  touchMode: TouchMode;
  onResume: () => void;
  onRestart: () => void;
  onOpenLeaderboard: () => void;
  onToggleMute: () => void;
  onSfxVolumeChange: (vol: number) => void;
  onAmbienceVolumeChange: (vol: number) => void;
  onTouchModeChange: (mode: TouchMode) => void;
  onTitle: () => void;
}

const TOUCH_OPTIONS: Array<{ value: TouchMode; label: string }> = [
  { value: 'auto', label: 'Auto' },
  { value: 'on', label: 'On' },
  { value: 'off', label: 'Off' },
];

export function PauseModal({
  wave,
  score,
  muted,
  sfxVolume,
  ambienceVolume,
  touchMode,
  onResume,
  onRestart,
  onOpenLeaderboard,
  onToggleMute,
  onSfxVolumeChange,
  onAmbienceVolumeChange,
  onTouchModeChange,
  onTitle,
}: PauseModalProps) {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0d1018]/72 px-4 py-6">
      <div className="pixel-panel flex max-h-[92vh] w-full max-w-sm flex-col items-center overflow-y-auto px-7 py-6 text-center">
        <h2 className="font-pixel mb-1 text-xl font-bold text-[#eef0f6]">Paused</h2>
        <p className="mb-5 text-xs text-[#9aa3ba] tabular-nums">
          Wave {wave} · Score {score.toLocaleString()}
        </p>

        <div className="mb-5 flex w-full flex-col gap-3.5 border-y border-[#2d354c] py-4 text-left">
          <label className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[#cfd6ea]">SFX Volume</span>
              <span className="font-pixel text-[11px] tabular-nums text-[#ffd166]">
                {Math.round(sfxVolume * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={Math.round(sfxVolume * 100)}
              onChange={(e) => onSfxVolumeChange(Number(e.target.value) / 100)}
              className="h-2 w-full cursor-pointer accent-[#f5a623]"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[#cfd6ea]">Ambience Volume</span>
              <span className="font-pixel text-[11px] tabular-nums text-[#7ce8da]">
                {Math.round(ambienceVolume * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={Math.round(ambienceVolume * 100)}
              onChange={(e) => onAmbienceVolumeChange(Number(e.target.value) / 100)}
              className="h-2 w-full cursor-pointer accent-[#45c4b0]"
            />
          </label>

          <div className="flex items-center justify-between gap-2 pt-0.5">
            <span className="text-xs font-medium text-[#cfd6ea]">Touch Controls</span>
            <div className="inline-flex rounded-xs border border-[#3a425c] bg-[#121622] p-0.5">
              {TOUCH_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onTouchModeChange(opt.value)}
                  className={`font-pixel cursor-pointer rounded-xs px-2.5 py-1 text-[10px] font-bold transition-colors ${
                    touchMode === opt.value
                      ? 'bg-[#f5a623] text-[#141722]'
                      : 'text-[#9aa3ba] hover:text-[#eef0f6]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex w-full flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="pixel-btn-primary font-pixel w-full cursor-pointer py-3 text-xs font-bold whitespace-nowrap"
          >
            Resume
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="pixel-btn-secondary font-pixel w-full cursor-pointer py-2.5 text-xs font-bold whitespace-nowrap"
          >
            Restart
          </button>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onOpenLeaderboard}
              className="pixel-btn-secondary font-pixel flex w-full cursor-pointer items-center justify-center gap-1.5 py-2.5 text-[11px] font-bold whitespace-nowrap"
            >
              <Trophy className="h-3.5 w-3.5 text-[#f5a623]" />
              Scores
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              className="pixel-btn-secondary flex w-full cursor-pointer items-center justify-center gap-1.5 py-2.5 text-xs font-semibold whitespace-nowrap"
            >
              {muted ? <VolumeX className="h-4 w-4 text-[#9aa3ba]" /> : <Volume2 className="h-4 w-4 text-[#f5a623]" />}
              {muted ? 'Unmute' : 'Mute'}
            </button>
          </div>
          <button
            type="button"
            onClick={onTitle}
            className="mt-1 cursor-pointer py-1.5 text-xs font-medium text-[#9aa3ba] transition-colors hover:text-[#eef0f6]"
          >
            Return to Title
          </button>
        </div>
      </div>
    </div>
  );
}

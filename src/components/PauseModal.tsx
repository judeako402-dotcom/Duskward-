import { Trophy, Volume2, VolumeX } from 'lucide-react';
import type { TouchMode, TouchSettings } from '../game/types';

interface PauseModalProps {
  wave: number;
  score: number;
  muted: boolean;
  sfxVolume: number;
  ambienceVolume: number;
  touchSettings: TouchSettings;
  onResume: () => void;
  onRestart: () => void;
  onOpenLeaderboard: () => void;
  onToggleMute: () => void;
  onSfxVolumeChange: (vol: number) => void;
  onAmbienceVolumeChange: (vol: number) => void;
  onTouchSettingsChange: (patch: Partial<TouchSettings>) => void;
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
  touchSettings,
  onResume,
  onRestart,
  onOpenLeaderboard,
  onToggleMute,
  onSfxVolumeChange,
  onAmbienceVolumeChange,
  onTouchSettingsChange,
  onTitle,
}: PauseModalProps) {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0c0f10]/78 px-4 py-6 backdrop-blur-[2px]">
      <div className="pixel-panel flex max-h-[92vh] w-full max-w-sm flex-col items-center overflow-y-auto px-7 py-6 text-center">
        <h2 className="font-pixel mb-0.5 text-2xl font-extrabold tracking-wider text-[#ddd9cc] uppercase">
          Paused
        </h2>
        <p className="font-num mb-4 text-xs text-[#9e998b] tabular-nums">
          Wave {wave} · Score {score.toLocaleString()}
        </p>

        <div className="mb-5 flex w-full flex-col gap-3 border-y border-[#3b4240] py-4 text-left">
          <label className="flex flex-col gap-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[#c8c3b5]">SFX Volume</span>
              <span className="font-num text-[11px] font-bold tabular-nums text-[#e0b25c]">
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
              className="h-2 w-full cursor-pointer accent-[#c89643]"
            />
          </label>

          <label className="flex flex-col gap-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[#c8c3b5]">Ambience Volume</span>
              <span className="font-num text-[11px] font-bold tabular-nums text-[#6eb0a8]">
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
              className="h-2 w-full cursor-pointer accent-[#4d8c85]"
            />
          </label>

          <div className="flex items-center justify-between gap-2 pt-1">
            <span className="text-xs font-medium text-[#c8c3b5]">Touch Controls</span>
            <div className="ink-well inline-flex p-0.5">
              {TOUCH_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onTouchSettingsChange({ mode: opt.value })}
                  className={`font-num cursor-pointer rounded-[2px] px-2.5 py-1 text-[10px] font-bold uppercase transition-colors ${
                    touchSettings.mode === opt.value
                      ? 'bg-[#c89643] text-[#161410]'
                      : 'text-[#9e998b] hover:text-[#ddd9cc]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#c8c3b5]">Touch Aim Assist</span>
            <button
              type="button"
              onClick={() => onTouchSettingsChange({ aimAssist: !touchSettings.aimAssist })}
              className={`font-num cursor-pointer rounded-[2px] border px-3 py-1 text-[10px] font-bold uppercase transition-colors ${
                touchSettings.aimAssist
                  ? 'border-[#4d8c85] bg-[#192928] text-[#7ec4bc]'
                  : 'border-[#3d4442] bg-[#141719] text-[#8a8679]'
              }`}
            >
              {touchSettings.aimAssist ? 'On' : 'Off'}
            </button>
          </div>

          <label className="flex flex-col gap-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[#c8c3b5]">Touch Button Size</span>
              <span className="font-num text-[11px] tabular-nums text-[#ddd9cc]">
                {Math.round(touchSettings.size * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={75}
              max={135}
              step={5}
              value={Math.round(touchSettings.size * 100)}
              onChange={(e) => onTouchSettingsChange({ size: Number(e.target.value) / 100 })}
              className="h-2 w-full cursor-pointer accent-[#c89643]"
            />
          </label>

          <label className="flex flex-col gap-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[#c8c3b5]">Touch Opacity</span>
              <span className="font-num text-[11px] tabular-nums text-[#ddd9cc]">
                {Math.round(touchSettings.opacity * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={35}
              max={100}
              step={5}
              value={Math.round(touchSettings.opacity * 100)}
              onChange={(e) => onTouchSettingsChange({ opacity: Number(e.target.value) / 100 })}
              className="h-2 w-full cursor-pointer accent-[#4d8c85]"
            />
          </label>
        </div>

        <div className="flex w-full flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="pixel-btn-primary font-pixel w-full cursor-pointer py-2.5 text-base font-extrabold tracking-wider uppercase whitespace-nowrap"
          >
            Resume
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="pixel-btn-secondary font-pixel w-full cursor-pointer py-2 text-sm font-bold tracking-wider uppercase whitespace-nowrap"
          >
            Restart
          </button>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onOpenLeaderboard}
              className="pixel-btn-secondary font-pixel flex w-full cursor-pointer items-center justify-center gap-1.5 py-2 text-sm font-bold tracking-wide uppercase whitespace-nowrap"
            >
              <Trophy className="h-3.5 w-3.5 text-[#c89643]" />
              Scores
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              className="pixel-btn-secondary font-pixel flex w-full cursor-pointer items-center justify-center gap-1.5 py-2 text-sm font-bold tracking-wide uppercase whitespace-nowrap"
            >
              {muted ? (
                <VolumeX className="h-4 w-4 text-[#8a8679]" />
              ) : (
                <Volume2 className="h-4 w-4 text-[#c89643]" />
              )}
              {muted ? 'Unmute' : 'Mute'}
            </button>
          </div>
          <button
            type="button"
            onClick={onTitle}
            className="mt-1 cursor-pointer py-1.5 text-xs font-medium text-[#9e998b] transition-colors hover:text-[#ddd9cc]"
          >
            Return to Title
          </button>
        </div>
      </div>
    </div>
  );
}

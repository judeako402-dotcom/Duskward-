import { House, Play, RotateCcw, Trophy, Volume2, VolumeX } from 'lucide-react';
import type { TouchMode, TouchSettings } from '../game/types';

interface PauseModalProps {
  wave: number;
  score: number;
  kills?: number;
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
  kills = 0,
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
    <div className="modal-backdrop fixed inset-0 z-30 flex items-center justify-center px-4 py-4">
      <div className="pixel-panel flex w-full max-w-md flex-col gap-4 px-5 py-5 sm:px-6">
        {/* 1. Solid Opaque Header + Compact Run Summary Strip */}
        <div className="flex flex-col gap-2.5 text-center">
          <h2 className="font-pixel ui-title text-2xl font-bold tracking-wider uppercase sm:text-[1.7rem]">
            Paused
          </h2>
          <div className="grid grid-cols-3 gap-2">
            <div className="ui-stat-card text-center">
              <div className="font-num text-[9px] font-semibold tracking-wider text-[#9e998b] uppercase">Wave</div>
              <div className="font-num text-sm font-bold text-[#f2efe4] tabular-nums">{wave}</div>
            </div>
            <div className="ui-stat-card text-center">
              <div className="font-num text-[9px] font-semibold tracking-wider text-[#9e998b] uppercase">Score</div>
              <div className="font-num text-sm font-bold text-[#e8bc68] tabular-nums">
                {score.toLocaleString()}
              </div>
            </div>
            <div className="ui-stat-card text-center">
              <div className="font-num text-[9px] font-semibold tracking-wider text-[#9e998b] uppercase">Kills</div>
              <div className="font-num text-sm font-bold text-[#f2efe4] tabular-nums">{kills}</div>
            </div>
          </div>
        </div>

        {/* 2. Primary Actions */}
        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={onResume}
            className="pixel-btn-primary font-pixel flex w-full cursor-pointer items-center justify-center gap-2 py-2.5 text-sm font-bold tracking-wider uppercase whitespace-nowrap sm:text-base"
          >
            <Play className="h-4 w-4 fill-current" />
            Resume
          </button>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onRestart}
              className="pixel-btn-secondary font-pixel flex cursor-pointer items-center justify-center gap-1.5 py-2 text-xs font-bold tracking-wide uppercase whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5 text-[#c8c3b5]" />
              Restart
            </button>
            <button
              type="button"
              onClick={onOpenLeaderboard}
              className="pixel-btn-secondary font-pixel flex cursor-pointer items-center justify-center gap-1.5 py-2 text-xs font-bold tracking-wide uppercase whitespace-nowrap"
            >
              <Trophy className="h-3.5 w-3.5 text-[#e0b25c]" />
              Scores
            </button>
          </div>
        </div>

        {/* 3. Audio & Touch Settings (Compact Aligned Grid) */}
        <div className="ui-card flex flex-col gap-2.5 p-3 text-left">
          <div className="flex items-center justify-between gap-2">
            <span className="font-num text-[10px] font-semibold tracking-wider text-[#b2ada0] uppercase">
              Audio &amp; Touch
            </span>
            <button
              type="button"
              onClick={onToggleMute}
              className={`font-num flex cursor-pointer items-center gap-1.5 rounded-[4px] border px-2.5 py-1 text-[10px] font-bold uppercase transition-colors ${
                muted
                  ? 'border-[#cf5c51]/60 bg-[#3a1d1b]/75 text-[#ffb6ae]'
                  : 'border-white/16 bg-white/[0.04] text-[#e8bc68] hover:border-[#e0b25c]/50'
              }`}
            >
              {muted ? <VolumeX className="h-3 w-3" /> : <Volume2 className="h-3 w-3" />}
              {muted ? 'Muted' : 'Mute'}
            </button>
          </div>

          <div className="grid grid-cols-2 gap-x-3 gap-y-2.5">
            <label className="flex flex-col gap-1">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-[#c8c3b5]">SFX</span>
                <span className="font-num text-[10px] font-bold tabular-nums text-[#e8bc68]">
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
                className="ui-range ui-range--amber"
              />
            </label>

            <label className="flex flex-col gap-1">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-[#c8c3b5]">Ambience</span>
                <span className="font-num text-[10px] font-bold tabular-nums text-[#72c2b8]">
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
                className="ui-range ui-range--teal"
              />
            </label>

            <div className="flex items-center justify-between gap-1.5">
              <span className="text-[11px] text-[#c8c3b5]">Touch</span>
              <div className="ink-well inline-flex p-0.5">
                {TOUCH_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => onTouchSettingsChange({ mode: opt.value })}
                    className={`font-num cursor-pointer rounded-[2px] px-1.5 py-0.5 text-[9px] font-bold uppercase transition-colors ${
                      touchSettings.mode === opt.value
                        ? 'bg-[#d8a54e] text-[#14120e]'
                        : 'text-[#9e998b] hover:text-[#f2efe4]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-1.5">
              <span className="text-[11px] text-[#c8c3b5]">Aim Assist</span>
              <button
                type="button"
                onClick={() => onTouchSettingsChange({ aimAssist: !touchSettings.aimAssist })}
                className={`font-num cursor-pointer rounded-[3px] border px-2.5 py-0.5 text-[9px] font-bold uppercase transition-colors ${
                  touchSettings.aimAssist
                    ? 'border-[#589e96]/70 bg-[#192c2a]/80 text-[#86d6cc]'
                    : 'border-white/14 bg-white/[0.03] text-[#9e998b]'
                }`}
              >
                {touchSettings.aimAssist ? 'On' : 'Off'}
              </button>
            </div>

            <label className="flex flex-col gap-1">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-[#c8c3b5]">Btn Size</span>
                <span className="font-num text-[10px] tabular-nums text-[#f2efe4]">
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
                className="ui-range ui-range--amber"
              />
            </label>

            <label className="flex flex-col gap-1">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-[#c8c3b5]">Opacity</span>
                <span className="font-num text-[10px] tabular-nums text-[#f2efe4]">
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
                className="ui-range ui-range--teal"
              />
            </label>
          </div>
        </div>

        <button
          type="button"
          onClick={onTitle}
          className="pixel-btn-secondary font-pixel w-full cursor-pointer py-2 text-xs font-bold tracking-wide uppercase"
        >
          <House className="h-3.5 w-3.5" aria-hidden="true" />
          Return to Title
        </button>
      </div>
    </div>
  );
}

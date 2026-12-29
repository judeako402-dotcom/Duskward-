import {
  AlertTriangle,
  Crosshair,
  Heart,
  Map as MapIcon,
  Pause,
  Radio,
  Skull,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { HudSnapshot } from '../game/types';
import { WEAPON_RARITIES } from '../game/weapons';

interface GameHudProps {
  hud: HudSnapshot;
  onPause: () => void;
  onToggleMute: () => void;
  onToggleMap: () => void;
  onSkipCutscene: () => void;
}

export function GameHud({
  hud,
  onPause,
  onToggleMute,
  onToggleMap,
  onSkipCutscene,
}: GameHudProps) {
  const hpRatio = Math.max(0, Math.min(1, hud.hp / Math.max(1, hud.maxHp)));
  const threatRatio = Math.max(0, Math.min(1, hud.waveThreat));
  const quotaText = `${Math.min(hud.waveKills, hud.waveKillTarget)}/${hud.waveKillTarget}`;
  const ammoRatio = hud.unarmed
    ? 0
    : hud.reloading
      ? Math.max(0, Math.min(1, hud.reloadProgress))
      : Math.max(0, Math.min(1, hud.ammo / Math.max(1, hud.maxAmmo)));
  const isEmpty = !hud.unarmed && hud.ammo <= 0 && hud.reserveAmmo <= 0;

  const threatFill =
    hud.waveMutationTier >= 3
      ? '#d44545'
      : hud.waveMutationTier === 2
        ? '#c75dd4'
        : hud.waveMutationTier === 1
          ? '#d99636'
          : '#86995c';

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-2.5 sm:p-3.5">
      {/* Subtle low-HP crimson edge vignette & heartbeat pulse */}
      {hud.lowHp ? (
        <div
          aria-hidden="true"
          className="low-hp-vignette pointer-events-none fixed inset-0 -z-10"
        />
      ) : null}

      {/* Top Row — Minimal Essential Combat HUD */}
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-2 gap-y-1 sm:flex sm:justify-between sm:gap-3">
        {/* Top-Left: HP + Finite Ammo */}
        <div
          className={`pixel-panel-hud pixel-panel-hud--frameless flex min-w-[168px] flex-col gap-1.5 px-2.5 py-2 sm:min-w-[216px] sm:px-3 ${
            hud.playerHitFlash > 0 ? 'pixel-panel-hud--hit' : ''
          }`}
        >
          {/* Health Bar */}
          <div className="flex items-center gap-2">
            <Heart
              className={`h-3.5 w-3.5 shrink-0 ${
                hud.lowHp ? 'animate-pulse text-[#f05a4f]' : 'text-[#c9594e]'
              }`}
            />
            <span className="font-num w-7 shrink-0 text-[9px] font-bold tracking-wide text-[#59645f] uppercase">
              HP
            </span>
            <div
              className="ui-meter h-2.5 flex-1"
              role="progressbar"
              aria-label="Health"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(hpRatio * 100)}
            >
              <div
                className="ui-meter__fill"
                style={{
                  width: `${hpRatio * 100}%`,
                  backgroundColor: hud.lowHp ? '#e04f42' : '#c45b4e',
                }}
              />
            </div>
            <span
              className={`font-num w-[50px] shrink-0 text-right text-[10px] font-bold leading-none tabular-nums ${
                hud.lowHp ? 'text-[#f58a80]' : 'text-[#e2ded1]'
              }`}
            >
              {hud.hp}/{hud.maxHp}
            </span>
          </div>

          {/* Finite Ammo or Unarmed Indicator */}
          <div className="flex items-center gap-2">
            <Crosshair
              className={`h-3.5 w-3.5 shrink-0 ${
                hud.unarmed
                  ? 'text-[#9e998b]'
                  : isEmpty
                    ? 'animate-pulse text-[#f05a4f]'
                    : 'text-[#d9a74c]'
              }`}
            />
            <span className="font-num w-7 shrink-0 text-[9px] font-bold tracking-wide text-[#59645f] uppercase">
              {hud.unarmed ? 'Melee' : 'Ammo'}
            </span>
            {hud.unarmed ? (
              <div className="flex flex-1 items-center justify-between text-[10px] leading-none">
                <span className="font-pixel font-bold tracking-wide text-[#c8c3b5] uppercase">
                  Unarmed
                </span>
                <span className="font-num text-[9px] font-bold tracking-wider text-[#9e998b] uppercase">
                  Push [LMB]
                </span>
              </div>
            ) : (
              <>
                <div
                  className="ui-meter h-2 flex-1"
                  role="progressbar"
                  aria-label="Magazine ammunition"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(ammoRatio * 100)}
                >
                  <div
                    className="ui-meter__fill"
                    style={{
                      width: `${ammoRatio * 100}%`,
                      backgroundColor: hud.reloading
                        ? '#b8b4a6'
                        : isEmpty
                          ? '#992d2d'
                          : '#d49d44',
                    }}
                  />
                </div>
                <span
                  className={`font-num w-[50px] shrink-0 text-right text-[10px] font-bold leading-none tabular-nums ${
                    isEmpty
                      ? 'animate-pulse text-[#f06e62]'
                      : hud.reloading
                        ? 'text-[#cfcbb8]'
                        : 'text-[#e6ba63]'
                  }`}
                >
                  {hud.reloading ? 'RLD' : isEmpty ? 'EMPTY' : `${hud.ammo}/${hud.reserveAmmo}`}
                </span>
              </>
            )}
          </div>
          {!hud.unarmed ? (
            <div
              className="font-num truncate border-t border-[#26332f]/10 pt-1 text-[9px] font-bold leading-none tracking-wide uppercase"
              style={{
                color: hud.weaponRarity
                  ? `color-mix(in srgb, ${WEAPON_RARITIES[hud.weaponRarity].color} 68%, #26332f)`
                  : '#59645f',
              }}
            >
              {hud.weaponRarity && hud.weaponRarity !== 'common'
                ? `${WEAPON_RARITIES[hud.weaponRarity].label} ${hud.weaponName}`
                : hud.weaponName}
            </div>
          ) : null}
        </div>

        {/* Top-Center: Wave + Threat Escalation Bar */}
        <div className="col-span-2 row-start-2 flex flex-col items-center gap-1.5 sm:col-auto sm:row-auto">
          <div className="pixel-panel-hud pixel-panel-hud--frameless flex min-w-[168px] flex-col gap-1 px-3 py-1.5 sm:min-w-[210px]">
            <div className="flex items-center justify-between gap-3 whitespace-nowrap">
              <span className="font-pixel text-xs font-bold leading-none text-[#e0b25c] sm:text-sm">
                WAVE {hud.wave}
              </span>
              <span className="font-num text-[10px] font-bold leading-none text-[#c8c3b5] tabular-nums">
                {quotaText}
              </span>
            </div>
            <div
              className="ui-meter h-2 w-full"
              role="progressbar"
              aria-label="Wave threat"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(threatRatio * 100)}
            >
              <div
                className="ui-meter__fill"
                style={{
                  width: `${threatRatio * 100}%`,
                  backgroundColor: threatFill,
                }}
              />
            </div>
            <div className="flex items-center justify-between text-[8px] leading-none tracking-wider uppercase">
              <span
                className="font-num font-bold"
                style={{
                  color: hud.waveMutationTier > 0
                    ? `color-mix(in srgb, ${threatFill} 68%, #26332f)`
                    : '#59645f',
                }}
              >
                {hud.waveMutationTier > 0 ? `Mutating T${hud.waveMutationTier}` : 'Threat'}
              </span>
              <span className="font-num font-bold text-[#9e998b] tabular-nums">
                {Math.round(threatRatio * 100)}%
              </span>
            </div>
          </div>

          {hud.holdoutProgress !== null && hud.holdoutLabel ? (
            <div className="pixel-panel-hud flex min-w-[180px] flex-col gap-1 border-[#e0b25c]/80 px-3 py-1">
              <div className="flex items-center justify-between gap-2 text-[9px] leading-none">
                <span className="font-pixel flex items-center gap-1 font-bold tracking-wider text-[#e0b25c] uppercase">
                  <Radio className="h-3 w-3 animate-pulse" />
                  {hud.holdoutLabel}
                </span>
                <span className="font-num font-bold text-[#ddd9cc] tabular-nums">
                  {Math.round(hud.holdoutProgress * 100)}%
                </span>
              </div>
              <div
                className="ui-meter h-1.5 w-full"
                role="progressbar"
                aria-label="Holdout progress"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(hud.holdoutProgress * 100)}
              >
                <div
                  className="ui-meter__fill bg-[#e0b25c]"
                  style={{ width: `${Math.max(0, Math.min(1, hud.holdoutProgress)) * 100}%` }}
                />
              </div>
            </div>
          ) : null}

          {hud.mapEventLabel ? (
            <div className="ink-banner-warn flex items-center gap-1.5 px-2.5 py-0.5">
              <AlertTriangle className="h-3 w-3 text-[#e0b25c]" />
              <span className="font-num text-[9px] font-bold tracking-wider text-[#efe2c2] uppercase">
                {hud.mapEventLabel}
              </span>
            </div>
          ) : null}

          {hud.toast ? (
            <div className="pixel-panel-hud px-3 py-1 text-center">
              <div
                className="font-pixel text-[10px] font-bold tracking-wide uppercase"
                style={{ color: `color-mix(in srgb, ${hud.toast.accent} 68%, #26332f)` }}
              >
                {hud.toast.title}
              </div>
              <div className="text-[9px] text-[#b9b4a6]">{hud.toast.subtitle}</div>
            </div>
          ) : null}
        </div>

        {/* Top-Right: Map Icon + Pause + Mute */}
        <div className="pointer-events-auto col-start-2 row-start-1 flex items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleMap}
            title="Sector Map (Tab)"
            aria-label="Toggle world map"
            className={`pixel-btn-secondary flex h-8 w-8 cursor-pointer items-center justify-center sm:h-9 sm:w-9 ${
              hud.worldMapOpen ? 'border-[#e0b25c]' : ''
            }`}
            aria-pressed={hud.worldMapOpen}
          >
            <MapIcon className={`h-4 w-4 ${hud.worldMapOpen ? 'text-[#e0b25c]' : 'text-[#7ab3a8]'}`} />
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={hud.muted ? 'Unmute audio' : 'Mute audio'}
            className="pixel-btn-secondary flex h-8 w-8 cursor-pointer items-center justify-center sm:h-9 sm:w-9"
          >
            {hud.muted ? (
              <VolumeX className="h-4 w-4 text-[#8a8679]" />
            ) : (
              <Volume2 className="h-4 w-4 text-[#c89643]" />
            )}
          </button>
          <button
            type="button"
            onClick={onPause}
            aria-label="Pause game"
            className="pixel-btn-secondary flex h-8 w-8 cursor-pointer items-center justify-center sm:h-9 sm:w-9"
          >
            <Pause className="h-4 w-4 text-[#ddd9cc]" />
          </button>
        </div>
      </div>

      {/* Bottom Row — Contextual Boss Bar Only */}
      <div className="flex items-end justify-center">
        {hud.bossHpRatio !== null && hud.bossName ? (
          <div className="ink-banner-danger w-full max-w-md px-4 py-2">
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="font-pixel flex items-center gap-1.5 text-xs font-bold tracking-wider text-[#f5dcd8] uppercase">
                <Skull className="h-3.5 w-3.5 text-[#e06a5e]" />
                {hud.bossName}
              </span>
              <span className="font-num text-[11px] font-bold text-[#e6c9c5] tabular-nums">
                {Math.ceil(hud.bossHpRatio * 100)}%
              </span>
            </div>
            <div
              className="ui-meter h-2.5 w-full"
              role="progressbar"
              aria-label={`${hud.bossName} health`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(hud.bossHpRatio * 100)}
            >
              <div
                className="ui-meter__fill bg-gradient-to-r from-[#8c2d25] to-[#d4574c]"
                style={{ width: `${hud.bossHpRatio * 100}%` }}
              />
            </div>
          </div>
        ) : null}
      </div>

      {hud.interactionHint ? (
        <div className="pointer-events-none fixed bottom-20 left-1/2 -translate-x-1/2 rounded border border-white/15 bg-[#11181a]/65 px-3 py-1.5 text-center text-[#ece9df] shadow-sm backdrop-blur-sm sm:bottom-5">
          <span className="font-num text-[9px] font-bold tracking-wider uppercase">
            {hud.interactionHint === 'search' ? 'Hold E · Search' : 'Hold E · Swap weapon'}
          </span>
        </div>
      ) : null}

      {/* Boss Finisher Slow-Motion Kill Cam Banner */}
      {hud.killCamText ? (
        <div className="pointer-events-none fixed inset-0 z-30 flex items-center justify-center">
          <div className="ui-card border-y border-[#765617]/40 px-10 py-3 text-center shadow-2xl backdrop-blur-sm">
            <div className="font-pixel animate-pulse text-2xl font-bold tracking-[0.16em] text-[#765617] uppercase sm:text-4xl">
              {hud.killCamText}
            </div>
          </div>
        </div>
      ) : null}

      {/* Dramatic Boss & Evolution Cutscene Letterbox Overlay */}
      {hud.cutscene ? (
        <button
          type="button"
          onClick={onSkipCutscene}
          aria-label="Skip cutscene"
          className="pointer-events-auto fixed inset-0 z-30 flex cursor-pointer flex-col justify-between bg-transparent text-left"
        >
          <div
            className="flex h-[13vh] w-full items-end justify-center border-b-2 pb-2"
            style={{
              backgroundColor: 'rgba(250, 251, 248, 0.94)',
              backdropFilter: 'blur(10px)',
              borderBottomColor: `color-mix(in srgb, ${hud.cutscene.accent} 68%, #26332f)`,
            }}
          >
            <span
              className="font-num text-[11px] font-bold tracking-[0.26em] uppercase"
              style={{ color: `color-mix(in srgb, ${hud.cutscene.accent} 68%, #26332f)` }}
            >
              {hud.cutscene.category === 'boss'
                ? 'Boss Encounter'
                : hud.cutscene.category === 'evolution'
                  ? 'Weapon Evolution'
                  : 'Maximum Tier Weapon'}
            </span>
          </div>
          <div className="flex flex-1 flex-col items-center justify-end px-4 pb-9 text-center">
            <div
              className="pixel-panel flex max-w-xl items-center gap-4 px-5 py-3.5 shadow-2xl"
              style={{ borderColor: `color-mix(in srgb, ${hud.cutscene.accent} 68%, #26332f)` }}
            >
              {hud.cutscene.iconUrl ? (
                <div
                  className={`ink-well flex shrink-0 items-center justify-center px-2 ${
                    hud.cutscene.category === 'boss' ? 'h-16 w-28' : 'h-14 w-14'
                  }`}
                  style={{ borderColor: `color-mix(in srgb, ${hud.cutscene.accent} 68%, #26332f)` }}
                >
                  <img
                    src={hud.cutscene.iconUrl}
                    alt={hud.cutscene.title}
                    className={`pixelated object-contain ${
                      hud.cutscene.category === 'boss' ? 'h-12 w-24' : 'h-10 w-10'
                    }`}
                  />
                </div>
              ) : null}
              <div className="text-left">
                <div
                  className="font-pixel text-xl font-bold tracking-wider uppercase md:text-2xl"
                  style={{ color: `color-mix(in srgb, ${hud.cutscene.accent} 68%, #26332f)` }}
                >
                  {hud.cutscene.title}
                </div>
                <div className="mt-0.5 text-xs font-medium tracking-wide text-[#c8c3b5]">
                  {hud.cutscene.subtitle}
                </div>
              </div>
            </div>
          </div>
          <div
            className="flex h-[12vh] w-full items-center justify-center border-t-2"
            style={{
              backgroundColor: 'rgba(250, 251, 248, 0.94)',
              backdropFilter: 'blur(10px)',
              borderTopColor: `color-mix(in srgb, ${hud.cutscene.accent} 68%, #26332f)`,
            }}
          >
            <span className="font-num text-[10px] tracking-widest text-[#9e998b] uppercase">
              Click or press Space to skip
            </span>
          </div>
        </button>
      ) : null}
    </div>
  );
}

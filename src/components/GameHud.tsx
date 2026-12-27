import {
  AlertTriangle,
  Bomb,
  CloudFog,
  CloudLightning,
  CloudRain,
  Crosshair,
  Droplets,
  Flame,
  Heart,
  Map as MapIcon,
  Pause,
  Radio,
  Shield,
  Skull,
  Sparkles,
  Users,
  Volume2,
  VolumeX,
  Wind,
  Zap,
} from 'lucide-react';
import { MAP_DEFS } from '../game/maps';
import { SURVIVOR_CLASS_MAP } from '../game/meta';
import {
  getClassIconDataUrl,
  getEvolvedWeaponIconDataUrl,
  getMeleeIconDataUrl,
  getPickupIconDataUrl,
  getRelicIconDataUrl,
  getUpgradeIconDataUrl,
} from '../game/pixelArt';
import type { HudSnapshot, PerkId } from '../game/types';
import { PERKS, RELICS } from '../game/weapons';

interface GameHudProps {
  hud: HudSnapshot;
  onPause: () => void;
  onToggleMute: () => void;
  onSwapSlot: (slot: 0 | 1) => void;
  onShove: () => void;
  onFlare: () => void;
  onCycleSquad: () => void;
  onToggleMap: () => void;
  onSkipCutscene: () => void;
}

function SegmentedBar({
  segments,
  ratio,
  fillColor,
  emptyColor = '#1c2022',
  highlightRatio,
  highlightColor,
  heightClass = 'h-2.5',
}: {
  segments: number;
  ratio: number;
  fillColor: string;
  emptyColor?: string;
  highlightRatio?: [number, number] | null;
  highlightColor?: string;
  heightClass?: string;
}) {
  const clamped = Math.max(0, Math.min(1, ratio));
  return (
    <div className={`ink-well relative flex ${heightClass} flex-1 items-stretch gap-[2px] overflow-hidden p-[1.5px]`}>
      {highlightRatio && highlightColor ? (
        <div
          className="pointer-events-none absolute top-0 bottom-0 z-10 opacity-75"
          style={{
            left: `${highlightRatio[0] * 100}%`,
            width: `${(highlightRatio[1] - highlightRatio[0]) * 100}%`,
            backgroundColor: highlightColor,
          }}
        />
      ) : null}
      {Array.from({ length: segments }).map((_, i) => {
        const segStart = i / segments;
        const segEnd = (i + 1) / segments;
        const segFill = Math.max(0, Math.min(1, (clamped - segStart) / (segEnd - segStart)));
        return (
          <div key={i} className="relative h-full flex-1 overflow-hidden rounded-[1px]" style={{ backgroundColor: emptyColor }}>
            {segFill > 0 ? (
              <div
                className="h-full transition-opacity duration-75"
                style={{
                  width: `${segFill * 100}%`,
                  backgroundColor: fillColor,
                }}
              />
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

export function GameHud({
  hud,
  onPause,
  onToggleMute,
  onSwapSlot,
  onShove,
  onFlare,
  onCycleSquad,
  onToggleMap,
  onSkipCutscene,
}: GameHudProps) {
  const hpRatio = Math.max(0, Math.min(1, hud.hp / Math.max(1, hud.maxHp)));
  const ammoRatio = hud.reloading
    ? Math.max(0, Math.min(1, hud.reloadProgress))
    : Math.max(0, Math.min(1, hud.ammo / Math.max(1, hud.maxAmmo)));
  const comboMult = (1 + Math.min(4, Math.floor(Math.max(0, hud.combo - 1) / 4)) * 0.5).toFixed(1);

  const activePerks = (Object.entries(hud.perks) as Array<[PerkId, number]>).filter(
    ([id, lv]) => id !== 'medkit' && lv > 0
  );
  const shardIcon = getPickupIconDataUrl('shard');
  const classDef = SURVIVOR_CLASS_MAP[hud.classId];
  const classIcon = getClassIconDataUrl(hud.classId);
  const meleeIcon = getMeleeIconDataUrl(hud.meleeId);

  const dialAngle = hud.bloodMoonActive
    ? 125
    : (((hud.wave - 1) * 32 + (hud.enemiesRemaining > 0 ? 18 : 0)) % 360) - 90;

  const WeatherIcon =
    hud.weatherKind === 'acid'
      ? Droplets
      : hud.weatherKind === 'fog'
        ? CloudFog
        : hud.weatherKind === 'storm'
          ? CloudLightning
          : hud.weatherKind === 'rain'
            ? CloudRain
            : hud.weatherKind === 'wind'
              ? Wind
              : null;

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-2 sm:p-3.5">
      {/* Top Perimeter Clusters — Clean Image 1 Layout */}
      <div className="flex items-start justify-between gap-2 sm:gap-3">
        {/* Top-Left: Survivor Portrait Card + Segmented HP / Dash / Ammo + Active Weapon & Ult */}
        <div className="flex flex-col gap-1.5">
          <div className="pixel-panel-hud flex min-w-[172px] flex-col gap-1.5 p-2 sm:min-w-[264px] sm:p-2.5">
            <div className="flex items-stretch gap-2">
              <div
                className={`ink-well relative hidden h-[60px] w-[52px] shrink-0 flex-col items-center justify-center overflow-hidden transition-transform duration-75 sm:flex ${
                  hud.playerHitFlash > 0
                    ? 'scale-95 -translate-x-0.5'
                    : hud.lowHp
                      ? 'animate-pulse'
                      : ''
                }`}
                style={{
                  borderColor:
                    hud.playerHitFlash > 0
                      ? '#f05a4f'
                      : hud.overdriveTime > 0
                        ? '#e6b85c'
                        : hud.lowHp
                          ? '#a84239'
                          : '#4a514f',
                  boxShadow:
                    hud.overdriveTime > 0
                      ? '0 0 12px rgba(230,184,92,0.55)'
                      : hud.playerHitFlash > 0
                        ? '0 0 12px rgba(240,90,79,0.65)'
                        : undefined,
                }}
              >
                {hud.overdriveTime > 0 ? (
                  <div className="pointer-events-none absolute inset-0 bg-[#e6b85c]/15" />
                ) : null}
                {hud.playerHitFlash > 0 ? (
                  <div
                    className="pointer-events-none absolute inset-0 bg-[#d43c32]/45"
                    style={{ opacity: Math.min(1, hud.playerHitFlash * 3.5) }}
                  />
                ) : null}
                <img
                  src={classIcon}
                  alt={classDef.name}
                  className={`pixelated relative z-10 h-10 w-10 object-contain transition-transform duration-75 ${
                    hud.playerHitFlash > 0 ? 'scale-105 brightness-125' : ''
                  }`}
                />
                <span
                  className="font-num relative z-10 mt-auto pb-0.5 text-[7px] font-bold tracking-wider uppercase"
                  style={{ color: hud.playerHitFlash > 0 ? '#ffd0cc' : classDef.accent }}
                >
                  {classDef.name.slice(0, 4)}
                </span>
              </div>

              <div className="flex min-w-0 flex-1 flex-col justify-between gap-1">
                {/* Segmented Health Bar */}
                <div className="flex items-center gap-1.5">
                  <Heart
                    className={`h-3 w-3 shrink-0 ${hud.lowHp ? 'animate-pulse text-[#e05d50]' : 'text-[#c9594e]'}`}
                  />
                  <SegmentedBar
                    segments={10}
                    ratio={hpRatio}
                    fillColor={hud.lowHp ? '#d45145' : '#bf5a4e'}
                    heightClass="h-2.5"
                  />
                  <span
                    className={`font-num w-[46px] shrink-0 text-right text-[10px] font-bold leading-none tabular-nums ${
                      hud.lowHp ? 'text-[#f07b71]' : 'text-[#ddd9cc]'
                    }`}
                  >
                    {hud.hp}/{hud.maxHp}
                  </span>
                </div>

                {/* Segmented Dash / Stamina Bar */}
                <div className="flex items-center gap-1.5">
                  <Zap className="h-3 w-3 shrink-0 text-[#5da8a0]" />
                  <SegmentedBar
                    segments={8}
                    ratio={hud.dashCooldownRatio}
                    fillColor={hud.dashReady ? '#4f9991' : '#315753'}
                    heightClass="h-2"
                  />
                  <span className="font-num w-[46px] shrink-0 text-right text-[9px] leading-none text-[#9e998b]">
                    {hud.dashReady ? 'DASH' : 'CD'}
                  </span>
                </div>

                {/* Segmented Ammo Bar with Active Reload Notch */}
                <div className="flex items-center gap-1.5">
                  <Crosshair className="h-3 w-3 shrink-0 text-[#c89643]" />
                  <SegmentedBar
                    segments={10}
                    ratio={ammoRatio}
                    fillColor={
                      hud.reloading
                        ? 'rgba(221,217,204,0.48)'
                        : hud.empoweredMag
                          ? '#f0cc75'
                          : hud.overdriveTime > 0
                            ? '#e0a94c'
                            : '#c9933c'
                    }
                    highlightRatio={hud.reloading ? hud.activeReloadWindow : null}
                    highlightColor={hud.activeReloadFailed ? '#6e322d' : '#f5d27a'}
                    heightClass="h-2"
                  />
                  <span className="font-num w-[46px] shrink-0 text-right text-[10px] font-bold leading-none text-[#e0b25c] tabular-nums">
                    {hud.reloading ? 'R!' : `${hud.ammo}/${hud.maxAmmo}`}
                  </span>
                </div>
              </div>
            </div>

            {/* Active Weapon Name + Slim Class Ultimate Meter */}
            <div className="flex items-center justify-between gap-2 border-t border-[#3b4240] pt-1.5 text-[9px] leading-none">
              <span className="truncate font-medium text-[#d4cfc1]">
                {hud.weaponName}
                {hud.empoweredMag ? <span className="ml-1 text-[#e0b25c]">+30%</span> : null}
              </span>
              <div className="flex shrink-0 items-center gap-1.5">
                <span
                  className={`font-num text-[8px] font-bold tracking-wide uppercase ${
                    hud.ultReady ? 'animate-pulse' : ''
                  }`}
                  style={{ color: hud.ultReady ? classDef.accent : '#8d897c' }}
                >
                  {hud.ultReady ? 'ULT [E]' : 'ULT'}
                </span>
                <div className="ink-well h-1.5 w-12 overflow-hidden">
                  <div
                    className={`h-full ${hud.ultReady ? 'animate-pulse' : ''}`}
                    style={{
                      width: '100%',
                      transformOrigin: 'left center',
                      transform: `scaleX(${Math.max(0, Math.min(1, hud.ultCharge))})`,
                      backgroundColor: classDef.accent,
                    }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Active Perk & Relic micro-icons tucked under portrait card */}
          {activePerks.length > 0 || hud.relics.length > 0 ? (
            <div className="flex flex-wrap items-center gap-1">
              {hud.relics.map((rId) => (
                <div
                  key={rId}
                  title={`${RELICS[rId].name} — ${RELICS[rId].statLabel}`}
                  className="pixel-panel-hud flex items-center gap-1 border-[#c89643]/60 px-1.5 py-0.5"
                >
                  <img
                    src={getRelicIconDataUrl(rId)}
                    alt={RELICS[rId].name}
                    className="pixelated h-3.5 w-3.5 object-contain"
                  />
                </div>
              ))}
              {activePerks.map(([pId, lv]) => (
                <div
                  key={pId}
                  title={`${PERKS[pId].name} Lv ${lv}`}
                  className="pixel-panel-hud flex items-center gap-1 px-1.5 py-0.5"
                >
                  <img
                    src={getUpgradeIconDataUrl('perk', pId)}
                    alt={PERKS[pId].name}
                    className="pixelated h-3.5 w-3.5 object-contain"
                  />
                  <span className="font-num text-[9px] font-bold text-[#ddd9cc] tabular-nums">{lv}</span>
                </div>
              ))}
            </div>
          ) : null}
        </div>

        {/* Top-Center: Circular Day/Night Wave Dial + Wave Banner */}
        <div className="flex flex-col items-center gap-1">
          <div className="flex items-center gap-2">
            <div className="relative flex h-11 w-11 shrink-0 items-center justify-center sm:h-13 sm:w-13">
              <svg viewBox="0 0 64 64" className="h-full w-full drop-shadow-[0_4px_10px_rgba(0,0,0,0.65)]">
                <circle cx="32" cy="32" r="30" fill="#171a1c" stroke="#575d5b" strokeWidth="2.5" />
                <path d="M32 4 A28 28 0 0 0 32 60 Z" fill={hud.bloodMoonActive ? '#4a1b1b' : '#2d312c'} />
                <path d="M32 4 A28 28 0 0 1 32 60 Z" fill={hud.bloodMoonActive ? '#2d1212' : '#181e24'} />
                <line x1="32" y1="4" x2="32" y2="60" stroke="#484f4d" strokeWidth="1.2" />
                <circle cx="19" cy="24" r="4" fill={hud.bloodMoonActive ? '#c94c40' : '#c89643'} opacity="0.85" />
                <path d="M45 19 A5 5 0 1 0 49 27 A4 4 0 1 1 45 19 Z" fill="#ddd9cc" opacity="0.85" />
                <g transform={`rotate(${dialAngle} 32 32)`}>
                  <line x1="32" y1="32" x2="32" y2="11" stroke="#ddd9cc" strokeWidth="2.2" strokeLinecap="round" />
                </g>
                <circle cx="32" cy="32" r="3.5" fill="#1e2225" stroke="#c89643" strokeWidth="1.5" />
              </svg>
            </div>

            <div className="pixel-panel-hud flex flex-col px-2.5 py-1 sm:px-3.5 sm:py-1.5">
              <div className="flex items-center gap-1.5 whitespace-nowrap">
                <span className="font-pixel text-xs font-bold leading-none text-[#e0b25c] sm:text-sm">
                  WAVE {hud.wave}
                </span>
                <span className="text-[#5e6462]">·</span>
                <span className="font-pixel text-[10px] font-bold leading-none tracking-wide text-[#ddd9cc] uppercase sm:text-xs">
                  {MAP_DEFS[hud.mapId].name}
                </span>
              </div>
              <div className="font-num mt-1 flex items-center gap-1.5 text-[10px] leading-none text-[#9e998b] tabular-nums">
                <span>
                  {hud.enemiesRemaining} left · {hud.kills} KO
                </span>
                {hud.companionsCount > 0 ? (
                  <button
                    type="button"
                    onClick={onCycleSquad}
                    title="Cycle squad stance (G)"
                    className="pointer-events-auto inline-flex cursor-pointer items-center gap-1 rounded-[2px] border border-[#5c9c94]/60 bg-[#182624]/90 px-1.5 py-0.5 text-[9px] font-bold tracking-wider text-[#7ce8da] uppercase transition-colors hover:border-[#7ce8da]"
                  >
                    <Users className="h-2.5 w-2.5" />
                    <span>{hud.companionsCount}</span>
                    <span className="text-[#c8e8e2]">{hud.squadStance}</span>
                    <span className="text-[#6ca8a0]">[G]</span>
                  </button>
                ) : null}
                {hud.stashesFound > 0 ? <span>· {hud.stashesFound} stash</span> : null}
              </div>
            </div>
          </div>

          {hud.holdoutProgress !== null && hud.holdoutLabel ? (
            <div className="pixel-panel-hud flex min-w-[200px] flex-col gap-1 border-[#e0b25c]/80 px-3 py-1.5">
              <div className="flex items-center justify-between gap-2 text-[9px] leading-none">
                <span className="font-pixel flex items-center gap-1 font-bold tracking-wider text-[#e0b25c] uppercase">
                  <Radio className="h-3 w-3 animate-pulse" />
                  {hud.holdoutLabel}
                </span>
                <span className="font-num font-bold text-[#ddd9cc] tabular-nums">
                  {Math.round(hud.holdoutProgress * 100)}%
                </span>
              </div>
              <div className="ink-well h-1.5 w-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#c89643] to-[#f0d27a]"
                  style={{
                    width: '100%',
                    transformOrigin: 'left center',
                    transform: `scaleX(${Math.max(0, Math.min(1, hud.holdoutProgress))})`,
                  }}
                />
              </div>
            </div>
          ) : null}

          {hud.bloodMoonActive ? (
            <div className="ink-banner-danger flex animate-pulse items-center gap-1.5 px-3 py-0.5">
              <Skull className="h-3.5 w-3.5 text-[#f08b82]" />
              <span className="font-pixel text-[10px] font-bold tracking-wider text-[#f5d8d5] uppercase">
                Blood Moon · {Math.ceil(hud.bloodMoonTimeLeft)}s
              </span>
            </div>
          ) : null}

          {hud.weatherLabel && WeatherIcon ? (
            <div
              className={`${
                hud.weatherKind === 'acid' ? 'ink-banner-acid' : 'ink-banner-weather'
              } flex items-center gap-1.5 px-2.5 py-0.5`}
            >
              <WeatherIcon
                className={`h-3 w-3 ${hud.weatherKind === 'acid' ? 'text-[#9ce856]' : 'text-[#b5c2c4]'}`}
              />
              <span
                className={`font-num text-[9px] font-bold tracking-wider uppercase ${
                  hud.weatherKind === 'acid' ? 'text-[#c9f29b]' : 'text-[#cfd6d4]'
                }`}
              >
                {hud.weatherLabel}
              </span>
              {hud.weatherKind === 'acid' ? (
                <span
                  className={`font-num ml-1 inline-flex items-center gap-0.5 border-l border-white/20 pl-1.5 text-[9px] font-bold uppercase ${
                    hud.inShelter ? 'text-[#7ce8da]' : 'text-[#ffcf6e]'
                  }`}
                >
                  {hud.inShelter ? (
                    <>
                      <Shield className="h-2.5 w-2.5" />
                      Cover
                    </>
                  ) : (
                    'Exposed'
                  )}
                </span>
              ) : null}
            </div>
          ) : null}

          {hud.mapEventLabel || hud.mutation ? (
            <div className="ink-banner-warn flex items-center gap-1.5 px-2.5 py-0.5">
              <AlertTriangle className="h-3 w-3 text-[#e0b25c]" />
              <span className="font-num text-[9px] font-bold tracking-wider text-[#efe2c2] uppercase">
                {hud.mapEventLabel ?? hud.mutation?.name}
              </span>
            </div>
          ) : null}

          {hud.overdriveTime > 0 ? (
            <div className="ink-banner-warn px-2.5 py-0.5">
              <span className="font-num text-[9px] font-bold tracking-wider text-[#f0c975] uppercase">
                Overdrive {hud.overdriveTime.toFixed(1)}s
              </span>
            </div>
          ) : null}

          {hud.toast ? (
            <div className="pixel-panel-hud px-3 py-1 text-center">
              <div className="font-pixel text-[11px] font-bold tracking-wide uppercase" style={{ color: hud.toast.accent }}>
                {hud.toast.title}
              </div>
              <div className="text-[10px] text-[#b9b4a6]">{hud.toast.subtitle}</div>
            </div>
          ) : null}
        </div>

        {/* Top-Right: Compact Score Cluster (above live Radar!) */}
        <div className="flex items-start gap-1.5">
          <div className="pixel-panel-hud min-w-[88px] px-2.5 py-1.5 text-right sm:min-w-[134px] sm:px-3">
            <div className="font-num text-xs font-bold leading-tight text-[#ddd9cc] tabular-nums sm:text-sm">
              {hud.score.toLocaleString()}
            </div>
            <div className="mt-0.5 flex items-center justify-end gap-1.5 text-[9px] leading-none text-[#9e998b] tabular-nums sm:text-[10px]">
              {hud.combo >= 2 ? (
                <span className="font-num font-bold text-[#c89643]">×{comboMult}</span>
              ) : null}
              <span className="inline-flex items-center gap-0.5 text-[#e0b25c]">
                <img src={shardIcon} alt="Shards" className="pixelated h-2.5 w-2.5 sm:h-3 sm:w-3" />
                <span className="font-num text-[9px] font-bold">+{hud.runShards}</span>
              </span>
              <span className="hidden text-[#78756a] sm:inline">
                Best {hud.bestScore.toLocaleString()}
              </span>
            </div>
            {hud.combo >= 2 ? (
              <div className="ink-well mt-1 h-1 w-full overflow-hidden">
                <div
                  className="h-full bg-[#c89643]"
                  style={{
                    width: '100%',
                    transformOrigin: 'right center',
                    transform: `scaleX(${hud.comboTimerRatio})`,
                  }}
                />
              </div>
            ) : null}
          </div>

          <div className="pointer-events-auto flex flex-col gap-1 sm:gap-1.5">
            <button
              type="button"
              onClick={onPause}
              aria-label="Pause game"
              className="pixel-btn-secondary flex h-7 w-7 cursor-pointer items-center justify-center sm:h-8 sm:w-8"
            >
              <Pause className="h-3.5 w-3.5 text-[#ddd9cc]" />
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={hud.muted ? 'Unmute audio' : 'Mute audio'}
              className="pixel-btn-secondary flex h-7 w-7 cursor-pointer items-center justify-center sm:h-8 sm:w-8"
            >
              {hud.muted ? (
                <VolumeX className="h-3.5 w-3.5 text-[#8a8679]" />
              ) : (
                <Volume2 className="h-3.5 w-3.5 text-[#c89643]" />
              )}
            </button>
            <button
              type="button"
              onClick={onToggleMap}
              title="Sector Map (Tab)"
              aria-label="Toggle world map"
              className={`pixel-btn-secondary flex h-7 w-7 cursor-pointer items-center justify-center sm:h-8 sm:w-8 ${
                hud.worldMapOpen ? 'border-[#e0b25c]' : ''
              }`}
            >
              <MapIcon className={`h-3.5 w-3.5 ${hud.worldMapOpen ? 'text-[#e0b25c]' : 'text-[#5c9c94]'}`} />
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Perimeter Bar — Clean Image 1 Layout: Slots Bottom-Left, Boss Bottom-Center, Shove Bottom-Right */}
      <div className="flex items-end justify-between gap-2 sm:gap-3">
        {/* Bottom-Left: Standalone Weapon Slots 1 / 2 + Molotov / Turret / Mine Counters */}
        <div className="pixel-panel-hud pointer-events-auto hidden items-center gap-1.5 p-1.5 sm:flex">
          {([0, 1] as const).map((idx) => {
            const slot = hud.slots[idx];
            const isActive = hud.activeSlot === idx;
            return (
              <button
                key={idx}
                type="button"
                disabled={!slot}
                onClick={() => onSwapSlot(idx)}
                title={slot ? `${slot.name} [${idx + 1}]` : 'Empty weapon slot'}
                className={`flex h-9 w-[72px] items-center justify-between gap-1.5 rounded-[2px] border px-2 transition-colors ${
                  isActive
                    ? slot?.evolved
                      ? 'border-[#e0b25c] bg-[#30281c]'
                      : 'border-[#c89643] bg-[#2a2b2c]'
                    : slot
                      ? 'cursor-pointer border-[#3d4442] bg-[#181c1e] hover:border-[#6a706d]'
                      : 'border-[#2c3130] bg-[#141719] opacity-40'
                }`}
              >
                <span className={`font-num text-[9px] font-bold ${isActive ? 'text-[#e0b25c]' : 'text-[#8c887b]'}`}>
                  {slot?.evolved ? '★' : idx + 1}
                </span>
                {slot ? (
                  <img
                    src={
                      slot.evolved
                        ? getEvolvedWeaponIconDataUrl(slot.id)
                        : getUpgradeIconDataUrl('weapon', slot.id)
                    }
                    alt={slot.name}
                    className="pixelated h-5 w-auto max-w-[42px] object-contain"
                  />
                ) : (
                  <span className="text-[10px] text-[#5e6360]">—</span>
                )}
              </button>
            );
          })}

          <div className="mx-0.5 h-6 w-px bg-[#3b4240]" />

          <div className="ink-well flex h-9 items-center gap-1 px-2" title="Molotov (F / RMB)">
            <Flame className="h-3.5 w-3.5 text-[#d47a42]" />
            <span className="font-num text-[10px] font-bold text-[#ddd9cc] tabular-nums">{hud.molotovs}</span>
          </div>
          <div className="ink-well flex h-9 items-center gap-1 px-2" title="Auto-Turret (C / Z)">
            <Crosshair className="h-3.5 w-3.5 text-[#5c9c94]" />
            <span className="font-num text-[10px] font-bold text-[#ddd9cc] tabular-nums">{hud.turrets}</span>
          </div>
          <div className="ink-well flex h-9 items-center gap-1 px-2" title="Proximity Mine (V / B)">
            <Bomb className="h-3.5 w-3.5 text-[#c89643]" />
            <span className="font-num text-[10px] font-bold text-[#ddd9cc] tabular-nums">{hud.mines}</span>
          </div>
          <button
            type="button"
            onClick={onFlare}
            disabled={hud.flares <= 0}
            title="Decoy Flare (X) — lures zombies & lights darkness"
            className={`ink-well flex h-9 items-center gap-1 px-2 transition-colors ${
              hud.flares > 0
                ? 'cursor-pointer hover:border-[#e06a5e]'
                : 'cursor-not-allowed opacity-45'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5 text-[#f06e62]" />
            <span className="font-num text-[10px] font-bold text-[#ddd9cc] tabular-nums">{hud.flares}</span>
            <span className="font-num text-[8px] font-bold text-[#9e998b]">X</span>
          </button>
        </div>

        {/* Bottom-Center: Boss HP Bar */}
        <div className="flex flex-1 justify-center">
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
              <div className="ink-well h-2.5 w-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#8c2d25] to-[#d4574c]"
                  style={{
                    width: '100%',
                    transformOrigin: 'left center',
                    transform: `scaleX(${hud.bossHpRatio})`,
                  }}
                />
              </div>
            </div>
          ) : null}
        </div>

        {/* Bottom-Right: Standalone Equipped Chained Melee / Shove [T] Button */}
        <button
          type="button"
          onClick={onShove}
          title={`${hud.meleeName} — Shove / Slash (T / K / MMB)`}
          className={`pixel-panel-hud pointer-events-auto relative hidden flex-col items-start gap-1 overflow-hidden px-2.5 py-1.5 transition-colors sm:flex ${
            hud.shoveReady
              ? 'cursor-pointer border-[#c89643]/80 hover:border-[#e0b25c]'
              : 'opacity-70'
          }`}
        >
          <div className="flex items-center gap-2">
            <img
              src={meleeIcon}
              alt={hud.meleeName}
              className="pixelated h-5 w-8 object-contain"
            />
            <div className="flex flex-col text-left leading-none">
              <span className="font-pixel text-[9px] font-bold tracking-wide text-[#e0b25c] uppercase">
                Shove [T]
              </span>
              <span className="font-num mt-0.5 text-[9px] text-[#c8c3b5]">
                {hud.meleeName}
              </span>
            </div>
          </div>
          <div className="h-1 w-full overflow-hidden rounded-[1px] bg-[#141719]">
            <div
              className="h-full bg-[#c89643]"
              style={{
                width: '100%',
                transformOrigin: 'left center',
                transform: `scaleX(${hud.shoveCooldownRatio})`,
              }}
            />
          </div>
        </button>
      </div>

      {/* Boss Finisher Slow-Motion Kill Cam Banner */}
      {hud.killCamText ? (
        <div className="pointer-events-none fixed inset-0 z-30 flex items-center justify-center">
          <div className="border-y-2 border-[#c89643] bg-[#141110]/86 px-10 py-3 text-center shadow-2xl">
            <div className="font-pixel animate-pulse text-2xl font-bold tracking-[0.16em] text-[#e0b25c] uppercase sm:text-4xl">
              {hud.killCamText}
            </div>
          </div>
        </div>
      ) : null}

      {/* Dramatic Boss & Legendary/Evolved Weapon Cutscene Letterbox Overlay */}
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
              backgroundColor: 'rgba(14, 16, 17, 0.95)',
              borderBottomColor: hud.cutscene.accent,
            }}
          >
            <span
              className="font-num text-[11px] font-bold tracking-[0.26em] uppercase"
              style={{ color: hud.cutscene.accent }}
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
              style={{ borderColor: hud.cutscene.accent }}
            >
              {hud.cutscene.iconUrl ? (
                <div
                  className="ink-well flex h-14 w-14 shrink-0 items-center justify-center"
                  style={{ borderColor: hud.cutscene.accent }}
                >
                  <img
                    src={hud.cutscene.iconUrl}
                    alt={hud.cutscene.title}
                    className="pixelated h-10 w-10 object-contain"
                  />
                </div>
              ) : null}
              <div className="text-left">
                <div
                  className="font-pixel text-xl font-bold tracking-wider uppercase md:text-2xl"
                  style={{ color: hud.cutscene.accent }}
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
              backgroundColor: 'rgba(14, 16, 17, 0.95)',
              borderTopColor: hud.cutscene.accent,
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

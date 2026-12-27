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
  Pause,
  Shield,
  Skull,
  Sword,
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
  onSkipCutscene: () => void;
}

export function GameHud({ hud, onPause, onToggleMute, onSwapSlot, onSkipCutscene }: GameHudProps) {
  const hpPct = Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100));
  const ammoPct = hud.reloading
    ? Math.max(0, Math.min(100, hud.reloadProgress * 100))
    : Math.max(0, Math.min(100, (hud.ammo / Math.max(1, hud.maxAmmo)) * 100));
  const comboMult = (1 + Math.min(4, Math.floor(Math.max(0, hud.combo - 1) / 4)) * 0.5).toFixed(1);

  const activePerks = (Object.entries(hud.perks) as Array<[PerkId, number]>).filter(
    ([id, lv]) => id !== 'medkit' && lv > 0
  );
  const shardIcon = getPickupIconDataUrl('shard');
  const classDef = SURVIVOR_CLASS_MAP[hud.classId];
  const classIcon = getClassIconDataUrl(hud.classId);

  // Rotate Image 2 style dial needle slowly with wave progression (or lock crimson on Blood Moon)
  const dialAngle = hud.bloodMoonActive
    ? 125
    : ((hud.wave - 1) * 32 + (hud.enemiesRemaining > 0 ? 18 : 0)) % 360 - 90;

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
      {/* Top perimeter status clusters — Image 2 hand-inked survival layout */}
      <div className="flex items-start justify-between gap-2 sm:gap-3">
        {/* Top-Left: Survivor Portrait Card + Stacked Weathered Meters */}
        <div className="flex flex-col gap-1.5">
          <div className="pixel-panel-hud flex min-w-[164px] flex-col gap-1.5 p-2 sm:min-w-[248px] sm:p-2.5">
            <div className="flex items-stretch gap-2">
              {/* Survivor portrait box (Image 2 motif) */}
              <div
                className="ink-well relative hidden h-[58px] w-[50px] shrink-0 flex-col items-center justify-center sm:flex"
                style={{ borderColor: hud.lowHp ? '#a84239' : '#4a514f' }}
              >
                <img
                  src={classIcon}
                  alt={classDef.name}
                  className="pixelated h-9 w-9 object-contain"
                />
                <span
                  className="font-num absolute bottom-0.5 text-[7px] font-bold tracking-wider uppercase"
                  style={{ color: classDef.accent }}
                >
                  {classDef.name.slice(0, 4)}
                </span>
              </div>

              {/* Stacked hand-inked meters */}
              <div className="flex min-w-0 flex-1 flex-col justify-between gap-1">
                {/* Health Bar */}
                <div className="flex items-center gap-1.5">
                  <Heart
                    className={`h-3 w-3 shrink-0 ${hud.lowHp ? 'animate-pulse text-[#d4574c]' : 'text-[#b85046]'}`}
                  />
                  <div className="ink-well relative h-2.5 flex-1 overflow-hidden">
                    <div
                      className="h-full transition-transform duration-75"
                      style={{
                        width: '100%',
                        transformOrigin: 'left center',
                        transform: `scaleX(${hpPct / 100})`,
                        backgroundColor: hud.lowHp ? '#c94c40' : '#9c433b',
                      }}
                    />
                  </div>
                  <span
                    className={`font-num w-[46px] shrink-0 text-right text-[10px] font-bold leading-none ${
                      hud.lowHp ? 'text-[#e87066]' : 'text-[#ddd9cc]'
                    }`}
                  >
                    {hud.hp}/{hud.maxHp}
                  </span>
                </div>

                {/* Dash / Stamina Bar */}
                <div className="flex items-center gap-1.5">
                  <Zap className="h-3 w-3 shrink-0 text-[#5c9c94]" />
                  <div className="ink-well relative h-2 flex-1 overflow-hidden">
                    <div
                      className="h-full"
                      style={{
                        width: '100%',
                        transformOrigin: 'left center',
                        transform: `scaleX(${hud.dashCooldownRatio})`,
                        backgroundColor: hud.dashReady ? '#4f9189' : '#2e524e',
                      }}
                    />
                  </div>
                  <span className="font-num w-[46px] shrink-0 text-right text-[9px] leading-none text-[#9e998b]">
                    {hud.dashReady ? 'DASH' : 'CD'}
                  </span>
                </div>

                {/* Weapon & Ammo Bar with Active Reload Notch */}
                <div className="flex items-center gap-1.5">
                  <Crosshair className="h-3 w-3 shrink-0 text-[#c89643]" />
                  <div className="ink-well relative h-2 flex-1 overflow-hidden">
                    {hud.reloading && hud.activeReloadWindow ? (
                      <div
                        className="absolute top-0 bottom-0"
                        style={{
                          left: `${hud.activeReloadWindow[0] * 100}%`,
                          width: `${(hud.activeReloadWindow[1] - hud.activeReloadWindow[0]) * 100}%`,
                          backgroundColor: hud.activeReloadFailed ? '#592c28' : '#e0b25c',
                        }}
                      />
                    ) : null}
                    <div
                      className="h-full"
                      style={{
                        width: '100%',
                        transformOrigin: 'left center',
                        transform: `scaleX(${ammoPct / 100})`,
                        backgroundColor: hud.reloading
                          ? 'rgba(221,217,204,0.45)'
                          : hud.empoweredMag
                            ? '#e6c26e'
                            : hud.overdriveTime > 0
                              ? '#dfaa4d'
                              : '#c28f3d',
                      }}
                    />
                  </div>
                  <span className="font-num w-[46px] shrink-0 text-right text-[10px] font-bold leading-none text-[#e0b25c]">
                    {hud.reloading ? 'R!' : `${hud.ammo}/${hud.maxAmmo}`}
                  </span>
                </div>
              </div>
            </div>

            {/* Weapon Slots + Compact Gadget Strip */}
            <div className="pointer-events-auto flex items-center gap-1 border-t border-[#3b4240] pt-1.5">
              {([0, 1] as const).map((idx) => {
                const slot = hud.slots[idx];
                const isActive = hud.activeSlot === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={!slot}
                    onClick={() => onSwapSlot(idx)}
                    title={slot ? slot.name : 'Empty weapon slot'}
                    className={`flex h-6 flex-1 items-center gap-1 rounded-[2px] border px-1.5 text-left transition-colors ${
                      isActive
                        ? slot?.evolved
                          ? 'border-[#c89643] bg-[#31291d]'
                          : 'border-[#8f897a] bg-[#2a2f32]'
                        : slot
                          ? 'cursor-pointer border-[#3d4442] bg-[#181c1e] hover:border-[#6a706d]'
                          : 'border-[#2c3130] bg-[#141719] opacity-40'
                    }`}
                  >
                    <span className="font-num text-[8px] font-bold text-[#9e998b]">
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
                        className="pixelated h-3.5 w-auto object-contain"
                      />
                    ) : (
                      <span className="text-[9px] text-[#5e6360]">—</span>
                    )}
                  </button>
                );
              })}

              {/* Compact icon gadget slots */}
              <div
                className="ink-well flex h-6 items-center gap-0.5 px-1.5"
                title="Molotov (F / RMB)"
              >
                <Flame className="h-3 w-3 text-[#d47a42]" />
                <span className="font-num text-[9px] font-bold text-[#ddd9cc] tabular-nums">
                  {hud.molotovs}
                </span>
              </div>
              <div
                className="ink-well flex h-6 items-center gap-0.5 px-1.5"
                title="Auto-Turret (C / Z)"
              >
                <Crosshair className="h-3 w-3 text-[#5c9c94]" />
                <span className="font-num text-[9px] font-bold text-[#ddd9cc] tabular-nums">
                  {hud.turrets}
                </span>
              </div>
              <div
                className="ink-well flex h-6 items-center gap-0.5 px-1.5"
                title="Proximity Mine (V / B)"
              >
                <Bomb className="h-3 w-3 text-[#c89643]" />
                <span className="font-num text-[9px] font-bold text-[#ddd9cc] tabular-nums">
                  {hud.mines}
                </span>
              </div>
            </div>

            {/* Active Weapon Name + Slim Class Ultimate Meter */}
            <div className="flex items-center justify-between gap-2 text-[9px] leading-none">
              <span className="truncate font-medium text-[#b9b4a6]">
                {hud.weaponName}
                {hud.empoweredMag ? <span className="ml-1 text-[#e0b25c]">+30%</span> : null}
              </span>
              <div className="flex items-center gap-1.5 shrink-0">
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

          {/* Active perk & relic trinket micro-icons */}
          {activePerks.length > 0 || hud.relics.length > 0 || !hud.shoveReady ? (
            <div className="flex flex-wrap items-center gap-1">
              <div
                title="Melee Shove / Knife (T / K / MMB)"
                className={`pixel-panel-hud flex items-center gap-1 px-1.5 py-0.5 ${
                  hud.shoveReady ? 'text-[#ddd9cc]' : 'opacity-50 text-[#9e998b]'
                }`}
              >
                <Sword className="h-3 w-3 text-[#c89643]" />
                <span className="font-num text-[9px] font-bold">T</span>
              </div>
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

        {/* Top-Center: Circular Day/Night Wave Dial (Image 2 motif!) + Torn-Edge Alert Banners */}
        <div className="flex flex-col items-center gap-1">
          <div className="flex items-center gap-2">
            <div className="relative flex h-12 w-12 shrink-0 items-center justify-center sm:h-14 sm:w-14">
              <svg viewBox="0 0 64 64" className="h-full w-full drop-shadow-[0_4px_10px_rgba(0,0,0,0.65)]">
                {/* Outer weathered ring */}
                <circle cx="32" cy="32" r="30" fill="#171a1c" stroke="#575d5b" strokeWidth="2.5" />
                {/* Left Dusk / Sun half */}
                <path d="M32 4 A28 28 0 0 0 32 60 Z" fill={hud.bloodMoonActive ? '#4a1b1b' : '#2d312c'} />
                {/* Right Night / Moon half */}
                <path d="M32 4 A28 28 0 0 1 32 60 Z" fill={hud.bloodMoonActive ? '#2d1212' : '#181e24'} />
                {/* Center split line */}
                <line x1="32" y1="4" x2="32" y2="60" stroke="#484f4d" strokeWidth="1.2" />
                {/* Small sun & crescent glyphs */}
                <circle cx="19" cy="24" r="4" fill={hud.bloodMoonActive ? '#c94c40' : '#c89643'} opacity="0.85" />
                <path d="M45 19 A5 5 0 1 0 49 27 A4 4 0 1 1 45 19 Z" fill="#ddd9cc" opacity="0.85" />
                {/* Wave dial needle */}
                <g transform={`rotate(${dialAngle} 32 32)`}>
                  <line x1="32" y1="32" x2="32" y2="11" stroke="#ddd9cc" strokeWidth="2.2" strokeLinecap="round" />
                </g>
                <circle cx="32" cy="32" r="3.5" fill="#1e2225" stroke="#c89643" strokeWidth="1.5" />
              </svg>
            </div>

            <div className="pixel-panel-hud flex flex-col px-2.5 py-1 sm:px-3.5 sm:py-1.5">
              <div className="flex items-center gap-1.5 whitespace-nowrap">
                <span className="font-pixel text-sm font-extrabold leading-none text-[#e0b25c] sm:text-base">
                  WAVE {hud.wave}
                </span>
                <span className="text-[#5e6462]">·</span>
                <span className="font-pixel text-xs font-bold leading-none tracking-wide text-[#ddd9cc] uppercase sm:text-sm">
                  {MAP_DEFS[hud.mapId].name}
                </span>
              </div>
              <div className="font-num mt-0.5 flex items-center gap-1.5 text-[10px] leading-none text-[#9e998b] tabular-nums">
                <span>
                  {hud.enemiesRemaining} left · {hud.kills} KO
                </span>
                {hud.companionsCount > 0 ? (
                  <span className="inline-flex items-center gap-0.5 text-[#7ce8da]">
                    <Users className="h-2.5 w-2.5" />
                    {hud.companionsCount}
                  </span>
                ) : null}
                {hud.stashesFound > 0 ? <span>· {hud.stashesFound} stash</span> : null}
              </div>
            </div>
          </div>

          {/* Torn-Edge Weathered Alert Strips (Image 2 bottom-left motif) */}
          {hud.bloodMoonActive ? (
            <div className="ink-banner-danger flex animate-pulse items-center gap-1.5 px-3 py-0.5">
              <Skull className="h-3.5 w-3.5 text-[#f08b82]" />
              <span className="font-pixel text-xs font-bold tracking-widest text-[#f5d8d5] uppercase">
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
              <div className="font-pixel text-xs font-bold tracking-wide uppercase" style={{ color: hud.toast.accent }}>
                {hud.toast.title}
              </div>
              <div className="text-[10px] text-[#b9b4a6]">{hud.toast.subtitle}</div>
            </div>
          ) : null}
        </div>

        {/* Top-Right: Compact Score Cluster (strictly above the radar!) */}
        <div className="flex items-start gap-1.5">
          <div className="pixel-panel-hud min-w-[88px] px-2.5 py-1.5 text-right sm:min-w-[132px] sm:px-3">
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
            </div>
            <div className="font-num mt-1 hidden text-[9px] leading-none text-[#78756a] tabular-nums sm:block">
              Best {hud.bestScore.toLocaleString()}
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
          </div>
        </div>
      </div>

      {/* Bottom-Center: Boss HP Bar */}
      <div className="flex justify-center">
        {hud.bossHpRatio !== null && hud.bossName ? (
          <div className="ink-banner-danger w-full max-w-md px-4 py-2">
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="font-pixel flex items-center gap-1.5 text-sm font-extrabold tracking-wider text-[#f5dcd8] uppercase">
                <Skull className="h-4 w-4 text-[#e06a5e]" />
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

      {/* Boss Finisher Slow-Motion Kill Cam Banner */}
      {hud.killCamText ? (
        <div className="pointer-events-none fixed inset-0 z-30 flex items-center justify-center">
          <div className="border-y-2 border-[#c89643] bg-[#141110]/86 px-10 py-3 text-center shadow-2xl">
            <div className="font-pixel animate-pulse text-3xl font-extrabold tracking-[0.2em] text-[#e0b25c] uppercase sm:text-5xl">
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
                  className="font-pixel text-2xl font-extrabold tracking-wider uppercase md:text-3xl"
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

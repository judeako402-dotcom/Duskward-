import { Pause, Volume2, VolumeX } from 'lucide-react';
import { MAP_DEFS } from '../game/maps';
import { SURVIVOR_CLASS_MAP } from '../game/meta';
import { getEvolvedWeaponIconDataUrl, getPickupIconDataUrl, getUpgradeIconDataUrl } from '../game/pixelArt';
import type { HudSnapshot, PerkId } from '../game/types';
import { PERKS } from '../game/weapons';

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
  const molotovIcon = getPickupIconDataUrl('molotov');
  const shardIcon = getPickupIconDataUrl('shard');

  const classDef = SURVIVOR_CLASS_MAP[hud.classId];

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-2.5 sm:p-4">
      {/* Top perimeter status clusters */}
      <div className="flex items-start justify-between gap-2 sm:gap-3">
        {/* Top-Left: Vitals, Active Weapon Slots & Active Perk Icons */}
        <div className="flex flex-col gap-1.5 sm:gap-2">
          <div className="pixel-panel-hud flex min-w-[148px] flex-col gap-1.5 px-2.5 py-2 sm:min-w-[228px] sm:gap-2 sm:px-3.5 sm:py-2.5">
            <div>
              <div className="mb-1 flex items-center justify-between text-[10px] sm:text-[11px]">
                <span className={`font-pixel font-bold ${hud.lowHp ? 'text-[#ff7d6e]' : 'text-[#eef0f6]'}`}>
                  HP {hud.hp}/{hud.maxHp}
                </span>
                <span className="hidden text-[11px] font-medium text-[#9aa3ba] sm:inline">
                  {hud.dashReady ? 'Dash Ready' : 'Dash'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <div className="h-3 flex-1 overflow-hidden border border-[#2c3347] bg-[#0f121b]">
                  <div
                    className="h-full transition-transform duration-75"
                    style={{
                      width: '100%',
                      transformOrigin: 'left center',
                      transform: `scaleX(${hpPct / 100})`,
                      backgroundColor: hud.lowHp ? '#e04f3e' : '#5ac97c',
                    }}
                  />
                </div>
                <div className="h-3 w-11 overflow-hidden border border-[#2c3347] bg-[#0f121b]">
                  <div
                    className="h-full"
                    style={{
                      width: '100%',
                      transformOrigin: 'left center',
                      transform: `scaleX(${hud.dashCooldownRatio})`,
                      backgroundColor: hud.dashReady ? '#45c4b0' : '#356c69',
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Active weapon & ammo bar with active-reload window */}
            <div className="border-t border-[#2c3347] pt-1.5">
              <div className="mb-1 flex items-baseline justify-between gap-2">
                <span className="truncate text-xs font-semibold text-[#eef0f6]">
                  {hud.weaponName}
                  {hud.empoweredMag ? <span className="ml-1.5 text-[10px] font-bold text-[#ffd166]">+30%</span> : null}
                </span>
                <span className={`font-pixel text-[11px] whitespace-nowrap shrink-0 ${hud.empoweredMag ? 'text-[#ffe68a]' : 'text-[#ffd166]'}`}>
                  {hud.reloading ? 'R!' : `${hud.ammo}/${hud.maxAmmo}`}
                </span>
              </div>
              <div className="relative h-2 w-full overflow-hidden bg-[#0f121b]">
                {hud.reloading && hud.activeReloadWindow ? (
                  <div
                    className="absolute top-0 bottom-0"
                    style={{
                      left: `${hud.activeReloadWindow[0] * 100}%`,
                      width: `${(hud.activeReloadWindow[1] - hud.activeReloadWindow[0]) * 100}%`,
                      backgroundColor: hud.activeReloadFailed ? '#703232' : '#ffd166',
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
                      ? 'rgba(255,255,255,0.45)'
                      : hud.empoweredMag
                        ? '#ffe078'
                        : hud.overdriveTime > 0
                          ? '#ffd166'
                          : '#f5a623',
                  }}
                />
              </div>
            </div>

            {/* Dual weapon slots + Molotov */}
            <div className="pointer-events-auto flex items-center gap-1.5 border-t border-[#2c3347] pt-1.5">
              {([0, 1] as const).map((idx) => {
                const slot = hud.slots[idx];
                const isActive = hud.activeSlot === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={!slot}
                    onClick={() => onSwapSlot(idx)}
                    className={`flex h-7 flex-1 items-center gap-1.5 border px-1.5 text-left transition-colors ${
                      isActive
                        ? slot?.evolved
                          ? 'border-[#7ce8da] bg-[#1a2b2b]'
                          : 'border-[#f5a623] bg-[#2a241b]'
                        : slot
                          ? 'cursor-pointer border-[#39425c] bg-[#141826] hover:border-[#687599]'
                          : 'border-[#252b3d] bg-[#111420] opacity-50'
                    }`}
                  >
                    <span className="font-pixel text-[9px] text-[#9aa3ba]">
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
                        className="pixelated h-4 w-auto object-contain"
                      />
                    ) : (
                      <span className="text-[10px] text-[#606a82]">Empty</span>
                    )}
                  </button>
                );
              })}

              <div
                className="flex h-7 items-center gap-1 border border-[#4a3730] bg-[#1c1614] px-1.5 sm:px-2"
                title="Throw Molotov (Right-Click or F)"
              >
                <img src={molotovIcon} alt="Molotov" className="pixelated h-4 w-4" />
                <span className="font-pixel text-[10px] font-bold text-[#ff944d] tabular-nums">
                  {hud.molotovs}
                </span>
              </div>
            </div>

            {/* Compact Class Ultimate Charge Bar */}
            <div className="flex items-center gap-1.5 border-t border-[#2c3347] pt-1">
              <span
                className="font-pixel text-[9px] font-bold whitespace-nowrap"
                style={{ color: hud.ultReady ? classDef.accent : '#9aa3ba' }}
              >
                {hud.ultReady ? 'ULT! (E)' : classDef.name.slice(0, 3).toUpperCase()}
              </span>
              <div className="h-1.5 flex-1 overflow-hidden bg-[#0f121b]">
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

          {/* Active Perk Icons Row */}
          {activePerks.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {activePerks.map(([pId, lv]) => (
                <div
                  key={pId}
                  title={`${PERKS[pId].name} Lv ${lv}`}
                  className="pixel-panel-hud flex items-center gap-1 px-1.5 py-1"
                >
                  <img
                    src={getUpgradeIconDataUrl('perk', pId)}
                    alt={PERKS[pId].name}
                    className="pixelated h-4 w-4 object-contain"
                  />
                  <span className="font-pixel text-[9px] text-[#d6dbea] tabular-nums">{lv}</span>
                </div>
              ))}
            </div>
          ) : null}
        </div>

        {/* Top-Center: Wave, Biome, Remaining, Blood Moon, Mutation, Map Event & Achievement Toast */}
        <div className="flex flex-col items-center gap-1 sm:gap-1.5">
          <div className="pixel-panel-hud flex flex-col items-center px-2.5 py-1.5 text-center sm:px-4 sm:py-2">
            <div className="flex items-center gap-1.5 sm:gap-2">
              <span className="font-pixel text-[11px] font-bold text-[#ffd166] sm:text-sm">W{hud.wave}</span>
              <span className="text-[#4a5575]">·</span>
              <span className="font-pixel text-[9px] font-bold uppercase tracking-wide text-[#7ce8da] sm:text-[10px]">
                {MAP_DEFS[hud.mapId].name}
              </span>
            </div>
            <div className="text-[10px] font-medium text-[#c5cce0] tabular-nums sm:text-xs">
              {hud.enemiesRemaining} Left · {hud.kills} KO
              {hud.stashesFound > 0 ? ` · ${hud.stashesFound}/${hud.totalStashes}` : ''}
            </div>
            {hud.mutation ? (
              <div className="mt-0.5 text-[10px] font-semibold sm:text-[11px]" style={{ color: hud.mutation.accent }}>
                {hud.mutation.name}
              </div>
            ) : null}
            {hud.overdriveTime > 0 ? (
              <div className="font-pixel mt-0.5 text-[9px] text-[#f5a623] sm:text-[10px]">
                Overdrive {hud.overdriveTime.toFixed(1)}s
              </div>
            ) : null}
          </div>

          {hud.bloodMoonActive ? (
            <div className="pixel-panel-hud animate-pulse border-2 border-[#ff4d6d] bg-[#2a0c14]/90 px-3 py-1 text-center sm:px-3.5">
              <span className="font-pixel text-[10px] font-bold tracking-wider text-[#ff6b81] sm:text-[11px]">
                BLOOD MOON · {Math.ceil(hud.bloodMoonTimeLeft)}s
              </span>
            </div>
          ) : null}

          {hud.mapEventLabel ? (
            <div className="pixel-panel-hud px-2.5 py-0.5 text-center sm:px-3 sm:py-1">
              <span className="font-pixel text-[9px] font-bold tracking-wide text-[#ffd166] sm:text-[10px]">
                {hud.mapEventLabel}
              </span>
            </div>
          ) : null}

          {hud.toast ? (
            <div
              className="pixel-panel-hud border-l-4 px-3 py-1 text-center sm:px-3.5 sm:py-1.5"
              style={{ borderLeftColor: hud.toast.accent }}
            >
              <div className="font-pixel text-[10px] font-bold" style={{ color: hud.toast.accent }}>
                {hud.toast.title}
              </div>
              <div className="text-[10px] text-[#cfd6ea]">{hud.toast.subtitle}</div>
            </div>
          ) : null}
        </div>

        {/* Top-Right: Score, Shards, Combo, Best & Controls */}
        <div className="flex items-start gap-1.5 sm:gap-2">
          <div className="pixel-panel-hud min-w-[92px] px-2.5 py-1.5 text-right sm:min-w-[152px] sm:px-3.5 sm:py-2">
            <div className="font-pixel text-xs font-bold text-[#eef0f6] sm:text-sm">
              {hud.score.toLocaleString()}
            </div>
            <div className="flex items-center justify-end gap-1 text-[10px] text-[#9aa3ba] tabular-nums sm:gap-1.5 sm:text-[11px]">
              {hud.combo >= 2 ? (
                <>
                  <span className="font-pixel font-bold text-[#f5a623]">×{comboMult}</span>
                  <span aria-hidden="true" className="hidden sm:inline">·</span>
                </>
              ) : null}
              <span className="hidden sm:inline">Best {hud.bestScore.toLocaleString()}</span>
            </div>
            <div className="mt-0.5 flex items-center justify-end gap-1 text-[10px] text-[#ffd166] tabular-nums sm:mt-1 sm:gap-1.5 sm:text-[11px]">
              <img src={shardIcon} alt="Shards" className="pixelated h-3 w-3 sm:h-3.5 sm:w-3.5" />
              <span className="font-pixel text-[9px] sm:text-[10px]">+{hud.runShards}</span>
            </div>
            {hud.combo >= 2 ? (
              <div className="mt-1 h-1 w-full overflow-hidden bg-[#0f121b]">
                <div
                  className="h-full bg-[#f5a623]"
                  style={{
                    width: '100%',
                    transformOrigin: 'right center',
                    transform: `scaleX(${hud.comboTimerRatio})`,
                  }}
                />
              </div>
            ) : null}
          </div>

          <div className="pointer-events-auto flex flex-col gap-1.5">
            <button
              type="button"
              onClick={onPause}
              aria-label="Pause game"
              className="pixel-btn-secondary flex h-9 w-9 cursor-pointer items-center justify-center"
            >
              <Pause className="h-4 w-4 text-[#eef0f6]" />
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={hud.muted ? 'Unmute audio' : 'Mute audio'}
              className="pixel-btn-secondary flex h-9 w-9 cursor-pointer items-center justify-center"
            >
              {hud.muted ? (
                <VolumeX className="h-4 w-4 text-[#9aa3ba]" />
              ) : (
                <Volume2 className="h-4 w-4 text-[#f5a623]" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Bottom-Center: Boss HP Bar */}
      <div className="flex justify-center">
        {hud.bossHpRatio !== null && hud.bossName ? (
          <div className="pixel-panel-hud w-full max-w-md px-4 py-2">
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="font-pixel font-bold text-[#ff7b6b]">{hud.bossName}</span>
              <span className="font-pixel text-[11px] text-[#e6cbd0]">
                {Math.ceil(hud.bossHpRatio * 100)}%
              </span>
            </div>
            <div className="h-3 w-full overflow-hidden border border-[#4a262c] bg-[#140d10]">
              <div
                className="h-full bg-[#e04f3e]"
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
          <div className="border-y-2 border-[#ffd166] bg-[#120d10]/80 px-10 py-3 text-center shadow-2xl">
            <div className="font-pixel animate-pulse text-2xl font-bold tracking-[0.22em] text-[#ffd166] sm:text-4xl">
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
              backgroundColor: 'rgba(8, 10, 16, 0.96)',
              borderBottomColor: hud.cutscene.accent,
            }}
          >
            <span
              className="font-pixel text-[10px] font-bold tracking-[0.28em] uppercase"
              style={{ color: hud.cutscene.accent }}
            >
              {hud.cutscene.category === 'boss'
                ? 'Boss Encounter'
                : hud.cutscene.category === 'evolution'
                  ? 'Legendary Weapon Evolution'
                  : 'Maximum Tier Weapon'}
            </span>
          </div>
          <div className="flex flex-1 flex-col items-center justify-end pb-9 text-center px-4">
            <div
              className="pixel-panel-hud flex max-w-xl items-center gap-4 border-2 px-5 py-3.5 shadow-2xl"
              style={{
                borderColor: hud.cutscene.accent,
                backgroundColor: 'rgba(12, 15, 24, 0.94)',
              }}
            >
              {hud.cutscene.iconUrl ? (
                <div
                  className="flex h-14 w-14 shrink-0 items-center justify-center border bg-[#121622]"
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
                  className="font-pixel text-lg font-bold tracking-wider md:text-2xl"
                  style={{ color: hud.cutscene.accent }}
                >
                  {hud.cutscene.title}
                </div>
                <div className="mt-0.5 text-xs font-medium tracking-wide text-[#dce2f2]">
                  {hud.cutscene.subtitle}
                </div>
              </div>
            </div>
          </div>
          <div
            className="flex h-[12vh] w-full items-center justify-center border-t-2"
            style={{
              backgroundColor: 'rgba(8, 10, 16, 0.96)',
              borderTopColor: hud.cutscene.accent,
            }}
          >
            <span className="font-pixel text-[10px] tracking-widest text-[#9aa3ba] uppercase">
              Click or press Space to skip
            </span>
          </div>
        </button>
      ) : null}
    </div>
  );
}

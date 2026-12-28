import { Check, LockKeyhole, X } from 'lucide-react';
import { gameAudio } from '../game/audio';
import { SURVIVOR_CLASS_MAP, SURVIVOR_SKINS } from '../game/meta';
import { getClassIconDataUrl, getPickupIconDataUrl } from '../game/pixelArt';
import type { MetaProfile, SurvivorSkinId } from '../game/types';

interface ArmoryModalProps {
  profile: MetaProfile;
  onUnlockOrSelectSkin: (id: SurvivorSkinId) => void;
  onClose: () => void;
}

export function ArmoryModal({ profile, onUnlockOrSelectSkin, onClose }: ArmoryModalProps) {
  const shardIcon = getPickupIconDataUrl('shard');

  return (
    <div className="modal-backdrop fixed inset-0 z-40 flex items-center justify-center px-4 py-6">
      <div className="pixel-panel flex max-h-[90vh] w-full max-w-3xl flex-col px-5 py-5 sm:px-6 sm:py-6">
        <div className="mb-5 flex items-center justify-between gap-4 border-b border-white/12 pb-4">
          <div>
            <h2 className="font-pixel ui-title text-base font-bold tracking-wide uppercase sm:text-2xl sm:tracking-wider">
              Survivor Wardrobe
            </h2>
            <p className="mt-1 text-xs text-[#b2ada0]">
              Cosmetic skins only · Traits are chosen separately
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
              <p className="font-num text-[10px] text-[#59645f]">
                {profile.totalKills.toLocaleString()} KO · Best Wave {profile.bestWave}
              </p>
              <div className="ink-well flex items-center gap-1.5 px-2 py-0.5">
                <img src={shardIcon} alt="" aria-hidden="true" className="pixelated h-3.5 w-3.5" />
                <span className="font-num text-[10px] font-bold text-[#765617] tabular-nums">
                  {profile.shards.toLocaleString()}
                </span>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close wardrobe"
            className="pixel-btn-secondary flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center"
          >
            <X className="h-4 w-4 text-[#ddd9cc]" />
          </button>
        </div>

        <div className="modal-scroll flex-1 overflow-y-auto pr-1">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
            <div>
              <h3 className="font-pixel text-sm font-bold tracking-wider text-[#c8c3b5] uppercase">
                Field Skins
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#9e998b]">
                Every survivor uses the same gameplay traits and stats in every outfit.
              </p>
            </div>
            <div className="flex min-w-0 items-center gap-2">
              <div
                className="ui-meter h-2 w-20 shrink-0"
                role="progressbar"
                aria-label="Skins unlocked"
                aria-valuemin={0}
                aria-valuemax={SURVIVOR_SKINS.length}
                aria-valuenow={profile.unlockedSkins.length}
              >
                <div
                  className="ui-meter__fill bg-[#39786c]"
                  style={{
                    width: `${(profile.unlockedSkins.length / SURVIVOR_SKINS.length) * 100}%`,
                  }}
                />
              </div>
              <span className="font-num whitespace-nowrap text-[10px] font-semibold text-[#59645f]">
                {profile.unlockedSkins.length}/{SURVIVOR_SKINS.length} UNLOCKED
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {SURVIVOR_SKINS.map((skin) => {
              const unlocked = profile.unlockedSkins.includes(skin.id);
              const active = profile.selectedSkin === skin.id;
              const canAfford = profile.shards >= skin.cost;
              const accent = SURVIVOR_CLASS_MAP[skin.paletteClass].accent;
              return (
                <button
                  key={skin.id}
                  type="button"
                  disabled={!unlocked && !canAfford}
                  onClick={() => {
                    gameAudio.unlock();
                    if (unlocked) gameAudio.playWeaponSwap();
                    else gameAudio.playArmoryBuy();
                    onUnlockOrSelectSkin(skin.id);
                  }}
                  className={`ui-card flex min-h-48 cursor-pointer flex-col items-center gap-3 p-4 text-center disabled:cursor-not-allowed disabled:opacity-55 ${
                    active
                      ? 'ui-card--selected'
                      : ''
                  }`}
                  style={active ? { borderColor: accent } : undefined}
                  aria-pressed={active}
                >
                  <div
                    className="ink-well relative flex h-24 w-full items-center justify-center overflow-hidden"
                    style={{ borderColor: active ? accent : '#353b3a' }}
                  >
                    <img
                      src={getClassIconDataUrl(skin.paletteClass)}
                      alt=""
                      aria-hidden="true"
                      className="pixelated h-20 w-20 object-contain"
                    />
                    <span className="font-num absolute right-2 bottom-1 text-[9px] font-bold tracking-widest text-white/45 uppercase">
                      Outfit preview
                    </span>
                  </div>
                  <span className="font-pixel text-sm font-bold tracking-wide uppercase" style={{ color: accent }}>
                    {skin.name}
                  </span>
                  <span className="text-xs leading-relaxed text-[#a9a495]">{skin.description}</span>
                  <span className="font-num mt-auto text-[10px] font-bold tracking-wider uppercase">
                    {active ? (
                      <span className="inline-flex items-center gap-1 text-[#23685e]">
                        <Check className="h-3 w-3" aria-hidden="true" />
                        Equipped
                      </span>
                    ) : unlocked ? (
                      <span className="text-[#ddd9cc]">Equip Skin</span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[#765617]">
                        <LockKeyhole className="h-3 w-3" aria-hidden="true" />
                        {skin.cost} Shards · Unlock
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-5 flex justify-end border-t border-white/12 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="pixel-btn-secondary font-pixel cursor-pointer px-6 py-2 text-sm font-bold tracking-wider uppercase whitespace-nowrap"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}

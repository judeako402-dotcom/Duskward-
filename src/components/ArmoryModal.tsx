import { X } from 'lucide-react';
import { gameAudio } from '../game/audio';
import {
  getArmoryScavengeBonuses,
  getMetaUpgradeCost,
  META_UPGRADES,
  STARTER_WEAPONS,
  SURVIVOR_CLASSES,
} from '../game/meta';
import { getClassIconDataUrl, getMetaIconDataUrl, getPickupIconDataUrl, getUpgradeIconDataUrl } from '../game/pixelArt';
import type { MetaProfile, MetaUpgradeId, SurvivorClassId, WeaponId } from '../game/types';

interface ArmoryModalProps {
  profile: MetaProfile;
  onBuyUpgrade: (id: MetaUpgradeId) => void;
  onSelectOrUnlockWeapon: (id: WeaponId) => void;
  onSelectClass: (id: SurvivorClassId) => void;
  onClose: () => void;
}

export function ArmoryModal({
  profile,
  onBuyUpgrade,
  onSelectOrUnlockWeapon,
  onSelectClass,
  onClose,
}: ArmoryModalProps) {
  const shardIcon = getPickupIconDataUrl('shard');
  const scavengeBonus = getArmoryScavengeBonuses(profile);

  return (
    <div className="modal-backdrop fixed inset-0 z-40 flex items-center justify-center px-4 py-6">
      <div className="pixel-panel flex max-h-[90vh] w-full max-w-3xl flex-col px-6 py-6">
        <div className="mb-5 flex items-center justify-between gap-4 border-b border-white/12 pb-4">
          <div>
            <h2 className="font-pixel ui-title text-2xl font-bold tracking-wider uppercase">
              Armory
            </h2>
            <p className="font-num text-[11px] text-[#b2ada0]">
              Saved locally · {profile.totalKills.toLocaleString()} KO · Best Wave {profile.bestWave}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="ink-well flex items-center gap-2 border-[#6e5628] px-3 py-1.5">
              <img src={shardIcon} alt="Dusk Shards" className="pixelated h-4 w-4" />
              <span className="font-num text-xs font-bold text-[#e0b25c] tabular-nums">
                {profile.shards.toLocaleString()}
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close armory"
              className="pixel-btn-secondary flex h-9 w-9 cursor-pointer items-center justify-center"
            >
              <X className="h-4 w-4 text-[#ddd9cc]" />
            </button>
          </div>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto pr-1">
          {/* Survivor Classes */}
          <section>
            <h3 className="font-pixel mb-3 text-sm font-bold tracking-wider text-[#c8c3b5] uppercase">
              Survivor Class
            </h3>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {SURVIVOR_CLASSES.map((cls) => {
                const active = (profile.selectedClass ?? 'vanguard') === cls.id;
                return (
                  <button
                    key={cls.id}
                    type="button"
                    onClick={() => {
                      gameAudio.unlock();
                      gameAudio.playWeaponSwap();
                      onSelectClass(cls.id);
                    }}
                    className={`flex cursor-pointer flex-col gap-2 rounded-[5px] border p-3 text-left transition-colors ${
                      active
                        ? 'bg-white/[0.08]'
                        : 'border-white/12 bg-black/25 hover:border-white/25 hover:bg-white/[0.04]'
                    }`}
                    style={active ? { borderColor: cls.accent } : undefined}
                  >
                    <div className="flex items-center gap-2.5">
                      <div
                        className="ink-well flex h-10 w-10 shrink-0 items-center justify-center"
                        style={{ borderColor: active ? cls.accent : '#353b3a' }}
                      >
                        <img
                          src={getClassIconDataUrl(cls.id)}
                          alt={cls.name}
                          className="pixelated h-7 w-7 object-contain"
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="font-pixel text-base font-bold tracking-wide uppercase" style={{ color: cls.accent }}>
                          {cls.name}
                        </div>
                        <div className="text-[10px] font-medium text-[#b9b4a6]">{cls.passive}</div>
                      </div>
                    </div>
                    <div className="border-t border-[#343a38] pt-1.5 text-[11px] leading-snug text-[#9e998b]">
                      <span className="font-semibold text-[#ddd9cc]">Ult [E]: {cls.ultName}</span> — {cls.ultDesc}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Backpack & Push Training */}
          <section>
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-pixel text-sm font-bold tracking-wider text-[#c8c3b5] uppercase">
                Backpack &amp; Push Training
              </h3>
              <span className="font-num text-[10px] font-bold tracking-wide text-[#7ce8da] uppercase tabular-nums">
                +{scavengeBonus.ammoPct}% Ammo · -{scavengeBonus.pushCdPct}% Push CD · +{scavengeBonus.pushKbPct}% Knockback
              </span>
            </div>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {STARTER_WEAPONS.map((w) => {
                const unlocked = profile.unlockedWeapons.includes(w.id);
                const canAfford = profile.shards >= w.cost;
                return (
                  <button
                    key={w.id}
                    type="button"
                    disabled={unlocked || !canAfford}
                    onClick={() => {
                      gameAudio.unlock();
                      gameAudio.playArmoryBuy();
                      onSelectOrUnlockWeapon(w.id);
                    }}
                    className={`flex items-center gap-3 rounded-[5px] border p-3 text-left transition-colors ${
                      unlocked
                        ? 'border-[#4d8c6a]/55 bg-[#182920]/55'
                        : canAfford
                          ? 'cursor-pointer border-white/14 bg-black/25 hover:border-[#e0b25c]/60 hover:bg-white/[0.04]'
                          : 'cursor-not-allowed border-white/8 bg-black/20 opacity-55'
                    }`}
                  >
                    <div className="ink-well flex h-12 w-14 shrink-0 items-center justify-center">
                      <img
                        src={getUpgradeIconDataUrl('weapon', w.id)}
                        alt={w.name}
                        className="pixelated h-7 w-auto"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-sm font-semibold text-[#ddd9cc]">{w.name}</span>
                        <span
                          className="font-num text-[10px] font-bold uppercase whitespace-nowrap"
                          style={{ color: unlocked ? '#76b87f' : '#c89643' }}
                        >
                          {unlocked ? 'Active' : `${w.cost} Shards`}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-[#9e998b]">{w.summary}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Permanent Upgrades */}
          <section>
            <h3 className="font-pixel mb-3 text-sm font-bold tracking-wider text-[#c8c3b5] uppercase">
              Permanent Upgrades
            </h3>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {META_UPGRADES.map((up) => {
                const lv = profile.upgrades[up.id] ?? 0;
                const maxed = lv >= up.maxLevel;
                const cost = getMetaUpgradeCost(up, lv);
                const canAfford = profile.shards >= cost;
                return (
                  <button
                    key={up.id}
                    type="button"
                    disabled={maxed || !canAfford}
                    onClick={() => {
                      gameAudio.unlock();
                      gameAudio.playArmoryBuy();
                      onBuyUpgrade(up.id);
                    }}
                    className={`flex items-center gap-3 rounded-[5px] border p-3 text-left transition-colors ${
                      maxed
                        ? 'border-[#4d8c6a]/55 bg-[#182920]/55'
                        : canAfford
                          ? 'cursor-pointer border-white/14 bg-black/25 hover:border-[#e0b25c]/60 hover:bg-white/[0.04]'
                          : 'cursor-not-allowed border-white/8 bg-black/20 opacity-60'
                    }`}
                  >
                    <div className="ink-well flex h-11 w-11 shrink-0 items-center justify-center">
                      <img
                        src={getMetaIconDataUrl(up.id)}
                        alt={up.name}
                        className="pixelated h-7 w-7 object-contain"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="truncate text-sm font-semibold text-[#ddd9cc]">{up.name}</span>
                        <span
                          className="font-num text-[10px] font-bold uppercase whitespace-nowrap"
                          style={{ color: maxed ? '#76b87f' : canAfford ? '#e0b25c' : '#8a8679' }}
                        >
                          {maxed ? 'Max' : `${cost}`}
                        </span>
                      </div>
                      <p className="font-num text-[11px] text-[#9e998b]">
                        Lv {lv}/{up.maxLevel} · {up.effectLabel(lv || 1)}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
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

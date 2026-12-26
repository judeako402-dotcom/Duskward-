import { X } from 'lucide-react';
import { gameAudio } from '../game/audio';
import { getMetaUpgradeCost, META_UPGRADES, STARTER_WEAPONS, SURVIVOR_CLASSES } from '../game/meta';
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

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#0c0f17]/82 px-4 py-6">
      <div className="pixel-panel flex max-h-[90vh] w-full max-w-3xl flex-col px-6 py-6">
        <div className="mb-5 flex items-center justify-between gap-4 border-b border-[#343c54] pb-4">
          <div>
            <h2 className="font-pixel text-lg font-bold text-[#eef0f6]">Armory</h2>
            <p className="text-xs text-[#9aa3ba]">
              Permanent upgrades saved in this browser · {profile.totalKills.toLocaleString()} total KO · Best Wave {profile.bestWave}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 border border-[#594b2d] bg-[#1e1b14] px-3 py-1.5">
              <img src={shardIcon} alt="Dusk Shards" className="pixelated h-4 w-4" />
              <span className="font-pixel text-xs font-bold text-[#ffd166] tabular-nums">
                {profile.shards.toLocaleString()}
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close armory"
              className="pixel-btn-secondary flex h-9 w-9 cursor-pointer items-center justify-center"
            >
              <X className="h-4 w-4 text-[#eef0f6]" />
            </button>
          </div>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto pr-1">
          {/* Survivor Classes */}
          <section>
            <h3 className="font-pixel mb-3 text-xs font-bold text-[#c5cce0]">Survivor Class</h3>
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
                    className={`flex cursor-pointer flex-col gap-2 border-2 p-3 text-left transition-colors ${
                      active
                        ? 'bg-[#202430]'
                        : 'border-[#3a435e] bg-[#171c2b] hover:border-[#6a7699]'
                    }`}
                    style={active ? { borderColor: cls.accent } : undefined}
                  >
                    <div className="flex items-center gap-2.5">
                      <div
                        className="flex h-10 w-10 shrink-0 items-center justify-center border bg-[#111521]"
                        style={{ borderColor: active ? cls.accent : '#30374c' }}
                      >
                        <img
                          src={getClassIconDataUrl(cls.id)}
                          alt={cls.name}
                          className="pixelated h-7 w-7 object-contain"
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="font-pixel text-xs font-bold" style={{ color: cls.accent }}>
                          {cls.name}
                        </div>
                        <div className="text-[10px] font-medium text-[#c5cce0]">{cls.passive}</div>
                      </div>
                    </div>
                    <div className="border-t border-[#2c3347] pt-1.5 text-[11px] leading-snug text-[#9aa3ba]">
                      <span className="font-semibold text-[#eef0f6]">Ult (E): {cls.ultName}</span> — {cls.ultDesc}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Starter Weapons */}
          <section>
            <h3 className="font-pixel mb-3 text-xs font-bold text-[#c5cce0]">Starting Weapon</h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {STARTER_WEAPONS.map((w) => {
                const unlocked = profile.unlockedWeapons.includes(w.id);
                const equipped = profile.selectedStarter === w.id;
                const canAfford = profile.shards >= w.cost;
                return (
                  <button
                    key={w.id}
                    type="button"
                    disabled={!unlocked && !canAfford}
                    onClick={() => {
                      gameAudio.unlock();
                      gameAudio.playArmoryBuy();
                      onSelectOrUnlockWeapon(w.id);
                    }}
                    className={`flex items-center gap-3.5 border-2 p-3 text-left transition-colors ${
                      equipped
                        ? 'border-[#f5a623] bg-[#26221b]'
                        : unlocked
                          ? 'cursor-pointer border-[#3f4863] bg-[#191e2e] hover:border-[#6f7b9e]'
                          : canAfford
                            ? 'cursor-pointer border-[#4b5675] bg-[#191e2e] hover:border-[#ffd166]'
                            : 'cursor-not-allowed border-[#2c3245] bg-[#141724] opacity-60'
                    }`}
                  >
                    <div className="flex h-12 w-14 shrink-0 items-center justify-center border border-[#30374c] bg-[#121521]">
                      <img
                        src={getUpgradeIconDataUrl('weapon', w.id)}
                        alt={w.name}
                        className="pixelated h-7 w-auto"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-sm font-semibold text-[#eef0f6]">{w.name}</span>
                        <span className="font-pixel text-[10px] font-bold whitespace-nowrap" style={{ color: equipped ? '#ffd166' : unlocked ? '#8ee3be' : '#f5a623' }}>
                          {equipped ? 'Equipped' : unlocked ? 'Equip' : `${w.cost} Shards`}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-[#9aa3ba]">{w.summary}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Permanent Upgrades */}
          <section>
            <h3 className="font-pixel mb-3 text-xs font-bold text-[#c5cce0]">Permanent Perks</h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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
                    className={`flex items-center gap-3.5 border-2 p-3 text-left transition-colors ${
                      maxed
                        ? 'border-[#385247] bg-[#17211e]'
                        : canAfford
                          ? 'cursor-pointer border-[#444e6b] bg-[#191e2e] hover:border-[#f5a623]'
                          : 'cursor-not-allowed border-[#2c3245] bg-[#141724] opacity-65'
                    }`}
                  >
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center border border-[#30374c] bg-[#121521]">
                      <img
                        src={getMetaIconDataUrl(up.id)}
                        alt={up.name}
                        className="pixelated h-7 w-7 object-contain"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="truncate text-sm font-semibold text-[#eef0f6]">{up.name}</span>
                        <span className="font-pixel text-[10px] font-bold whitespace-nowrap" style={{ color: maxed ? '#6bd17b' : canAfford ? '#ffd166' : '#8d97b0' }}>
                          {maxed ? 'Max' : `${cost}`}
                        </span>
                      </div>
                      <p className="text-xs text-[#9aa3ba]">
                        Lv {lv}/{up.maxLevel} · {up.effectLabel(lv || 1)}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        <div className="mt-5 flex justify-end border-t border-[#343c54] pt-4">
          <button
            type="button"
            onClick={onClose}
            className="pixel-btn-secondary font-pixel cursor-pointer px-6 py-2 text-xs font-bold whitespace-nowrap"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}

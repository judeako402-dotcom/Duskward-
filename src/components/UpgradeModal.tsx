import { Crown, RefreshCw, Skull, Sparkles, Sword, X } from 'lucide-react';
import type { CSSProperties } from 'react';
import {
  getEvolvedWeaponIconDataUrl,
  getMeleeIconDataUrl,
  getRelicIconDataUrl,
  getUpgradeIconDataUrl,
} from '../game/pixelArt';
import type { MeleeWeaponId, PerkId, RelicId, UpgradeChoice, WeaponId } from '../game/types';

interface UpgradeModalProps {
  wave: number;
  waveBonus: number;
  choices: UpgradeChoice[];
  rerollsLeft: number;
  banishesLeft: number;
  onPick: (index: number) => void;
  onReroll: () => void;
  onBanish: (index: number) => void;
}

export function UpgradeModal({
  wave,
  waveBonus,
  choices,
  rerollsLeft,
  banishesLeft,
  onPick,
  onReroll,
  onBanish,
}: UpgradeModalProps) {
  return (
    <div className="modal-backdrop fixed inset-0 z-30 flex items-center justify-center px-4 py-5">
      <div className="pixel-panel flex max-h-[92vh] w-full max-w-4xl flex-col items-center overflow-y-auto px-5 py-6 sm:px-7">
        {/* Opaque Header Plaque */}
        <div className="mb-5 flex flex-col items-center text-center">
          <div className="font-num mb-1 text-[11px] font-semibold tracking-wider text-[#e8bc68] uppercase tabular-nums">
            Wave {wave} Cleared · +{waveBonus.toLocaleString()} pts
          </div>
          <h2 className="font-pixel ui-title text-2xl font-bold tracking-wider uppercase sm:text-3xl">
            Claim Your Armament
          </h2>
          <p className="mt-1 text-xs text-[#b9b4a6]">
            Choose one upgrade before Wave {wave + 1} · Keys 1, 2, 3
          </p>
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              disabled={rerollsLeft <= 0}
              onClick={onReroll}
              className={`pixel-btn-secondary font-num flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-bold tracking-wider uppercase ${
                rerollsLeft > 0 ? 'cursor-pointer text-[#e8bc68]' : 'cursor-not-allowed opacity-45 text-[#8a8679]'
              }`}
            >
              <RefreshCw className="h-3 w-3" />
              Reroll [R] · {rerollsLeft}
            </button>
            <div className="ink-well font-num flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-bold tracking-wider text-[#c8c3b5] uppercase tabular-nums">
              <X className="h-3 w-3 text-[#e07a70]" />
              Banish [×] · {banishesLeft}
            </div>
          </div>
        </div>

        {/* 3 Translucent Carved Tombstone Cards */}
        <div className="grid w-full grid-cols-1 gap-4 md:grid-cols-3">
          {choices.map((choice, idx) => {
            const isEvo = choice.kind === 'evolution';
            const isRelic = choice.kind === 'relic';
            const isMelee = choice.kind === 'melee';
            const isGilded = Boolean(choice.gilded);
            const iconUrl = isEvo
              ? getEvolvedWeaponIconDataUrl(choice.id as WeaponId)
              : isRelic
                ? getRelicIconDataUrl(choice.id as RelicId)
                : isMelee
                  ? getMeleeIconDataUrl(choice.id as MeleeWeaponId)
                  : getUpgradeIconDataUrl(
                      choice.kind === 'perk' ? 'perk' : 'weapon',
                      choice.id as WeaponId | PerkId
                    );

            return (
              <div key={choice.uid} className="relative flex flex-col">
                {banishesLeft > 0 ? (
                  <button
                    type="button"
                    onClick={() => onBanish(idx)}
                    title="Banish this card for the rest of the run"
                    aria-label={`Banish ${choice.title}`}
                    className="ink-well absolute top-3 right-3 z-20 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full border-[#cf5c51]/55 bg-[#211818]/85 text-[#f09288] transition-colors hover:border-[#e05d50] hover:bg-[#3a1f1e]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => onPick(idx)}
                  style={{ '--card-accent': isEvo || isGilded ? '#f0c869' : choice.accent } as CSSProperties}
                  className={`tombstone-card group flex min-h-[268px] w-full cursor-pointer flex-col items-center px-5 pt-6 pb-5 text-center ${
                    isEvo ? 'tombstone-evo' : isGilded ? 'tombstone-gilded' : ''
                  }`}
                >
                  {/* Subtle carved inner arch line */}
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 200 280"
                    className="pointer-events-none absolute inset-0 h-full w-full opacity-28"
                    preserveAspectRatio="none"
                  >
                    <path
                      d="M16 266 L16 56 Q100 8 184 56 L184 266 Z"
                      fill="none"
                      stroke={isEvo || isGilded ? '#e0b25c' : '#9ca3a0'}
                      strokeWidth="1.2"
                    />
                  </svg>

                  {/* Keybind stamp */}
                  <div
                    className="font-num relative z-10 mb-2.5 flex h-7 w-7 items-center justify-center rounded-full border text-xs font-bold"
                    style={{
                      borderColor: isEvo || isGilded ? '#f0c869' : 'rgba(206, 212, 208, 0.35)',
                      backgroundColor: isEvo || isGilded ? '#d8a54e' : 'rgba(14, 18, 22, 0.8)',
                      color: isEvo || isGilded ? '#14120e' : '#f2efe4',
                    }}
                  >
                    {idx + 1}
                  </div>

                  {/* Card Classification */}
                  {isGilded ? (
                    <div className="relative z-10 mb-1.5 flex items-center gap-1 text-[10px] font-bold tracking-widest text-[#f6d275] uppercase">
                      <Crown className="h-3.5 w-3.5" />
                      <span>Gilded Roll</span>
                    </div>
                  ) : isEvo ? (
                    <div className="relative z-10 mb-1.5 flex items-center gap-1 text-[10px] font-bold tracking-widest text-[#e8bc68] uppercase">
                      <Skull className="h-3.5 w-3.5" />
                      <span>Evolution</span>
                    </div>
                  ) : isRelic ? (
                    <div
                      className="relative z-10 mb-1.5 flex items-center gap-1 text-[10px] font-bold tracking-widest uppercase"
                      style={{ color: choice.accent }}
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>Relic Trinket</span>
                    </div>
                  ) : isMelee ? (
                    <div
                      className="relative z-10 mb-1.5 flex items-center gap-1 text-[10px] font-bold tracking-widest uppercase"
                      style={{ color: choice.accent }}
                    >
                      <Sword className="h-3.5 w-3.5" />
                      <span>{choice.subtitle}</span>
                    </div>
                  ) : (
                    <p className="font-num relative z-10 mb-1 text-[10px] font-medium tracking-wider text-[#b2ada0] uppercase">
                      {choice.subtitle}
                    </p>
                  )}

                  {/* Icon Niche */}
                  <div
                    className="ink-well relative z-10 mb-3 flex h-16 w-24 items-center justify-center"
                    style={{
                      borderColor: isEvo || isGilded ? 'rgba(232, 188, 104, 0.55)' : 'rgba(206, 212, 208, 0.16)',
                    }}
                  >
                    <img
                      src={iconUrl}
                      alt={choice.title}
                      className="pixelated h-10 w-auto object-contain transition-transform duration-150 group-hover:scale-110"
                    />
                  </div>

                  {/* Opaque Engraved Title */}
                  <h3
                    className="font-pixel relative z-10 mb-1.5 text-lg leading-tight font-bold tracking-wide uppercase"
                    style={{ color: isEvo || isGilded ? '#fae099' : '#f2efe4' }}
                  >
                    {choice.title}
                  </h3>

                  {choice.bonusTag ? (
                    <div className="font-num relative z-10 mb-1.5 text-[10px] font-bold tracking-wide text-[#f6d275] uppercase">
                      {choice.bonusTag}
                    </div>
                  ) : choice.synergyHint ? (
                    <div
                      className="font-num relative z-10 mb-1.5 text-[10px] font-bold tracking-wide uppercase"
                      style={{ color: isEvo ? '#e8bc68' : choice.accent }}
                    >
                      {choice.synergyHint}
                    </div>
                  ) : null}

                  <p className="relative z-10 mb-3 flex-1 text-xs leading-relaxed text-[#c8c3b5]">
                    {choice.description}
                  </p>

                  {/* Base Stat Line */}
                  <div
                    className="font-num relative z-10 mt-auto w-full border-t border-white/12 pt-2.5 text-[11px] font-bold tracking-wide uppercase"
                    style={{ color: isEvo || isGilded ? '#f0c869' : choice.accent }}
                  >
                    {choice.statDelta}
                  </div>
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

import { RefreshCw, Skull, Sparkles, Sword, X } from 'lucide-react';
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
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0d1012]/80 px-4 py-6 backdrop-blur-[2px]">
      <div className="pixel-panel flex max-h-[92vh] w-full max-w-4xl flex-col items-center overflow-y-auto px-5 py-6 sm:px-8 sm:py-7">
        {/* Header plaque */}
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="font-num mb-1 text-[11px] font-medium tracking-wider text-[#c89643] uppercase">
            Wave {wave} Cleared · +{waveBonus.toLocaleString()} pts
          </div>
          <h2 className="font-pixel text-2xl font-extrabold tracking-wider text-[#ddd9cc] uppercase sm:text-3xl">
            Claim Your Armament
          </h2>
          <p className="mt-1 text-xs text-[#9e998b] sm:text-sm">
            Pick one stone tablet before Wave {wave + 1} begins · Press 1, 2, or 3
          </p>
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              disabled={rerollsLeft <= 0}
              onClick={onReroll}
              className={`pixel-btn-secondary font-num flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-bold tracking-wider uppercase ${
                rerollsLeft > 0 ? 'cursor-pointer text-[#e0b25c]' : 'cursor-not-allowed opacity-45 text-[#8a8679]'
              }`}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Reroll [R] ({rerollsLeft})
            </button>
            <div className="ink-well font-num flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-bold tracking-wider text-[#c8c3b5] uppercase">
              <X className="h-3 w-3 text-[#d4574c]" />
              Banish left: {banishesLeft}
            </div>
          </div>
        </div>

        {/* 3 Carved Weathered Tombstone Cards (Image 3 shape × Image 2 gritty palette) */}
        <div className="grid w-full grid-cols-1 gap-5 md:grid-cols-3">
          {choices.map((choice, idx) => {
            const isEvo = choice.kind === 'evolution';
            const isRelic = choice.kind === 'relic';
            const isMelee = choice.kind === 'melee';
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
                    className="ink-well absolute top-3 right-3 z-20 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full border-[#6b3c38] bg-[#211818]/95 text-[#e07a70] transition-colors hover:border-[#e05d50] hover:bg-[#3a1f1e] hover:text-[#ffd6d2]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => onPick(idx)}
                  style={{ '--card-accent': isEvo ? '#e0b25c' : choice.accent } as CSSProperties}
                  className={`tombstone-card group flex min-h-[280px] w-full cursor-pointer flex-col items-center px-5 pt-7 pb-5 text-center ${
                    isEvo ? 'tombstone-evo' : ''
                  }`}
                >
                {/* Decorative stone cracks & corner rivets SVG */}
                <svg
                  aria-hidden="true"
                  viewBox="0 0 200 280"
                  className="pointer-events-none absolute inset-0 h-full w-full opacity-35"
                  preserveAspectRatio="none"
                >
                  {/* Carved inner arch line */}
                  <path
                    d="M16 266 L16 56 Q100 6 184 56 L184 266 Z"
                    fill="none"
                    stroke={isEvo ? '#c89643' : '#141718'}
                    strokeWidth="2"
                  />
                  {/* Hairline stone cracks */}
                  <path d="M18 96 L42 104 L52 122" fill="none" stroke="#111415" strokeWidth="1.6" />
                  <path d="M182 142 L156 150 L148 168 L138 172" fill="none" stroke="#111415" strokeWidth="1.5" />
                  <path d="M32 232 L46 218 L58 220" fill="none" stroke="#111415" strokeWidth="1.3" />
                  {/* Corner bolts */}
                  <circle cx="24" cy="256" r="3" fill="#181b1c" stroke="#646a68" strokeWidth="1" />
                  <circle cx="176" cy="256" r="3" fill="#181b1c" stroke="#646a68" strokeWidth="1" />
                </svg>

                {/* Keybind stamp at apex */}
                <div
                  className="font-num relative z-10 mb-3 flex h-7 w-7 items-center justify-center rounded-full border text-xs font-bold"
                  style={{
                    borderColor: isEvo ? '#e0b25c' : '#5e6462',
                    backgroundColor: isEvo ? '#c89643' : '#191d1f',
                    color: isEvo ? '#161410' : '#ddd9cc',
                  }}
                >
                  {idx + 1}
                </div>

                {/* Engraved skull crest for Evolutions / Relic Trinkets */}
                {isEvo ? (
                  <div className="relative z-10 mb-1.5 flex items-center gap-1 text-[10px] font-bold tracking-widest text-[#e0b25c] uppercase">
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
                  <p className="font-num relative z-10 mb-1 text-[10px] font-medium tracking-wider text-[#9e998b] uppercase">
                    {choice.subtitle}
                  </p>
                )}

                {/* Recessed weapon / perk stone niche */}
                <div
                  className="ink-well relative z-10 mb-3.5 flex h-16 w-24 items-center justify-center"
                  style={{
                    borderColor: isEvo ? '#c89643' : '#3d4342',
                  }}
                >
                  <img
                    src={iconUrl}
                    alt={choice.title}
                    className="pixelated h-10 w-auto object-contain transition-transform duration-150 group-hover:scale-110"
                  />
                </div>

                {/* Engraved Title */}
                <h3
                  className="font-pixel relative z-10 mb-1.5 text-lg leading-tight font-extrabold tracking-wide uppercase"
                  style={{ color: isEvo ? '#f0d28d' : '#ddd9cc' }}
                >
                  {choice.title}
                </h3>

                {choice.synergyHint ? (
                  <div
                    className="font-num relative z-10 mb-2 text-[10px] font-bold tracking-wide uppercase"
                    style={{ color: isEvo ? '#e0b25c' : choice.accent }}
                  >
                    {choice.synergyHint}
                  </div>
                ) : null}

                <p className="relative z-10 mb-4 flex-1 text-xs leading-relaxed text-[#b9b4a6]">
                  {choice.description}
                </p>

                {/* Carved base stat slab */}
                <div
                  className="font-num relative z-10 mt-auto w-full border-t border-[#434947] pt-2.5 text-[11px] font-bold tracking-wide uppercase"
                  style={{ color: isEvo ? '#e0b25c' : choice.accent }}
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

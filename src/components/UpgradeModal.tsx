import type { CSSProperties } from 'react';
import { getUpgradeIconDataUrl } from '../game/pixelArt';
import type { UpgradeChoice } from '../game/types';

interface UpgradeModalProps {
  wave: number;
  waveBonus: number;
  choices: UpgradeChoice[];
  onPick: (index: number) => void;
}

export function UpgradeModal({ wave, waveBonus, choices, onPick }: UpgradeModalProps) {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0d1018]/78 px-4 py-8">
      <div className="pixel-panel flex w-full max-w-4xl flex-col items-center px-6 py-7 md:px-8">
        <div className="mb-6 text-center">
          <p className="mb-1 text-xs font-medium text-[#f5a623]">
            Wave {wave} Cleared · +{waveBonus.toLocaleString()} pts
          </p>
          <h2 className="font-pixel text-xl font-bold text-[#eef0f6] md:text-2xl">
            Choose an Upgrade
          </h2>
          <p className="mt-1.5 text-sm text-[#9aa3ba]">
            Select one weapon or perk before Wave {wave + 1} begins. Press 1, 2, or 3.
          </p>
        </div>

        <div className="grid w-full grid-cols-1 gap-4 md:grid-cols-3">
          {choices.map((choice, idx) => {
            const isEvo = choice.kind === 'evolution';
            const iconUrl = getUpgradeIconDataUrl(choice.kind === 'perk' ? 'perk' : 'weapon', choice.id);
            return (
              <button
                key={choice.uid}
                type="button"
                onClick={() => onPick(idx)}
                style={{ '--card-accent': choice.accent } as CSSProperties}
                className={`pixel-card-choice group flex cursor-pointer flex-col items-start p-5 text-left ${
                  isEvo ? 'ring-2 ring-[#ffd166]/80' : ''
                }`}
              >
                <div className="mb-4 flex w-full items-center justify-between">
                  <div
                    className="flex h-14 w-16 items-center justify-center border bg-[#121622]"
                    style={{ borderColor: isEvo ? choice.accent : '#32394f' }}
                  >
                    <img
                      src={iconUrl}
                      alt={choice.title}
                      className="pixelated h-9 w-auto object-contain transition-transform duration-150 group-hover:scale-110"
                    />
                  </div>
                  <span className="font-pixel flex h-7 w-7 items-center justify-center border border-[#444e6b] bg-[#181c2b] text-xs font-bold text-[#d4dae8]">
                    {idx + 1}
                  </span>
                </div>

                <p
                  className="mb-1 text-xs font-medium"
                  style={{ color: isEvo ? choice.accent : '#9aa3ba' }}
                >
                  {choice.subtitle}
                </p>
                <h3 className="font-pixel mb-2 text-sm font-bold text-[#eef0f6]">
                  {isEvo ? `★ ${choice.title}` : choice.title}
                </h3>
                {choice.synergyHint ? (
                  <div
                    className="font-pixel mb-2 inline-block border px-2 py-0.5 text-[9px] font-bold tracking-wide uppercase"
                    style={{
                      borderColor: choice.accent,
                      color: isEvo ? '#12151f' : choice.accent,
                      backgroundColor: isEvo ? choice.accent : 'rgba(18, 22, 34, 0.9)',
                    }}
                  >
                    {choice.synergyHint}
                  </div>
                ) : null}
                <p className="mb-4 flex-1 text-sm leading-relaxed text-[#bfc7dc]">
                  {choice.description}
                </p>

                <div
                  className="font-pixel mt-auto w-full border-t border-[#32394f] pt-3 text-[11px] font-bold"
                  style={{ color: choice.accent }}
                >
                  {choice.statDelta}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

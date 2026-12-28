import { X } from 'lucide-react';
import { gameAudio } from '../game/audio';
import { SURVIVOR_CLASSES } from '../game/meta';
import { getClassIconDataUrl } from '../game/pixelArt';
import type { SurvivorClassId } from '../game/types';

interface SurvivorSelectModalProps {
  selectedClass: SurvivorClassId;
  onSelectClass: (id: SurvivorClassId) => void;
  onClose: () => void;
}

export function SurvivorSelectModal({
  selectedClass,
  onSelectClass,
  onClose,
}: SurvivorSelectModalProps) {
  return (
    <div className="modal-backdrop fixed inset-0 z-40 flex items-center justify-center px-4 py-6">
      <div className="pixel-panel flex max-h-[90vh] w-full max-w-3xl flex-col px-5 py-5 sm:px-6 sm:py-6">
        <div className="mb-5 flex items-center justify-between gap-4 border-b border-white/12 pb-4">
          <div>
            <h2 className="font-pixel ui-title text-xl font-bold tracking-wider uppercase sm:text-2xl">
              Choose Survivor
            </h2>
            <p className="mt-1 text-xs text-[#b2ada0]">
              Choose a fixed field trait.
              <span className="ml-1 sm:hidden"> Swipe to compare.</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close survivor selection"
            className="pixel-btn-secondary flex h-9 w-9 cursor-pointer items-center justify-center"
          >
            <X className="h-4 w-4 text-[#ddd9cc]" />
          </button>
        </div>

        <div
          className="modal-scroll flex flex-1 snap-x snap-mandatory gap-3 overflow-x-auto overflow-y-hidden pb-2 sm:grid sm:grid-cols-3 sm:overflow-x-visible sm:overflow-y-visible sm:snap-none"
          role="region"
          aria-label="Survivor choices"
          tabIndex={0}
        >
          {SURVIVOR_CLASSES.map((survivor) => {
            const active = selectedClass === survivor.id;
            return (
              <button
                key={survivor.id}
                type="button"
                onClick={() => {
                  gameAudio.unlock();
                  gameAudio.playWeaponSwap();
                  onSelectClass(survivor.id);
                }}
                aria-pressed={active}
                className={`ui-card flex min-h-52 w-[260px] shrink-0 snap-center cursor-pointer flex-col items-center gap-3 p-4 text-center sm:w-auto sm:shrink ${
                  active
                    ? 'ui-card--selected'
                    : ''
                }`}
                style={active ? { borderColor: survivor.accent } : undefined}
              >
                <div
                  className="ink-well relative flex h-24 w-full items-center justify-center overflow-hidden"
                  style={{ borderColor: active ? survivor.accent : '#353b3a' }}
                >
                  <img
                    src={getClassIconDataUrl(survivor.id)}
                    alt=""
                    aria-hidden="true"
                    className="pixelated h-20 w-20 object-contain"
                  />
                  <span className="font-num absolute right-2 bottom-1 text-[9px] font-bold tracking-widest text-white/45 uppercase">
                    Field record
                  </span>
                </div>
                <span className="font-pixel text-sm font-bold tracking-wide uppercase" style={{ color: survivor.accent }}>
                  {survivor.name}
                </span>
                <span className="font-num text-[10px] font-bold tracking-wider text-[#e0b25c] uppercase">
                  {survivor.traitName}
                </span>
                <span className="text-xs leading-relaxed text-[#b9b4a6]">{survivor.passive}</span>
                <span className="font-num mt-auto text-[10px] font-bold tracking-wider uppercase">
                  {active ? (
                    <span className="text-[#78c7a2]">Selected</span>
                  ) : (
                    <span className="text-[#9e998b]">Select Survivor</span>
                  )}
                </span>
              </button>
            );
          })}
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

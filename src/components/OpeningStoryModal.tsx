import { ChevronRight, X } from 'lucide-react';
import { useEffect, useState } from 'react';

interface OpeningBeat {
  heading: string;
  body: string;
  cue: string;
}

const OPENING_BEATS: readonly OpeningBeat[] = [
  {
    heading: 'Purok 4 · Dusk',
    body: 'Tatlong taon nang aprubado ang drainage wall. Hindi kailanman itinayo.',
    cue: 'Barangay Duskward',
  },
  {
    heading: 'Habagat Rain',
    body: 'Nang bumuhos ang ulan, sumabog ang mga bariles. Isinara ang highway at tinawag itong maintenance.',
    cue: 'Ang Bulok',
  },
  {
    heading: 'Keep The Radio Alive',
    body: 'Hawakan ang kanto. Hanapin ang makukuha mo. Panatilihing buhay ang radyo.',
    cue: 'Unarmed Start',
  },
];

interface OpeningStoryModalProps {
  onComplete: () => void;
}

export function OpeningStoryModal({ onComplete }: OpeningStoryModalProps) {
  const [beatIndex, setBeatIndex] = useState(0);
  const beat = OPENING_BEATS[beatIndex];
  const isLast = beatIndex >= OPENING_BEATS.length - 1;

  const advance = () => {
    if (isLast) {
      onComplete();
    } else {
      setBeatIndex((idx) => idx + 1);
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onComplete();
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        advance();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  return (
    <div className="modal-backdrop fixed inset-0 z-40 flex items-center justify-center px-4 py-6">
      <div className="pixel-panel w-full max-w-md px-6 py-5 text-left">
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold tracking-wider text-[#9e998b] uppercase">
            {beat.cue} · {beatIndex + 1}/{OPENING_BEATS.length}
          </span>
          <button
            type="button"
            onClick={onComplete}
            aria-label="Skip intro"
            className="inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-semibold text-[#8a8679] hover:text-[#ddd9cc]"
          >
            <span>Skip</span>
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <h2 className="font-pixel ui-title mb-2 text-2xl font-bold tracking-wider uppercase">
          {beat.heading}
        </h2>
        <p className="mb-5 text-sm leading-relaxed text-[#ddd9cc]">{beat.body}</p>

        <div className="flex items-center justify-between gap-3">
          <div className="flex gap-1.5" aria-hidden="true">
            {OPENING_BEATS.map((_, idx) => (
              <span
                key={idx}
                className={`h-1.5 w-5 rounded-full ${
                  idx === beatIndex ? 'bg-[#e0b25c]' : 'bg-white/20'
                }`}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={advance}
            className="ui-btn ui-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold uppercase"
          >
            <span>{isLast ? 'Enter Street' : 'Continue'}</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}

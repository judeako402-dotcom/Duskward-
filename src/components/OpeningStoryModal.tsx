import { X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { gameAudio } from '../game/audio';

interface OpeningBeat {
  heading: string;
  body: string;
  cue: string;
  voiceText: string;
  voiceRole: 'survivor' | 'infected' | 'radio';
}

const OPENING_BEATS: readonly OpeningBeat[] = [
  {
    heading: 'Purok 4 · Dusk',
    body: 'Tatlong taon nang aprubado ang drainage wall. Hindi kailanman itinayo.',
    cue: 'Barangay Duskward',
    voiceText: 'Tatlong taon nang aprubado ang drainage wall. Hindi kailanman itinayo.',
    voiceRole: 'survivor',
  },
  {
    heading: 'Habagat Rain',
    body: 'Nang bumuhos ang ulan, sumabog ang mga bariles. Isinara ang highway at tinawag itong maintenance.',
    cue: 'Ang Bulok',
    voiceText: 'Nang bumuhos ang ulan, sumabog ang mga bariles.',
    voiceRole: 'survivor',
  },
  {
    heading: 'Keep The Radio Alive',
    body: 'Hawakan ang kanto. Hanapin ang makukuha mo. Panatilihing buhay ang radyo.',
    cue: 'Unarmed Start',
    voiceText: 'Hawakan ang kanto. Hanapin ang makukuha mo.',
    voiceRole: 'survivor',
  },
];

interface OpeningStoryModalProps {
  onComplete: () => void;
}

export function OpeningStoryModal({ onComplete }: OpeningStoryModalProps) {
  const [beatIndex, setBeatIndex] = useState(0);
  const [typePos, setTypePos] = useState(0);
  const [typeComplete, setTypeComplete] = useState(false);
  const [showSkip, setShowSkip] = useState(false);
  const [skipHold, setSkipHold] = useState(0);

  const beat = OPENING_BEATS[beatIndex];
  const isLast = beatIndex >= OPENING_BEATS.length - 1;
  const typeRef = useRef<number>(0);
  const skipRef = useRef<number>(0);

  const advance = useCallback(() => {
    setTypePos(0);
    setTypeComplete(false);
    if (isLast) {
      onComplete();
    } else {
      setBeatIndex((idx) => idx + 1);
    }
  }, [isLast, onComplete]);

  useEffect(() => {
    // Play voice line for the current beat
    gameAudio.playTagalogLine(beat.voiceText, beat.voiceRole, 'fil-PH', 3);
  }, [beat]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onComplete();
        return;
      }
      if (!showSkip && !typeComplete) {
        // Fast-forward typewriter
        setTypePos(beat.body.length);
        setTypeComplete(true);
        setShowSkip(true);
        return;
      }
      if (e.key === 'Enter' || e.key === ' ' || e.code === 'Space') {
        e.preventDefault();
        if (!typeComplete) {
          setTypePos(beat.body.length);
          setTypeComplete(true);
          setShowSkip(true);
        } else {
          advance();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [beat, beatIndex, showSkip, typeComplete, advance, onComplete]);

  // Typewriter animation
  useEffect(() => {
    if (typeComplete) return;
    const interval = setInterval(() => {
      setTypePos((p) => {
        if (p >= beat.body.length) {
          setTypeComplete(true);
          return p;
        }
        return p + 1;
      });
    }, 35);
    return () => clearInterval(interval);
  }, [beat, typeComplete]);

  // Skip hold timer
  useEffect(() => {
    if (!showSkip) return;
    const interval = setInterval(() => {
      setSkipHold((s) => {
        if (s >= 1) {
          advance();
          return s;
        }
        return s + 0.1;
      });
    }, 100);
    return () => clearInterval(interval);
  }, [showSkip, advance]);

  const progress = (typePos / beat.body.length) * 100;

  return (
    <div className="modal-backdrop fixed inset-0 z-40 flex items-center justify-center px-4 py-6">
      <div className="pixel-panel relative w-full max-w-md px-6 py-6 overflow-hidden">
        {/* Corner rivets */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-3 left-3 w-2 h-2 bg-[#e0b25c]" />
          <div className="absolute top-3 right-3 w-2 h-2 bg-[#e0b25c]" />
          <div className="absolute bottom-3 left-3 w-2 h-2 bg-[#e0b25c]" />
          <div className="absolute bottom-3 right-3 w-2 h-2 bg-[#e0b25c]" />
        </div>

        <div className="mb-3 flex items-center justify-between gap-2">
          <span className="text-[10px] font-semibold tracking-wider text-[#9e998b] uppercase">
            {beat.cue} · {beatIndex + 1}/{OPENING_BEATS.length}
          </span>
          <button
            type="button"
            onClick={onComplete}
            aria-label="Skip intro"
            className="inline-flex items-center gap-1 rounded px-2 py-1 text-[10px] font-semibold text-[#8a8679] hover:text-[#ddd9cc]"
          >
            <span>Skip</span>
            <X className="h-3 w-3" />
          </button>
        </div>

        <h2 className="font-pixel ui-title mb-2 text-2xl font-bold tracking-wider uppercase text-[#e0b25c]">
          {beat.heading}
        </h2>

        {/* Typewriter text body */}
        <div className="mb-5 text-sm leading-relaxed text-[#f2efe4] font-mono relative">
          <span>{beat.body.slice(0, typePos)}</span>
          {typePos < beat.body.length && <span className="text-[#e0b25c] animate-pulse">█</span>}
        </div>

        {/* Progress bar */}
        <div className="mb-4 h-1.5 w-full bg-white/10 rounded overflow-hidden">
          <div
            className="h-full bg-[#e0b25c] rounded"
            style={{ width: `${progress}%` }}
          />
        </div>

        <div className="flex items-center justify-between gap-3">
          <div className="flex gap-1.5" aria-hidden="true">
            {OPENING_BEATS.map((_, idx) => (
              <span
                key={idx}
                className={`h-1.5 w-5 rounded-full transition-colors ${
                  idx < beatIndex ? 'bg-[#e0b25c]' : idx === beatIndex ? 'bg-[#e0b25c]' : 'bg-white/20'
                }`}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={advance}
            disabled={!typeComplete}
            className={`ui-btn inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold uppercase ${
              !typeComplete ? 'opacity-50 cursor-not-allowed' : 'ui-btn-primary hover:text-[#ddd9cc]'
            }`}
          >
            <span>{isLast ? 'Enter Street' : 'Continue'}</span>
          </button>
        </div>

        {showSkip && !typeComplete && (
          <div className="mt-3 flex justify-center">
            <span className="text-[10px] text-[#8a8679] font-pixel tracking-wider uppercase animate-pulse">
              Space to finish line · Esc to skip intro
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

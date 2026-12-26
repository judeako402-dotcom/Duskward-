import { Flame, RefreshCw, Repeat2, Sparkles, Wind } from 'lucide-react';
import { useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';

interface TouchControlsProps {
  molotovs: number;
  dashReady: boolean;
  reloading: boolean;
  canSwap: boolean;
  ultCharge: number;
  ultReady: boolean;
  ultAccent: string;
  onMove: (x: number, y: number) => void;
  onAim: (x: number, y: number, active: boolean, firing: boolean) => void;
  onDash: () => void;
  onMolotov: () => void;
  onReload: () => void;
  onSwap: () => void;
  onUlt: () => void;
}

const STICK_MAX_RADIUS = 38;

interface StickKnobState {
  dx: number;
  dy: number;
  active: boolean;
}

export function TouchControls({
  molotovs,
  dashReady,
  reloading,
  canSwap,
  ultCharge,
  ultReady,
  ultAccent,
  onMove,
  onAim,
  onDash,
  onMolotov,
  onReload,
  onSwap,
  onUlt,
}: TouchControlsProps) {
  const movePointerId = useRef<number | null>(null);
  const moveOrigin = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const aimPointerId = useRef<number | null>(null);
  const aimOrigin = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const [moveKnob, setMoveKnob] = useState<StickKnobState>({ dx: 0, dy: 0, active: false });
  const [aimKnob, setAimKnob] = useState<StickKnobState>({ dx: 0, dy: 0, active: false });

  const computeOffset = (clientX: number, clientY: number, origin: { x: number; y: number }) => {
    const rawX = clientX - origin.x;
    const rawY = clientY - origin.y;
    const dist = Math.hypot(rawX, rawY);
    const clamped = Math.min(dist, STICK_MAX_RADIUS);
    const scale = dist > 0.001 ? clamped / dist : 0;
    const dx = rawX * scale;
    const dy = rawY * scale;
    return {
      dx,
      dy,
      nx: dx / STICK_MAX_RADIUS,
      ny: dy / STICK_MAX_RADIUS,
      mag: clamped / STICK_MAX_RADIUS,
    };
  };

  const handleMoveDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (movePointerId.current !== null) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    const origin = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    movePointerId.current = e.pointerId;
    moveOrigin.current = origin;
    const { dx, dy, nx, ny } = computeOffset(e.clientX, e.clientY, origin);
    setMoveKnob({ dx, dy, active: true });
    onMove(nx, ny);
  };

  const handleMoveMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (movePointerId.current !== e.pointerId) return;
    const { dx, dy, nx, ny } = computeOffset(e.clientX, e.clientY, moveOrigin.current);
    setMoveKnob({ dx, dy, active: true });
    onMove(nx, ny);
  };

  const handleMoveUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (movePointerId.current !== e.pointerId) return;
    movePointerId.current = null;
    setMoveKnob({ dx: 0, dy: 0, active: false });
    onMove(0, 0);
  };

  const handleAimDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (aimPointerId.current !== null) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    const origin = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    aimPointerId.current = e.pointerId;
    aimOrigin.current = origin;
    const { dx, dy, nx, ny, mag } = computeOffset(e.clientX, e.clientY, origin);
    setAimKnob({ dx, dy, active: true });
    onAim(nx, ny, mag > 0.1, mag > 0.25);
  };

  const handleAimMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (aimPointerId.current !== e.pointerId) return;
    const { dx, dy, nx, ny, mag } = computeOffset(e.clientX, e.clientY, aimOrigin.current);
    setAimKnob({ dx, dy, active: true });
    onAim(nx, ny, mag > 0.1, mag > 0.25);
  };

  const handleAimUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (aimPointerId.current !== e.pointerId) return;
    aimPointerId.current = null;
    setAimKnob({ dx: 0, dy: 0, active: false });
    onAim(0, 0, false, false);
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-20 select-none">
      {/* Left virtual movement stick */}
      <div
        onPointerDown={handleMoveDown}
        onPointerMove={handleMoveMove}
        onPointerUp={handleMoveUp}
        onPointerCancel={handleMoveUp}
        aria-label="Move stick"
        className="pointer-events-auto touch-none fixed bottom-6 left-6 flex h-28 w-28 items-center justify-center rounded-full border-2 border-[#4d5673]/75 bg-[#121622]/55"
      >
        <div
          className={`h-11 w-11 rounded-full border-2 transition-colors ${
            moveKnob.active
              ? 'border-[#f5a623] bg-[#f5a623]/40'
              : 'border-[#7c87a6]/80 bg-[#2a3146]/75'
          }`}
          style={{
            transform: `translate3d(${moveKnob.dx}px, ${moveKnob.dy}px, 0)`,
          }}
        />
      </div>

      {/* Right-side action buttons + aim-and-fire stick */}
      <div className="pointer-events-none fixed right-4 bottom-5 flex items-end gap-3 sm:right-6 sm:bottom-6 sm:gap-4">
        <div className="flex flex-col gap-2 pb-1 sm:gap-2.5">
          {/* Glowing Class Ultimate button */}
          <div className="flex items-center justify-end">
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                onUlt();
              }}
              disabled={!ultReady}
              aria-label="Trigger Class Ultimate"
              className={`pointer-events-auto touch-none relative flex h-11 w-[7.5rem] items-center justify-center gap-1.5 overflow-hidden rounded-sm border-2 font-pixel text-[10px] font-bold tracking-wide active:scale-95 disabled:opacity-75 sm:h-10 sm:w-[6.5rem] ${
                ultReady ? 'animate-pulse text-[#0e121c]' : 'border-[#4d5673]/85 bg-[#151a29]/85 text-[#cfd6ea]'
              }`}
              style={
                ultReady
                  ? { backgroundColor: ultAccent, borderColor: '#fff5d6' }
                  : undefined
              }
            >
              {!ultReady ? (
                <div
                  className="absolute inset-y-0 left-0 opacity-35"
                  style={{
                    width: `${Math.round(ultCharge * 100)}%`,
                    backgroundColor: ultAccent,
                  }}
                />
              ) : null}
              <Sparkles className="relative h-3.5 w-3.5" />
              <span className="relative">
                {ultReady ? 'ULT!' : `${Math.round(ultCharge * 100)}%`}
              </span>
            </button>
          </div>
          <div className="flex items-center justify-end gap-2 sm:gap-2.5">
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                onSwap();
              }}
              disabled={!canSwap}
              aria-label="Swap weapon"
              className="pointer-events-auto touch-none flex h-14 w-14 items-center justify-center rounded-sm border-2 border-[#5d688a]/90 bg-[#171c2b]/88 text-[#e4e8f2] active:bg-[#2a324a] disabled:opacity-35 sm:h-12 sm:w-12"
            >
              <Repeat2 className="h-6 w-6 sm:h-5 sm:w-5" />
            </button>
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                onReload();
              }}
              aria-label="Reload or active reload"
              className={`pointer-events-auto touch-none flex h-14 w-14 flex-col items-center justify-center rounded-sm border-2 active:scale-95 sm:h-12 sm:w-12 ${
                reloading
                  ? 'border-[#ffd166] bg-[#3d2f14]/90 text-[#ffd166]'
                  : 'border-[#5d688a]/90 bg-[#171c2b]/88 text-[#e4e8f2]'
              }`}
            >
              <RefreshCw className="h-5 w-5 sm:h-4 sm:w-4" />
              <span className="font-pixel mt-0.5 text-[9px] leading-none">{reloading ? 'R!' : 'RLD'}</span>
            </button>
          </div>
          <div className="flex items-center justify-end gap-2 sm:gap-2.5">
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                onMolotov();
              }}
              disabled={molotovs <= 0}
              aria-label="Throw Molotov"
              className="pointer-events-auto touch-none relative flex h-14 w-14 items-center justify-center rounded-sm border-2 border-[#a84f32] bg-[#2b1714]/90 text-[#ff8a5b] active:scale-95 disabled:opacity-40 sm:h-12 sm:w-12"
            >
              <Flame className="h-6 w-6 sm:h-5 sm:w-5" />
              <span className="font-pixel absolute -top-1.5 -right-1.5 min-w-[20px] rounded-xs border border-[#4d352a] bg-[#141722] px-1 text-center text-[10px] font-bold tabular-nums text-[#ffd166]">
                {molotovs}
              </span>
            </button>
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                onDash();
              }}
              disabled={!dashReady}
              aria-label="Dash"
              className={`pointer-events-auto touch-none flex h-14 w-14 items-center justify-center rounded-sm border-2 active:scale-95 disabled:opacity-40 sm:h-12 sm:w-12 ${
                dashReady
                  ? 'border-[#45c4b0] bg-[#14292b]/90 text-[#7ce8da]'
                  : 'border-[#4d5673]/75 bg-[#171c2b]/80 text-[#8d97b0]'
              }`}
            >
              <Wind className="h-6 w-6 sm:h-5 sm:w-5" />
            </button>
          </div>
        </div>

        <div
          onPointerDown={handleAimDown}
          onPointerMove={handleAimMove}
          onPointerUp={handleAimUp}
          onPointerCancel={handleAimUp}
          aria-label="Aim and fire stick"
          className="pointer-events-auto touch-none flex h-28 w-28 items-center justify-center rounded-full border-2 border-[#d97736]/85 bg-[#1a1414]/60"
        >
          <div
            className={`h-11 w-11 rounded-full border-2 transition-colors ${
              aimKnob.active
                ? 'border-[#ff8a4c] bg-[#e05b3a]/45'
                : 'border-[#b06a46]/85 bg-[#36231e]/80'
            }`}
            style={{
              transform: `translate3d(${aimKnob.dx}px, ${aimKnob.dy}px, 0)`,
            }}
          />
        </div>
      </div>
    </div>
  );
}

import { Bomb, Crosshair, Flame, RefreshCw, Repeat2, Search, Sword, Wind } from 'lucide-react';
import { useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';

interface TouchControlsProps {
  molotovs: number;
  turrets: number;
  mines: number;
  dashReady: boolean;
  shoveReady: boolean;
  reloading: boolean;
  canSwap: boolean;
  size: number;
  opacity: number;
  onMove: (x: number, y: number) => void;
  onAim: (x: number, y: number, active: boolean, firing: boolean) => void;
  onDash: () => void;
  onShove: () => void;
  onMolotov: () => void;
  onTurret: () => void;
  onMine: () => void;
  onReload: () => void;
  onSwap: () => void;
  interactionHint: 'search' | 'swap' | null;
  onInteractHold: (held: boolean) => void;
}

const STICK_MAX_RADIUS = 38;

interface StickKnobState {
  dx: number;
  dy: number;
  active: boolean;
}

export function TouchControls({
  molotovs,
  turrets,
  mines,
  dashReady,
  shoveReady,
  reloading,
  canSwap,
  size,
  opacity,
  onMove,
  onAim,
  onDash,
  onShove,
  onMolotov,
  onTurret,
  onMine,
  onReload,
  onSwap,
  interactionHint,
  onInteractHold,
}: TouchControlsProps) {
  const movePointerId = useRef<number | null>(null);
  const moveOrigin = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const aimPointerId = useRef<number | null>(null);
  const aimOrigin = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const [moveKnob, setMoveKnob] = useState<StickKnobState>({ dx: 0, dy: 0, active: false });
  const [aimKnob, setAimKnob] = useState<StickKnobState>({ dx: 0, dy: 0, active: false });

  const clampedSize = Math.max(0.75, Math.min(1.35, size));
  const clampedOpacity = Math.max(0.35, Math.min(1, opacity));

  const computeOffset = (clientX: number, clientY: number, origin: { x: number; y: number }) => {
    const rawX = clientX - origin.x;
    const rawY = clientY - origin.y;
    const dist = Math.hypot(rawX, rawY);
    const maxR = STICK_MAX_RADIUS * clampedSize;
    const clamped = Math.min(dist, maxR);
    const scale = dist > 0.001 ? clamped / dist : 0;
    const dx = rawX * scale;
    const dy = rawY * scale;
    return {
      dx: dx / clampedSize,
      dy: dy / clampedSize,
      nx: dx / maxR,
      ny: dy / maxR,
      mag: clamped / maxR,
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
    <div
      className="pointer-events-none fixed inset-0 z-20 select-none"
      style={{ opacity: clampedOpacity }}
    >
      {/* Left movement stick */}
      <div
        onPointerDown={handleMoveDown}
        onPointerMove={handleMoveMove}
        onPointerUp={handleMoveUp}
        onPointerCancel={handleMoveUp}
        aria-label="Move stick"
        className="touch-control-stick touch-control-stick--move touch-control-surface pointer-events-auto touch-none fixed bottom-5 left-5 flex h-28 w-28 origin-bottom-left items-center justify-center rounded-full border-2"
        style={{ transform: `scale(${clampedSize})` }}
      >
        <div
          className={`touch-control-knob touch-control-stick-knob h-11 w-11 rounded-full border-2 transition-colors ${
            moveKnob.active ? 'touch-control-knob--active' : ''
          }`}
          style={{
            transform: `translate3d(${moveKnob.dx}px, ${moveKnob.dy}px, 0)`,
          }}
        />
      </div>

      {/* Right-side action buttons + aim stick */}
      <div
        className="touch-control-cluster pointer-events-none fixed right-4 bottom-5 flex origin-bottom-right items-end gap-2.5 sm:right-6 sm:bottom-6 sm:gap-3.5"
        style={{ transform: `scale(${clampedSize})` }}
      >
        <div className="touch-control-actions flex flex-col gap-1.5 pb-1 sm:gap-2">
          {interactionHint ? (
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                e.currentTarget.setPointerCapture(e.pointerId);
                onInteractHold(true);
              }}
              onPointerUp={() => onInteractHold(false)}
              onPointerCancel={() => onInteractHold(false)}
              aria-label={interactionHint === 'search' ? 'Hold to search' : 'Hold to swap weapon'}
              className="touch-control-button pointer-events-auto touch-none flex h-9 min-w-[72px] items-center justify-center gap-1 border px-2 active:scale-95"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="font-num text-[8px] font-bold uppercase">
                {interactionHint === 'search' ? 'Search' : 'Swap'}
              </span>
            </button>
          ) : null}
          <div className="flex items-center justify-end gap-1.5">
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                onShove();
              }}
              disabled={!shoveReady}
              aria-label="Melee shove"
              className="touch-control-button pointer-events-auto touch-none flex h-9 w-11 items-center justify-center border active:scale-95 disabled:opacity-35"
            >
              <Sword className="h-4 w-4" />
            </button>
          </div>

          <div className="flex items-center justify-end gap-1.5 sm:gap-2">
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                onTurret();
              }}
              disabled={turrets <= 0}
              aria-label="Deploy turret"
              className="touch-control-button touch-control-button--teal pointer-events-auto touch-none relative flex h-11 w-12 items-center justify-center border active:scale-95 disabled:opacity-35"
            >
              <Crosshair className="h-4 w-4" />
              <span className="touch-control-count font-num absolute -top-1.5 -right-1 min-w-[16px] rounded-[4px] border px-0.5 text-center text-[9px] font-bold tabular-nums">
                {turrets}
              </span>
            </button>
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                onMine();
              }}
              disabled={mines <= 0}
              aria-label="Deploy mine"
              className="touch-control-button touch-control-button--amber pointer-events-auto touch-none relative flex h-11 w-12 items-center justify-center border active:scale-95 disabled:opacity-35"
            >
              <Bomb className="h-4 w-4" />
              <span className="touch-control-count font-num absolute -top-1.5 -right-1 min-w-[16px] rounded-[4px] border px-0.5 text-center text-[9px] font-bold tabular-nums">
                {mines}
              </span>
            </button>
          </div>

          <div className="flex items-center justify-end gap-1.5 sm:gap-2">
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                onSwap();
              }}
              disabled={!canSwap}
              aria-label="Swap weapon"
              className="touch-control-button pointer-events-auto touch-none flex h-12 w-12 items-center justify-center border active:bg-[#e8eee8] disabled:opacity-35"
            >
              <Repeat2 className="h-5 w-5" />
            </button>
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                onReload();
              }}
              aria-label="Reload weapon"
              className={`touch-control-button pointer-events-auto touch-none flex h-12 w-12 flex-col items-center justify-center border active:scale-95 ${
                reloading ? 'touch-control-button--amber' : ''
              }`}
            >
              <RefreshCw className="h-4 w-4" />
              <span className="font-num mt-0.5 text-[8px] leading-none font-bold">{reloading ? 'R!' : 'RLD'}</span>
            </button>
          </div>

          <div className="flex items-center justify-end gap-1.5 sm:gap-2">
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                onMolotov();
              }}
              disabled={molotovs <= 0}
              aria-label="Throw Molotov"
              className="touch-control-button touch-control-button--rust pointer-events-auto touch-none relative flex h-12 w-12 items-center justify-center border active:scale-95 disabled:opacity-35"
            >
              <Flame className="h-5 w-5" />
              <span className="touch-control-count font-num absolute -top-1.5 -right-1 min-w-[16px] rounded-[4px] border px-0.5 text-center text-[9px] font-bold tabular-nums">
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
              className={`touch-control-button pointer-events-auto touch-none flex h-12 w-12 items-center justify-center border active:scale-95 disabled:opacity-35 ${
                dashReady ? 'touch-control-button--teal' : ''
              }`}
            >
              <Wind className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div
          onPointerDown={handleAimDown}
          onPointerMove={handleAimMove}
          onPointerUp={handleAimUp}
          onPointerCancel={handleAimUp}
          aria-label="Aim and fire stick"
          className="touch-control-stick touch-control-surface pointer-events-auto touch-none flex h-28 w-28 items-center justify-center rounded-full border-2"
        >
          <div
            className={`touch-control-knob touch-control-stick-knob h-11 w-11 rounded-full border-2 transition-colors ${
              aimKnob.active ? 'touch-control-knob--active' : ''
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

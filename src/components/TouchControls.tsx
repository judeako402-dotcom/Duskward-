import { Bomb, Crosshair, Flame, RefreshCw, Repeat2, Sparkles, Sword, Wind } from 'lucide-react';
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
  ultCharge: number;
  ultReady: boolean;
  ultAccent: string;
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
  turrets,
  mines,
  dashReady,
  shoveReady,
  reloading,
  canSwap,
  ultCharge,
  ultReady,
  ultAccent,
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
  onUlt,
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
      {/* Left weathered movement stick */}
      <div
        onPointerDown={handleMoveDown}
        onPointerMove={handleMoveMove}
        onPointerUp={handleMoveUp}
        onPointerCancel={handleMoveUp}
        aria-label="Move stick"
        className="pointer-events-auto touch-none fixed bottom-5 left-5 flex h-28 w-28 origin-bottom-left items-center justify-center rounded-full border-2 border-[#595f5d] bg-[#1b1f21]/70 shadow-lg"
        style={{ transform: `scale(${clampedSize})` }}
      >
        <div
          className={`h-11 w-11 rounded-full border-2 transition-colors ${
            moveKnob.active
              ? 'border-[#e0b25c] bg-[#c89643]/40'
              : 'border-[#737874] bg-[#2e3336]/85'
          }`}
          style={{
            transform: `translate3d(${moveKnob.dx}px, ${moveKnob.dy}px, 0)`,
          }}
        />
      </div>

      {/* Right-side weathered steel buttons + aim stick */}
      <div
        className="pointer-events-none fixed right-4 bottom-5 flex origin-bottom-right items-end gap-2.5 sm:right-6 sm:bottom-6 sm:gap-3.5"
        style={{ transform: `scale(${clampedSize})` }}
      >
        <div className="flex flex-col gap-1.5 pb-1 sm:gap-2">
          <div className="flex items-center justify-end gap-1.5">
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                onShove();
              }}
              disabled={!shoveReady}
              aria-label="Melee shove"
              className={`pointer-events-auto touch-none flex h-9 w-11 items-center justify-center rounded-[3px] border-2 active:scale-95 disabled:opacity-35 ${
                shoveReady
                  ? 'border-[#b5ad98] bg-[#2a2822]/90 text-[#efe9d8]'
                  : 'border-[#454c4a] bg-[#1a1e20]/80 text-[#8a8679]'
              }`}
            >
              <Sword className="h-4 w-4" />
            </button>
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                onUlt();
              }}
              disabled={!ultReady}
              aria-label="Trigger Class Ultimate"
              className={`pointer-events-auto touch-none font-num relative flex h-9 w-[60px] items-center justify-center gap-0.5 overflow-hidden rounded-[3px] border-2 text-[9px] font-bold tracking-wider uppercase active:scale-95 disabled:opacity-75 ${
                ultReady ? 'animate-pulse text-[#141310]' : 'border-[#505654] bg-[#1d2123]/88 text-[#ddd9cc]'
              }`}
              style={
                ultReady
                  ? { backgroundColor: ultAccent, borderColor: '#f0e5c9' }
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
              <Sparkles className="relative h-3 w-3" />
              <span className="relative">
                {ultReady ? 'ULT!' : `${Math.round(ultCharge * 100)}%`}
              </span>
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
              className="pointer-events-auto touch-none relative flex h-11 w-12 items-center justify-center rounded-[3px] border-2 border-[#4d8c85] bg-[#182626]/88 text-[#7ec4bc] active:scale-95 disabled:opacity-35"
            >
              <Crosshair className="h-4 w-4" />
              <span className="font-num absolute -top-1.5 -right-1 min-w-[16px] rounded-[2px] border border-[#4d8c85] bg-[#141719] px-0.5 text-center text-[9px] font-bold text-[#ddd9cc] tabular-nums">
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
              className="pointer-events-auto touch-none relative flex h-11 w-12 items-center justify-center rounded-[3px] border-2 border-[#b0863a] bg-[#262115]/88 text-[#e0b25c] active:scale-95 disabled:opacity-35"
            >
              <Bomb className="h-4 w-4" />
              <span className="font-num absolute -top-1.5 -right-1 min-w-[16px] rounded-[2px] border border-[#b0863a] bg-[#141719] px-0.5 text-center text-[9px] font-bold text-[#ddd9cc] tabular-nums">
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
              className="pointer-events-auto touch-none flex h-12 w-12 items-center justify-center rounded-[3px] border-2 border-[#505654] bg-[#1e2225]/88 text-[#ddd9cc] active:bg-[#2c3135] disabled:opacity-35"
            >
              <Repeat2 className="h-5 w-5" />
            </button>
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                onReload();
              }}
              aria-label="Reload or active reload"
              className={`pointer-events-auto touch-none flex h-12 w-12 flex-col items-center justify-center rounded-[3px] border-2 active:scale-95 ${
                reloading
                  ? 'border-[#e0b25c] bg-[#362b17]/90 text-[#e0b25c]'
                  : 'border-[#505654] bg-[#1e2225]/88 text-[#ddd9cc]'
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
              className="pointer-events-auto touch-none relative flex h-12 w-12 items-center justify-center rounded-[3px] border-2 border-[#a84e32] bg-[#2a1914]/90 text-[#e08956] active:scale-95 disabled:opacity-35"
            >
              <Flame className="h-5 w-5" />
              <span className="font-num absolute -top-1.5 -right-1 min-w-[16px] rounded-[2px] border border-[#a84e32] bg-[#141719] px-0.5 text-center text-[9px] font-bold text-[#e0b25c] tabular-nums">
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
              className={`pointer-events-auto touch-none flex h-12 w-12 items-center justify-center rounded-[3px] border-2 active:scale-95 disabled:opacity-35 ${
                dashReady
                  ? 'border-[#4d8c85] bg-[#162928]/90 text-[#7ec4bc]'
                  : 'border-[#454c4a] bg-[#1a1e20]/80 text-[#8a8679]'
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
          className="pointer-events-auto touch-none flex h-28 w-28 items-center justify-center rounded-full border-2 border-[#b07f31] bg-[#211b14]/70 shadow-lg"
        >
          <div
            className={`h-11 w-11 rounded-full border-2 transition-colors ${
              aimKnob.active
                ? 'border-[#f0c875] bg-[#c89643]/50'
                : 'border-[#c89643] bg-[#3b2d1b]/85'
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

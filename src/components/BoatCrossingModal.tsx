import { Anchor, ArrowLeft, ArrowRight, ChevronUp } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { REGION_PROFILES, type RegionId } from '../game/regions';

interface BoatCrossingModalProps {
  fromRegion: RegionId;
  toRegion: RegionId;
  onArrive: (destination: RegionId, hullPenalty: number) => void;
  onCancel: (hullPenalty: number) => void;
}

interface DebrisItem {
  x: number;
  y: number;
  r: number;
  vy: number;
}

/**
 * Playable Stage 3 harbor-to-harbor boat crossing prototype.
 * Supports keyboard (A/D, W/S, Arrows) and touch buttons.
 */
export function BoatCrossingModal({
  fromRegion,
  toRegion,
  onArrive,
  onCancel,
}: BoatCrossingModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const keysRef = useRef<{ left: boolean; right: boolean; up: boolean }>({
    left: false,
    right: false,
    up: false,
  });
  const [progress, setProgress] = useState(0);
  const [hullHits, setHullHits] = useState(0);
  const hullHitsRef = useRef(0);
  const onArriveRef = useRef(onArrive);
  const onCancelRef = useRef(onCancel);
  useEffect(() => {
    onArriveRef.current = onArrive;
  }, [onArrive]);
  useEffect(() => {
    onCancelRef.current = onCancel;
  }, [onCancel]);

  const origin = REGION_PROFILES[fromRegion];
  const dest = REGION_PROFILES[toRegion];

  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keysRef.current.left = true;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keysRef.current.right = true;
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') keysRef.current.up = true;
      if (e.key === 'Escape') onCancelRef.current(hullHitsRef.current * 8);
    };
    const onUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keysRef.current.left = false;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keysRef.current.right = false;
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') keysRef.current.up = false;
    };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let last = performance.now();
    let boatX = canvas.width / 2;
    let distance = 0;
    const targetDistance = 1000;
    let hits = 0;
    let spawnTimer = 0.6;
    let invuln = 0;
    const debris: DebrisItem[] = [];

    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      invuln = Math.max(0, invuln - dt);

      const steer = (keysRef.current.right ? 1 : 0) - (keysRef.current.left ? 1 : 0);
      const speed = keysRef.current.up ? 155 : 95;
      boatX = Math.max(36, Math.min(canvas.width - 36, boatX + steer * 195 * dt));
      distance = Math.min(targetDistance, distance + speed * dt);

      spawnTimer -= dt;
      if (spawnTimer <= 0) {
        spawnTimer = 0.65 + Math.random() * 0.55;
        debris.push({
          x: 28 + Math.random() * (canvas.width - 56),
          y: -16,
          r: 9 + Math.random() * 7,
          vy: 120 + Math.random() * 55,
        });
      }

      const boatY = canvas.height - 54;
      for (let i = debris.length - 1; i >= 0; i--) {
        const d = debris[i];
        d.y += d.vy * dt;
        if (invuln <= 0 && Math.hypot(d.x - boatX, d.y - boatY) < d.r + 14) {
          hits += 1;
          hullHitsRef.current = hits;
          invuln = 0.9;
          setHullHits(hits);
        }
        if (d.y > canvas.height + 24) {
          debris.splice(i, 1);
        }
      }

      // Render water channel
      ctx.fillStyle = dest.ambientTint;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Subtle wake lines
      ctx.strokeStyle = 'rgba(180, 225, 235, 0.14)';
      ctx.lineWidth = 2;
      const offset = (distance * 1.4) % 40;
      for (let y = -40; y < canvas.height + 40; y += 40) {
        ctx.beginPath();
        ctx.moveTo(0, y + offset);
        ctx.lineTo(canvas.width, y + offset);
        ctx.stroke();
      }

      // Debris hazards
      for (const d of debris) {
        ctx.fillStyle = '#5c4b3d';
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#241b16';
        ctx.stroke();
      }

      // Outrigger / patrol boat silhouette
      ctx.save();
      ctx.translate(boatX, boatY);
      ctx.fillStyle = invuln > 0 ? '#ffd166' : '#ddd9cc';
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.lineTo(12, 10);
      ctx.lineTo(0, 16);
      ctx.lineTo(-12, 10);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#15101b';
      ctx.lineWidth = 2;
      ctx.stroke();
      // Outriggers (bangka feel)
      ctx.strokeStyle = '#a89a84';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-22, -6);
      ctx.lineTo(-22, 12);
      ctx.moveTo(22, -6);
      ctx.lineTo(22, 12);
      ctx.moveTo(-22, 2);
      ctx.lineTo(22, 2);
      ctx.stroke();
      ctx.restore();

      const pct = Math.min(100, Math.round((distance / targetDistance) * 100));
      setProgress(pct);
      if (distance >= targetDistance) {
        onArriveRef.current(toRegion, hits * 8);
        return;
      }
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [dest.ambientTint, toRegion]);

  return (
    <div className="modal-backdrop fixed inset-0 z-40 flex items-center justify-center px-4 py-6">
      <div className="pixel-panel flex w-full max-w-md flex-col items-center px-5 py-5 text-center">
        <div className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-[#7ec4bc] uppercase">
          <Anchor className="h-3.5 w-3.5" />
          <span>{origin.islandGroup} → {dest.islandGroup}</span>
        </div>
        <h2 className="font-pixel ui-title mb-2 text-xl font-bold tracking-wider uppercase">
          {dest.name}
        </h2>

        <canvas
          ref={canvasRef}
          width={320}
          height={220}
          className="mb-3 w-full rounded border border-white/15"
        />

        <div className="mb-3 flex w-full items-center justify-between text-[11px] text-[#9e998b]">
          <span>Crossing: {progress}%</span>
          <span>Debris hits: {hullHits}</span>
        </div>

        <div className="mb-3 flex w-full items-center justify-center gap-3">
          <button
            type="button"
            aria-label="Steer left"
            onPointerDown={() => (keysRef.current.left = true)}
            onPointerUp={() => (keysRef.current.left = false)}
            onPointerLeave={() => (keysRef.current.left = false)}
            className="ui-btn px-3 py-2"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label="Throttle"
            onPointerDown={() => (keysRef.current.up = true)}
            onPointerUp={() => (keysRef.current.up = false)}
            onPointerLeave={() => (keysRef.current.up = false)}
            className="ui-btn ui-btn-primary px-4 py-2"
          >
            <ChevronUp className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label="Steer right"
            onPointerDown={() => (keysRef.current.right = true)}
            onPointerUp={() => (keysRef.current.right = false)}
            onPointerLeave={() => (keysRef.current.right = false)}
            className="ui-btn px-3 py-2"
          >
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => onCancelRef.current(hullHitsRef.current * 8)}
          className="text-[11px] font-semibold text-[#8a8679] hover:text-[#ddd9cc]"
        >
          Return to Dock
        </button>
      </div>
    </div>
  );
}

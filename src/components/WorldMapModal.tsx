import { Car, Compass, Gem, Radio, Skull, Users, X } from 'lucide-react';
import { CHUNK_H, CHUNK_W } from '../game/chunks';
import type { MapId, WorldMapSnapshot } from '../game/types';

interface WorldMapModalProps {
  map: WorldMapSnapshot;
  onClose: () => void;
}

const BIOME_COLORS: Record<MapId, { fill: string; border: string; label: string }> = {
  square: { fill: '#575b5f', border: '#878b8e', label: 'Town Square' },
  cemetery: { fill: '#3d5744', border: '#65856c', label: 'Cemetery' },
  subway: { fill: '#4e545e', border: '#7f8794', label: 'Subway' },
  rooftop: { fill: '#605248', border: '#9c8370', label: 'Rooftop' },
};

export function WorldMapModal({ map, onClose }: WorldMapModalProps) {
  const chunks = map.chunks;
  let minCx = Math.floor(map.playerX / CHUNK_W) - 2;
  let maxCx = Math.floor(map.playerX / CHUNK_W) + 2;
  let minCy = Math.floor(map.playerY / CHUNK_H) - 2;
  let maxCy = Math.floor(map.playerY / CHUNK_H) + 2;

  for (const c of chunks) {
    if (c.cx < minCx) minCx = c.cx;
    if (c.cx > maxCx) maxCx = c.cx;
    if (c.cy < minCy) minCy = c.cy;
    if (c.cy > maxCy) maxCy = c.cy;
  }

  const cols = Math.max(5, maxCx - minCx + 1);
  const rows = Math.max(5, maxCy - minCy + 1);
  const worldMinX = minCx * CHUNK_W;
  const worldMinY = minCy * CHUNK_H;
  const worldSpanX = cols * CHUNK_W;
  const worldSpanY = rows * CHUNK_H;

  const toPctX = (wx: number) => Math.max(2, Math.min(98, ((wx - worldMinX) / worldSpanX) * 100));
  const toPctY = (wy: number) => Math.max(2, Math.min(98, ((wy - worldMinY) / worldSpanY) * 100));

  return (
    <div className="modal-backdrop fixed inset-0 z-30 flex items-center justify-center px-4 py-6">
      <div className="pixel-panel flex max-h-[90vh] w-full max-w-3xl flex-col gap-3 p-4 sm:p-6">
        <div className="flex items-center justify-between gap-2 border-b border-white/12 pb-2.5">
          <div className="flex min-w-0 items-center gap-2">
            <Compass className="h-4 w-4 text-[#e0b25c]" />
            <h2 className="font-pixel ui-title shrink-0 text-lg font-bold tracking-wide uppercase sm:text-xl">
              Sector Map
            </h2>
            <span className="font-num hidden text-[10px] text-[#59645f] sm:inline">
              · {chunks.length} sectors explored · Tab / Esc
            </span>
            <span className="font-num truncate text-[10px] text-[#59645f] sm:hidden">
              · {chunks.length} explored
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="pixel-btn-secondary flex h-8 w-8 cursor-pointer items-center justify-center"
            aria-label="Close map"
          >
            <X className="h-4 w-4 text-[#f2efe4]" />
          </button>
        </div>

        {/* Tactical Chunk Grid */}
        <div className="ink-well relative aspect-[16/10] w-full overflow-hidden bg-[#141719]">
          {chunks.map((c) => {
            const b = BIOME_COLORS[c.biome];
            const left = ((c.cx - minCx) / cols) * 100;
            const top = ((c.cy - minCy) / rows) * 100;
            return (
              <div
                key={`${c.cx},${c.cy}`}
                className="absolute border"
                style={{
                  left: `${left}%`,
                  top: `${top}%`,
                  width: `${100 / cols}%`,
                  height: `${100 / rows}%`,
                  backgroundColor: b.fill,
                  borderColor: b.border,
                  opacity: 0.9,
                }}
              />
            );
          })}

          {/* Markers */}
          {map.markers.map((m, idx) => {
            const left = `${toPctX(m.x)}%`;
            const top = `${toPctY(m.y)}%`;
            if (m.kind === 'boss') {
              return (
                <div
                  key={idx}
                  style={{ left, top }}
                  title={m.label ?? 'Boss'}
                  className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#f5d8d5] bg-[#9c2a24] p-1 shadow"
                >
                  <Skull className="h-3 w-3 text-[#ffe3df]" />
                </div>
              );
            }
            if (m.kind === 'holdout') {
              return (
                <div
                  key={idx}
                  style={{ left, top }}
                  title={m.label ?? 'Radio Holdout'}
                  className="absolute -translate-x-1/2 -translate-y-1/2 animate-pulse rounded-full border border-[#ffe29e] bg-[#a87522] p-1 shadow"
                >
                  <Radio className="h-3 w-3 text-[#fff4d4]" />
                </div>
              );
            }
            if (m.kind === 'survivor') {
              return (
                <div
                  key={idx}
                  style={{ left, top }}
                  title={m.label ?? 'Stranded Survivor'}
                  className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#9df7ea] bg-[#1e5c56] p-0.5 shadow"
                >
                  <Users className="h-2.5 w-2.5 text-[#a8fff2]" />
                </div>
              );
            }
            if (m.kind === 'stash') {
              return (
                <div
                  key={idx}
                  style={{ left, top }}
                  title="Loot Stash"
                  className="absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rotate-45 border border-[#fff2b8] bg-[#e0b25c]"
                />
              );
            }
            if (m.kind === 'alarm_car') {
              return (
                <div
                  key={idx}
                  style={{ left, top }}
                  title="Alarm Car"
                  className="absolute -translate-x-1/2 -translate-y-1/2 text-[#ff9f66]"
                >
                  <Car className="h-2.5 w-2.5" />
                </div>
              );
            }
            return (
              <div
                key={idx}
                style={{ left, top }}
                title="Companion"
                className="absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#d6fff8] bg-[#5cd6c3]"
              />
            );
          })}

          {/* Player Facing Arrow */}
          <div
            style={{
              left: `${toPctX(map.playerX)}%`,
              top: `${toPctY(map.playerY)}%`,
              transform: `translate(-50%, -50%) rotate(${map.playerAngle}rad)`,
            }}
            className="absolute"
          >
            <div className="h-0 w-0 border-y-[5px] border-l-[12px] border-y-transparent border-l-[#fff4cf] drop-shadow-[0_0_4px_rgba(0,0,0,0.9)]" />
          </div>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-[#b9b4a6]">
          <div className="flex flex-wrap items-center gap-3">
            {(Object.keys(BIOME_COLORS) as MapId[]).map((bId) => (
              <span key={bId} className="inline-flex items-center gap-1">
                <span
                  className="h-2.5 w-2.5 rounded-[1px] border"
                  style={{ backgroundColor: BIOME_COLORS[bId].fill, borderColor: BIOME_COLORS[bId].border }}
                />
                {BIOME_COLORS[bId].label}
              </span>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-3 font-num">
            <span className="inline-flex items-center gap-1 text-[#765617]">
              <Gem className="h-3 w-3" aria-hidden="true" /> Stash
            </span>
            <span className="inline-flex items-center gap-1 text-[#765617]">
              <Radio className="h-3 w-3" aria-hidden="true" /> Radio
            </span>
            <span className="inline-flex items-center gap-1 text-[#23685e]">
              <Users className="h-3 w-3" aria-hidden="true" /> SOS
            </span>
            <span className="inline-flex items-center gap-1 text-[#a13d34]">
              <Skull className="h-3 w-3" aria-hidden="true" /> Boss
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

import { Car, Compass, Gem, Radio, Skull, Users, X } from 'lucide-react';
import { useState } from 'react';
import { CHUNK_H, CHUNK_W } from '../game/chunks';
import { REGION_PROFILES, type RegionId } from '../game/regions';
import type { MapId, WorldMapSnapshot } from '../game/types';

interface WorldMapModalProps {
  map: WorldMapSnapshot;
  currentRegion?: RegionId;
  onSailToRegion?: (dest: RegionId) => void;
  onClose: () => void;
}

const BIOME_COLORS: Record<MapId, { fill: string; border: string; label: string }> = {
  square: { fill: '#575b5f', border: '#878b8e', label: 'Town Square' },
  cemetery: { fill: '#3d5744', border: '#65856c', label: 'Cemetery' },
  subway: { fill: '#4e545e', border: '#7f8794', label: 'Subway' },
  rooftop: { fill: '#605248', border: '#9c8370', label: 'Rooftop' },
};

type IslandGroup = 'luzon' | 'visayas' | 'mindanao';

const ISLAND_GROUPS: Array<{
  id: IslandGroup;
  name: string;
  left: number;
  top: number;
  status: string;
  description: string;
}> = [
  {
    id: 'luzon',
    name: 'Luzon',
    left: 56,
    top: 27,
    status: 'CAMPAIGN PREVIEW',
    description: 'Opening-region concept; island travel is not playable yet.',
  },
  {
    id: 'visayas',
    name: 'Visayas',
    left: 51,
    top: 56,
    status: 'PLANNED ROUTE',
    description: 'Port-city route preview. Boat crossing content is planned.',
  },
  {
    id: 'mindanao',
    name: 'Mindanao',
    left: 62,
    top: 82,
    status: 'PLANNED ROUTE',
    description: 'River and coastal-city route preview. Region content is planned.',
  },
];

export function WorldMapModal({
  map,
  currentRegion = 'luzon_purok',
  onSailToRegion,
  onClose,
}: WorldMapModalProps) {
  const [view, setView] = useState<'sector' | 'country'>('sector');
  const [selectedGroup, setSelectedGroup] = useState<IslandGroup>('luzon');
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
              {view === 'sector' ? 'Sector Map' : 'Philippines'}
            </h2>
            <span className="font-num hidden text-[10px] text-[#59645f] sm:inline">
              · {view === 'sector' ? `${chunks.length} sectors explored` : 'Island-group overview'} · Tab / Esc
            </span>
            <span className="font-num truncate text-[10px] text-[#59645f] sm:hidden">
              · {view === 'sector' ? `${chunks.length} explored` : 'Country view'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex rounded-md border border-[#26332f]/15 bg-[#26332f]/5 p-0.5">
              <button
                type="button"
                onClick={() => setView('sector')}
                aria-pressed={view === 'sector'}
                className={`font-num rounded px-2 py-1 text-[9px] font-bold uppercase ${
                  view === 'sector' ? 'bg-[#26332f]/10 text-[#26332f]' : 'text-[#59645f]'
                }`}
              >
                Sector
              </button>
              <button
                type="button"
                onClick={() => setView('country')}
                aria-pressed={view === 'country'}
                className={`font-num rounded px-2 py-1 text-[9px] font-bold uppercase ${
                  view === 'country' ? 'bg-[#26332f]/10 text-[#26332f]' : 'text-[#59645f]'
                }`}
              >
                Country
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="pixel-btn-secondary flex h-8 w-8 cursor-pointer items-center justify-center"
              aria-label="Close map"
            >
              <X className="h-4 w-4 text-[#26332f]" />
            </button>
          </div>
        </div>

        {/* Tactical Chunk Grid */}
        {view === 'sector' ? (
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
        ) : (
          <CountryOverview
            selectedGroup={selectedGroup}
            currentRegion={currentRegion}
            onSailToRegion={onSailToRegion}
            onSelect={setSelectedGroup}
          />
        )}

        {/* Legend */}
        {view === 'sector' ? (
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
        ) : null}
      </div>
    </div>
  );
}

const GROUP_TO_REGION: Record<IslandGroup, RegionId> = {
  luzon: 'luzon_purok',
  visayas: 'visayas_port',
  mindanao: 'mindanao_river',
};

function CountryOverview({
  selectedGroup,
  currentRegion,
  onSailToRegion,
  onSelect,
}: {
  selectedGroup: IslandGroup;
  currentRegion: RegionId;
  onSailToRegion?: (dest: RegionId) => void;
  onSelect: (group: IslandGroup) => void;
}) {
  const selected = ISLAND_GROUPS.find((group) => group.id === selectedGroup) ?? ISLAND_GROUPS[0];
  const targetRegion = GROUP_TO_REGION[selectedGroup];
  const profile = REGION_PROFILES[targetRegion];
  const currentProfile = REGION_PROFILES[currentRegion];
  const isCurrent = targetRegion === currentRegion;
  const isNextRoute = currentProfile.nextRoutes.includes(targetRegion);
  const canSail = Boolean(onSailToRegion) && isNextRoute;

  return (
    <div className="flex w-full flex-col gap-2">
      <div className="ink-well relative aspect-[16/10] w-full overflow-hidden bg-[#d8e1de]">
        <svg
          className="absolute inset-0 h-full w-full"
          viewBox="0 0 640 400"
          role="img"
          aria-label="Stylized geographic overview of the Philippine islands"
          preserveAspectRatio="xMidYMid meet"
        >
          <defs>
            <pattern id="country-grid" width="32" height="32" patternUnits="userSpaceOnUse">
              <path d="M32 0H0V32" fill="none" stroke="#718984" strokeOpacity=".16" strokeWidth="1" />
            </pattern>
          </defs>
          <rect width="640" height="400" fill="url(#country-grid)" />
          <g fill="#647f69" stroke="#3d5d50" strokeWidth="2" strokeLinejoin="round">
            {/* Luzon and Bicol */}
            <path d="m349 26 19 9 10 18-7 14 15 13-9 17 10 18-7 17 10 13-5 18 12 13-8 17-17 3-12 17-20-4-10-17-15-6-10-20-13-8 2-19-12-11 5-18-8-13 9-16-3-15 13-10 2-16 17-4 9-13z" />
            <path d="m351 212 17 7 11 15-7 14-16 7-14-10 2-17z" />
            {/* Mindoro */}
            <path d="m286 219 15 3 8 15-3 17-11 13-14-5-7-15 4-17z" />
            {/* Palawan */}
            <path d="m213 204 9 4-8 18 3 18-11 12-1 20-12 12 2 17-11 15-11-7 5-19-4-15 9-12-3-17 10-12-2-18 12-11z" />
            {/* Panay */}
            <path d="m315 267 18 4 8 13-10 14-17-1-8-13z" />
            {/* Negros */}
            <path d="m342 288 10 3 2 31-8 19-9-9 2-20z" />
            {/* Cebu */}
            <path d="m368 279 7 4-2 17 5 13-5 15-7-8 2-14-4-13z" />
            {/* Bohol */}
            <path d="m382 312 19-2 12 8-7 10-20-1-8-7z" />
            {/* Leyte and Samar */}
            <path d="m410 268 10-5 8 14-4 17-11 13-7-9 5-14z" />
            <path d="m435 242 11 3 9 17-8 20-12 6-7-11 6-14z" />
            {/* Mindanao */}
            <path d="m388 337 16-8 20 4 13-8 24 11 11 18-7 19-17 7-8 18-21-2-12-12-19 2-8-15-17-2 2-17z" />
            {/* Sulu island chain */}
            <path d="m356 386 5 2-2 6-5-2zm-15-8 5 1-1 5-5-1zm-14-7 5 2-2 5-5-2z" />
            {/* Northern smaller islands */}
            <path d="m333 11 4 2-2 5-4-2zm-18 4 4 2-2 4-4-2z" />
          </g>
          <g fill="#314c42" fontFamily="JetBrains Mono, monospace" fontSize="12" fontWeight="700">
            <text x="390" y="156">LUZON</text>
            <text x="378" y="300">VISAYAS</text>
            <text x="443" y="368">MINDANAO</text>
            <text x="166" y="305" fontSize="9">PALAWAN</text>
          </g>
        </svg>

        {ISLAND_GROUPS.map((group) => (
          <button
            key={group.id}
            type="button"
            onClick={() => onSelect(group.id)}
            aria-pressed={selectedGroup === group.id}
            aria-label={`Select ${group.name}: ${group.status.toLowerCase()}`}
            className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 px-2 py-1 font-num text-[9px] font-bold uppercase shadow-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#23685e] ${
              selectedGroup === group.id
                ? 'border-[#f4d184] bg-[#284840]/90 text-white'
                : 'border-[#3d5d50]/60 bg-[#e8eee8]/90 text-[#26332f] hover:bg-white'
            }`}
            style={{ left: `${group.left}%`, top: `${group.top}%`, minHeight: 36, minWidth: 68 }}
          >
            {group.name}
          </button>
        ))}
      </div>

      <div className="flex items-center justify-between gap-3 rounded-md border border-[#3d5d50]/20 bg-[#e8eee8]/88 px-3 py-2 text-[#26332f] backdrop-blur-sm">
        <div className="min-w-0">
          <div className="font-num text-[9px] font-bold tracking-wider text-[#765617] uppercase">
            {isCurrent ? 'CURRENT REGION' : isNextRoute ? 'NEXT ROUTE' : 'ROUTE LOCKED'}
          </div>
          <div className="font-pixel text-xs font-bold uppercase sm:text-sm">{profile.name}</div>
          <p className="text-[10px] leading-snug text-[#46534e] sm:text-xs">{profile.summary}</p>
        </div>
        {canSail ? (
          <button
            type="button"
            onClick={() => onSailToRegion?.(targetRegion)}
            className="pixel-btn shrink-0 px-3 py-1.5 font-num text-[10px] font-bold uppercase"
          >
            Sail
          </button>
        ) : (
          <Compass className="h-5 w-5 shrink-0 text-[#23685e]" aria-hidden="true" />
        )}
      </div>
    </div>
  );
}

import { Trash2, Trophy, X } from 'lucide-react';
import { useState } from 'react';
import { MAP_DEFS } from '../game/maps';
import type { LeaderboardEntry } from '../game/types';

interface LeaderboardPanelProps {
  entries: LeaderboardEntry[];
  highlightId?: string | null;
  onClose: () => void;
  onClear: () => void;
}

export function LeaderboardPanel({
  entries,
  highlightId,
  onClose,
  onClear,
}: LeaderboardPanelProps) {
  const [confirmClear, setConfirmClear] = useState(false);

  const handleClear = () => {
    if (!confirmClear) {
      setConfirmClear(true);
      return;
    }
    onClear();
    setConfirmClear(false);
  };

  return (
    <div className="modal-backdrop fixed inset-0 z-40 flex items-center justify-center px-4 py-6">
      <div className="pixel-panel flex max-h-[88vh] w-full max-w-2xl flex-col px-6 py-6">
        <div className="mb-5 flex items-center justify-between gap-4 border-b border-white/12 pb-4">
          <div className="flex items-center gap-3">
            <Trophy className="h-5 w-5 text-[#e0b25c]" />
            <div>
              <h2 className="font-pixel ui-title text-2xl font-bold tracking-wider uppercase">
                Leaderboard
              </h2>
              <p className="font-num text-[11px] text-[#b2ada0]">Top 10 runs saved locally</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close leaderboard"
            className="pixel-btn-secondary flex h-9 w-9 cursor-pointer items-center justify-center"
          >
            <X className="h-4 w-4 text-[#ddd9cc]" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto pr-1">
          {entries.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <p className="font-pixel mb-2 text-lg font-bold tracking-wide text-[#c8c3b5] uppercase">
                No Scores Yet
              </p>
              <p className="max-w-sm text-sm text-[#9e998b]">
                Survive the endless ruins and record your run to claim the top spot.
              </p>
            </div>
          ) : (
            <table className="w-full table-fixed border-collapse text-left text-xs sm:text-sm">
              <thead>
                <tr className="ui-table-row text-[10px] font-medium text-[#59645f] sm:text-xs">
                  <th className="w-10 py-2 pr-2 font-medium">Rank</th>
                  <th className="py-2 pr-2 font-medium">Survivor</th>
                  <th className="w-[72px] py-2 pr-2 text-right font-medium">Score</th>
                  <th className="w-12 py-2 pr-2 text-right font-medium">Wave</th>
                  <th className="w-10 py-2 pr-1 text-right font-medium">KO</th>
                  <th className="hidden py-2 text-right font-medium sm:table-cell">Weapon</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((entry, idx) => {
                  const isHighlighted = entry.id === highlightId;
                  return (
                    <tr
                      key={entry.id}
                      className={`ui-table-row transition-colors ${
                        isHighlighted ? 'bg-[#e0b25c]/14' : ''
                      }`}
                    >
                      <td className="font-num overflow-hidden py-2.5 pr-2 text-[10px] font-bold tabular-nums text-[#59645f] sm:text-xs">
                        <span
                          className={
                            idx === 0
                              ? 'text-[#e0b25c]'
                              : idx === 1
                                ? 'text-[#ddd9cc]'
                                : idx === 2
                                  ? 'text-[#c98456]'
                                  : ''
                          }
                        >
                          #{idx + 1}
                        </span>
                      </td>
                      <td className="min-w-0 overflow-hidden py-2.5 pr-2">
                        <div className="truncate font-semibold text-[#26332f]" title={entry.name}>{entry.name}</div>
                        {entry.mapId || (entry.buildTags && entry.buildTags.length > 0) ? (
                          <div className="mt-0.5 truncate text-[10px] leading-tight text-[#59645f] sm:text-[11px]">
                            {[
                              entry.mapId ? MAP_DEFS[entry.mapId]?.name : null,
                              ...(entry.buildTags ?? []),
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                          </div>
                        ) : null}
                      </td>
                      <td className="font-num overflow-hidden py-2.5 pr-2 text-right text-[10px] font-bold tabular-nums text-[#765617] sm:text-xs">
                        {entry.score.toLocaleString()}
                      </td>
                      <td className="font-num overflow-hidden py-2.5 pr-2 text-right text-[10px] tabular-nums text-[#59645f] sm:text-xs">
                        {entry.wave}
                      </td>
                      <td className="font-num overflow-hidden py-2.5 pr-1 text-right text-[10px] tabular-nums text-[#59645f] sm:text-xs">
                        {entry.kills}
                      </td>
                      <td className="hidden py-2.5 text-right text-xs text-[#9e998b] sm:table-cell">
                        {entry.weapon}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        <div className="mt-5 flex items-center justify-between gap-3 border-t border-white/12 pt-4">
          {entries.length > 0 ? (
            <button
              type="button"
              onClick={handleClear}
              onBlur={() => setConfirmClear(false)}
              className="flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[#9e998b] transition-colors hover:text-[#e07065]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              {confirmClear ? 'Click again to clear all scores' : 'Clear local scores'}
            </button>
          ) : (
            <span />
          )}

          <button
            type="button"
            onClick={onClose}
            className="pixel-btn-secondary font-pixel cursor-pointer px-5 py-2 text-sm font-bold tracking-wider uppercase whitespace-nowrap"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

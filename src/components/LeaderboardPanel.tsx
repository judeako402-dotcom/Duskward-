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
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#0c0f10]/82 px-4 py-6 backdrop-blur-[2px]">
      <div className="pixel-panel flex max-h-[88vh] w-full max-w-2xl flex-col px-6 py-6">
        <div className="mb-5 flex items-center justify-between gap-4 border-b border-[#3b4240] pb-4">
          <div className="flex items-center gap-3">
            <Trophy className="h-5 w-5 text-[#c89643]" />
            <div>
              <h2 className="font-pixel text-2xl font-extrabold tracking-wider text-[#ddd9cc] uppercase">
                Leaderboard
              </h2>
              <p className="font-num text-[11px] text-[#9e998b]">Top 10 runs saved locally</p>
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
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#3b4240] text-xs font-medium text-[#9e998b]">
                  <th className="py-2 pr-3 font-medium">Rank</th>
                  <th className="py-2 pr-3 font-medium">Survivor</th>
                  <th className="py-2 pr-3 text-right font-medium">Score</th>
                  <th className="py-2 pr-3 text-right font-medium">Wave</th>
                  <th className="py-2 pr-3 text-right font-medium">KO</th>
                  <th className="hidden py-2 text-right font-medium sm:table-cell">Weapon</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((entry, idx) => {
                  const isHighlighted = entry.id === highlightId;
                  return (
                    <tr
                      key={entry.id}
                      className={`border-b border-[#2c3130] transition-colors ${
                        isHighlighted ? 'bg-[#c89643]/14' : ''
                      }`}
                    >
                      <td className="font-num py-2.5 pr-3 text-xs font-bold tabular-nums text-[#9e998b]">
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
                      <td className="py-2.5 pr-3">
                        <div className="font-semibold text-[#ddd9cc]">{entry.name}</div>
                        {entry.mapId || (entry.buildTags && entry.buildTags.length > 0) ? (
                          <div className="mt-0.5 text-[11px] leading-tight text-[#8a8679]">
                            {[
                              entry.mapId ? MAP_DEFS[entry.mapId]?.name : null,
                              ...(entry.buildTags ?? []),
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                          </div>
                        ) : null}
                      </td>
                      <td className="font-num py-2.5 pr-3 text-right text-xs font-bold tabular-nums text-[#e0b25c]">
                        {entry.score.toLocaleString()}
                      </td>
                      <td className="font-num py-2.5 pr-3 text-right text-xs tabular-nums text-[#c8c3b5]">
                        {entry.wave}
                      </td>
                      <td className="font-num py-2.5 pr-3 text-right text-xs tabular-nums text-[#c8c3b5]">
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

        <div className="mt-5 flex items-center justify-between gap-3 border-t border-[#3b4240] pt-4">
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

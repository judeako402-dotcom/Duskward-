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
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#0c0f17]/80 px-4 py-6">
      <div className="pixel-panel flex max-h-[88vh] w-full max-w-2xl flex-col px-6 py-6">
        <div className="mb-5 flex items-center justify-between gap-4 border-b border-[#343c54] pb-4">
          <div className="flex items-center gap-3">
            <Trophy className="h-5 w-5 text-[#f5a623]" />
            <div>
              <h2 className="font-pixel text-lg font-bold text-[#eef0f6]">Leaderboard</h2>
              <p className="text-xs text-[#9aa3ba]">Top 10 runs saved in this browser</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close leaderboard"
            className="pixel-btn-secondary flex h-9 w-9 cursor-pointer items-center justify-center"
          >
            <X className="h-4 w-4 text-[#eef0f6]" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto pr-1">
          {entries.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <p className="font-pixel mb-2 text-sm text-[#cbd2e6]">No Scores Yet</p>
              <p className="max-w-sm text-sm text-[#8d97b0]">
                Survive the overgrown square and save your run to claim the top spot on your local board.
              </p>
            </div>
          ) : (
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#2f364c] text-xs font-medium text-[#8d97b0]">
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
                      className={`border-b border-[#252b3d] transition-colors ${
                        isHighlighted ? 'bg-[#f5a623]/14' : ''
                      }`}
                    >
                      <td className="font-pixel py-2.5 pr-3 text-xs font-bold tabular-nums text-[#9aa3ba]">
                        <span className={idx === 0 ? 'text-[#ffd166]' : idx === 1 ? 'text-[#dce2f0]' : idx === 2 ? 'text-[#d98a5f]' : ''}>
                          #{idx + 1}
                        </span>
                      </td>
                      <td className="py-2.5 pr-3">
                        <div className="font-semibold text-[#eef0f6]">{entry.name}</div>
                        {(entry.mapId || (entry.buildTags && entry.buildTags.length > 0)) ? (
                          <div className="mt-0.5 text-[11px] leading-tight text-[#8d97b0]">
                            {[
                              entry.mapId ? MAP_DEFS[entry.mapId]?.name : null,
                              ...(entry.buildTags ?? []),
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                          </div>
                        ) : null}
                      </td>
                      <td className="font-pixel py-2.5 pr-3 text-right text-xs font-bold tabular-nums text-[#ffd166]">
                        {entry.score.toLocaleString()}
                      </td>
                      <td className="py-2.5 pr-3 text-right tabular-nums text-[#c5cce0]">
                        {entry.wave}
                      </td>
                      <td className="py-2.5 pr-3 text-right tabular-nums text-[#c5cce0]">
                        {entry.kills}
                      </td>
                      <td className="hidden py-2.5 text-right text-xs text-[#9aa3ba] sm:table-cell">
                        {entry.weapon}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        <div className="mt-5 flex items-center justify-between gap-3 border-t border-[#343c54] pt-4">
          {entries.length > 0 ? (
            <button
              type="button"
              onClick={handleClear}
              onBlur={() => setConfirmClear(false)}
              className="flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[#9aa3ba] transition-colors hover:text-[#ff7d6e]"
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
            className="pixel-btn-secondary font-pixel cursor-pointer px-5 py-2 text-xs font-bold whitespace-nowrap"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

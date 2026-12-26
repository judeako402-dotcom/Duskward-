import { Award, BookOpen, X } from 'lucide-react';
import { useState } from 'react';
import { ACHIEVEMENTS, CODEX_ENTRIES, CODEX_ORDER } from '../game/codex';
import { getEnemyIconDataUrl } from '../game/pixelArt';
import type { AchievementId, CodexStats } from '../game/types';

interface FieldGuideModalProps {
  codex: CodexStats;
  unlockedAchievements: AchievementId[];
  onClose: () => void;
}

export function FieldGuideModal({
  codex,
  unlockedAchievements,
  onClose,
}: FieldGuideModalProps) {
  const [tab, setTab] = useState<'codex' | 'medals'>('codex');
  const discoveredCount = CODEX_ORDER.filter((k) => (codex[k]?.seen ?? 0) > 0).length;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#0c0f17]/82 px-4 py-6">
      <div className="pixel-panel flex max-h-[88vh] w-full max-w-2xl flex-col px-6 py-6">
        <div className="mb-4 flex items-center justify-between gap-4 border-b border-[#343c54] pb-4">
          <div>
            <h2 className="font-pixel text-lg font-bold text-[#eef0f6]">Field Guide</h2>
            <p className="text-xs text-[#9aa3ba] tabular-nums">
              {tab === 'codex'
                ? `${discoveredCount}/${CODEX_ORDER.length} enemies logged`
                : `${unlockedAchievements.length}/${ACHIEVEMENTS.length} medals earned`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close field guide"
            className="pixel-btn-secondary flex h-9 w-9 cursor-pointer items-center justify-center"
          >
            <X className="h-4 w-4 text-[#eef0f6]" />
          </button>
        </div>

        <div className="mb-4 flex gap-2">
          <button
            type="button"
            onClick={() => setTab('codex')}
            className={`font-pixel flex cursor-pointer items-center gap-1.5 px-3.5 py-2 text-[11px] font-bold transition-colors ${
              tab === 'codex'
                ? 'border-2 border-[#f5a623] bg-[#2a2319] text-[#ffd166]'
                : 'border-2 border-[#343c54] bg-[#141826] text-[#9aa3ba] hover:text-[#eef0f6]'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" />
            Enemy Codex
          </button>
          <button
            type="button"
            onClick={() => setTab('medals')}
            className={`font-pixel flex cursor-pointer items-center gap-1.5 px-3.5 py-2 text-[11px] font-bold transition-colors ${
              tab === 'medals'
                ? 'border-2 border-[#45c4b0] bg-[#162726] text-[#7ce8da]'
                : 'border-2 border-[#343c54] bg-[#141826] text-[#9aa3ba] hover:text-[#eef0f6]'
            }`}
          >
            <Award className="h-3.5 w-3.5" />
            Medals
          </button>
        </div>

        <div className="flex-1 overflow-y-auto pr-1">
          {tab === 'codex' ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {CODEX_ORDER.map((kind) => {
                const entry = CODEX_ENTRIES[kind];
                const stat = codex[kind];
                const seen = (stat?.seen ?? 0) > 0;
                const kills = stat?.kills ?? 0;
                const iconUrl = getEnemyIconDataUrl(kind);

                return (
                  <div
                    key={kind}
                    className="flex gap-3 border border-[#313850] bg-[#131724] p-3"
                  >
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center border border-[#2a3147] bg-[#0e121c]">
                      <img
                        src={iconUrl}
                        alt={seen ? entry.name : 'Undiscovered enemy'}
                        className={`pixelated h-10 w-10 object-contain ${
                          seen ? '' : 'opacity-45 brightness-0'
                        }`}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <span
                          className="font-pixel truncate text-xs font-bold"
                          style={{ color: seen ? entry.accent : '#6a748e' }}
                        >
                          {seen ? entry.name : '???'}
                        </span>
                        <span className="text-[10px] font-medium text-[#8d97b0] whitespace-nowrap">
                          {entry.role}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] leading-snug text-[#bfc7dc]">
                        {seen ? entry.summary : 'Encounter this threat in combat to log its entry.'}
                      </p>
                      {seen ? (
                        <p className="mt-1.5 text-[10px] leading-snug text-[#8d97b0]">
                          <span className="text-[#ffd166] tabular-nums">{kills} KO</span> · {entry.tip}
                        </p>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {ACHIEVEMENTS.map((ach) => {
                const unlocked = unlockedAchievements.includes(ach.id);
                return (
                  <div
                    key={ach.id}
                    className={`flex items-start gap-3 border p-3 ${
                      unlocked
                        ? 'border-[#4a5473] bg-[#171d2c]'
                        : 'border-[#282f44] bg-[#111521] opacity-70'
                    }`}
                  >
                    <Award
                      className="mt-0.5 h-5 w-5 shrink-0"
                      style={{ color: unlocked ? ach.accent : '#56607a' }}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <span
                          className="font-pixel truncate text-xs font-bold"
                          style={{ color: unlocked ? '#eef0f6' : '#8d97b0' }}
                        >
                          {ach.name}
                        </span>
                        <span className="font-pixel shrink-0 text-[10px] font-bold tabular-nums text-[#ffd166]">
                          +{ach.rewardShards}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] leading-snug text-[#9aa3ba]">
                        {ach.desc}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="mt-4 flex justify-end border-t border-[#343c54] pt-4">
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

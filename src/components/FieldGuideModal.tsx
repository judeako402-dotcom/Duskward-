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
    <div className="modal-backdrop fixed inset-0 z-40 flex items-center justify-center px-4 py-6">
      <div className="pixel-panel flex max-h-[88vh] w-full max-w-2xl flex-col px-6 py-6">
        <div className="mb-4 flex items-center justify-between gap-4 border-b border-white/12 pb-4">
          <div>
            <h2 className="font-pixel ui-title text-2xl font-bold tracking-wider uppercase">
              Field Guide
            </h2>
            <p className="font-num text-[11px] text-[#b2ada0] tabular-nums">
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
            <X className="h-4 w-4 text-[#ddd9cc]" />
          </button>
        </div>

        <div className="mb-4 flex gap-2" role="tablist" aria-label="Field guide sections">
          <button
            type="button"
            onClick={() => setTab('codex')}
            role="tab"
            aria-selected={tab === 'codex'}
            className="ui-tab font-pixel min-w-0 flex-1 cursor-pointer whitespace-nowrap px-3 text-xs font-bold tracking-wide uppercase"
          >
            <BookOpen className="h-3.5 w-3.5" />
            Enemy Codex
          </button>
          <button
            type="button"
            onClick={() => setTab('medals')}
            role="tab"
            aria-selected={tab === 'medals'}
            className="ui-tab font-pixel min-w-0 flex-1 cursor-pointer whitespace-nowrap px-3 text-xs font-bold tracking-wide uppercase"
          >
            <Award className="h-3.5 w-3.5" />
            Medals
          </button>
        </div>

        <div
          className="modal-scroll flex-1 overflow-y-auto pr-1"
          role="tabpanel"
          aria-label={tab === 'codex' ? 'Enemy codex' : 'Medals'}
        >
          {tab === 'codex' ? (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {CODEX_ORDER.map((kind) => {
                const entry = CODEX_ENTRIES[kind];
                const stat = codex[kind];
                const seen = (stat?.seen ?? 0) > 0;
                const kills = stat?.kills ?? 0;
                const iconUrl = getEnemyIconDataUrl(kind);

                return (
                  <div
                    key={kind}
                    className="ui-card flex gap-3 p-3"
                  >
                    <div className="ink-well flex h-14 w-14 shrink-0 items-center justify-center">
                      <img
                        src={iconUrl}
                        alt={seen ? entry.name : 'Undiscovered enemy'}
                        className={`pixelated h-10 w-10 object-contain ${
                          seen ? '' : 'opacity-40 brightness-0'
                        }`}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex min-w-0 flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-2">
                        <span
                          className="font-pixel min-w-0 break-words text-sm leading-tight font-bold tracking-wide uppercase sm:text-base"
                          style={{
                            color: seen
                              ? `color-mix(in srgb, ${entry.accent} 68%, #26332f)`
                              : '#6d6b62',
                          }}
                        >
                          {seen ? entry.name : '???'}
                        </span>
                        <span className="font-num w-fit rounded border border-[#26332f]/10 bg-white/70 px-1.5 py-0.5 text-[8px] font-medium text-[#59645f] uppercase whitespace-nowrap sm:text-[9px]">
                          {entry.role}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] leading-snug text-[#b9b4a6]">
                        {seen ? entry.summary : 'Encounter this threat in combat to log its entry.'}
                      </p>
                      {seen ? (
                        <p className="mt-1 text-[10px] leading-snug text-[#8a8679]">
                          <span className="font-num font-bold text-[#e0b25c] tabular-nums">{kills} KO</span> · {entry.tip}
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
                    className={`ui-card flex items-start gap-3 p-3 ${
                      unlocked
                        ? 'ui-card--selected'
                        : 'opacity-65'
                    }`}
                  >
                    <Award
                      className="mt-0.5 h-5 w-5 shrink-0"
                      style={{
                        color: unlocked
                          ? `color-mix(in srgb, ${ach.accent} 68%, #26332f)`
                          : '#5c5a53',
                      }}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex min-w-0 flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-2">
                        <span
                          className="font-pixel min-w-0 break-words text-sm leading-tight font-bold tracking-wide uppercase sm:text-base"
                          style={{ color: unlocked ? '#26332f' : '#6d6b62' }}
                        >
                          {ach.name}
                        </span>
                        <span className="font-num shrink-0 text-[10px] font-bold tabular-nums text-[#e0b25c]">
                          +{ach.rewardShards}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] leading-snug text-[#9e998b]">
                        {ach.desc}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="mt-4 flex justify-end border-t border-white/12 pt-4">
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

import { Award, Skull, Sparkles, Trophy } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { ACHIEVEMENT_MAP } from '../game/codex';
import { getUpgradeIconDataUrl } from '../game/pixelArt';
import type { HudSnapshot, PerkId } from '../game/types';
import { PERKS } from '../game/weapons';

interface GameOverModalProps {
  hud: HudSnapshot;
  defaultName: string;
  savedId: string | null;
  onSaveScore: (name: string) => void;
  onPlayAgain: () => void;
  onOpenArmory: () => void;
  onOpenLeaderboard: () => void;
  onTitle: () => void;
}

function pickRunEpitaph(hud: HudSnapshot): string {
  if (hud.wave >= 10) {
    return 'Tumagal hanggang Wave ' + hud.wave + '. Hindi pa rin dumating ang rescue.';
  }
  if (hud.survivorsRescued > 0) {
    return `Nakaligtas ng ${hud.survivorsRescued} kapitbahay bago bumagsak ang linya.`;
  }
  if (hud.wave >= 5) {
    return 'Lumaban sa kanto ng Purok 4. Nakabinbin pa rin ang audit.';
  }
  if (hud.kills >= 15) {
    return 'Sinubukang bantayan ang baryo. Walang backup sa radyo.';
  }
  return 'Naiwan sa labas nang tumunog ang sirena. Walang emergency raw.';
}

export function GameOverModal({
  hud,
  defaultName,
  savedId,
  onSaveScore,
  onPlayAgain,
  onOpenArmory,
  onOpenLeaderboard,
  onTitle,
}: GameOverModalProps) {
  const [name, setName] = useState(defaultName);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (savedId) return;
    onSaveScore(name.trim() || 'Survivor');
  };

  const activePerks = (Object.entries(hud.perks) as Array<[PerkId, number]>).filter(
    ([id, lv]) => id !== 'medkit' && lv > 0 && PERKS[id]
  );

  return (
    <div className="modal-backdrop fixed inset-0 z-30 flex items-center justify-center px-4 py-6">
      <div className="pixel-panel flex max-h-[92vh] w-full max-w-md flex-col items-center overflow-y-auto px-7 py-6 text-center">
        <div className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-[#e06a5e]">
          <Skull className="h-3.5 w-3.5" />
          <span>{hud.isNewBest && hud.score > 0 ? 'New Personal Best' : 'Area Overrun'}</span>
        </div>
        <h2 className="font-pixel ui-title mb-1.5 text-3xl font-bold tracking-wider uppercase">
          Game Over
        </h2>
        <p className="mb-4 max-w-xs text-xs leading-relaxed italic text-[#8a8679]">
          “{pickRunEpitaph(hud)}”
        </p>

        <div className="mb-4 grid w-full grid-cols-2 gap-2">
          <div className="ui-stat-card text-left">
            <div className="text-[11px] text-[#9e998b]">Score</div>
            <div className="font-num text-base font-bold text-[#e0b25c] tabular-nums">
              {hud.score.toLocaleString()}
            </div>
          </div>
          <div className="ui-stat-card text-left">
            <div className="text-[11px] text-[#9e998b]">Wave Reached</div>
            <div className="font-num text-base font-bold text-[#ddd9cc] tabular-nums">
              {hud.wave}
            </div>
          </div>
          <div className="ui-stat-card text-left">
            <div className="text-[11px] text-[#9e998b]">Zombies Defeated</div>
            <div className="font-num text-sm font-bold text-[#ddd9cc] tabular-nums">
              {hud.kills}
            </div>
          </div>
          <div className="ui-stat-card text-left">
            <div className="text-[11px] text-[#9e998b]">Shards Earned</div>
            <div className="font-num text-sm font-bold text-[#c89643] tabular-nums">
              +{hud.runShards} ({hud.totalShards})
            </div>
          </div>
        </div>

        {hud.runWeapons.length > 0 || activePerks.length > 0 || hud.runAchievements.length > 0 ? (
          <div className="mb-4 flex w-full flex-col gap-2.5 border-b border-white/12 pb-4 text-left">
            {hud.runWeapons.length > 0 ? (
              <div className="flex flex-col gap-1.5">
                <div className="text-[11px] font-medium text-[#8a8679]">Weapons</div>
                {hud.runWeapons.map((w) => (
                  <div key={w.id} className="ui-card flex min-w-0 items-center justify-between gap-2 px-2.5 py-2 text-xs">
                    <div className="flex min-w-0 items-center gap-2">
                      <img
                        src={getUpgradeIconDataUrl('weapon', w.id)}
                        alt={w.name}
                        className="pixelated h-3.5 w-auto shrink-0 object-contain"
                      />
                      <span className={`flex min-w-0 items-center gap-1 truncate font-semibold ${w.evolved ? 'text-[#e0b25c]' : ''}`}>
                        {w.evolved ? <Sparkles className="h-3 w-3 shrink-0" aria-hidden="true" /> : null}
                        <span className="truncate">{w.name}</span>
                      </span>
                    </div>
                    <span className="font-num shrink-0 text-[10px] font-bold tabular-nums text-[#9e998b]">
                      {w.kills} KO
                    </span>
                  </div>
                ))}
              </div>
            ) : null}

            {activePerks.length > 0 ? (
              <div className="text-[11px] leading-relaxed text-[#9e998b]">
                <span className="font-medium text-[#8a8679]">Perks: </span>
                {activePerks.map(([id, lv]) => `${PERKS[id].name}${lv > 1 ? ` ×${lv}` : ''}`).join(' · ')}
              </div>
            ) : null}

            {hud.runAchievements.length > 0 ? (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-0.5 text-[11px] text-[#7ec4bc]">
                <Award className="h-3.5 w-3.5 shrink-0" />
                <span>
                  {hud.runAchievements
                    .map((id) => ACHIEVEMENT_MAP[id]?.name)
                    .filter(Boolean)
                    .join(' · ')}
                </span>
              </div>
            ) : null}
          </div>
        ) : null}

        {!savedId ? (
          <form onSubmit={handleSubmit} className="mb-5 flex w-full gap-2">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={14}
              placeholder="Your callsign"
              aria-label="Survivor callsign"
              className="ink-well flex-1 px-3 py-2 text-sm font-medium text-[#ddd9cc] placeholder-[#6e6b62]"
            />
            <button
              type="submit"
              className="pixel-btn-primary font-pixel cursor-pointer px-5 py-2 text-sm font-extrabold tracking-wider uppercase whitespace-nowrap"
            >
              Save
            </button>
          </form>
        ) : (
          <div className="mb-5 flex w-full items-center justify-between rounded-[3px] border border-[#3f5e52] bg-[#1a2621] px-3.5 py-2.5 text-xs">
            <span className="font-medium text-[#8ad1b0]">Saved to local leaderboard.</span>
            <button
              type="button"
              onClick={onOpenLeaderboard}
              className="font-num cursor-pointer text-[11px] font-bold text-[#e0b25c] uppercase underline-offset-2 hover:underline"
            >
              View
            </button>
          </div>
        )}

        <div className="flex w-full gap-2">
          <button
            type="button"
            onClick={onPlayAgain}
            className="pixel-btn-primary font-pixel flex-1 cursor-pointer py-2.5 text-base font-extrabold tracking-wider uppercase whitespace-nowrap"
          >
            Play Again
          </button>
          <button
            type="button"
            onClick={onOpenArmory}
            className="pixel-btn-secondary font-pixel cursor-pointer px-4 py-2.5 text-sm font-bold tracking-wider uppercase whitespace-nowrap"
          >
            Armory
          </button>
          <button
            type="button"
            onClick={onOpenLeaderboard}
            aria-label="Leaderboard"
            className="pixel-btn-secondary flex cursor-pointer items-center justify-center px-3.5 py-2.5"
          >
            <Trophy className="h-4 w-4 text-[#c89643]" />
          </button>
        </div>

        <button
          type="button"
          onClick={onTitle}
          className="mt-4 cursor-pointer text-xs font-medium text-[#9e998b] transition-colors hover:text-[#ddd9cc]"
        >
          Return to Title
        </button>
      </div>
    </div>
  );
}

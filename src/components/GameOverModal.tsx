import { Award, Trophy } from 'lucide-react';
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
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0d1018]/80 px-4 py-6">
      <div className="pixel-panel flex max-h-[92vh] w-full max-w-md flex-col items-center overflow-y-auto px-7 py-6 text-center">
        <p className="mb-1 text-xs font-medium text-[#e04f3e]">
          {hud.isNewBest && hud.score > 0 ? 'New Personal Best' : 'Area Overrun'}
        </p>
        <h2 className="font-pixel mb-4 text-2xl font-bold text-[#eef0f6]">Game Over</h2>

        <div className="mb-4 grid w-full grid-cols-2 gap-3 border-y border-[#313850] py-3.5">
          <div className="text-left">
            <div className="text-xs text-[#9aa3ba]">Score</div>
            <div className="font-pixel text-base font-bold text-[#ffd166] tabular-nums">
              {hud.score.toLocaleString()}
            </div>
          </div>
          <div className="text-right">
            <div className="text-xs text-[#9aa3ba]">Wave Reached</div>
            <div className="font-pixel text-base font-bold text-[#eef0f6] tabular-nums">
              {hud.wave}
            </div>
          </div>
          <div className="text-left">
            <div className="text-xs text-[#9aa3ba]">Zombies Defeated</div>
            <div className="font-pixel text-sm font-bold text-[#eef0f6] tabular-nums">
              {hud.kills}
            </div>
          </div>
          <div className="text-right">
            <div className="text-xs text-[#9aa3ba]">Shards Earned</div>
            <div className="font-pixel text-sm font-bold text-[#f5a623] tabular-nums">
              +{hud.runShards} ({hud.totalShards})
            </div>
          </div>
        </div>

        {/* Weapon & Perk Breakdown */}
        {(hud.runWeapons.length > 0 || activePerks.length > 0 || hud.runAchievements.length > 0) ? (
          <div className="mb-4 flex w-full flex-col gap-2.5 border-b border-[#313850] pb-4 text-left">
            {hud.runWeapons.length > 0 ? (
              <div className="flex flex-col gap-1.5">
                <div className="text-[11px] font-medium text-[#8d97b0]">Weapons</div>
                {hud.runWeapons.map((w) => (
                  <div
                    key={w.id}
                    className="flex items-center justify-between gap-2 text-xs text-[#d6dbea]"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <img
                        src={getUpgradeIconDataUrl('weapon', w.id)}
                        alt={w.name}
                        className="pixelated h-3.5 w-auto shrink-0 object-contain"
                      />
                      <span className={`truncate font-semibold ${w.evolved ? 'text-[#ffd166]' : ''}`}>
                        {w.evolved ? `★ ${w.name}` : w.name}
                      </span>
                    </div>
                    <span className="font-pixel shrink-0 text-[10px] tabular-nums text-[#9aa3ba]">
                      {w.kills} KO
                    </span>
                  </div>
                ))}
              </div>
            ) : null}

            {activePerks.length > 0 ? (
              <div className="text-[11px] leading-relaxed text-[#9aa3ba]">
                <span className="font-medium text-[#8d97b0]">Perks: </span>
                {activePerks.map(([id, lv]) => `${PERKS[id].name}${lv > 1 ? ` ×${lv}` : ''}`).join(' · ')}
              </div>
            ) : null}

            {hud.runAchievements.length > 0 ? (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-0.5 text-[11px] text-[#7ce8da]">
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
              className="flex-1 border-2 border-[#434c69] bg-[#121622] px-3 py-2 text-sm font-medium text-[#eef0f6] placeholder-[#6c7691]"
            />
            <button
              type="submit"
              className="pixel-btn-primary font-pixel cursor-pointer px-4 py-2 text-xs font-bold whitespace-nowrap"
            >
              Save
            </button>
          </form>
        ) : (
          <div className="mb-5 flex w-full items-center justify-between border border-[#3e5e54] bg-[#1b2b27] px-3.5 py-2.5 text-xs">
            <span className="font-medium text-[#8ee3be]">Saved to local leaderboard.</span>
            <button
              type="button"
              onClick={onOpenLeaderboard}
              className="font-pixel cursor-pointer text-[11px] font-bold text-[#ffd166] underline-offset-2 hover:underline"
            >
              View
            </button>
          </div>
        )}

        <div className="flex w-full gap-2">
          <button
            type="button"
            onClick={onPlayAgain}
            className="pixel-btn-primary font-pixel flex-1 cursor-pointer py-3 text-xs font-bold whitespace-nowrap"
          >
            Play Again
          </button>
          <button
            type="button"
            onClick={onOpenArmory}
            className="pixel-btn-secondary font-pixel cursor-pointer px-3.5 py-3 text-xs font-bold whitespace-nowrap"
          >
            Armory
          </button>
          <button
            type="button"
            onClick={onOpenLeaderboard}
            aria-label="Leaderboard"
            className="pixel-btn-secondary font-pixel flex cursor-pointer items-center justify-center px-3.5 py-3 text-xs font-bold whitespace-nowrap"
          >
            <Trophy className="h-4 w-4 text-[#f5a623]" />
          </button>
        </div>

        <button
          type="button"
          onClick={onTitle}
          className="mt-4 cursor-pointer text-xs font-medium text-[#9aa3ba] transition-colors hover:text-[#eef0f6]"
        >
          Return to Title
        </button>
      </div>
    </div>
  );
}

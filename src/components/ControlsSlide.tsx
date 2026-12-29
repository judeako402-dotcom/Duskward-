import { useCallback, useEffect, useRef, useState } from 'react';

interface ControlEntry {
  key: string;
  glyph: string; // CSS class for the key pill
  action: string;
  group: 'movement' | 'combat' | 'gadgets' | 'system';
}

const KEYBOARD_CONTROLS: ControlEntry[] = [
  { key: 'WASD', glyph: 'key-wasd', action: 'Move Survivor', group: 'movement' },
  { key: 'Mouse', glyph: 'key-mouse', action: 'Aim & Fire', group: 'movement' },
  { key: 'Space', glyph: 'key-space', action: 'Dash (i-frames)', group: 'combat' },
  { key: 'T', glyph: 'key-t', action: 'Shove / Melee', group: 'combat' },
  { key: 'R', glyph: 'key-r', action: 'Reload / Active Reload', group: 'combat' },
  { key: 'Q', glyph: 'key-q', action: 'Swap Weapon Slot', group: 'combat' },
  { key: 'F', glyph: 'key-f', action: 'Molotov Cocktail', group: 'gadgets' },
  { key: 'X', glyph: 'key-x', action: 'Decoy Flare (distract horde)', group: 'gadgets' },
  { key: 'C / V', glyph: 'key-cv', action: 'Turret / Mine', group: 'gadgets' },
  { key: 'E', glyph: 'key-e', action: 'Interact / Revive', group: 'gadgets' },
  { key: 'G', glyph: 'key-g', action: 'Squad Stance (Follow/Hold/Hunt)', group: 'system' },
  { key: 'Tab', glyph: 'key-tab', action: 'Sector Map', group: 'system' },
  { key: 'P', glyph: 'key-p', action: 'Pause', group: 'system' },
];

const GAMEPAD_CONTROLS: ControlEntry[] = [
  { key: 'Left Stick', glyph: 'key-stick-l', action: 'Move Survivor', group: 'movement' },
  { key: 'Right Stick', glyph: 'key-stick-r', action: 'Aim & Fire', group: 'movement' },
  { key: 'RT / R2', glyph: 'key-rt', action: 'Fire Weapon', group: 'combat' },
  { key: 'LT / L2', glyph: 'key-lt', action: 'Aim Down Sights', group: 'combat' },
  { key: 'A / X', glyph: 'key-a', action: 'Dash', group: 'combat' },
  { key: 'B / Circle', glyph: 'key-b', action: 'Shove / Melee', group: 'combat' },
  { key: 'X / Square', glyph: 'key-xbtn', action: 'Reload', group: 'combat' },
  { key: 'Y / Triangle', glyph: 'key-y', action: 'Swap Weapon', group: 'combat' },
  { key: 'RB / R1', glyph: 'key-rb', action: 'Molotov Cocktail', group: 'gadgets' },
  { key: 'LB / L1', glyph: 'key-lb', action: 'Decoy Flare', group: 'gadgets' },
  { key: 'D-Pad', glyph: 'key-dpad', action: 'Squad Stance / Gadget Select', group: 'gadgets' },
  { key: 'Start / Options', glyph: 'key-start', action: 'Pause / Menu', group: 'system' },
  { key: 'Back / Select', glyph: 'key-back', action: 'Sector Map', group: 'system' },
];

const GROUP_LABELS: Record<string, string> = {
  movement: 'MOVEMENT',
  combat: 'COMBAT',
  gadgets: 'GADGETS',
  system: 'SYSTEM',
};

interface ControlsSlideProps {
  onComplete: () => void;
  gamepadConnected: boolean;
}

export function ControlsSlide({ onComplete, gamepadConnected }: ControlsSlideProps) {
  const [visibleGroup, setVisibleGroup] = useState<'movement' | 'combat' | 'gadgets' | 'system' | null>(
    null
  );
  const [showSkip, setShowSkip] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const controls = gamepadConnected ? GAMEPAD_CONTROLS : KEYBOARD_CONTROLS;

  const advance = useCallback(() => {
    const order: Array<'movement' | 'combat' | 'gadgets' | 'system' | null> = ['movement', 'combat', 'gadgets', 'system', null];
    const idx = order.indexOf(visibleGroup ?? null);
    if (idx < order.length - 1) {
      setVisibleGroup(order[idx + 1]);
    } else {
      onComplete();
    }
  }, [visibleGroup, onComplete]);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onComplete();
        return;
      }
      if (!showSkip && visibleGroup === null) {
        setVisibleGroup('movement');
        setShowSkip(true);
        return;
      }
      if (e.key === 'Enter' || e.key === ' ' || e.code === 'Space') {
        e.preventDefault();
        advance();
      }
    },
    [visibleGroup, showSkip, advance, onComplete]
  );

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  // Auto-advance groups after a delay so it feels like a slideshow
  useEffect(() => {
    if (visibleGroup === null) return;
    const timer = setTimeout(() => advance(), 4.5);
    return () => clearTimeout(timer);
  }, [visibleGroup, advance]);

  const entries = controls.filter(
    (c) => visibleGroup === null || c.group === visibleGroup
  );

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0a0d10]/90 p-6"
      onClick={advance}
    >
      <div className="pixel-panel relative w-full max-w-2xl p-8 overflow-hidden">
        {/* Corner rivets */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-3 left-3 w-3 h-3 bg-[#e0b25c] rounded" />
          <div className="absolute top-3 right-3 w-3 h-3 bg-[#e0b25c] rounded" />
          <div className="absolute bottom-3 left-3 w-3 h-3 bg-[#e0b25c] rounded" />
          <div className="absolute bottom-3 right-3 w-3 h-3 bg-[#e0b25c] rounded" />
        </div>

        <h2 className="font-pixel ui-title mb-6 text-3xl font-bold tracking-wider uppercase text-center text-[#e0b25c]">
          Controls
        </h2>

        {/* Preview window */}
        <div className="mb-6 h-48 w-full flex items-center justify-center bg-[#151822] border border-white/10 rounded">
          <div className="relative">
            <div className="absolute inset-0 bg-gradient-to-b from-[#244759] to-[#151822]" />
            <div className="absolute top-12 left-1/2 -translate-x-1/2 animate-pulse text-[#a5b0c7] text-xs font-pixel">
              SURVIVOR
            </div>
          </div>
        </div>

        {/* Control groups */}
        <div className="space-y-3">
          {['movement', 'combat', 'gadgets', 'system'].map((group) => {
            const isActive = visibleGroup === group || (visibleGroup === null && group === 'movement');
            const shouldShow = visibleGroup === null ? group === 'movement' : isActive;
            if (!shouldShow) return null;

            const groupEntries = entries.filter((e) => e.group === group);

            return (
              <div
                key={group}
                className={`slide-in-group ${
                  visibleGroup === null ? 'opacity-100' : 'opacity-0 transition-opacity duration-300'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="font-pixel text-xs font-bold tracking-wider text-[#e0b25c] uppercase">
                    {GROUP_LABELS[group]}
                  </span>
                  <span className="text-[10px] text-[#8a8679]">
                    {groupEntries.length} actions
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-x-4 gap-y-2">
                  {groupEntries.map((entry) => (
                    <div key={entry.key} className="flex items-center gap-3">
                      <span className={`key-pill ${entry.glyph} flex items-center justify-center w-14 h-8 text-xs font-bold text-white shadow-inner`}>
                        {entry.key}
                      </span>
                      <span className="text-sm text-[#c8c3b5]">{entry.action}</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        {/* Skip / continue hint */}
        {visibleGroup === null ? (
          <div className="mt-6 flex justify-center">
            <button
              type="button"
              onClick={() => setVisibleGroup('movement')}
              className="ui-btn ui-btn-primary px-6 py-2 text-xs font-bold uppercase"
            >
              View Controls
            </button>
          </div>
        ) : (
          <div className="mt-6 flex justify-center">
            <span className="text-[10px] text-[#8a8679] font-pixel tracking-wider uppercase">
              {showSkip ? 'Hold key to skip' : 'Press any key to continue'}
            </span>
          </div>
        )}

        {/* Bottom hint */}
        <div className="absolute bottom-4 right-4 text-[10px] text-[#69655b] uppercase tracking-wider">
          Duskward · Control Scheme
        </div>
      </div>
    </div>
  );
}

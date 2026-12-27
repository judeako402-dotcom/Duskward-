import { META_UPGRADES, STARTER_WEAPONS, getMetaUpgradeCost } from './meta';
import type { LeaderboardEntry, MetaProfile, MetaUpgradeId, SurvivorClassId, WeaponId } from './types';

const SCORES_KEY = 'duskward_leaderboard_v1';
const NAME_KEY = 'duskward_last_callsign_v1';
const MUTE_KEY = 'duskward_muted_v1';
const META_KEY = 'duskward_meta_v1';
const MAX_ENTRIES = 10;

function safeGetItem(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSetItem(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

export function defaultMetaProfile(): MetaProfile {
  return {
    shards: 0,
    upgrades: {
      vitality: 0,
      firepower: 0,
      hands: 0,
      boots: 0,
      satchel: 0,
      luck: 0,
    },
    unlockedWeapons: ['pistol'],
    selectedStarter: 'pistol',
    selectedClass: 'vanguard',
    totalKills: 0,
    bestWave: 0,
  };
}

export function loadMetaProfile(): MetaProfile {
  const base = defaultMetaProfile();
  const raw = safeGetItem(META_KEY);
  if (!raw) return base;
  try {
    const parsed = JSON.parse(raw) as Partial<MetaProfile>;
    const upgrades = { ...base.upgrades };
    if (parsed.upgrades && typeof parsed.upgrades === 'object') {
      for (const def of META_UPGRADES) {
        const val = parsed.upgrades[def.id];
        if (typeof val === 'number' && Number.isFinite(val)) {
          upgrades[def.id] = Math.max(0, Math.min(def.maxLevel, Math.floor(val)));
        }
      }
    }
    const unlockedWeapons: WeaponId[] = Array.isArray(parsed.unlockedWeapons)
      ? Array.from(
          new Set<WeaponId>([
            'pistol',
            ...parsed.unlockedWeapons.filter((w): w is WeaponId => typeof w === 'string'),
          ])
        )
      : ['pistol'];
    const selectedStarter: WeaponId =
      typeof parsed.selectedStarter === 'string' && unlockedWeapons.includes(parsed.selectedStarter as WeaponId)
        ? (parsed.selectedStarter as WeaponId)
        : 'pistol';

    const selectedClass: SurvivorClassId =
      parsed.selectedClass === 'recon' || parsed.selectedClass === 'pyro'
        ? parsed.selectedClass
        : 'vanguard';

    return {
      shards: typeof parsed.shards === 'number' && parsed.shards >= 0 ? Math.floor(parsed.shards) : 0,
      upgrades,
      unlockedWeapons,
      selectedStarter,
      selectedClass,
      totalKills: typeof parsed.totalKills === 'number' ? Math.max(0, Math.floor(parsed.totalKills)) : 0,
      bestWave: typeof parsed.bestWave === 'number' ? Math.max(0, Math.floor(parsed.bestWave)) : 0,
    };
  } catch {
    return base;
  }
}

export function saveMetaProfile(profile: MetaProfile): void {
  safeSetItem(META_KEY, JSON.stringify(profile));
}

export function awardRunMeta(shardsEarned: number, kills: number, wave: number): MetaProfile {
  const profile = loadMetaProfile();
  profile.shards += Math.max(0, Math.floor(shardsEarned));
  profile.totalKills += Math.max(0, Math.floor(kills));
  if (wave > profile.bestWave) profile.bestWave = wave;
  saveMetaProfile(profile);
  return profile;
}

export function buyMetaUpgrade(id: MetaUpgradeId): MetaProfile {
  const profile = loadMetaProfile();
  const def = META_UPGRADES.find((u) => u.id === id);
  if (!def) return profile;
  const lv = profile.upgrades[id] ?? 0;
  if (lv >= def.maxLevel) return profile;
  const cost = getMetaUpgradeCost(def, lv);
  if (profile.shards < cost) return profile;
  profile.shards -= cost;
  profile.upgrades[id] = lv + 1;
  saveMetaProfile(profile);
  return profile;
}

export function unlockOrSelectStarter(id: WeaponId): MetaProfile {
  const profile = loadMetaProfile();
  if (profile.unlockedWeapons.includes(id)) {
    profile.selectedStarter = id;
    saveMetaProfile(profile);
    return profile;
  }
  const def = STARTER_WEAPONS.find((w) => w.id === id);
  if (!def || profile.shards < def.cost) return profile;
  profile.shards -= def.cost;
  profile.unlockedWeapons.push(id);
  profile.selectedStarter = id;
  saveMetaProfile(profile);
  return profile;
}

export function selectSurvivorClass(id: SurvivorClassId): MetaProfile {
  const profile = loadMetaProfile();
  profile.selectedClass = id;
  saveMetaProfile(profile);
  return profile;
}

export function loadLeaderboard(): LeaderboardEntry[] {
  const raw = safeGetItem(SCORES_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is LeaderboardEntry =>
          typeof item === 'object' &&
          item !== null &&
          typeof item.id === 'string' &&
          typeof item.name === 'string' &&
          typeof item.score === 'number' &&
          typeof item.wave === 'number' &&
          typeof item.kills === 'number'
      )
      .sort((a, b) => b.score - a.score || b.wave - a.wave || b.kills - a.kills)
      .slice(0, MAX_ENTRIES);
  } catch {
    return [];
  }
}

export function saveLeaderboardEntry(
  entry: Omit<LeaderboardEntry, 'id' | 'createdAt'>
): { entries: LeaderboardEntry[]; savedId: string; madeBoard: boolean } {
  const cleanName = entry.name.trim().slice(0, 14) || 'Survivor';
  const savedId = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const fullEntry: LeaderboardEntry = {
    ...entry,
    name: cleanName,
    id: savedId,
    createdAt: Date.now(),
  };

  safeSetItem(NAME_KEY, cleanName);

  const existing = loadLeaderboard();
  const merged = [...existing, fullEntry]
    .sort((a, b) => b.score - a.score || b.wave - a.wave || b.kills - a.kills)
    .slice(0, MAX_ENTRIES);

  safeSetItem(SCORES_KEY, JSON.stringify(merged));
  const madeBoard = merged.some((e) => e.id === savedId);
  return { entries: merged, savedId, madeBoard };
}

export function clearLeaderboard(): void {
  try {
    window.localStorage.removeItem(SCORES_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function getBestScore(): number {
  const entries = loadLeaderboard();
  return entries.length > 0 ? entries[0].score : 0;
}

export function loadLastCallsign(): string {
  return safeGetItem(NAME_KEY) || '';
}

const AUDIO_KEY = 'duskward_audio_v1';
const MAP_KEY = 'duskward_map_v1';
const TOUCH_KEY = 'duskward_touch_v1';

export function loadMuted(): boolean {
  return safeGetItem(MUTE_KEY) === '1';
}

export function saveMuted(muted: boolean): void {
  safeSetItem(MUTE_KEY, muted ? '1' : '0');
}

export function loadAudioSettings(): { sfxVolume: number; ambienceVolume: number; muted: boolean } {
  const muted = loadMuted();
  const raw = safeGetItem(AUDIO_KEY);
  if (!raw) return { sfxVolume: 0.72, ambienceVolume: 0.45, muted };
  try {
    const parsed = JSON.parse(raw) as { sfxVolume?: number; ambienceVolume?: number };
    return {
      sfxVolume:
        typeof parsed.sfxVolume === 'number' ? Math.max(0, Math.min(1, parsed.sfxVolume)) : 0.72,
      ambienceVolume:
        typeof parsed.ambienceVolume === 'number'
          ? Math.max(0, Math.min(1, parsed.ambienceVolume))
          : 0.45,
      muted,
    };
  } catch {
    return { sfxVolume: 0.72, ambienceVolume: 0.45, muted };
  }
}

export function saveAudioSettings(sfxVolume: number, ambienceVolume: number): void {
  safeSetItem(
    AUDIO_KEY,
    JSON.stringify({
      sfxVolume: Math.max(0, Math.min(1, sfxVolume)),
      ambienceVolume: Math.max(0, Math.min(1, ambienceVolume)),
    })
  );
}

export function loadSelectedMap(): 'square' | 'cemetery' | 'subway' | 'rooftop' {
  const raw = safeGetItem(MAP_KEY);
  if (raw === 'cemetery' || raw === 'subway' || raw === 'rooftop') return raw;
  return 'square';
}

export function saveSelectedMap(mapId: 'square' | 'cemetery' | 'subway' | 'rooftop'): void {
  safeSetItem(MAP_KEY, mapId);
}

export function loadTouchMode(): 'auto' | 'on' | 'off' {
  const raw = safeGetItem(TOUCH_KEY);
  if (raw === 'on' || raw === 'off') return raw;
  return 'auto';
}

export function saveTouchMode(mode: 'auto' | 'on' | 'off'): void {
  safeSetItem(TOUCH_KEY, mode);
}

const TOUCH_SETTINGS_KEY = 'duskward_touch_settings_v1';

export function loadTouchSettings(): import('./types').TouchSettings {
  const mode = loadTouchMode();
  const raw = safeGetItem(TOUCH_SETTINGS_KEY);
  if (!raw) return { mode, size: 1, opacity: 0.9, aimAssist: true };
  try {
    const p = JSON.parse(raw) as Partial<import('./types').TouchSettings>;
    return {
      mode: p.mode === 'on' || p.mode === 'off' || p.mode === 'auto' ? p.mode : mode,
      size: typeof p.size === 'number' && Number.isFinite(p.size) ? Math.max(0.75, Math.min(1.35, p.size)) : 1,
      opacity:
        typeof p.opacity === 'number' && Number.isFinite(p.opacity)
          ? Math.max(0.35, Math.min(1, p.opacity))
          : 0.9,
      aimAssist: typeof p.aimAssist === 'boolean' ? p.aimAssist : true,
    };
  } catch {
    return { mode, size: 1, opacity: 0.9, aimAssist: true };
  }
}

export function saveTouchSettings(s: import('./types').TouchSettings): void {
  saveTouchMode(s.mode);
  safeSetItem(TOUCH_SETTINGS_KEY, JSON.stringify(s));
}

const CODEX_KEY = 'duskward_codex_v1';
const ACH_KEY = 'duskward_achievements_v1';
const MAPS_PLAYED_KEY = 'duskward_maps_played_v1';

export function loadCodex(): import('./types').CodexStats {
  const raw = safeGetItem(CODEX_KEY);
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as import('./types').CodexStats) : {};
  } catch {
    return {};
  }
}

export function saveCodex(stats: import('./types').CodexStats): void {
  safeSetItem(CODEX_KEY, JSON.stringify(stats));
}

export function loadAchievements(): import('./types').AchievementId[] {
  const raw = safeGetItem(ACH_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? (parsed.filter((x) => typeof x === 'string') as import('./types').AchievementId[])
      : [];
  } catch {
    return [];
  }
}

export function unlockAchievement(
  id: import('./types').AchievementId,
  rewardShards: number
): { unlockedNow: boolean; totalShards: number } {
  const list = loadAchievements();
  if (list.includes(id)) {
    return { unlockedNow: false, totalShards: loadMetaProfile().shards };
  }
  list.push(id);
  safeSetItem(ACH_KEY, JSON.stringify(list));
  const meta = loadMetaProfile();
  meta.shards += Math.max(0, Math.floor(rewardShards));
  saveMetaProfile(meta);
  return { unlockedNow: true, totalShards: meta.shards };
}

export function recordPlayedMap(mapId: 'square' | 'cemetery' | 'subway' | 'rooftop'): string[] {
  const raw = safeGetItem(MAPS_PLAYED_KEY);
  let set: Set<string>;
  try {
    const parsed = raw ? JSON.parse(raw) : [];
    set = new Set(Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : []);
  } catch {
    set = new Set();
  }
  set.add(mapId);
  const arr = Array.from(set);
  safeSetItem(MAPS_PLAYED_KEY, JSON.stringify(arr));
  return arr;
}

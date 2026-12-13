import type { LevelResult } from "./constants";

export type UpgradeId = "heart" | "double" | "blaster" | "magnet" | "boots";

export interface UpgradeDef {
  id: UpgradeId;
  name: string;
  desc: string;
  icon: string;
  cost: number[];
}

export const UPGRADES: UpgradeDef[] = [
  { id: "heart", name: "Extra Heart", desc: "+1 max heart per level", icon: "❤️", cost: [50, 120] },
  { id: "double", name: "Double Jump", desc: "Jump again in mid-air", icon: "🦘", cost: [80] },
  { id: "blaster", name: "Brick Blaster", desc: "Throw bricks much faster", icon: "🧱", cost: [40, 90] },
  { id: "magnet", name: "Brick Magnet", desc: "Nearby bricks fly to you", icon: "🧲", cost: [30, 70] },
  { id: "boots", name: "Spring Boots", desc: "Jump a little higher", icon: "👟", cost: [70] },
];

export interface SaveData {
  version: 1;
  bricks: number;
  /** Highest level index that is playable. */
  unlocked: number;
  stars: Record<string, boolean[]>;
  best: Record<string, number>;
  upgrades: Record<UpgradeId, number>;
  character: string;
  muted: boolean;
  bossBeaten: boolean;
}

const KEY = "little-hero-save-v1";

export function defaultSave(): SaveData {
  return {
    version: 1,
    bricks: 0,
    unlocked: 0,
    stars: {},
    best: {},
    upgrades: { heart: 0, double: 0, blaster: 0, magnet: 0, boots: 0 },
    character: "climber",
    muted: false,
    bossBeaten: false,
  };
}

export function loadSave(): SaveData {
  if (typeof window === "undefined") return defaultSave();
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return defaultSave();
    const d = JSON.parse(raw) as Partial<SaveData>;
    const base = defaultSave();
    return { ...base, ...d, upgrades: { ...base.upgrades, ...(d.upgrades ?? {}) } } as SaveData;
  } catch {
    return defaultSave();
  }
}

export function writeSave(d: SaveData): void {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(d));
  } catch {
    /* storage full or blocked: progress just won't persist */
  }
}

export function totalStars(d: SaveData): number {
  return Object.values(d.stars).reduce((n, s) => n + s.filter(Boolean).length, 0);
}

export function applyResult(d: SaveData, levelIndex: number, levelCount: number, r: LevelResult): SaveData {
  const prev = d.stars[r.levelId] ?? [false, false, false];
  const stars = prev.map((s, i) => s || !!r.stars[i]);
  const best = d.best[r.levelId];
  return {
    ...d,
    bricks: d.bricks + r.bricks,
    unlocked: Math.min(levelCount - 1, Math.max(d.unlocked, levelIndex + 1)),
    stars: { ...d.stars, [r.levelId]: stars },
    best: { ...d.best, [r.levelId]: best === undefined ? r.time : Math.min(best, r.time) },
    bossBeaten: d.bossBeaten || levelIndex === levelCount - 1,
  };
}

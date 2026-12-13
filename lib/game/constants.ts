export const TILE = 32;
/**
 * Logical view size. The height is fixed; the width grows with the screen's
 * aspect ratio (see setViewWidth) so wide phones fill edge to edge instead of
 * showing black bars. It is a live binding: always read it at use time.
 */
export let VIEW_W = 960;
export const VIEW_H = 544;
export const MIN_VIEW_W = 960;
export const MAX_VIEW_W = 1320;

/** Fit the logical view width to a screen aspect ratio (width / height). */
export function setViewWidth(aspect: number): number {
  const w = Math.round(VIEW_H * (Number.isFinite(aspect) ? aspect : 0));
  VIEW_W = Math.max(MIN_VIEW_W, Math.min(MAX_VIEW_W, w));
  return VIEW_W;
}
export const GRAVITY = 2200;
export const MAX_FALL = 950;
/** Fixed physics step (seconds). */
export const STEP = 1 / 120;

export type ThemeId = "home" | "toys" | "river" | "jungle" | "storm";
export type LevelMode = "platform" | "ride" | "boss";

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export function overlap(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function approach(v: number, target: number, amount: number): number {
  if (v < target) return Math.min(v + amount, target);
  return Math.max(v - amount, target);
}

export function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

export function rand(lo: number, hi: number): number {
  return lo + Math.random() * (hi - lo);
}

export function hash2(x: number, y: number): number {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = (h ^ (h >>> 13)) * 1274126177;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export interface LevelResult {
  levelId: string;
  bricks: number;
  stars: boolean[];
  time: number;
  hits: number;
  enemies: number;
}

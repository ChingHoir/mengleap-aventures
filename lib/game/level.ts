import { TILE } from "./constants";

export const T = {
  EMPTY: 0,
  SOLID: 1,
  BLOCK: 2,
  ONEWAY: 3,
  LADDER: 4,
  SPIKE: 5,
  WATER: 6,
  CRUMBLE: 7,
} as const;

const TILE_CHARS: Record<string, number> = {
  "#": T.SOLID,
  "=": T.BLOCK,
  "-": T.ONEWAY,
  H: T.LADDER,
  "^": T.SPIKE,
  "~": T.WATER,
  C: T.CRUMBLE,
};

export interface Spawn {
  ch: string;
  tx: number;
  ty: number;
}

export interface CrumbleState {
  t: number;
  /** 0 = intact, 1 = shaking, 2 = gone */
  state: 0 | 1 | 2;
}

export class Level {
  readonly w: number;
  readonly h: number;
  readonly tiles: Uint8Array;
  readonly spawns: Spawn[] = [];
  crumble = new Map<number, CrumbleState>();

  constructor(rows: string[]) {
    this.h = rows.length;
    this.w = Math.max(...rows.map((r) => r.length));
    this.tiles = new Uint8Array(this.w * this.h);
    rows.forEach((row, ty) => {
      for (let tx = 0; tx < this.w; tx++) {
        const ch = row[tx] ?? " ";
        const t = TILE_CHARS[ch];
        if (t !== undefined) this.tiles[ty * this.w + tx] = t;
        else if (ch !== " ") this.spawns.push({ ch, tx, ty });
      }
    });
  }

  get pxW(): number {
    return this.w * TILE;
  }

  get pxH(): number {
    return this.h * TILE;
  }

  get(tx: number, ty: number): number {
    if (tx < 0 || tx >= this.w) return T.SOLID;
    if (ty < 0 || ty >= this.h) return T.EMPTY;
    return this.tiles[ty * this.w + tx];
  }

  isSolid(tx: number, ty: number): boolean {
    const t = this.get(tx, ty);
    if (t === T.SOLID || t === T.BLOCK) return true;
    if (t === T.CRUMBLE) {
      const c = this.crumble.get(ty * this.w + tx);
      return !c || c.state !== 2;
    }
    return false;
  }

  /** One-way platforms, plus the top rung of every ladder so you can stand on it. */
  isOneWay(tx: number, ty: number): boolean {
    const t = this.get(tx, ty);
    return t === T.ONEWAY || (t === T.LADDER && this.get(tx, ty - 1) !== T.LADDER);
  }

  isLadder(tx: number, ty: number): boolean {
    return this.get(tx, ty) === T.LADDER;
  }

  crumbleAt(tx: number, ty: number): CrumbleState | undefined {
    return this.crumble.get(ty * this.w + tx);
  }

  /** Returns true if the tile just started to crumble. */
  touchCrumble(tx: number, ty: number): boolean {
    if (this.get(tx, ty) !== T.CRUMBLE) return false;
    const key = ty * this.w + tx;
    let c = this.crumble.get(key);
    if (!c) {
      c = { t: 0, state: 0 };
      this.crumble.set(key, c);
    }
    if (c.state === 0) {
      c.state = 1;
      c.t = 0.45;
      return true;
    }
    return false;
  }

  updateCrumble(dt: number, occupied: (tx: number, ty: number) => boolean): void {
    for (const [key, c] of this.crumble) {
      if (c.state === 0) continue;
      c.t -= dt;
      if (c.t > 0) continue;
      if (c.state === 1) {
        c.state = 2;
        c.t = 3.2;
      } else {
        const tx = key % this.w;
        const ty = Math.floor(key / this.w);
        if (!occupied(tx, ty)) c.state = 0;
        else c.t = 0.2;
      }
    }
  }
}

/** Small helper to lay out levels with coordinates instead of hand-counted ASCII. */
export class MapBuilder {
  private g: string[][];

  constructor(
    readonly w: number,
    readonly h: number,
  ) {
    this.g = Array.from({ length: h }, () => Array<string>(w).fill(" "));
  }

  set(x: number, y: number, c: string): this {
    if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.g[y][x] = c;
    return this;
  }

  /** Only writes into empty cells: used for pickups so they never overwrite terrain. */
  put(x: number, y: number, c: string): this {
    if (x >= 0 && y >= 0 && x < this.w && y < this.h && this.g[y][x] === " ") this.g[y][x] = c;
    return this;
  }

  fill(x1: number, y1: number, x2: number, y2: number, c: string): this {
    for (let y = y1; y <= y2; y++) for (let x = x1; x <= x2; x++) this.set(x, y, c);
    return this;
  }

  hline(x1: number, x2: number, y: number, c: string): this {
    return this.fill(x1, y, x2, y, c);
  }

  vline(x: number, y1: number, y2: number, c: string): this {
    return this.fill(x, y1, x, y2, c);
  }

  /** Solid ground from `top` down to the bottom of the map. */
  ground(x1: number, x2: number, top: number): this {
    return this.fill(x1, top, x2, this.h - 1, "#");
  }

  /** Clear whole columns (a pit). */
  pit(x1: number, x2: number, fromY = 0): this {
    return this.fill(x1, fromY, x2, this.h - 1, " ");
  }

  bricks(x1: number, x2: number, y: number): this {
    for (let x = x1; x <= x2; x++) this.put(x, y, "o");
    return this;
  }

  /** A rainbow of bricks from x1 to x2, peaking `height` tiles above `baseY`. */
  arc(x1: number, x2: number, baseY: number, height: number): this {
    const span = Math.max(1, x2 - x1);
    for (let x = x1; x <= x2; x++) {
      const y = baseY - Math.round(height * Math.sin((Math.PI * (x - x1)) / span));
      this.put(x, y, "o");
    }
    return this;
  }

  build(): string[] {
    return this.g.map((r) => r.join(""));
  }
}

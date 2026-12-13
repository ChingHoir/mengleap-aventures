/**
 * Headless test harness for the game engine (no canvas, no audio).
 *
 *   npx tsx scripts/sim.ts            fuzz every level + prove each level and star is reachable
 *   npx tsx scripts/sim.ts fuzz       only the crash fuzzer
 *
 * Reachability uses a best-first search over short "button macros" that drives the real engine,
 * snapshotting and restoring game state between branches.
 */
import { getCharacter } from "../lib/game/characters";
import { STEP, TILE } from "../lib/game/constants";
import { Game } from "../lib/game/engine";
import { Input, type Action } from "../lib/game/input";
import { LEVELS, type LevelDef } from "../lib/game/levels";
import { defaultSave, type SaveData } from "../lib/game/save";

// Deterministic randomness
let seed = 12345;
Math.random = () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

function makeGame(def: LevelDef, save: SaveData, charId = "climber"): { g: Game; input: Input; done: { r: unknown } } {
  const input = new Input();
  const done: { r: unknown } = { r: null };
  const g = new Game({
    canvas: null,
    def,
    character: getCharacter(charId),
    save,
    input,
    images: { face: null, mom: null, dad: null, bro: null },
    onComplete: (r) => (done.r = r),
    onPauseRequest: () => {},
  });
  return { g, input, done };
}

const KEYS = [
  "p", "enemies", "plats", "springs", "pickups", "projs", "parts", "texts", "moms", "strikes", "goal", "boss", "cam",
  "shake", "flash", "t", "time", "bricks", "stars", "hits", "kills", "checkpoint", "state", "stateT", "fullRespawn",
  "reported", "bannerT", "heartSpawnT", "chain", "chainT",
] as const;

type Snap = Record<string, unknown>;

function snapshot(g: Game): Snap {
  const any = g as unknown as Record<string, unknown>;
  const o: Snap = {};
  for (const k of KEYS) o[k] = any[k];
  o.parts = [];
  o.texts = [];
  o.crumble = g.level.crumble;
  return structuredClone(o);
}

function restore(g: Game, s: Snap): void {
  const c = structuredClone(s);
  const any = g as unknown as Record<string, unknown>;
  for (const k of KEYS) any[k] = c[k];
  g.level.crumble = c.crumble as Game["level"]["crumble"];
}

const ALL: Action[] = ["left", "right", "up", "down", "jump", "throw"];

function hold(input: Input, actions: Action[]): void {
  for (const a of ALL) input.setVirtual(a, false);
  for (const a of actions) input.setVirtual(a, true);
}

/* ------------------------------------------------------------------ fuzz */

function fuzz(): boolean {
  let ok = true;
  const save = defaultSave();
  for (const def of LEVELS) {
    for (const ch of ["climber", "super", "builder", "retro", "heart", "dad", "brother", "mom"]) {
      const { g, input } = makeGame(def, save, ch);
      try {
        for (let i = 0; i < 120 * 90; i++) {
          if (i % 20 === 0) {
            const acts = ALL.filter(() => Math.random() < 0.3);
            if (Math.random() < 0.6) acts.push("right");
            hold(input, acts);
          }
          g.step(STEP);
          input.endFrame();
          if (g.state === "complete") break;
        }
      } catch (e) {
        ok = false;
        console.error(`FUZZ CRASH in ${def.id} as ${ch}:`, e);
      }
    }
    console.log(`fuzz ${def.id}: ok`);
  }
  return ok;
}

/* ---------------------------------------------------------------- search */

const MACROS: Action[][] = [
  ["right"],
  ["left"],
  ["right", "jump"],
  ["left", "jump"],
  ["jump"],
  ["up"],
  ["down"],
  ["up", "right"],
  ["up", "left"],
  [],
];
const MACRO_STEPS = 30;

interface Node {
  snap: Snap;
  f: number;
  depth: number;
}

class Heap {
  private a: Node[] = [];
  get size(): number {
    return this.a.length;
  }
  push(n: Node): void {
    const a = this.a;
    a.push(n);
    let i = a.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (a[p].f <= a[i].f) break;
      [a[p], a[i]] = [a[i], a[p]];
      i = p;
    }
  }
  pop(): Node | undefined {
    const a = this.a;
    if (!a.length) return undefined;
    const top = a[0];
    const last = a.pop()!;
    if (a.length) {
      a[0] = last;
      let i = 0;
      for (;;) {
        const l = i * 2 + 1;
        const r = l + 1;
        let m = i;
        if (l < a.length && a[l].f < a[m].f) m = l;
        if (r < a.length && a[r].f < a[m].f) m = r;
        if (m === i) break;
        [a[m], a[i]] = [a[i], a[m]];
        i = m;
      }
    }
    return top;
  }
}

function search(def: LevelDef, save: SaveData, target: { x: number; y: number } | null, isGoal: (g: Game) => boolean, maxNodes: number): { found: boolean; nodes: number; time?: number } {
  const { g, input } = makeGame(def, save);
  const visited = new Set<string>();
  const heap = new Heap();
  const goalPos = target ?? { x: g.goal!.x + 14, y: g.goal!.y + 80 };
  const h = () => Math.abs(g.p.x + 11 - goalPos.x) + Math.abs(g.p.y + 23 - goalPos.y) * 1.2;
  heap.push({ snap: snapshot(g), f: h(), depth: 0 });
  let nodes = 0;
  while (heap.size && nodes < maxNodes) {
    const n = heap.pop()!;
    for (const m of MACROS) {
      restore(g, n.snap);
      hold(input, m);
      let dead = false;
      for (let i = 0; i < MACRO_STEPS; i++) {
        g.p.invuln = Math.max(g.p.invuln, 0); // keep normal rules
        g.step(STEP);
        input.endFrame();
        if (g.state === "dying") {
          dead = true;
          break;
        }
        if (isGoal(g)) return { found: true, nodes, time: g.time };
      }
      nodes++;
      if (dead) continue;
      const p = g.p;
      const key = `${Math.round(p.x / 10)},${Math.round(p.y / 10)},${p.climbing ? 1 : 0},${p.onGround ? 1 : 0},${Math.round(p.vy / 250)},${p.riding ? Math.round(p.riding.x / 32) + ":" + Math.round(p.riding.y / 32) : "-"}`;
      if (visited.has(key)) continue;
      visited.add(key);
      heap.push({ snap: snapshot(g), f: h() + n.depth * 2, depth: n.depth + 1 });
    }
  }
  return { found: false, nodes };
}

function reachability(): boolean {
  let ok = true;
  const base = defaultSave();
  const strong: SaveData = { ...base, upgrades: { heart: 2, double: 1, blaster: 2, magnet: 0, boots: 1 } };
  for (const def of LEVELS) {
    if (def.mode === "boss") continue;
    const t0 = Date.now();
    const res = search(def, base, null, (g) => g.state === "complete", 60000);
    console.log(`${res.found ? "PASS" : "FAIL"} ${def.id}: goal reachable (no upgrades)  nodes=${res.nodes}  sim-time=${res.time?.toFixed(1) ?? "-"}s  (${Date.now() - t0}ms)`);
    ok &&= res.found;
    const { g } = makeGame(def, base);
    const stars = g.pickups.filter((pk) => pk.kind === "star");
    if (stars.length !== 3) {
      console.log(`FAIL ${def.id}: expected 3 stars, found ${stars.length}`);
      ok = false;
    }
    for (const s of stars) {
      const t1 = Date.now();
      let r = search(def, base, { x: s.x, y: s.y }, (gg) => gg.stars[s.idx], 40000);
      let note = "no upgrades";
      if (!r.found) {
        r = search(def, strong, { x: s.x, y: s.y }, (gg) => gg.stars[s.idx], 60000);
        note = "needs upgrades";
      }
      console.log(`${r.found ? "PASS" : "FAIL"} ${def.id}: star ${s.idx} at tile (${Math.floor(s.x / TILE)},${Math.floor(s.y / TILE)}) ${r.found ? `[${note}]` : ""} nodes=${r.nodes} (${Date.now() - t1}ms)`);
      ok &&= r.found;
    }
  }
  return ok;
}

/** The boss is checked with a simple scripted fighter that is made invulnerable. */
function bossCheck(): boolean {
  const def = LEVELS.find((l) => l.mode === "boss")!;
  const { g, input, done } = makeGame(def, defaultSave());
  let t = 0;
  for (let i = 0; i < 120 * 240 && !done.r; i++) {
    g.p.invuln = 5;
    const b = g.boss!;
    const bx = b.x + b.w / 2;
    const px = g.p.x + 11;
    const acts: Action[] = ["up"];
    if (bx > px + 30) acts.push("right");
    else if (bx < px - 30) acts.push("left");
    if (i % 8 === 0) acts.push("throw");
    if (b.mode === "stay" && i % 60 < 30) acts.push("jump");
    hold(input, acts);
    g.step(STEP);
    input.endFrame();
    t += STEP;
  }
  const r = done.r as { stars: boolean[] } | null;
  console.log(`${r ? "PASS" : "FAIL"} storm: boss defeated by scripted fighter in ${t.toFixed(1)}s  result=${JSON.stringify(r)}`);
  return !!r;
}

const mode = process.argv[2] ?? "all";
let ok = fuzz();
if (mode === "all") {
  ok = bossCheck() && ok;
  ok = reachability() && ok;
}
console.log(ok ? "\nALL CHECKS PASSED" : "\nSOME CHECKS FAILED");
process.exit(ok ? 0 : 1);

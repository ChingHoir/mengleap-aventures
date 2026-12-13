import { sound } from "./audio";
import type { CharacterDef } from "./characters";
import {
  GRAVITY,
  MAX_FALL,
  STEP,
  TILE,
  VIEW_H,
  VIEW_W,
  approach,
  clamp,
  overlap,
  rand,
  type LevelResult,
  type Rect,
} from "./constants";
import {
  BRICK_COLORS,
  FONT,
  drawBackground,
  drawBoss,
  drawBrick,
  drawBubble,
  drawBunny,
  drawFace,
  drawFlag,
  drawFlyer,
  drawFrog,
  drawHeart,
  drawKid,
  drawFamily,
  drawMonkey,
  drawMotorbike,
  drawPlatform,
  drawRain,
  drawRobot,
  drawSpring,
  drawStar,
  drawLevelSides,
  drawTiles,
  rr,
  FAMILY_HEIGHT,
  type FamilyWho,
  type KidAnim,
} from "./draw";
import type { Input } from "./input";
import { Level, T } from "./level";
import type { LevelDef } from "./levels";
import type { SaveData } from "./save";

/* ------------------------------------------------------------------ types */

interface Body extends Rect {
  vx: number;
  vy: number;
  onGround: boolean;
}

interface Player extends Body {
  facing: number;
  climbing: boolean;
  coyote: number;
  jumpBuf: number;
  usedDouble: boolean;
  invuln: number;
  hearts: number;
  throwCd: number;
  capeT: number;
  shield: number;
  anim: KidAnim;
  animT: number;
  riding: Plat | null;
  dropT: number;
  springT: number;
  cheerT: number;
  regenT: number;
}

type EnemyKind = "bunny" | "robot" | "jet" | "monkey" | "frog" | "cloud";

interface Enemy extends Body {
  kind: EnemyKind;
  hp: number;
  dir: number;
  t: number;
  baseX: number;
  baseY: number;
  cd: number;
  charge: number;
  pause: number;
  flash: number;
  dead: boolean;
}

interface Plat extends Rect {
  x0: number;
  y0: number;
  axis: "x" | "y";
  range: number;
  omega: number;
  t: number;
  dx: number;
  dy: number;
}

interface Spring extends Rect {
  squash: number;
}

type PickupKind = "brick" | "star" | "heart" | "cape";

interface Pickup {
  kind: PickupKind;
  x: number;
  y: number;
  t: number;
  idx: number;
  taken: boolean;
  color: string;
}

type ProjKind = "brick" | "bolt" | "coconut" | "rain";

interface Proj extends Rect {
  kind: ProjKind;
  vx: number;
  vy: number;
  enemy: boolean;
  life: number;
  rot: number;
  color: string;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  color: string;
  size: number;
  grav: number;
  shape: "sq" | "circle" | "heart" | "star";
}

interface FText {
  x: number;
  y: number;
  text: string;
  life: number;
  color: string;
}

interface Mom {
  who: FamilyWho;
  x: number;
  y: number;
  active: boolean;
  t: number;
  bubble: string;
  bubbleT: number;
  healCd: number;
  hugT: number;
}

interface Strike {
  x: number;
  t: number;
  warn: number;
  dur: number;
  fired: boolean;
}

interface Boss extends Rect {
  hp: number;
  maxHp: number;
  t: number;
  mode: "float" | "dive" | "stay" | "rise" | "dead";
  modeT: number;
  rainCd: number;
  boltCd: number;
  spawnCd: number;
  diveCd: number;
  diveX: number;
  flash: number;
  homeY: number;
  deadT: number;
}

export interface GameImages {
  face: HTMLImageElement | null;
  mom: HTMLImageElement | null;
  dad: HTMLImageElement | null;
  bro: HTMLImageElement | null;
}

export interface GameOptions {
  canvas: HTMLCanvasElement | null;
  def: LevelDef;
  character: CharacterDef;
  save: SaveData;
  input: Input;
  images: GameImages;
  onComplete: (r: LevelResult) => void;
  onPauseRequest: () => void;
}

const PW = 22;
const PH = 46;

const FAMILY_LINES: Record<FamilyWho, string[]> = {
  mom: ["You can do it, sweetie!", "Be careful up there!", "I love you! ♥", "Mommy is so proud!", "Big hug! Keep going!", "Hold on tight!", "Don't forget your snack!"],
  dad: ["That's my boy!", "Super Dad is watching!", "Be brave, son!", "High five! ✋", "Dad is proud of you!", "You're faster than me!"],
  bro: ["Nice one, little bro!", "Race you to the top!", "You're getting good!", "I'll save you some snacks!", "Watch out for robots!", "Brothers forever! ✊"],
};

const FAMILY_HUG: Record<FamilyWho, string> = {
  mom: "Come here, big hug!",
  dad: "Dad hug! Feel stronger?",
  bro: "Brother power-up!",
};

/* --------------------------------------------------------------- physics */

function moveBody(b: Body, dt: number, level: Level, oneWay: boolean): { wall: boolean; ceil: boolean } {
  const res = { wall: false, ceil: false };
  if (b.vx !== 0) {
    b.x += b.vx * dt;
    const y0 = Math.floor(b.y / TILE);
    const y1 = Math.floor((b.y + b.h - 0.01) / TILE);
    if (b.vx > 0) {
      const tx = Math.floor((b.x + b.w - 0.01) / TILE);
      for (let ty = y0; ty <= y1; ty++) {
        if (level.isSolid(tx, ty)) {
          b.x = tx * TILE - b.w;
          b.vx = 0;
          res.wall = true;
          break;
        }
      }
    } else {
      const tx = Math.floor(b.x / TILE);
      for (let ty = y0; ty <= y1; ty++) {
        if (level.isSolid(tx, ty)) {
          b.x = (tx + 1) * TILE;
          b.vx = 0;
          res.wall = true;
          break;
        }
      }
    }
  }
  const prevBottom = b.y + b.h;
  b.y += b.vy * dt;
  b.onGround = false;
  const x0 = Math.floor(b.x / TILE);
  const x1 = Math.floor((b.x + b.w - 0.01) / TILE);
  if (b.vy >= 0) {
    const ty = Math.floor((b.y + b.h) / TILE);
    for (let tx = x0; tx <= x1; tx++) {
      if (level.isSolid(tx, ty) || (oneWay && level.isOneWay(tx, ty) && prevBottom <= ty * TILE + 0.5)) {
        b.y = ty * TILE - b.h;
        b.vy = 0;
        b.onGround = true;
        break;
      }
    }
  } else {
    const ty = Math.floor(b.y / TILE);
    for (let tx = x0; tx <= x1; tx++) {
      if (level.isSolid(tx, ty)) {
        b.y = (ty + 1) * TILE;
        b.vy = 0;
        res.ceil = true;
        break;
      }
    }
  }
  return res;
}

/* ------------------------------------------------------------------- game */

export class Game {
  readonly level: Level;
  readonly def: LevelDef;
  readonly ch: CharacterDef;
  private ctx: CanvasRenderingContext2D | null;
  private canvas: HTMLCanvasElement | null;
  private input: Input;
  private images: GameImages;
  private opts: GameOptions;

  p: Player;
  enemies: Enemy[] = [];
  plats: Plat[] = [];
  springs: Spring[] = [];
  pickups: Pickup[] = [];
  projs: Proj[] = [];
  parts: Particle[] = [];
  texts: FText[] = [];
  moms: Mom[] = [];
  strikes: Strike[] = [];
  goal: Rect | null = null;
  boss: Boss | null = null;

  cam = { x: 0, y: 0 };
  shake = 0;
  flash = 0;
  t = 0;
  time = 0;
  bricks = 0;
  stars = [false, false, false];
  hits = 0;
  kills = 0;
  checkpoint = { x: 0, y: 0 };
  state: "play" | "dying" | "complete" = "play";
  stateT = 0;
  private fullRespawn = false;
  private reported = false;
  private bannerT = 3.4;
  private heartSpawnT = 12;
  private chain = 0;
  private chainT = 0;

  paused = false;
  private running = false;
  private raf = 0;
  private last = 0;
  private acc = 0;
  private dpr = 1;

  // derived stats
  readonly speed: number;
  readonly jumpV: number;
  readonly climbSpeed: number;
  readonly throwCdMax: number;
  readonly magnet: number;
  readonly maxHearts: number;
  readonly alwaysCape: boolean;
  readonly canDouble: boolean;
  readonly hugShield: boolean;
  readonly brickDamage: number;
  readonly ride: boolean;
  readonly rideSpeed: number;

  constructor(opts: GameOptions) {
    this.opts = opts;
    this.def = opts.def;
    this.ch = opts.character;
    this.input = opts.input;
    this.images = opts.images;
    this.canvas = opts.canvas;
    this.ctx = opts.canvas ? opts.canvas.getContext("2d") : null;
    this.level = new Level(opts.def.build());

    const up = opts.save.upgrades;
    const perk = this.ch.perk;
    this.ride = this.def.mode === "ride";
    this.speed = 250 * (perk === "speed" ? 1.15 : 1);
    this.rideSpeed = 300 * (perk === "speed" ? 1.12 : 1);
    this.jumpV = 800 * (perk === "jump" ? 1.08 : 1) * (up.boots > 0 ? 1.06 : 1);
    this.climbSpeed = perk === "climb" ? 300 : 150;
    this.throwCdMax = [0.5, 0.36, 0.25][up.blaster] - (perk === "builder" ? 0.1 : 0);
    this.magnet = Math.max([0, 110, 180][up.magnet], perk === "builder" ? 120 : perk === "mama" ? 150 : 0);
    // The opening levels are deliberately forgiving; later stages expect the
    // player to use checkpoints, pickups, and shop upgrades more actively.
    const beginnerHeart = this.def.difficulty <= 2 ? 1 : 0;
    this.maxHearts = 3 + beginnerHeart + up.heart + (perk === "tough" || perk === "strong" ? 1 : 0);
    this.alwaysCape = perk === "glide";
    this.canDouble = up.double > 0 || perk === "double";
    this.brickDamage = perk === "strong" ? 2 : 1;
    this.hugShield = perk === "hug";

    this.p = {
      x: 0,
      y: 0,
      w: PW,
      h: PH,
      vx: 0,
      vy: 0,
      onGround: false,
      facing: 1,
      climbing: false,
      coyote: 0,
      jumpBuf: 0,
      usedDouble: false,
      invuln: 0,
      hearts: this.maxHearts,
      throwCd: 0,
      capeT: 0,
      shield: 0,
      anim: "idle",
      animT: 0,
      riding: null,
      dropT: 0,
      springT: 0,
      cheerT: 0,
      regenT: 0,
    };
    this.spawnAll();
    this.updateCamera(0, true);
  }

  /* ------------------------------------------------------------- setup */

  private spawnAll(): void {
    let starIdx = 0;
    for (const s of this.level.spawns) {
      const x = s.tx * TILE;
      const y = s.ty * TILE;
      switch (s.ch) {
        case "P":
          this.p.x = x + (TILE - PW) / 2;
          this.p.y = y + TILE - PH;
          this.checkpoint = { x: this.p.x, y: this.p.y };
          break;
        case "F":
          // The whole column above the flag counts, so you can't jump over the finish.
          this.goal = { x: x + 2, y: 0, w: 28, h: y + TILE };
          break;
        case "M":
        case "D":
        case "K": {
          let who: FamilyWho = s.ch === "D" ? "dad" : s.ch === "K" ? "bro" : "mom";
          // Don't meet yourself: if you're playing as Dad or Big Brother, Mom stands in.
          if ((who === "dad" && this.ch.id === "dad") || (who === "bro" && this.ch.id === "brother")) who = "mom";
          // Playing as Super Mommy: Big Brother waits where Mom would be.
          if (who === "mom" && this.ch.id === "mom") who = "bro";
          this.moms.push({ who, x: x + TILE / 2, y: y + TILE, active: false, t: Math.random() * 5, bubble: "", bubbleT: 0, healCd: 0, hugT: 0 });
          break;
        }
        case "o":
          this.pickups.push({ kind: "brick", x: x + 16, y: y + 16, t: Math.random() * 6, idx: 0, taken: false, color: BRICK_COLORS[(s.tx + s.ty) % BRICK_COLORS.length] });
          break;
        case "*":
          this.pickups.push({ kind: "star", x: x + 16, y: y + 16, t: 0, idx: starIdx++, taken: false, color: "#ffd34d" });
          break;
        case "h":
          this.pickups.push({ kind: "heart", x: x + 16, y: y + 16, t: 0, idx: 0, taken: false, color: "#ff4d6d" });
          break;
        case "p":
          this.pickups.push({ kind: "cape", x: x + 16, y: y + 16, t: 0, idx: 0, taken: false, color: "#d42a2a" });
          break;
        case "S":
          this.springs.push({ x, y, w: TILE, h: TILE, squash: 0 });
          break;
        case "m":
        case "n":
        case "v": {
          const axis = s.ch === "v" ? "y" : "x";
          const range = (s.ch === "n" ? 8 : s.ch === "m" ? 5 : 6) * TILE;
          const speed = axis === "x" ? 80 : 70;
          this.plats.push({ x, y, w: 3 * TILE, h: 14, x0: x, y0: y, axis, range, omega: (Math.PI * speed) / range, t: 0, dx: 0, dy: 0 });
          break;
        }
        case "b":
          this.enemies.push(this.makeEnemy("bunny", x, y));
          break;
        case "r":
          this.enemies.push(this.makeEnemy("robot", x, y));
          break;
        case "j":
          this.enemies.push(this.makeEnemy("jet", x, y));
          break;
        case "c":
          this.enemies.push(this.makeEnemy("monkey", x, y));
          break;
        case "g":
          this.enemies.push(this.makeEnemy("frog", x, y));
          break;
        case "B":
          this.boss = {
            x: x + TILE / 2 - 85,
            y: 70,
            w: 170,
            h: 110,
            hp: this.def.difficulty >= 10 ? 32 : 26,
            maxHp: this.def.difficulty >= 10 ? 32 : 26,
            t: 0,
            mode: "float",
            modeT: 0,
            rainCd: this.def.difficulty >= 10 ? 1.5 : 2,
            boltCd: this.def.difficulty >= 10 ? 2.3 : 3,
            spawnCd: this.def.difficulty >= 10 ? 3 : 4,
            diveCd: this.def.difficulty >= 10 ? 5.5 : 7,
            diveX: 0,
            flash: 0,
            homeY: 70,
            deadT: 0,
          };
          break;
      }
    }
  }

  private makeEnemy(kind: EnemyKind, x: number, y: number): Enemy {
    const dims: Record<EnemyKind, [number, number, number]> = {
      bunny: [26, 20, 1],
      robot: [26, 34, 2],
      jet: [40, 18, 1],
      monkey: [28, 30, 2],
      frog: [28, 22, 1],
      cloud: [34, 24, 1],
    };
    const [w, h, baseHp] = dims[kind];
    const hp = baseHp + (this.def.difficulty >= 8 && baseHp > 1 ? 1 : 0);
    const ex = x + (TILE - w) / 2;
    const ey = kind === "jet" || kind === "cloud" ? y + (TILE - h) / 2 : y + TILE - h;
    return {
      kind,
      x: ex,
      y: ey,
      w,
      h,
      vx: 0,
      vy: 0,
      onGround: false,
      hp,
      dir: -1,
      t: Math.random() * 10,
      baseX: ex,
      baseY: ey,
      cd: 1 + Math.random() * 1.5,
      charge: 0,
      pause: 0,
      flash: 0,
      dead: false,
    };
  }

  /* -------------------------------------------------------------- loop */

  start(): void {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    sound.playMusic(this.def.music);
    this.raf = requestAnimationFrame(this.loop);
  }

  stop(): void {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  setPaused(p: boolean): void {
    this.paused = p;
    this.input.endFrame();
  }

  private loop = (ts: number): void => {
    if (!this.running) return;
    const dt = Math.min(0.1, (ts - this.last) / 1000);
    this.last = ts;
    if (!this.paused) {
      this.acc += dt;
      let n = 0;
      while (this.acc >= STEP && n < 12) {
        this.step(STEP);
        this.input.endFrame();
        this.acc -= STEP;
        n++;
      }
      if (n >= 12) this.acc = 0;
    } else {
      this.input.endFrame();
    }
    this.render();
    this.raf = requestAnimationFrame(this.loop);
  };

  /** Advance the simulation by one fixed step. Public so it can be driven headlessly in tests. */
  step(dt: number): void {
    if (this.input.pressed("pause") && this.state === "play") {
      this.opts.onPauseRequest();
      return;
    }
    this.t += dt;
    this.bannerT = Math.max(0, this.bannerT - dt);
    this.flash = Math.max(0, this.flash - dt * 2);
    this.chainT -= dt;

    if (this.state === "play" && !(this.boss && this.boss.mode === "dead")) this.time += dt;

    this.updatePlatforms(dt);
    if (this.state === "play") this.updatePlayer(dt);
    else if (this.state === "dying") {
      this.stateT += dt;
      if (this.stateT > 1.1) this.respawn();
    } else if (this.state === "complete") {
      this.stateT += dt;
      this.p.anim = "cheer";
      this.p.animT += dt;
      this.p.vx = 0;
      this.p.vy = Math.min(this.p.vy + GRAVITY * dt, MAX_FALL);
      if (!this.p.climbing) moveBody(this.p, dt, this.level, true);
      if (Math.random() < 0.3) this.confetti(this.p.x + PW / 2 + rand(-300, 300), this.cam.y - 10, 1);
      if (this.stateT > 2.6 && !this.reported) {
        this.reported = true;
        this.opts.onComplete(this.result());
      }
    }

    this.updateEnemies(dt);
    if (this.boss) this.updateBoss(dt);
    this.updateStrikes(dt);
    this.updateProjectiles(dt);
    this.updatePickups(dt);
    this.updateMoms(dt);
    for (const s of this.springs) s.squash = Math.max(0, s.squash - dt * 4);
    this.level.updateCrumble(dt, (tx, ty) => overlap(this.p, { x: tx * TILE, y: ty * TILE, w: TILE, h: TILE }));
    this.updateParticles(dt);
    this.updateCamera(dt, false);
  }

  private result(): LevelResult {
    let stars = this.stars;
    if (this.def.mode === "boss") stars = [true, this.hits <= 3, this.time <= this.def.parTime];
    return { levelId: this.def.id, bricks: this.bricks, stars: [...stars], time: this.time, hits: this.hits, enemies: this.kills };
  }

  /* ------------------------------------------------------------ player */

  private ladderCol(): number {
    return Math.floor((this.p.x + this.p.w / 2) / TILE);
  }

  private onLadder(): boolean {
    const p = this.p;
    const cx = this.ladderCol();
    return this.level.isLadder(cx, Math.floor((p.y + p.h * 0.5) / TILE)) || this.level.isLadder(cx, Math.floor((p.y + p.h - 2) / TILE));
  }

  private startClimb(): void {
    const p = this.p;
    p.climbing = true;
    p.vx = 0;
    p.vy = 0;
    p.riding = null;
    p.usedDouble = false;
    p.x = this.ladderCol() * TILE + TILE / 2 - p.w / 2;
  }

  private updatePlayer(dt: number): void {
    const p = this.p;
    const inp = this.input;
    const L = this.level;

    p.invuln = Math.max(0, p.invuln - dt);
    p.throwCd -= dt;
    p.capeT = Math.max(0, p.capeT - dt);
    p.shield = Math.max(0, p.shield - dt);
    p.dropT = Math.max(0, p.dropT - dt);
    p.springT = Math.max(0, p.springT - dt);
    p.cheerT = Math.max(0, p.cheerT - dt);
    p.animT += dt;

    // Super Mommy slowly heals herself
    if (this.ch.perk === "mama" && p.hearts < this.maxHearts) {
      p.regenT += dt;
      if (p.regenT >= 15) {
        p.regenT = 0;
        p.hearts++;
        sound.play("heart");
        this.burst(p.x + p.w / 2, p.y + 10, 10, ["#ff4d6d", "#ff8fab", "#ffffff"], 160, -60, "heart");
        this.text(p.x + p.w / 2, p.y - 20, "+1 ❤", "#ff8fab");
      }
    } else p.regenT = 0;

    const ladderHere = !this.ride && this.onLadder();
    const jumpPressed = inp.pressed("jump") || (inp.pressed("up") && !ladderHere);
    if (jumpPressed) p.jumpBuf = 0.13;
    else p.jumpBuf -= dt;
    p.coyote = p.onGround ? 0.1 : p.coyote - dt;

    // Ride along on moving platforms
    if (p.riding) {
      const pl = p.riding;
      if (p.x + p.w < pl.x || p.x > pl.x + pl.w || p.vy < 0) p.riding = null;
      else {
        p.x += pl.dx;
        p.y = pl.y - p.h;
        p.onGround = true;
      }
    }

    const dir = (inp.isDown("right") ? 1 : 0) - (inp.isDown("left") ? 1 : 0);
    const cx = this.ladderCol();

    // Start climbing
    if (!this.ride && !p.climbing) {
      const belowRow = Math.floor((p.y + p.h + 2) / TILE);
      if (inp.isDown("up") && ladderHere && p.springT <= 0) this.startClimb();
      else if (inp.isDown("down") && p.onGround && L.isLadder(cx, belowRow)) {
        this.startClimb();
        p.y += 4;
      }
    }

    if (p.climbing) {
      const vdir = (inp.isDown("down") ? 1 : 0) - (inp.isDown("up") ? 1 : 0);
      p.vy = vdir * this.climbSpeed;
      p.vx = dir * 90;
      if (dir) p.facing = dir;
      if (vdir !== 0 || dir !== 0) p.animT += dt * (this.climbSpeed / 150);
      p.anim = "climb";

      // Reached the top: step off onto the top rung
      if (p.vy < 0) {
        let r = Math.floor((p.y + p.h - 1) / TILE);
        if (!L.isLadder(cx, r)) r = Math.floor((p.y + p.h * 0.5) / TILE);
        while (L.isLadder(cx, r - 1)) r--;
        const topY = r * TILE;
        if (p.y + p.h + p.vy * dt <= topY) {
          p.y = topY - p.h;
          p.vy = 0;
          p.climbing = false;
          p.onGround = true;
        }
      }
      if (p.climbing) {
        moveBody(p, dt, L, false);
        if (!this.onLadder() || (p.onGround && vdir > 0)) p.climbing = false;
        if (jumpPressed || inp.pressed("jump")) {
          p.climbing = false;
          p.vy = -this.jumpV * 0.8;
          p.jumpBuf = 0;
          sound.play("jump");
        }
      }
    } else {
      // Horizontal movement
      if (this.ride) {
        const target = this.rideSpeed + dir * 90;
        p.vx = approach(p.vx, target, 700 * dt);
        p.facing = 1;
      } else {
        const target = dir * this.speed;
        const accel = p.onGround ? (dir !== 0 ? 2400 : 2800) : 1600;
        p.vx = approach(p.vx, target, accel * dt);
        if (dir) p.facing = dir;
      }

      // Drop through one-way platforms
      if (inp.isDown("down") && inp.pressed("jump") && p.onGround) {
        const ty = Math.floor((p.y + p.h + 1) / TILE);
        const x0 = Math.floor(p.x / TILE);
        const x1 = Math.floor((p.x + p.w - 0.01) / TILE);
        let allOneWay = true;
        for (let tx = x0; tx <= x1; tx++) if (L.isSolid(tx, ty)) allOneWay = false;
        if (allOneWay || p.riding) {
          p.dropT = 0.22;
          p.riding = null;
          p.jumpBuf = 0;
          p.onGround = false;
        }
      }

      // Jumping
      if (p.jumpBuf > 0) {
        if (p.coyote > 0) {
          p.vy = -this.jumpV;
          p.coyote = 0;
          p.jumpBuf = 0;
          p.onGround = false;
          p.riding = null;
          sound.play("jump");
          this.dust(p.x + p.w / 2, p.y + p.h, 5);
        } else if (this.canDouble && !p.usedDouble) {
          p.vy = -this.jumpV * 0.88;
          p.usedDouble = true;
          p.jumpBuf = 0;
          sound.play("double");
          this.burst(p.x + p.w / 2, p.y + p.h, 10, ["#ffffff", "#bde0ff"], 160, 0);
        }
      }
      if ((inp.released("jump") || inp.released("up")) && p.vy < 0 && p.springT <= 0) p.vy *= 0.5;

      // Gravity (+ cape gliding)
      p.vy += GRAVITY * dt;
      const hasCape = this.alwaysCape || p.capeT > 0;
      const gliding = hasCape && inp.isDown("jump") && p.vy > 0;
      p.vy = Math.min(p.vy, gliding ? 110 : MAX_FALL);

      const prevBottom = p.y + p.h;
      const fallSpeed = p.vy;
      const wasGround = p.onGround;
      moveBody(p, dt, L, p.dropT <= 0);

      // Land on moving platforms
      if (p.vy >= 0 && p.dropT <= 0) {
        for (const pl of this.plats) {
          if (p.x + p.w > pl.x + 2 && p.x < pl.x + pl.w - 2 && prevBottom <= pl.y + 2 && p.y + p.h >= pl.y) {
            p.y = pl.y - p.h;
            p.vy = 0;
            p.onGround = true;
            p.riding = pl;
          }
        }
      }

      if (p.onGround) {
        p.usedDouble = false;
        if (!wasGround && fallSpeed > 500) {
          this.dust(p.x + p.w / 2, p.y + p.h, 6);
          sound.play("land");
        }
        // crumbling cardboard
        const ty = Math.floor((p.y + p.h + 1) / TILE);
        for (let tx = Math.floor(p.x / TILE); tx <= Math.floor((p.x + p.w - 0.01) / TILE); tx++) {
          if (L.touchCrumble(tx, ty)) sound.play("crumble");
        }
      }

      if (this.ride) p.anim = "ride";
      else if (!p.onGround) p.anim = gliding ? "glide" : p.vy < 0 ? "jump" : "fall";
      else p.anim = Math.abs(p.vx) > 20 ? "run" : "idle";
      if (p.invuln > 1.0 && !this.ride) p.anim = "hurt";
      if (p.cheerT > 0 && p.onGround && Math.abs(p.vx) < 20) p.anim = "cheer";
    }

    // Throw a brick
    if (inp.pressed("throw") && p.throwCd <= 0 && !p.climbing) {
      p.throwCd = this.throwCdMax;
      const up = inp.isDown("up");
      this.projs.push({
        kind: "brick",
        x: p.x + p.w / 2 - 7 + p.facing * 10,
        y: p.y + 12,
        w: 14,
        h: 14,
        vx: p.facing * 560 + p.vx * 0.3,
        vy: up ? -560 : -260,
        enemy: false,
        life: 1.6,
        rot: 0,
        color: BRICK_COLORS[Math.floor(Math.random() * BRICK_COLORS.length)],
      });
      sound.play("throw");
    }

    // Springs
    for (const s of this.springs) {
      const box = { x: s.x + 4, y: s.y + 14, w: 24, h: 18 };
      if (p.vy >= 0 && overlap(p, box) && p.y + p.h <= s.y + 26) {
        p.vy = -1150;
        p.springT = 0.6;
        p.onGround = false;
        p.riding = null;
        p.usedDouble = false;
        p.climbing = false;
        s.squash = 1;
        sound.play("spring");
        this.burst(s.x + 16, s.y + 16, 8, ["#ffffff", "#ffd34d"], 200, 400);
      }
    }

    // Hazards
    const hx0 = Math.floor((p.x + 3) / TILE);
    const hx1 = Math.floor((p.x + p.w - 3) / TILE);
    const hy0 = Math.floor((p.y + 6) / TILE);
    const hy1 = Math.floor((p.y + p.h - 1) / TILE);
    for (let ty = hy0; ty <= hy1 && this.state === "play"; ty++) {
      for (let tx = hx0; tx <= hx1; tx++) {
        const tt = L.get(tx, ty);
        if (tt === T.SPIKE && overlap(p, { x: tx * TILE + 5, y: ty * TILE + 14, w: 22, h: 18 })) {
          this.hurt(tx * TILE + 16);
          if (this.ride) p.vy = -560;
        } else if (tt === T.WATER && overlap(p, { x: tx * TILE + 2, y: ty * TILE + 14, w: TILE - 4, h: 18 })) {
          this.fall(true);
          return;
        }
      }
    }
    if (p.y > L.pxH + 40) {
      this.fall(false);
      return;
    }

    // Goal
    if (this.goal && overlap(p, this.goal)) this.complete();
  }

  hurt(srcX: number): void {
    const p = this.p;
    if (p.invuln > 0 || this.state !== "play") return;
    if (p.shield > 0) {
      p.shield = 0;
      p.invuln = 1.0;
      sound.play("hit");
      this.burst(p.x + p.w / 2, p.y + p.h / 2, 16, ["#7fd3ff", "#ffffff"], 260, 0);
      return;
    }
    p.hearts--;
    this.hits++;
    p.invuln = this.hugShield ? 2.0 : 1.4;
    p.climbing = false;
    p.riding = null;
    p.vy = -430;
    p.vx = this.ride ? this.rideSpeed * 0.6 : (p.x + p.w / 2 < srcX ? -1 : 1) * 240;
    this.shake = 9;
    sound.play("hurt");
    this.text(p.x + p.w / 2, p.y - 20, "Ouch!", "#ff6b6b");
    if (p.hearts <= 0) this.knockout(true);
  }

  private fall(splash: boolean): void {
    if (this.state !== "play") return;
    const p = this.p;
    if (splash) {
      sound.play("splash");
      this.burst(p.x + p.w / 2, p.y + p.h, 18, ["#a9d6f5", "#ffffff", "#6fb0df"], 280, 900);
    } else sound.play("hurt");
    this.hits++;
    p.hearts--;
    this.knockout(p.hearts <= 0);
  }

  private knockout(full: boolean): void {
    this.state = "dying";
    this.stateT = 0;
    this.fullRespawn = full;
    if (full) {
      const lose = Math.floor(this.bricks * 0.25);
      this.bricks -= lose;
      if (lose > 0) this.text(this.p.x + PW / 2, this.p.y - 40, `-${lose} bricks`, "#ffb3b3");
      this.burst(this.p.x + PW / 2, this.p.y + PH / 2, 24, ["#ff6b6b", "#ffd34d", "#ffffff"], 320, 600);
    }
  }

  private respawn(): void {
    const p = this.p;
    if (this.fullRespawn) p.hearts = this.maxHearts;
    p.hearts = Math.max(1, p.hearts);
    p.x = this.checkpoint.x;
    p.y = this.checkpoint.y;
    p.vx = 0;
    p.vy = 0;
    p.climbing = false;
    p.riding = null;
    p.invuln = 1.6;
    p.onGround = false;
    this.level.crumble.clear();
    this.projs = this.projs.filter((pr) => !pr.enemy);
    this.state = "play";
    this.stateT = 0;
    this.updateCamera(0, true);
  }

  private complete(): void {
    if (this.state !== "play") return;
    this.state = "complete";
    this.stateT = 0;
    this.p.climbing = false;
    this.p.invuln = 0;
    sound.play("win");
    sound.playMusic(6);
    this.confetti(this.p.x + PW / 2, this.p.y, 50);
  }

  /* ------------------------------------------------------- world logic */

  private updatePlatforms(dt: number): void {
    for (const pl of this.plats) {
      pl.t += dt;
      const k = (1 - Math.cos(pl.t * pl.omega)) / 2;
      const nx = pl.axis === "x" ? pl.x0 + k * pl.range : pl.x0;
      const ny = pl.axis === "y" ? pl.y0 - k * pl.range : pl.y0;
      pl.dx = nx - pl.x;
      pl.dy = ny - pl.y;
      pl.x = nx;
      pl.y = ny;
    }
  }

  private updateEnemies(dt: number): void {
    const p = this.p;
    const L = this.level;
    const pcx = p.x + p.w / 2;
    const pcy = p.y + p.h / 2;
    for (const e of this.enemies) {
      if (e.dead) continue;
      // Sleep when far off-screen
      if (Math.abs(e.x - (this.cam.x + VIEW_W / 2)) > VIEW_W * 1.2 || Math.abs(e.y - (this.cam.y + VIEW_H / 2)) > VIEW_H * 1.4) continue;
      e.t += dt;
      e.flash = Math.max(0, e.flash - dt);
      const dx = pcx - (e.x + e.w / 2);
      const dy = pcy - (e.y + e.h / 2);

      switch (e.kind) {
        case "bunny":
        case "robot": {
          if (e.charge > 0) {
            e.charge -= dt;
            e.vx = 0;
            if (e.charge <= 0) {
              this.projs.push({ kind: "bolt", x: e.x + e.w / 2 - 6 + e.dir * 14, y: e.y + 8, w: 12, h: 6, vx: e.dir * 260, vy: 0, enemy: true, life: 3, rot: 0, color: "#ff3b3b" });
              sound.play("shoot");
              e.pause = 0.4;
            }
          } else if (e.pause > 0) {
            e.pause -= dt;
            e.vx = 0;
          } else e.vx = e.dir * (e.kind === "bunny" ? 65 : 42);
          e.vy = Math.min(e.vy + GRAVITY * dt, MAX_FALL);
          const r = moveBody(e, dt, L, true);
          if (r.wall) e.dir *= -1;
          else if (e.onGround && e.vx !== 0) {
            const fx = e.dir > 0 ? e.x + e.w + 1 : e.x - 1;
            const tx = Math.floor(fx / TILE);
            const ty = Math.floor((e.y + e.h + 2) / TILE);
            const bodyT = L.get(tx, Math.floor((e.y + e.h - 4) / TILE));
            if ((!L.isSolid(tx, ty) && !L.isOneWay(tx, ty)) || bodyT === T.SPIKE || L.get(tx, ty) === T.WATER) e.dir *= -1;
          }
          if (e.kind === "robot") {
            e.cd -= dt;
            if (e.cd <= 0 && e.charge <= 0 && Math.abs(dx) < 8 * TILE && Math.abs(dy) < 1.5 * TILE) {
              e.dir = dx > 0 ? 1 : -1;
              e.charge = 0.45;
              e.cd = 2.4;
            }
          }
          break;
        }
        case "jet": {
          e.x = e.baseX + Math.sin(e.t * 0.9) * 96;
          e.dir = Math.cos(e.t * 0.9) >= 0 ? 1 : -1;
          e.y = e.baseY + Math.sin(e.t * 2.3) * 14;
          break;
        }
        case "cloud": {
          e.vx = approach(e.vx, Math.sign(dx) * 80, 200 * dt);
          e.vy = approach(e.vy, Math.sign(dy - 60) * 50, 200 * dt);
          e.x += e.vx * dt;
          e.y += e.vy * dt + Math.sin(e.t * 3) * 0.4;
          e.dir = dx > 0 ? 1 : -1;
          break;
        }
        case "monkey": {
          e.dir = dx > 0 ? 1 : -1;
          e.cd -= dt;
          if (e.charge > 0) e.charge -= dt;
          if (e.cd <= 0 && Math.abs(dx) < 10 * TILE && Math.abs(dy) < 7 * TILE) {
            const vx = clamp(dx * 1.1, -330, 330);
            this.projs.push({ kind: "coconut", x: e.x + e.w / 2 - 7, y: e.y - 4, w: 14, h: 14, vx, vy: -540, enemy: true, life: 4, rot: 0, color: "#6b4a2b" });
            e.cd = 2.3 + Math.random() * 0.8;
            e.charge = 0.3;
          }
          break;
        }
        case "frog": {
          e.vy = Math.min(e.vy + GRAVITY * dt, MAX_FALL);
          if (e.onGround) {
            e.vx = 0;
            e.dir = dx > 0 ? 1 : -1;
            e.cd -= dt;
            if (e.cd <= 0) {
              e.vy = -620;
              e.vx = e.dir * 110;
              e.cd = 1.3 + Math.random() * 0.6;
            }
          }
          const r = moveBody(e, dt, L, true);
          if (r.wall) e.dir *= -1;
          if (e.y > L.pxH + 50) e.dead = true;
          break;
        }
      }

      // Touching the player
      if (this.state === "play" && !e.dead && overlap(p, e)) {
        const stomp = p.vy > 40 && p.y + p.h - e.y < 18;
        if (stomp) {
          this.killEnemy(e);
          p.vy = this.input.isDown("jump") ? -720 : -480;
          p.usedDouble = false;
          p.springT = 0.15;
          sound.play("stomp");
        } else this.hurt(e.x + e.w / 2);
      }
    }
    if (this.enemies.length > 60) this.enemies = this.enemies.filter((e) => !e.dead);
  }

  private killEnemy(e: Enemy): void {
    e.dead = true;
    this.kills++;
    this.bricks += 2;
    this.text(e.x + e.w / 2, e.y - 6, "+2 🧱", "#ffd34d");
    this.burst(e.x + e.w / 2, e.y + e.h / 2, 14, ["#ffffff", "#d8d8e8", "#ffd34d"], 240, 300);
    this.shake = Math.max(this.shake, 3);
  }

  private updateBoss(dt: number): void {
    const b = this.boss;
    if (!b) return;
    const p = this.p;
    b.t += dt;
    b.flash = Math.max(0, b.flash - dt);
    const pcx = p.x + p.w / 2;
    const phase = b.hp > 16 ? 1 : b.hp > 8 ? 2 : 3;
    const left = TILE + 4;
    const right = this.level.pxW - TILE - 4 - b.w;
    const groundY = 14 * TILE;

    switch (b.mode) {
      case "float": {
        const mid = (left + right) / 2;
        const tx = mid + Math.sin(b.t * (0.6 + phase * 0.15)) * ((right - left) / 2);
        b.x = approach(b.x, tx, 260 * dt);
        b.y = approach(b.y, b.homeY + Math.sin(b.t * 1.8) * 10, 120 * dt);
        b.rainCd -= dt;
        if (b.rainCd <= 0) {
          this.projs.push({ kind: "rain", x: rand(b.x + 25, b.x + b.w - 25), y: b.y + b.h - 20, w: 10, h: 16, vx: 0, vy: 140, enemy: true, life: 4, rot: 0, color: "#7fb7ff" });
          b.rainCd = phase === 1 ? 0.95 : phase === 2 ? 0.75 : 0.55;
        }
        if (phase >= 2) {
          b.boltCd -= dt;
          if (b.boltCd <= 0) {
            this.strikes.push({ x: clamp(pcx - 22, TILE, this.level.pxW - TILE - 44), t: 0, warn: 0.95, dur: 0.35, fired: false });
            b.boltCd = phase === 2 ? 3.2 : 2.3;
          }
        }
        if (phase === 3) {
          b.spawnCd -= dt;
          const clouds = this.enemies.filter((e) => e.kind === "cloud" && !e.dead).length;
          if (b.spawnCd <= 0 && clouds < 2) {
            this.enemies.push(this.makeEnemy("cloud", b.x + b.w / 2 - 16, b.y + b.h - 20));
            b.spawnCd = 5.5;
          }
        }
        b.diveCd -= dt;
        if (b.diveCd <= 0) {
          b.mode = "dive";
          b.modeT = 0;
          b.diveX = clamp(pcx - b.w / 2, left, right);
          this.text(b.x + b.w / 2, b.y + b.h + 20, "Here it comes!", "#ffe14d");
        }
        break;
      }
      case "dive": {
        b.modeT += dt;
        b.x = approach(b.x, b.diveX, 500 * dt);
        const k = Math.min(1, b.modeT / 0.9);
        b.y = b.homeY + (groundY - b.h + 6 - b.homeY) * (k * k);
        if (k >= 1) {
          b.mode = "stay";
          b.modeT = 0;
          this.shake = 10;
          sound.play("thunder");
          this.dust(b.x + 20, groundY, 8);
          this.dust(b.x + b.w - 20, groundY, 8);
        }
        break;
      }
      case "stay": {
        b.modeT += dt;
        if (b.modeT > 1.8) {
          b.mode = "rise";
          b.modeT = 0;
        }
        break;
      }
      case "rise": {
        b.modeT += dt;
        b.y = approach(b.y, b.homeY, 260 * dt);
        if (b.y <= b.homeY + 0.5) {
          b.mode = "float";
          b.diveCd = [8, 6.5, 5][phase - 1];
        }
        break;
      }
      case "dead": {
        b.deadT += dt;
        b.y += 20 * dt;
        if (Math.random() < 0.5) this.burst(rand(b.x, b.x + b.w), rand(b.y, b.y + b.h), 3, ["#ffffff", "#bfb8dd", "#ffe14d"], 200, 0);
        if (b.deadT > 2.4) this.complete();
        return;
      }
    }

    // Collide with player
    if (this.state !== "play") return;
    const body = { x: b.x + 22, y: b.y + 18, w: b.w - 44, h: b.h - 26 };
    if (overlap(p, body)) {
      if (p.vy > 40 && p.y + p.h - body.y < 24) {
        this.damageBoss(3);
        p.vy = -780;
        p.usedDouble = false;
        p.springT = 0.2;
        sound.play("stomp");
        this.text(b.x + b.w / 2, b.y - 10, "STOMP! -3", "#ffe14d");
      } else this.hurt(b.x + b.w / 2);
    }
  }

  private damageBoss(n: number): void {
    const b = this.boss;
    if (!b || b.mode === "dead") return;
    b.hp = Math.max(0, b.hp - n);
    b.flash = 0.15;
    this.shake = Math.max(this.shake, 4);
    sound.play("bossHit");
    if (b.hp <= 0) {
      b.mode = "dead";
      b.deadT = 0;
      this.strikes = [];
      this.projs = this.projs.filter((pr) => !pr.enemy);
      for (const e of this.enemies) if (e.kind === "cloud" && !e.dead) this.killEnemy(e);
      sound.play("explode");
      this.shake = 22;
      this.flash = 1;
      this.bricks += 50;
      this.text(b.x + b.w / 2, b.y, "+50 🧱", "#ffd34d");
    }
  }

  private updateStrikes(dt: number): void {
    const p = this.p;
    for (const s of this.strikes) {
      s.t += dt;
      if (s.t >= s.warn && !s.fired) {
        s.fired = true;
        sound.play("thunder");
        this.flash = 0.7;
        this.shake = Math.max(this.shake, 6);
      }
      if (s.fired && s.t < s.warn + s.dur && this.state === "play" && overlap(p, { x: s.x + 6, y: 0, w: 32, h: 14 * TILE })) this.hurt(s.x + 22);
    }
    this.strikes = this.strikes.filter((s) => s.t < s.warn + s.dur);
  }

  private updateProjectiles(dt: number): void {
    const L = this.level;
    const p = this.p;
    for (const pr of this.projs) {
      pr.life -= dt;
      const grav = pr.kind === "brick" ? 1400 : pr.kind === "coconut" ? 1300 : pr.kind === "rain" ? 500 : 0;
      pr.vy += grav * dt;
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;
      pr.rot += dt * (pr.kind === "brick" ? 14 : 6) * Math.sign(pr.vx || 1);
      const cx = pr.x + pr.w / 2;
      const cy = pr.y + pr.h / 2;
      if (L.isSolid(Math.floor(cx / TILE), Math.floor(cy / TILE)) || cy > L.pxH + 20) {
        pr.life = 0;
        this.burst(cx, cy, 6, [pr.color, "#ffffff"], 150, 500);
        continue;
      }
      if (!pr.enemy) {
        for (const e of this.enemies) {
          if (e.dead || !overlap(pr, e)) continue;
          pr.life = 0;
          e.hp -= this.brickDamage;
          e.flash = 0.15;
          if (e.hp <= 0) {
            this.killEnemy(e);
            sound.play("stomp");
          } else sound.play("hit");
          break;
        }
        const b = this.boss;
        if (pr.life > 0 && b && b.mode !== "dead" && overlap(pr, { x: b.x + 15, y: b.y + 10, w: b.w - 30, h: b.h - 15 })) {
          pr.life = 0;
          this.damageBoss(this.brickDamage);
          this.burst(cx, cy, 8, [pr.color, "#ffffff"], 200, 300);
        }
      } else if (this.state === "play" && overlap(pr, p)) {
        pr.life = 0;
        this.hurt(cx);
      }
    }
    this.projs = this.projs.filter((pr) => pr.life > 0);
  }

  private updatePickups(dt: number): void {
    const p = this.p;
    const pcx = p.x + p.w / 2;
    const pcy = p.y + p.h / 2;
    for (const pk of this.pickups) {
      if (pk.taken) continue;
      pk.t += dt;
      if (this.state !== "play") continue;
      if (pk.kind === "brick" && this.magnet > 0) {
        const dx = pcx - pk.x;
        const dy = pcy - pk.y;
        const d = Math.hypot(dx, dy);
        if (d < this.magnet && d > 1) {
          const sp = Math.min(d, 480 * dt);
          pk.x += (dx / d) * sp;
          pk.y += (dy / d) * sp;
        }
      }
      const nx = clamp(pk.x, p.x, p.x + p.w);
      const ny = clamp(pk.y, p.y, p.y + p.h);
      if ((nx - pk.x) ** 2 + (ny - pk.y) ** 2 < 13 * 13) this.collect(pk);
    }
    // Boss arena: Mom drops hearts now and then
    if (this.boss && this.boss.mode !== "dead") {
      this.heartSpawnT -= dt;
      if (this.heartSpawnT <= 0) {
        this.heartSpawnT = 14;
        const alive = this.pickups.some((pk) => !pk.taken && pk.kind === "heart");
        if (!alive && p.hearts < this.maxHearts) {
          const spots = [
            [5, 9],
            [23, 9],
            [14, 5],
            [10, 13],
            [20, 13],
          ];
          const [tx, ty] = spots[Math.floor(Math.random() * spots.length)];
          this.pickups.push({ kind: "heart", x: tx * TILE + 16, y: ty * TILE + 16, t: 0, idx: 0, taken: false, color: "#ff4d6d" });
          this.burst(tx * TILE + 16, ty * TILE + 16, 10, ["#ff8fab", "#ffffff"], 160, 0, "heart");
        }
      }
    }
  }

  private collect(pk: Pickup): void {
    pk.taken = true;
    const p = this.p;
    switch (pk.kind) {
      case "brick":
        this.bricks++;
        this.chain = this.chainT > 0 ? this.chain + 1 : 0;
        this.chainT = 0.6;
        sound.play("brick", 1 + Math.min(this.chain, 10) * 0.05);
        this.burst(pk.x, pk.y, 5, [pk.color, "#ffffff"], 120, 0);
        break;
      case "star":
        this.stars[pk.idx] = true;
        sound.play("star");
        this.burst(pk.x, pk.y, 24, ["#ffd34d", "#ffffff", "#ffb347"], 300, 0, "star");
        this.text(pk.x, pk.y - 20, "★ Star!", "#ffd34d");
        p.cheerT = 0.8;
        break;
      case "heart":
        if (p.hearts < this.maxHearts) p.hearts++;
        else {
          this.bricks += 5;
          this.text(pk.x, pk.y - 16, "+5 🧱", "#ffd34d");
        }
        sound.play("heart");
        this.burst(pk.x, pk.y, 12, ["#ff4d6d", "#ff8fab", "#ffffff"], 200, 0, "heart");
        break;
      case "cape":
        p.capeT = 15;
        sound.play("power");
        this.text(pk.x, pk.y - 20, "Super Cape! Hold Jump to glide", "#ff6b6b");
        this.burst(pk.x, pk.y, 20, ["#d42a2a", "#ffd34d", "#ffffff"], 260, 0, "star");
        break;
    }
  }

  private updateMoms(dt: number): void {
    const p = this.p;
    for (const m of this.moms) {
      m.t += dt;
      m.bubbleT = Math.max(0, m.bubbleT - dt);
      m.healCd = Math.max(0, m.healCd - dt);
      m.hugT = Math.max(0, m.hugT - dt);
      if (this.state !== "play") continue;
      const zone = { x: m.x - 22, y: m.y - 80, w: 44, h: 80 };
      if (!overlap(p, zone)) continue;
      if (!m.active) {
        for (const o of this.moms) o.active = false;
        m.active = true;
        this.checkpoint = { x: m.x - PW / 2, y: m.y - PH };
        p.hearts = this.maxHearts;
        if (this.hugShield) p.shield = 10;
        const lines = FAMILY_LINES[m.who];
        m.bubble = lines[Math.floor(Math.random() * lines.length)];
        m.bubbleT = 3;
        m.healCd = 6;
        m.hugT = 0.8;
        p.cheerT = 0.8;
        sound.play("checkpoint");
        this.burst(m.x, m.y - 60, 16, ["#ff4d6d", "#ff8fab", "#ffffff"], 180, -60, "heart");
        this.text(m.x, m.y - FAMILY_HEIGHT[m.who] - 18, "Checkpoint!", "#ffffff");
      } else if (m.healCd <= 0 && p.hearts < this.maxHearts) {
        p.hearts = this.maxHearts;
        if (this.hugShield) p.shield = 10;
        m.healCd = this.boss ? 10 : 6;
        m.hugT = 0.8;
        m.bubble = FAMILY_HUG[m.who];
        m.bubbleT = 2.2;
        sound.play("heart");
        this.burst(m.x, m.y - 60, 10, ["#ff4d6d", "#ff8fab"], 160, -60, "heart");
      }
    }
  }

  /* -------------------------------------------------------- particles */

  private burst(x: number, y: number, n: number, colors: string[], speed: number, grav: number, shape: Particle["shape"] = "sq"): void {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = speed * (0.3 + Math.random() * 0.7);
      const life = 0.4 + Math.random() * 0.5;
      this.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life, max: life, color: colors[i % colors.length], size: shape === "sq" ? rand(2, 5) : rand(5, 9), grav, shape });
    }
  }

  private dust(x: number, y: number, n: number): void {
    for (let i = 0; i < n; i++) {
      const life = 0.3 + Math.random() * 0.3;
      this.parts.push({ x: x + rand(-8, 8), y: y - 2, vx: rand(-90, 90), vy: rand(-80, -10), life, max: life, color: "rgba(220,210,190,0.8)", size: rand(4, 7), grav: 0, shape: "circle" });
    }
  }

  private confetti(x: number, y: number, n: number): void {
    for (let i = 0; i < n; i++) {
      const life = 1.5 + Math.random();
      this.parts.push({ x: x + rand(-20, 20), y, vx: rand(-260, 260), vy: rand(-520, -120), life, max: life, color: BRICK_COLORS[i % BRICK_COLORS.length], size: rand(4, 7), grav: 700, shape: "sq" });
    }
  }

  private text(x: number, y: number, text: string, color: string): void {
    this.texts.push({ x, y, text, life: 1.2, color });
  }

  private updateParticles(dt: number): void {
    for (const pt of this.parts) {
      pt.life -= dt;
      pt.vy += pt.grav * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 1 - dt * 1.5;
    }
    this.parts = this.parts.filter((pt) => pt.life > 0);
    if (this.parts.length > 600) this.parts.splice(0, this.parts.length - 600);
    for (const tx of this.texts) {
      tx.life -= dt;
      tx.y -= 40 * dt;
    }
    this.texts = this.texts.filter((tx) => tx.life > 0);
  }

  private updateCamera(dt: number, snap: boolean): void {
    const p = this.p;
    const look = this.ride ? 260 : p.facing * 50;
    let tx = p.x + p.w / 2 - VIEW_W / 2 + look;
    let ty = p.y + p.h / 2 - VIEW_H / 2 - 30;
    // A level narrower/shorter than the view is centred in it.
    const maxX = this.level.pxW - VIEW_W;
    const maxY = this.level.pxH - VIEW_H;
    tx = maxX < 0 ? maxX / 2 : clamp(tx, 0, maxX);
    ty = maxY < 0 ? maxY / 2 : clamp(ty, 0, maxY);
    if (snap) {
      this.cam.x = tx;
      this.cam.y = ty;
    } else {
      const k = 1 - Math.exp(-dt * (this.ride ? 12 : 7));
      this.cam.x += (tx - this.cam.x) * k;
      this.cam.y += (ty - this.cam.y) * k;
    }
    this.shake = Math.max(0, this.shake - dt * 30);
  }

  /* ------------------------------------------------------------ render */

  private resizeCanvas(): void {
    const c = this.canvas;
    if (!c) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (dpr !== this.dpr || c.width !== Math.round(VIEW_W * dpr)) {
      this.dpr = dpr;
      c.width = Math.round(VIEW_W * dpr);
      c.height = Math.round(VIEW_H * dpr);
    }
  }

  render(): void {
    const ctx = this.ctx;
    if (!ctx) return;
    this.resizeCanvas();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.imageSmoothingEnabled = true;
    const theme = this.def.theme;
    drawBackground(ctx, theme, this.cam.x, this.cam.y, this.t, this.flash);

    const sx = this.shake > 0 ? (Math.random() - 0.5) * this.shake : 0;
    const sy = this.shake > 0 ? (Math.random() - 0.5) * this.shake : 0;
    ctx.save();
    ctx.translate(-Math.round(this.cam.x + sx), -Math.round(this.cam.y + sy));

    drawTiles(ctx, this.level, theme, this.cam.x, this.cam.y, this.t);
    drawLevelSides(ctx, this.level, theme, this.cam.x, this.cam.y);
    if (this.goal) drawFlag(ctx, this.goal.x + this.goal.w / 2, this.goal.y + this.goal.h, this.t);
    for (const pl of this.plats) drawPlatform(ctx, theme, pl.x, pl.y, pl.w);
    for (const s of this.springs) drawSpring(ctx, s.x, s.y, s.squash);

    // Family (Mom, Dad, Big Brother)
    for (const m of this.moms) {
      const near = Math.abs(this.p.x - m.x) < 220;
      const top = FAMILY_HEIGHT[m.who];
      drawFamily(ctx, m.who, m.x, m.y, this.images[m.who], m.t, !m.active || near, m.hugT > 0);
      if (m.active) drawHeart(ctx, m.x + 24, m.y - top - 10 + Math.sin(m.t * 3) * 3, 7, "#ff4d6d", "#fff");
      if (m.bubbleT > 0) drawBubble(ctx, m.x, m.y - top, m.bubble, Math.min(1, m.bubbleT * 2));
    }

    this.renderPickups(ctx);
    this.renderEnemies(ctx);

    if (this.boss) {
      const b = this.boss;
      drawBoss(
        ctx,
        { x: b.x, y: b.y, w: b.w, h: b.h, t: b.t, flash: b.flash, hp: b.hp, maxHp: b.maxHp, dead: b.mode === "dead", deadT: b.deadT, diving: b.mode !== "float" },
        this.p.x,
        this.p.y,
      );
    }

    // Lightning strikes
    for (const s of this.strikes) {
      if (!s.fired) {
        const a = 0.15 + 0.25 * (Math.sin(s.t * 30) * 0.5 + 0.5);
        ctx.fillStyle = `rgba(255,230,80,${a})`;
        ctx.fillRect(s.x, 0, 44, 14 * TILE);
        ctx.fillStyle = "#ffe14d";
        ctx.font = `bold 22px ${FONT}`;
        ctx.textAlign = "center";
        ctx.fillText("⚠", s.x + 22, 14 * TILE - 10);
      } else {
        ctx.strokeStyle = "#fffbe0";
        ctx.lineWidth = 6;
        ctx.shadowColor = "#ffe14d";
        ctx.shadowBlur = 20;
        ctx.beginPath();
        let lx = s.x + 22;
        ctx.moveTo(lx, 0);
        for (let y = 0; y < 14 * TILE; y += 32) {
          lx = s.x + 22 + (Math.random() - 0.5) * 30;
          ctx.lineTo(lx, y + 32);
        }
        ctx.stroke();
        ctx.shadowBlur = 0;
      }
    }

    // Projectiles
    for (const pr of this.projs) {
      const cx = pr.x + pr.w / 2;
      const cy = pr.y + pr.h / 2;
      ctx.save();
      ctx.translate(cx, cy);
      if (pr.kind === "brick") {
        ctx.rotate(pr.rot);
        drawBrick(ctx, 0, 0, pr.color, 0.75);
      } else if (pr.kind === "coconut") {
        ctx.rotate(pr.rot);
        ctx.fillStyle = "#6b4a2b";
        ctx.beginPath();
        ctx.arc(0, 0, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#3d2a17";
        ctx.fillRect(-2, -5, 2, 2);
        ctx.fillRect(2, -3, 2, 2);
      } else if (pr.kind === "rain") {
        ctx.fillStyle = "#7fb7ff";
        ctx.beginPath();
        ctx.moveTo(0, -9);
        ctx.quadraticCurveTo(7, 3, 0, 8);
        ctx.quadraticCurveTo(-7, 3, 0, -9);
        ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.6)";
        ctx.fillRect(-2, -1, 2, 4);
      } else {
        ctx.fillStyle = "#ff3b3b";
        ctx.shadowColor = "#ff3b3b";
        ctx.shadowBlur = 10;
        rr(ctx, -6, -3, 12, 6, 3);
        ctx.fill();
        ctx.shadowBlur = 0;
      }
      ctx.restore();
    }

    this.renderPlayer(ctx);

    // Particles
    for (const pt of this.parts) {
      const a = Math.max(0, pt.life / pt.max);
      ctx.globalAlpha = a;
      if (pt.shape === "heart") drawHeart(ctx, pt.x, pt.y, pt.size * 0.7, pt.color);
      else if (pt.shape === "star") drawStar(ctx, pt.x, pt.y, pt.size * 0.8, pt.life * 4, pt.color);
      else if (pt.shape === "circle") {
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size * (0.5 + a * 0.5), 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = pt.color;
        ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
      }
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = "center";
    for (const tx of this.texts) {
      ctx.globalAlpha = Math.min(1, tx.life * 2);
      ctx.font = `bold 18px ${FONT}`;
      ctx.lineWidth = 4;
      ctx.strokeStyle = "rgba(30,20,40,0.85)";
      ctx.strokeText(tx.text, tx.x, tx.y);
      ctx.fillStyle = tx.color;
      ctx.fillText(tx.text, tx.x, tx.y);
    }
    ctx.globalAlpha = 1;
    ctx.restore();

    if (theme === "storm") drawRain(ctx, this.t, true);
    this.renderHUD(ctx);
  }

  private renderPickups(ctx: CanvasRenderingContext2D): void {
    const cx0 = this.cam.x - 40;
    const cx1 = this.cam.x + VIEW_W + 40;
    const cy0 = this.cam.y - 40;
    const cy1 = this.cam.y + VIEW_H + 40;
    for (const pk of this.pickups) {
      if (pk.taken || pk.x < cx0 || pk.x > cx1 || pk.y < cy0 || pk.y > cy1) continue;
      const bob = Math.sin(pk.t * 3 + pk.x * 0.05) * 3;
      if (pk.kind === "brick") {
        const sc = 0.85 + Math.sin(pk.t * 4) * 0.05;
        drawBrick(ctx, pk.x, pk.y + bob, pk.color, sc);
      } else if (pk.kind === "star") {
        const g = ctx.createRadialGradient(pk.x, pk.y + bob, 2, pk.x, pk.y + bob, 26);
        g.addColorStop(0, "rgba(255,230,120,0.7)");
        g.addColorStop(1, "rgba(255,230,120,0)");
        ctx.fillStyle = g;
        ctx.fillRect(pk.x - 26, pk.y - 26 + bob, 52, 52);
        drawStar(ctx, pk.x, pk.y + bob, 13, Math.sin(pk.t * 2) * 0.3, "#ffd34d", "#c98a00");
      } else if (pk.kind === "heart") {
        drawHeart(ctx, pk.x, pk.y + bob, 11 + Math.sin(pk.t * 6) * 1.2, "#ff4d6d", "#fff");
      } else {
        ctx.save();
        ctx.translate(pk.x, pk.y + bob);
        ctx.rotate(Math.sin(pk.t * 3) * 0.2);
        ctx.fillStyle = "#d42a2a";
        ctx.beginPath();
        ctx.moveTo(-8, -10);
        ctx.lineTo(8, -10);
        ctx.lineTo(13, 12);
        ctx.quadraticCurveTo(0, 7, -13, 12);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#ffd34d";
        drawStar(ctx, 0, 1, 5, 0, "#ffd34d");
        ctx.restore();
      }
    }
  }

  private renderEnemies(ctx: CanvasRenderingContext2D): void {
    const theme = this.def.theme;
    for (const e of this.enemies) {
      if (e.dead) continue;
      if (e.x + e.w < this.cam.x - 40 || e.x > this.cam.x + VIEW_W + 40 || e.y > this.cam.y + VIEW_H + 40 || e.y + e.h < this.cam.y - 40) continue;
      const fl = e.flash > 0;
      switch (e.kind) {
        case "bunny":
          drawBunny(ctx, e.x, e.y, e.w, e.h, e.t, e.dir, theme, fl);
          break;
        case "robot":
          drawRobot(ctx, e.x, e.y, e.w, e.h, e.t, e.dir, fl, e.charge > 0);
          break;
        case "jet":
          drawFlyer(ctx, e.x, e.y, e.w, e.h, e.t, e.dir, theme, fl);
          break;
        case "cloud":
          drawFlyer(ctx, e.x, e.y, e.w, e.h, e.t, e.dir, "storm", fl);
          break;
        case "monkey":
          drawMonkey(ctx, e.x, e.y, e.w, e.h, e.t, e.dir, fl, e.charge > 0);
          break;
        case "frog":
          drawFrog(ctx, e.x, e.y, e.w, e.h, e.t, e.dir, fl, !e.onGround);
          break;
      }
    }
  }

  private renderPlayer(ctx: CanvasRenderingContext2D): void {
    const p = this.p;
    if (this.state === "dying") {
      // little spin-out
      const k = this.stateT;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - k);
      ctx.translate(p.x + p.w / 2, p.y + p.h - 40 * k);
      ctx.rotate(k * 6);
      drawFace(ctx, this.images.face, 0, 0, 16);
      ctx.restore();
      return;
    }
    if (p.invuln > 0 && this.state === "play" && Math.floor(p.invuln * 14) % 2 === 0) return;
    const cape = this.alwaysCape || p.capeT > 0;
    const px = p.x + p.w / 2;
    const py = p.y + p.h;
    if (this.ride && this.state !== "complete") {
      const lean = p.onGround ? 0 : clamp(p.vy / 2000, -0.2, 0.2);
      drawMotorbike(ctx, px, py, this.t, lean);
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(lean);
      drawKid(ctx, -10, -23, this.ch, this.images.face, { anim: "ride", t: this.t, facing: 1, cape });
      ctx.restore();
    } else {
      if (this.ride) drawMotorbike(ctx, px - 50, py, 0, 0);
      drawKid(ctx, px, py, this.ch, this.images.face, { anim: p.anim, t: p.animT, facing: p.facing, cape });
    }
    if (p.shield > 0) {
      ctx.strokeStyle = `rgba(120,200,255,${0.5 + Math.sin(this.t * 8) * 0.2})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(px, p.y + p.h / 2 - 4, 34, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  private renderHUD(ctx: CanvasRenderingContext2D): void {
    const p = this.p;
    ctx.textBaseline = "middle";
    ctx.fillStyle = "rgba(20,16,40,0.5)";
    const panelW = Math.max(230, 30 + this.maxHearts * 28 + 10);
    rr(ctx, 10, 10, panelW, 66, 14);
    ctx.fill();
    for (let i = 0; i < this.maxHearts; i++) {
      drawHeart(ctx, 30 + i * 28, 30, 10, i < p.hearts ? "#ff4d6d" : "rgba(255,255,255,0.2)", "#ffffff");
    }
    if (p.shield > 0) {
      ctx.strokeStyle = "#7fd3ff";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(30 + this.maxHearts * 28, 30, 9, 0, Math.PI * 2);
      ctx.stroke();
    }
    drawBrick(ctx, 30, 58, "#f6c93b", 0.85);
    ctx.font = `bold 20px ${FONT}`;
    ctx.textAlign = "left";
    ctx.fillStyle = "#fff";
    ctx.fillText(`× ${this.bricks}`, 46, 59);
    if (this.def.mode !== "boss") {
      for (let i = 0; i < 3; i++) drawStar(ctx, 150 + i * 26, 58, 10, 0, this.stars[i] ? "#ffd34d" : "rgba(255,255,255,0.18)", "#ffffff");
    }
    // cape timer
    if (p.capeT > 0 && !this.alwaysCape) {
      ctx.fillStyle = "rgba(0,0,0,0.35)";
      rr(ctx, 14, 82, 120, 10, 5);
      ctx.fill();
      ctx.fillStyle = "#ff5a5a";
      rr(ctx, 14, 82, 120 * (p.capeT / 15), 10, 5);
      ctx.fill();
    }
    // timer
    ctx.fillStyle = "rgba(20,16,40,0.5)";
    rr(ctx, VIEW_W - 130, 10, 120, 40, 12);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.textAlign = "center";
    ctx.font = `bold 20px ${FONT}`;
    const m = Math.floor(this.time / 60);
    const s = this.time % 60;
    ctx.fillText(`⏱ ${m}:${s.toFixed(1).padStart(4, "0")}`, VIEW_W - 70, 31);

    // Keep the goal visible after the opening banner disappears. This gives
    // every stage its own clear UI identity and helps new players recover
    // quickly after a checkpoint.
    const stageY = this.def.mode === "boss" ? 66 : 10;
    const stageW = 310;
    ctx.fillStyle = "rgba(20,16,40,0.5)";
    rr(ctx, VIEW_W / 2 - stageW / 2, stageY, stageW, 42, 12);
    ctx.fill();
    ctx.textAlign = "center";
    ctx.fillStyle = this.def.difficulty >= 9 ? "#ffd34d" : "#ffffff";
    ctx.font = `bold 13px ${FONT}`;
    ctx.fillText(`LEVEL ${this.def.difficulty}/10  •  ${this.def.difficulty <= 2 ? "EASY" : this.def.difficulty <= 5 ? "ADVENTURE" : this.def.difficulty <= 8 ? "TRICKY" : "HEROIC"}`, VIEW_W / 2, stageY + 14);
    ctx.fillStyle = "rgba(255,255,255,0.92)";
    ctx.font = `600 13px ${FONT}`;
    ctx.fillText(this.def.objective, VIEW_W / 2, stageY + 30);

    // boss bar
    const b = this.boss;
    if (b && b.mode !== "dead") {
      const bw = 360;
      const bx = VIEW_W / 2 - bw / 2;
      ctx.fillStyle = "rgba(20,16,40,0.6)";
      rr(ctx, bx - 8, 14, bw + 16, 40, 12);
      ctx.fill();
      ctx.fillStyle = "#ffe14d";
      ctx.font = `bold 14px ${FONT}`;
      ctx.fillText("⛈ THE STORM KING", VIEW_W / 2, 25);
      ctx.fillStyle = "rgba(255,255,255,0.15)";
      rr(ctx, bx, 34, bw, 12, 6);
      ctx.fill();
      ctx.fillStyle = b.hp / b.maxHp < 0.34 ? "#ff4d6d" : "#a678ff";
      rr(ctx, bx, 34, (bw * b.hp) / b.maxHp, 12, 6);
      ctx.fill();
    }

    // banner
    if (this.bannerT > 0) {
      const a = Math.min(1, this.bannerT, (3.4 - this.bannerT) * 3);
      ctx.globalAlpha = a;
      ctx.fillStyle = "rgba(20,16,40,0.6)";
      rr(ctx, VIEW_W / 2 - 300, 150, 600, 110, 22);
      ctx.fill();
      ctx.fillStyle = "#ffd34d";
      ctx.font = `bold 38px ${FONT}`;
      ctx.fillText(this.def.name, VIEW_W / 2, 192);
      ctx.fillStyle = "#fff";
      ctx.font = `600 18px ${FONT}`;
      ctx.fillText(this.def.subtitle, VIEW_W / 2, 232);
      ctx.globalAlpha = 1;
    }

    if (this.state === "dying") {
      ctx.fillStyle = `rgba(255,255,255,${Math.min(0.5, this.stateT)})`;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      ctx.fillStyle = "#3a2a3a";
      ctx.font = `bold 44px ${FONT}`;
      ctx.fillText(this.fullRespawn ? "Oops! Back to Mom!" : "Whoops!", VIEW_W / 2, VIEW_H / 2);
    }
    if (this.state === "complete") {
      const k = Math.min(1, this.stateT * 2);
      ctx.save();
      ctx.translate(VIEW_W / 2, VIEW_H / 2 - 40);
      ctx.scale(0.5 + k * 0.5, 0.5 + k * 0.5);
      ctx.font = `bold 64px ${FONT}`;
      ctx.lineWidth = 10;
      ctx.strokeStyle = "#3a2a3a";
      ctx.strokeText(this.boss ? "STORM DEFEATED!" : "LEVEL CLEAR!", 0, 0);
      ctx.fillStyle = "#ffd34d";
      ctx.fillText(this.boss ? "STORM DEFEATED!" : "LEVEL CLEAR!", 0, 0);
      ctx.restore();
    }
    ctx.textBaseline = "alphabetic";
  }
}

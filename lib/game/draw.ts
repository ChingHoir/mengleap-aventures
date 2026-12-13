import type { CharacterDef } from "./characters";
import { TILE, VIEW_H, VIEW_W, hash2, type ThemeId } from "./constants";
import { Level, T } from "./level";

type Ctx = CanvasRenderingContext2D;

export let FONT = `"Arial Rounded MT Bold", "Trebuchet MS", system-ui, sans-serif`;

/** Lets the page hand its (next/font) font family to the canvas renderer. */
export function setCanvasFont(family: string): void {
  if (family) FONT = family;
}
const SKIN = "#e8b48f";
const SKIN_DARK = "#d39c78";

/* ----------------------------------------------------------------- helpers */

export function rr(ctx: Ctx, x: number, y: number, w: number, h: number, r: number): void {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

/** Draws a rounded "stick" from (x,y). Angle 0 points down, +PI/2 points forward. */
function limb(ctx: Ctx, x: number, y: number, len: number, width: number, angle: number, color: string): [number, number] {
  const ex = x + Math.sin(angle) * len;
  const ey = y + Math.cos(angle) * len;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(ex, ey);
  ctx.stroke();
  return [ex, ey];
}

function circle(ctx: Ctx, x: number, y: number, r: number, fill: string): void {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

export function drawFace(ctx: Ctx, img: HTMLImageElement | null, cx: number, cy: number, r: number): void {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.closePath();
  ctx.fillStyle = "#f1c9a5";
  ctx.fill();
  ctx.clip();
  if (img && img.complete && img.naturalWidth > 0) ctx.drawImage(img, cx - r, cy - r, r * 2, r * 2);
  ctx.restore();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "rgba(45,28,20,0.9)";
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
}

export function drawStar(ctx: Ctx, cx: number, cy: number, r: number, rot: number, fill: string, stroke?: string): void {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = rot - Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 === 0 ? r : r * 0.45;
    const x = cx + Math.cos(a) * rad;
    const y = cy + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

export function drawHeart(ctx: Ctx, cx: number, cy: number, s: number, fill: string, stroke?: string): void {
  ctx.beginPath();
  ctx.moveTo(cx, cy + s * 0.75);
  ctx.bezierCurveTo(cx - s * 1.2, cy - s * 0.1, cx - s * 0.6, cy - s * 0.95, cx, cy - s * 0.35);
  ctx.bezierCurveTo(cx + s * 0.6, cy - s * 0.95, cx + s * 1.2, cy - s * 0.1, cx, cy + s * 0.75);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

export const BRICK_COLORS = ["#e3342f", "#3a7bd5", "#f6c93b", "#38a169", "#f28c28", "#9b59b6"];

export function drawBrick(ctx: Ctx, cx: number, cy: number, color: string, scale = 1): void {
  const w = 20 * scale;
  const h = 12 * scale;
  ctx.fillStyle = color;
  rr(ctx, cx - w / 2 + 2 * scale, cy - h / 2 - 4 * scale, 6 * scale, 5 * scale, 1.5);
  ctx.fill();
  rr(ctx, cx + w / 2 - 8 * scale, cy - h / 2 - 4 * scale, 6 * scale, 5 * scale, 1.5);
  ctx.fill();
  rr(ctx, cx - w / 2, cy - h / 2, w, h, 2.5 * scale);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.35)";
  ctx.fillRect(cx - w / 2 + 2 * scale, cy - h / 2 + 2 * scale, w - 4 * scale, 2.5 * scale);
  ctx.fillStyle = "rgba(0,0,0,0.18)";
  ctx.fillRect(cx - w / 2, cy + h / 2 - 3 * scale, w, 3 * scale);
}

export function drawBubble(ctx: Ctx, x: number, y: number, text: string, alpha = 1): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `bold 15px ${FONT}`;
  const w = ctx.measureText(text).width + 22;
  const h = 30;
  const bx = Math.round(x - w / 2);
  const by = Math.round(y - h - 10);
  ctx.fillStyle = "#fff";
  ctx.strokeStyle = "#3a2a3a";
  ctx.lineWidth = 2;
  rr(ctx, bx, by, w, h, 12);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 7, by + h - 1);
  ctx.lineTo(x, by + h + 9);
  ctx.lineTo(x + 7, by + h - 1);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#fff";
  ctx.fillRect(x - 6, by + h - 3, 12, 4);
  ctx.fillStyle = "#3a2a3a";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, x, by + h / 2 + 1);
  ctx.restore();
}

/* ------------------------------------------------------------------ hero */

export type KidAnim = "idle" | "run" | "jump" | "fall" | "climb" | "hurt" | "ride" | "glide" | "cheer";

export interface KidPose {
  anim: KidAnim;
  t: number;
  facing: number;
  cape: boolean;
}

/** x = center, y = feet. */
export function drawKid(ctx: Ctx, x: number, y: number, ch: CharacterDef, face: HTMLImageElement | null, pose: KidPose): void {
  const { anim, t, facing, cape } = pose;
  ctx.save();
  ctx.translate(x, y);
  let bob = 0;
  if (anim === "idle") bob = Math.sin(t * 3) * 0.8;
  else if (anim === "run") bob = -Math.abs(Math.sin(t * 13)) * 2.5;
  else if (anim === "cheer") bob = -Math.abs(Math.sin(t * 8)) * 8;
  const sc = ch.scale ?? 1;
  ctx.scale(sc, sc);
  ctx.translate(0, bob);
  ctx.scale(facing, 1);

  let la = 0;
  let ra = 0;
  let fArm = 0.35;
  let bArm = -0.3;
  switch (anim) {
    case "run": {
      const s = Math.sin(t * 13);
      la = s * 0.75;
      ra = -s * 0.75;
      fArm = -s * 0.9;
      bArm = s * 0.9;
      break;
    }
    case "jump":
      la = 0.6;
      ra = -0.35;
      fArm = 2.7;
      bArm = 2.3;
      break;
    case "fall":
      la = 0.3;
      ra = -0.25;
      fArm = 2.0;
      bArm = 2.5;
      break;
    case "glide":
      la = -0.25;
      ra = -0.45;
      fArm = 1.7;
      bArm = 1.5;
      break;
    case "climb": {
      const s = Math.sin(t * 10);
      la = s * 0.45;
      ra = -s * 0.45;
      fArm = Math.PI - 0.25 + s * 0.45;
      bArm = Math.PI + 0.25 - s * 0.45;
      break;
    }
    case "hurt":
      la = 0.7;
      ra = -0.6;
      fArm = 2.3;
      bArm = -2.3;
      break;
    case "ride":
      la = 1.45;
      ra = 1.3;
      fArm = 1.2;
      bArm = 1.3;
      break;
    case "cheer": {
      const s = Math.sin(t * 8);
      la = 0.2;
      ra = -0.2;
      fArm = 2.8 + s * 0.2;
      bArm = 2.6 - s * 0.2;
      break;
    }
  }

  // Cape
  if (cape) {
    const flow = anim === "run" || anim === "glide" || anim === "ride" || anim === "fall" ? 1 : 0.35;
    const wave = Math.sin(t * 14) * 4 * flow;
    const tipX = -8 - 18 * flow + wave;
    const tipY = anim === "glide" ? -18 : anim === "fall" ? -40 : -3 + wave * 0.4;
    ctx.fillStyle = "#c91f2a";
    ctx.beginPath();
    ctx.moveTo(-4, -29);
    ctx.quadraticCurveTo(-10 - 6 * flow, -18, tipX, tipY);
    ctx.lineTo(tipX + 10, tipY + 2);
    ctx.quadraticCurveTo(-2, -14, 5, -28);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#ef4150";
    ctx.beginPath();
    ctx.moveTo(-3, -28);
    ctx.quadraticCurveTo(-8 - 5 * flow, -18, tipX + 4, tipY + 1);
    ctx.lineTo(tipX + 9, tipY + 2);
    ctx.quadraticCurveTo(-2, -16, 3, -28);
    ctx.closePath();
    ctx.fill();
  }

  const hipY = -12;
  const shoulderY = -26;

  // A soft ground shadow gives the small character much more presence against
  // every level background, especially when the photo face has bright edges.
  ctx.save();
  ctx.scale(1 / facing, 1);
  ctx.fillStyle = "rgba(23, 25, 42, 0.22)";
  ctx.beginPath();
  ctx.ellipse(0, 1.5 - bob, 13, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // back arm
  const [bsx, bsy] = limb(ctx, -1, shoulderY, 5, 6, bArm, ch.shirtDark);
  const [bhx, bhy] = limb(ctx, bsx, bsy, 6.5, 4.2, bArm, SKIN_DARK);
  circle(ctx, bhx, bhy, 2.6, SKIN_DARK);
  // back leg
  const [blx, bly] = limb(ctx, -1, hipY, 11, 7, ra, ch.pantsDark);
  ctx.fillStyle = ch.shoes;
  ctx.beginPath();
  ctx.ellipse(blx + 1.5, bly + 1, 4.5, 3, 0, 0, Math.PI * 2);
  ctx.fill();

  // torso
  ctx.fillStyle = ch.shirt;
  rr(ctx, -9, -31, 18, 20, 6);
  ctx.fill();
  // Neckline and a tiny highlight make the clothes read as a real outfit,
  // rather than a single flat block of colour.
  ctx.fillStyle = ch.accent;
  ctx.beginPath();
  ctx.moveTo(-4, -31);
  ctx.lineTo(0, -27);
  ctx.lineTo(4, -31);
  ctx.lineTo(2.5, -31);
  ctx.lineTo(0, -28.5);
  ctx.lineTo(-2.5, -31);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.18)";
  rr(ctx, -6.5, -28.5, 3, 11, 1.5);
  ctx.fill();
  ctx.fillStyle = ch.shirtDark;
  ctx.fillRect(-9, -15, 18, 3);
  if (ch.emblem === "heart") {
    drawHeart(ctx, 1, -23, 5, ch.accent);
  } else if (ch.dots) {
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = ch.dots[i % ch.dots.length];
      ctx.beginPath();
      ctx.arc(-5 + (i % 3) * 5, -26 + Math.floor(i / 3) * 6, 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.fillStyle = ch.accent;
    ctx.beginPath();
    ctx.arc(2, -23, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
  // Little badge / pocket detail, mirrored naturally with the character.
  if (!ch.emblem) {
    ctx.strokeStyle = ch.accent;
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(4.5, -20);
    ctx.lineTo(7, -18);
    ctx.lineTo(5, -16.4);
    ctx.lineTo(2.8, -18);
    ctx.closePath();
    ctx.stroke();
  }

  // front leg
  const [flx, fly] = limb(ctx, 2, hipY, 11, 7, la, ch.pants);
  if (ch.dots) {
    ctx.fillStyle = ch.dots[0];
    circle(ctx, 2 + Math.sin(la) * 6, hipY + Math.cos(la) * 6, 1.3, ch.dots[0]);
  }
  ctx.fillStyle = ch.shoes;
  ctx.beginPath();
  ctx.ellipse(flx + 1.5, fly + 1, 4.5, 3, 0, 0, Math.PI * 2);
  ctx.fill();

  // skirt (swishes when running)
  if (ch.dress) {
    const swish = anim === "run" ? Math.sin(t * 13) * 1.5 : 0;
    ctx.fillStyle = ch.shirt;
    ctx.beginPath();
    ctx.moveTo(-9, -15);
    ctx.lineTo(9, -15);
    ctx.lineTo(13 + swish, -4);
    ctx.lineTo(-13 + swish, -4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = ch.shirtDark;
    ctx.fillRect(-13 + swish, -6, 26, 2);
  }
  ctx.strokeStyle = ch.accent;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(flx - 1.5, fly + 1.3);
  ctx.lineTo(flx + 3, fly + 1.3);
  ctx.stroke();

  // front arm (over the body)
  const [fsx, fsy] = limb(ctx, 3, shoulderY + 1, 5, 6, fArm, ch.shirt);
  const [fhx, fhy] = limb(ctx, fsx, fsy, 6.5, 4.2, fArm, SKIN);
  circle(ctx, fhx, fhy, 2.8, SKIN);

  // head last, so the photo face is never covered
  ctx.save();
  if (anim === "hurt") ctx.rotate(-0.15);
  if (ch.bun) {
    circle(ctx, -10, -54, 7, "#2a1a14");
    circle(ctx, 1, -43, 16.5, "#2a1a14");
  }
  // A coloured portrait rim ties each family photo into the illustrated body.
  circle(ctx, 1, -43, 17.2, ch.shirtDark);
  drawFace(ctx, face, 1, -43, 15);
  drawHeroAccessory(ctx, ch.id, t);
  ctx.restore();

  ctx.restore();
}

/** A small silhouette detail gives each playable hero a recognisable profile. */
function drawHeroAccessory(ctx: Ctx, id: string, t: number): void {
  ctx.save();
  switch (id) {
    case "climber":
      ctx.fillStyle = "#3d4268";
      ctx.beginPath();
      ctx.arc(1, -56, 13, Math.PI, Math.PI * 2);
      ctx.lineTo(12, -46);
      ctx.lineTo(-10, -46);
      ctx.closePath();
      ctx.fill();
      break;
    case "rider":
      ctx.fillStyle = "#e1322b";
      ctx.fillRect(-12, -55, 26, 4);
      ctx.fillStyle = "#ffd34d";
      ctx.fillRect(3, -54, 7, 2);
      break;
    case "builder":
      ctx.fillStyle = "#f4c542";
      rr(ctx, -12, -57, 25, 6, 2);
      ctx.fill();
      ctx.fillStyle = "#c9852c";
      ctx.fillRect(-14, -51, 29, 3);
      break;
    case "super":
      ctx.fillStyle = "#e23b3b";
      ctx.beginPath();
      ctx.moveTo(-9, -54);
      ctx.lineTo(10, -54);
      ctx.lineTo(7, -50);
      ctx.lineTo(-11, -50);
      ctx.closePath();
      ctx.fill();
      break;
    case "retro":
      ctx.fillStyle = "#1f3b6e";
      ctx.fillRect(-13, -55, 26, 4);
      ctx.fillStyle = "#e2562b";
      ctx.fillRect(-8, -51, 16, 2);
      break;
    case "heart":
      drawHeart(ctx, 11, -52 + Math.sin(t * 4), 3.5, "#e2a531");
      break;
    case "mom":
      // Super Mommy's tiara
      ctx.fillStyle = "#ffd34d";
      ctx.beginPath();
      ctx.moveTo(-9, -55);
      ctx.lineTo(-7, -61);
      ctx.lineTo(-3, -57);
      ctx.lineTo(1, -63);
      ctx.lineTo(5, -57);
      ctx.lineTo(9, -61);
      ctx.lineTo(11, -55);
      ctx.closePath();
      ctx.fill();
      drawHeart(ctx, 1, -58.5 + Math.sin(t * 4) * 0.4, 2.6, "#ff4d8d");
      break;
  }
  ctx.restore();
}

function wheel(ctx: Ctx, cx: number, cy: number, r: number, a: number): void {
  circle(ctx, cx, cy, r, "#1b1b1b");
  circle(ctx, cx, cy, r - 4, "#555");
  circle(ctx, cx, cy, r - 5.5, "#2b2b2b");
  ctx.strokeStyle = "#bbb";
  ctx.lineWidth = 1.3;
  for (let i = 0; i < 6; i++) {
    const ang = a + (i * Math.PI) / 3;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(ang) * (r - 5), cy + Math.sin(ang) * (r - 5));
    ctx.stroke();
  }
  circle(ctx, cx, cy, 3, "#ccc");
}

/** x = center, y = ground. Faces right. */
export function drawMotorbike(ctx: Ctx, x: number, y: number, t: number, lean: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(lean);
  const wr = 13;
  const spin = t * 22;
  // headlight glow
  const g = ctx.createRadialGradient(40, -36, 2, 40, -36, 70);
  g.addColorStop(0, "rgba(255,214,120,0.55)");
  g.addColorStop(1, "rgba(255,214,120,0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(32, -36);
  ctx.lineTo(110, -62);
  ctx.lineTo(110, -6);
  ctx.closePath();
  ctx.fill();

  wheel(ctx, -26, -wr, wr, spin);
  wheel(ctx, 28, -wr, wr, spin);
  // exhaust
  ctx.fillStyle = "#c9c9c9";
  rr(ctx, -36, -21, 24, 5, 2.5);
  ctx.fill();
  // frame
  ctx.strokeStyle = "#202020";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-26, -13);
  ctx.lineTo(-6, -28);
  ctx.lineTo(18, -30);
  ctx.stroke();
  // engine
  ctx.fillStyle = "#3a3a3a";
  rr(ctx, -10, -27, 20, 14, 4);
  ctx.fill();
  ctx.fillStyle = "#8a8a8a";
  ctx.fillRect(-6, -23, 12, 2);
  ctx.fillRect(-6, -19, 12, 2);
  // fork
  ctx.strokeStyle = "#9a9a9a";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(28, -13);
  ctx.lineTo(22, -46);
  ctx.stroke();
  // tank + seat
  ctx.fillStyle = "#141414";
  rr(ctx, -2, -38, 24, 11, 5);
  ctx.fill();
  ctx.fillStyle = "#5a3b26";
  rr(ctx, -24, -35, 24, 7, 3);
  ctx.fill();
  // front rack
  ctx.fillStyle = "#151515";
  rr(ctx, 22, -56, 14, 13, 2);
  ctx.fill();
  ctx.fillStyle = "#444";
  for (let i = 0; i < 3; i++) ctx.fillRect(25 + i * 4, -53, 2, 7);
  // handlebar + mirror
  ctx.strokeStyle = "#111";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(12, -48);
  ctx.lineTo(26, -46);
  ctx.moveTo(20, -47);
  ctx.lineTo(14, -64);
  ctx.stroke();
  ctx.fillStyle = "#111";
  ctx.beginPath();
  ctx.ellipse(13, -68, 4, 6, -0.3, 0, Math.PI * 2);
  ctx.fill();
  // headlight
  circle(ctx, 33, -36, 8, "#2a2a2a");
  circle(ctx, 33, -36, 6, "#ffe7a3");
  ctx.strokeStyle = "#333";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(29, -36);
  ctx.lineTo(37, -36);
  ctx.moveTo(33, -40);
  ctx.lineTo(33, -32);
  ctx.stroke();
  // blinkers
  circle(ctx, 28, -44, 2.5, Math.sin(t * 8) > 0 ? "#ffb347" : "#a26b20");
  ctx.restore();
}

/* -------------------------------------------------------------------- mom */

export function drawMom(ctx: Ctx, x: number, y: number, face: HTMLImageElement | null, t: number, waving: boolean, hugging: boolean): void {
  ctx.save();
  ctx.translate(x, y);
  // legs
  limb(ctx, -4, -16, 13, 6, 0.05, SKIN_DARK);
  limb(ctx, 4, -16, 13, 6, -0.05, SKIN);
  ctx.fillStyle = "#7b4b3a";
  ctx.fillRect(-9, -3, 8, 3);
  ctx.fillRect(1, -3, 8, 3);
  // back arm
  limb(ctx, -9, -42, 16, 5, hugging ? 1.3 : -0.25, SKIN_DARK);
  // dress
  ctx.fillStyle = "#1f1b24";
  ctx.beginPath();
  ctx.moveTo(-10, -46);
  ctx.lineTo(10, -46);
  ctx.lineTo(15, -14);
  ctx.lineTo(-15, -14);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.font = `bold 6px ${FONT}`;
  ctx.textAlign = "center";
  ctx.fillText("LOVE", -2, -32);
  drawHeart(ctx, 9, -34, 3, "#fff");
  // front arm
  const wave = waving ? Math.sin(t * 9) * 0.45 : 0;
  limb(ctx, 9, -42, 16, 5, hugging ? 1.1 : waving ? 2.6 + wave : 0.25, SKIN);
  // hair bun + head
  circle(ctx, -4, -70, 9, "#2a1a14");
  circle(ctx, 0, -60, 18, "#2a1a14");
  drawFace(ctx, face, 0, -60, 16);
  ctx.restore();
}

/** Dad (light-blue polo) or Big Brother (blue sports tee + shorts). x = center, y = feet. */
function drawGuy(ctx: Ctx, who: "dad" | "bro", x: number, y: number, face: HTMLImageElement | null, t: number, waving: boolean, hugging: boolean): void {
  const dad = who === "dad";
  const shirt = dad ? "#8fd0ee" : "#2350c8";
  const shirtDark = dad ? "#62acd0" : "#183a96";
  const pants = dad ? "#3a3f4a" : "#1d1d22";
  ctx.save();
  ctx.translate(x, y);
  // legs
  if (dad) {
    limb(ctx, -5, -24, 22, 8, 0.03, "#2e323b");
    limb(ctx, 5, -24, 22, 8, -0.03, pants);
  } else {
    limb(ctx, -5, -12, 11, 6, 0.03, SKIN_DARK);
    limb(ctx, 5, -12, 11, 6, -0.03, SKIN);
    ctx.fillStyle = pants;
    rr(ctx, -11, -28, 22, 16, 4);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.fillRect(-11, -20, 3, 8);
    ctx.fillRect(8, -20, 3, 8);
  }
  ctx.fillStyle = dad ? "#2b2b2b" : "#f2f2f2";
  ctx.beginPath();
  ctx.ellipse(-4, -1.5, 6, 3, 0, 0, Math.PI * 2);
  ctx.ellipse(6, -1.5, 6, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  // back arm
  const [bx, by] = limb(ctx, -11, -54, 7, 8, hugging ? 1.3 : -0.2, shirtDark);
  limb(ctx, bx, by, 12, 5.5, hugging ? 1.3 : -0.2, SKIN_DARK);
  // torso
  ctx.fillStyle = shirt;
  rr(ctx, -13, -60, 26, 38, 8);
  ctx.fill();
  if (dad) {
    // polo collar + buttons
    ctx.fillStyle = shirtDark;
    ctx.beginPath();
    ctx.moveTo(-7, -60);
    ctx.lineTo(0, -52);
    ctx.lineTo(7, -60);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#4e93b8";
    ctx.fillRect(-1, -51, 2, 2);
    ctx.fillRect(-1, -47, 2, 2);
  } else {
    // white zig-zag stripe like his sports shirt
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-13, -40);
    ctx.lineTo(-2, -44);
    ctx.lineTo(4, -40);
    ctx.lineTo(13, -46);
    ctx.stroke();
  }
  // front arm (waves)
  const wave = waving ? Math.sin(t * 9) * 0.45 : 0;
  const fa = hugging ? 1.1 : waving ? 2.6 + wave : 0.2;
  const [fx, fy] = limb(ctx, 11, -54, 7, 8, fa, shirt);
  const [hx, hy] = limb(ctx, fx, fy, 12, 5.5, fa, SKIN);
  circle(ctx, hx, hy, 3.2, SKIN);
  // head
  if (!dad) circle(ctx, 0, -77, 18, "#1d1612");
  drawFace(ctx, face, 0, -75, 17);
  ctx.restore();
}

export type FamilyWho = "mom" | "dad" | "bro";

/** Height of a family member's head top above their feet (for bubbles / hearts). */
export const FAMILY_HEIGHT: Record<FamilyWho, number> = { mom: 82, dad: 96, bro: 98 };

export function drawFamily(ctx: Ctx, who: FamilyWho, x: number, y: number, face: HTMLImageElement | null, t: number, waving: boolean, hugging: boolean): void {
  if (who === "mom") drawMom(ctx, x, y, face, t, waving, hugging);
  else drawGuy(ctx, who, x, y, face, t, waving, hugging);
}

/* ---------------------------------------------------------------- enemies */

export function drawBunny(ctx: Ctx, x: number, y: number, w: number, h: number, t: number, dir: number, theme: ThemeId, flash: boolean): void {
  const cx = x + w / 2;
  const cy = y + h / 2 + 1;
  if (theme === "river" || theme === "jungle") {
    // beetle
    ctx.strokeStyle = "#1d1d1d";
    ctx.lineWidth = 2;
    for (let i = -1; i <= 1; i++) {
      const s = Math.sin(t * 16 + i) * 3;
      ctx.beginPath();
      ctx.moveTo(cx + i * 6, cy + 2);
      ctx.lineTo(cx + i * 7 + s, y + h);
      ctx.stroke();
    }
    ctx.fillStyle = flash ? "#fff" : "#2e7d6b";
    ctx.beginPath();
    ctx.ellipse(cx, cy - 1, w / 2, h / 2 - 1, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = "#1d4f45";
    ctx.fillRect(cx - 0.75, cy - h / 2 + 1, 1.5, h / 2 - 2);
    circle(ctx, cx + dir * (w / 2 - 1), cy - 1, 5, "#1d1d1d");
    circle(ctx, cx + dir * (w / 2), cy - 3, 1.8, "#fff");
    return;
  }
  ctx.fillStyle = flash ? "#fff" : "#8d8a99";
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + t * 2;
    circle(ctx, cx + Math.cos(a) * (w / 2 - 3), cy + Math.sin(a) * (h / 2 - 3), 5, flash ? "#fff" : "#8d8a99");
  }
  circle(ctx, cx, cy, h / 2 - 2, flash ? "#fff" : "#a9a6b6");
  const ex = dir * 3;
  circle(ctx, cx - 4 + ex, cy - 2, 3.4, "#fff");
  circle(ctx, cx + 4 + ex, cy - 2, 3.4, "#fff");
  circle(ctx, cx - 3.5 + ex + dir, cy - 1.5, 1.7, "#222");
  circle(ctx, cx + 4.5 + ex + dir, cy - 1.5, 1.7, "#222");
  ctx.strokeStyle = "#333";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(cx - 8 + ex, cy - 7);
  ctx.lineTo(cx - 2 + ex, cy - 5);
  ctx.moveTo(cx + 8 + ex, cy - 7);
  ctx.lineTo(cx + 2 + ex, cy - 5);
  ctx.stroke();
  // feet
  const s = Math.sin(t * 14) * 2;
  ctx.fillStyle = "#6e6a7a";
  ctx.fillRect(cx - 7 + s, y + h - 3, 5, 3);
  ctx.fillRect(cx + 2 - s, y + h - 3, 5, 3);
}

export function drawRobot(ctx: Ctx, x: number, y: number, w: number, h: number, t: number, dir: number, flash: boolean, charging: boolean): void {
  const cx = x + w / 2;
  ctx.save();
  // wind-up key
  ctx.translate(cx - dir * (w / 2 + 2), y + h * 0.5);
  ctx.rotate(t * 4);
  ctx.fillStyle = "#d9a520";
  ctx.fillRect(-1.5, -6, 3, 12);
  ctx.fillRect(-5, -7, 10, 3);
  ctx.fillRect(-5, 4, 10, 3);
  ctx.restore();
  const step = Math.sin(t * 10) * 2;
  ctx.fillStyle = "#555";
  ctx.fillRect(cx - 8, y + h - 6 + Math.max(0, step), 6, 6);
  ctx.fillRect(cx + 2, y + h - 6 + Math.max(0, -step), 6, 6);
  ctx.fillStyle = flash ? "#fff" : "#b8c2cc";
  rr(ctx, x + 2, y + 12, w - 4, h - 17, 4);
  ctx.fill();
  ctx.fillStyle = flash ? "#fff" : "#9aa5b1";
  rr(ctx, x + 4, y + 1, w - 8, 13, 3);
  ctx.fill();
  ctx.fillStyle = charging ? (Math.sin(t * 30) > 0 ? "#fff200" : "#ff5a36") : "#e8392b";
  rr(ctx, x + 6 + (dir > 0 ? 3 : 0), y + 4, w - 15, 6, 2);
  ctx.fill();
  ctx.strokeStyle = "#666";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx, y + 1);
  ctx.lineTo(cx, y - 6);
  ctx.stroke();
  circle(ctx, cx, y - 7, 3, Math.sin(t * 6) > 0 ? "#ff4d4d" : "#7d1f1f");
  ctx.fillStyle = "#f0c419";
  ctx.fillRect(cx - 5, y + 18, 4, 4);
  ctx.fillStyle = "#4bc0ff";
  ctx.fillRect(cx + 1, y + 18, 4, 4);
  ctx.fillStyle = "#7d8791";
  ctx.fillRect(cx + dir * 9 - 2, y + 15, 4, 11);
}

export function drawFlyer(ctx: Ctx, x: number, y: number, w: number, h: number, t: number, dir: number, theme: ThemeId, flash: boolean): void {
  const cx = x + w / 2;
  const cy = y + h / 2;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(dir, 1);
  if (theme === "jungle" || theme === "river") {
    // parrot
    const flap = Math.sin(t * 18) * 0.9;
    ctx.fillStyle = flash ? "#fff" : "#e23b2f";
    ctx.beginPath();
    ctx.ellipse(0, 0, 14, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    circle(ctx, 12, -4, 7, flash ? "#fff" : "#e23b2f");
    ctx.fillStyle = "#f6c93b";
    ctx.beginPath();
    ctx.moveTo(17, -5);
    ctx.lineTo(24, -1);
    ctx.lineTo(17, 1);
    ctx.fill();
    circle(ctx, 14, -6, 2, "#fff");
    circle(ctx, 14.6, -6, 1, "#000");
    ctx.fillStyle = "#2f7de1";
    ctx.beginPath();
    ctx.moveTo(-14, 0);
    ctx.lineTo(-26, -3);
    ctx.lineTo(-24, 4);
    ctx.fill();
    ctx.fillStyle = "#2fa84f";
    ctx.beginPath();
    ctx.moveTo(-4, -2);
    ctx.lineTo(4, -2);
    ctx.lineTo(-2, -2 - 16 * flap);
    ctx.fill();
  } else if (theme === "storm") {
    const g = flash ? "#fff" : "#5b5478";
    circle(ctx, -8, 2, 9, g);
    circle(ctx, 4, -2, 11, g);
    circle(ctx, 13, 3, 8, g);
    ctx.fillStyle = g;
    ctx.fillRect(-12, 2, 26, 9);
    circle(ctx, 0, 0, 3, "#fff");
    circle(ctx, 8, 0, 3, "#fff");
    circle(ctx, 1, 0.5, 1.5, "#000");
    circle(ctx, 9, 0.5, 1.5, "#000");
  } else {
    // toy jet
    ctx.fillStyle = flash ? "#fff" : "#5d6470";
    ctx.beginPath();
    ctx.moveTo(22, 0);
    ctx.lineTo(10, -4);
    ctx.lineTo(-18, -4);
    ctx.lineTo(-22, 3);
    ctx.lineTo(10, 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = flash ? "#fff" : "#474d57";
    ctx.beginPath();
    ctx.moveTo(4, 0);
    ctx.lineTo(-14, 10);
    ctx.lineTo(-8, 0);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-12, -3);
    ctx.lineTo(-20, -12);
    ctx.lineTo(-16, -3);
    ctx.fill();
    ctx.fillStyle = "#eee";
    ctx.beginPath();
    ctx.moveTo(22, 0);
    ctx.lineTo(28, 0.5);
    ctx.lineTo(21, 2);
    ctx.fill();
    ctx.fillStyle = "#8fd3ff";
    rr(ctx, 4, -7, 9, 4, 2);
    ctx.fill();
    ctx.fillStyle = "#e33";
    ctx.fillRect(-10, 6, 5, 3);
    // engine flame
    ctx.fillStyle = Math.sin(t * 40) > 0 ? "#ffb347" : "#ff6b35";
    ctx.beginPath();
    ctx.moveTo(-22, -1);
    ctx.lineTo(-30 - Math.random() * 4, 1);
    ctx.lineTo(-22, 3);
    ctx.fill();
  }
  ctx.restore();
}

export function drawMonkey(ctx: Ctx, x: number, y: number, w: number, h: number, t: number, dir: number, flash: boolean, throwing: boolean): void {
  const cx = x + w / 2;
  const cy = y + h / 2;
  ctx.strokeStyle = "#6b3f1f";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx - dir * 10, cy + 8);
  ctx.quadraticCurveTo(cx - dir * 22, cy + Math.sin(t * 3) * 6, cx - dir * 16, cy - 10);
  ctx.stroke();
  const body = flash ? "#fff" : "#8a5228";
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 6, 10, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  circle(ctx, cx - 9, cy - 8, 4.5, body);
  circle(ctx, cx + 9, cy - 8, 4.5, body);
  circle(ctx, cx, cy - 6, 10, body);
  ctx.fillStyle = "#e7c39a";
  ctx.beginPath();
  ctx.ellipse(cx + dir * 2, cy - 4, 7, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  circle(ctx, cx - 3 + dir * 2, cy - 7, 1.6, "#222");
  circle(ctx, cx + 3 + dir * 2, cy - 7, 1.6, "#222");
  ctx.strokeStyle = "#5a3418";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(cx + dir * 2, cy - 3, 3, 0.2, Math.PI - 0.2);
  ctx.stroke();
  // throwing arm with coconut
  const arm = throwing ? 2.8 : 0.6 + Math.sin(t * 4) * 0.1;
  const [hx, hy] = limb(ctx, cx + dir * 6, cy + 2, 10, 4, arm * dir, body);
  if (throwing) circle(ctx, hx, hy, 5, "#6b4a2b");
}

export function drawFrog(ctx: Ctx, x: number, y: number, w: number, h: number, t: number, dir: number, flash: boolean, airborne: boolean): void {
  const cx = x + w / 2;
  const by = y + h;
  const c = flash ? "#fff" : "#4caf50";
  ctx.fillStyle = flash ? "#fff" : "#388e3c";
  if (airborne) {
    ctx.fillRect(cx - 12, by - 6, 6, 8);
    ctx.fillRect(cx + 6, by - 6, 6, 8);
  } else {
    ctx.beginPath();
    ctx.ellipse(cx - 9, by - 3, 6, 3, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 9, by - 3, 6, 3, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = c;
  ctx.beginPath();
  ctx.ellipse(cx, by - 9, 13, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  circle(ctx, cx - 6, by - 17, 5, c);
  circle(ctx, cx + 6, by - 17, 5, c);
  circle(ctx, cx - 6 + dir, by - 17, 3, "#fff");
  circle(ctx, cx + 6 + dir, by - 17, 3, "#fff");
  circle(ctx, cx - 5.5 + dir * 1.5, by - 17, 1.5, "#000");
  circle(ctx, cx + 6.5 + dir * 1.5, by - 17, 1.5, "#000");
  ctx.fillStyle = "#c5e1a5";
  ctx.beginPath();
  ctx.ellipse(cx, by - 6, 8, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#1b5e20";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx, by - 12, 5, 0.3, Math.PI - 0.3);
  ctx.stroke();
  void t;
}

export interface BossDrawState {
  x: number;
  y: number;
  w: number;
  h: number;
  t: number;
  flash: number;
  hp: number;
  maxHp: number;
  dead: boolean;
  deadT: number;
  diving: boolean;
}

export function drawBoss(ctx: Ctx, b: BossDrawState, lookX: number, lookY: number): void {
  const cx = b.x + b.w / 2;
  const cy = b.y + b.h / 2;
  ctx.save();
  if (b.dead) {
    ctx.globalAlpha = Math.max(0, 1 - b.deadT / 2.2);
    ctx.translate((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8);
  }
  const angry = b.hp / b.maxHp < 0.34;
  const base = b.flash > 0 ? "#ffffff" : angry ? "#4a2f5e" : b.diving ? "#3b3456" : "#5b5478";
  const under = b.flash > 0 ? "#eeeeee" : angry ? "#33203f" : "#433d5c";
  // crown of lightning
  ctx.fillStyle = "#ffe14d";
  for (let i = -2; i <= 2; i++) {
    const bx = cx + i * 22;
    const by = b.y + 8 + Math.abs(i) * 6;
    ctx.beginPath();
    ctx.moveTo(bx - 6, by);
    ctx.lineTo(bx + 2, by - 26 + Math.sin(b.t * 6 + i) * 3);
    ctx.lineTo(bx, by - 10);
    ctx.lineTo(bx + 7, by - 12);
    ctx.lineTo(bx - 2, by + 8);
    ctx.lineTo(bx, by - 2);
    ctx.closePath();
    ctx.fill();
  }
  // body puffs
  const puffs: [number, number, number][] = [
    [-55, 12, 30],
    [-28, -8, 38],
    [8, -16, 44],
    [44, -4, 36],
    [64, 14, 28],
    [-2, 18, 40],
    [36, 22, 30],
    [-40, 24, 26],
  ];
  for (const [px, py, r] of puffs) circle(ctx, cx + px, cy + py + Math.sin(b.t * 2 + px) * 2, r, under);
  for (const [px, py, r] of puffs) circle(ctx, cx + px, cy + py - 5 + Math.sin(b.t * 2 + px) * 2, r - 4, base);
  // eyes
  const dx = Math.max(-1, Math.min(1, (lookX - cx) / 300));
  const dy = Math.max(-1, Math.min(1, (lookY - cy) / 300));
  for (const ex of [-22, 22]) {
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.ellipse(cx + ex, cy - 4, 13, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    if (b.dead) {
      ctx.strokeStyle = "#222";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx + ex - 6, cy - 10);
      ctx.lineTo(cx + ex + 6, cy + 2);
      ctx.moveTo(cx + ex + 6, cy - 10);
      ctx.lineTo(cx + ex - 6, cy + 2);
      ctx.stroke();
    } else {
      circle(ctx, cx + ex + dx * 5, cy - 2 + dy * 6, 6, angry ? "#c0182b" : "#222");
      circle(ctx, cx + ex + dx * 5 + 2, cy - 5 + dy * 6, 2, "#fff");
    }
  }
  // brows
  ctx.strokeStyle = "#1d1830";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(cx - 36, cy - 26);
  ctx.lineTo(cx - 10, cy - 18 + (angry ? 4 : 0));
  ctx.moveTo(cx + 36, cy - 26);
  ctx.lineTo(cx + 10, cy - 18 + (angry ? 4 : 0));
  ctx.stroke();
  // mouth
  ctx.strokeStyle = "#1d1830";
  ctx.lineWidth = 4;
  ctx.beginPath();
  if (b.dead) {
    ctx.arc(cx, cy + 30, 10, Math.PI + 0.3, -0.3);
  } else {
    ctx.moveTo(cx - 20, cy + 22);
    for (let i = 0; i < 6; i++) ctx.lineTo(cx - 20 + (i + 1) * (40 / 6), cy + 22 + (i % 2 === 0 ? -6 : 0));
  }
  ctx.stroke();
  ctx.restore();
}

/* ------------------------------------------------------------------ tiles */

interface Palette {
  ground: string;
  groundTop: string;
  groundEdge: string;
  speck: string;
  block: string;
  blockEdge: string;
  plank: string;
  plankEdge: string;
  ladder: string;
  spike: string;
}

const PAL: Record<ThemeId, Palette> = {
  home: {
    ground: "#e6dccd",
    groundTop: "#b89f86",
    groundEdge: "#cfc2ae",
    speck: "#d9ccb9",
    block: "#fbfaf7",
    blockEdge: "#c9c0b1",
    plank: "#ffffff",
    plankEdge: "#b8ad9c",
    ladder: "#ffffff",
    spike: "#e0453a",
  },
  toys: {
    ground: "#4f6fc6",
    groundTop: "#7593e6",
    groundEdge: "#3b58a6",
    speck: "#6684d6",
    block: "#e3342f",
    blockEdge: "#a52420",
    plank: "#f6c93b",
    plankEdge: "#c99a1c",
    ladder: "#c98a4b",
    spike: "#e3342f",
  },
  river: {
    ground: "#9b4f31",
    groundTop: "#5fa83a",
    groundEdge: "#7d3d25",
    speck: "#b0603d",
    block: "#a8743d",
    blockEdge: "#7a5128",
    plank: "#8a5a2b",
    plankEdge: "#5e3c1b",
    ladder: "#8a5a2b",
    spike: "#8d8f96",
  },
  jungle: {
    ground: "#c98a4b",
    groundTop: "#4fae38",
    groundEdge: "#a66d36",
    speck: "#d89c5d",
    block: "#7a4f2a",
    blockEdge: "#553519",
    plank: "#6b4423",
    plankEdge: "#462b14",
    ladder: "#3f9a35",
    spike: "#2f6b2a",
  },
  storm: {
    ground: "#3a3150",
    groundTop: "#6a5a92",
    groundEdge: "#2a2340",
    speck: "#4a3f66",
    block: "#4a4066",
    blockEdge: "#2f2846",
    plank: "#b3afcc",
    plankEdge: "#8581a3",
    ladder: "#999",
    spike: "#a678ff",
  },
};

function drawGroundTile(ctx: Ctx, theme: ThemeId, p: Palette, x: number, y: number, tx: number, ty: number, top: boolean): void {
  ctx.fillStyle = p.ground;
  ctx.fillRect(x, y, TILE, TILE);
  if (theme === "home") {
    ctx.strokeStyle = p.groundEdge;
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, TILE - 1, TILE - 1);
    if (hash2(tx, ty) > 0.6) {
      ctx.strokeStyle = "rgba(160,140,120,0.25)";
      ctx.beginPath();
      ctx.moveTo(x + 4, y + 8 + hash2(ty, tx) * 16);
      ctx.quadraticCurveTo(x + 16, y + 4, x + 28, y + 20);
      ctx.stroke();
    }
    if (top) {
      ctx.fillStyle = p.groundTop;
      ctx.fillRect(x, y, TILE, 5);
    }
    return;
  }
  // speckles
  ctx.fillStyle = p.speck;
  for (let i = 0; i < 3; i++) {
    const hx = hash2(tx * 3 + i, ty);
    const hy = hash2(ty * 5 + i, tx);
    ctx.fillRect(x + hx * 26 + 2, y + hy * 24 + 6, 4, 3);
  }
  if (theme === "toys") {
    ctx.strokeStyle = p.groundEdge;
    ctx.strokeRect(x + 0.5, y + 0.5, TILE - 1, TILE - 1);
  }
  if (top) {
    ctx.fillStyle = p.groundTop;
    ctx.fillRect(x, y, TILE, theme === "toys" ? 6 : 8);
    if (theme === "river" || theme === "jungle") {
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const gx = x + i * 7 + hash2(tx, i) * 4;
        ctx.moveTo(gx, y + 1);
        ctx.lineTo(gx + 2, y - 5 - hash2(i, tx) * 3);
        ctx.lineTo(gx + 4, y + 1);
      }
      ctx.fill();
      ctx.fillStyle = "rgba(0,0,0,0.15)";
      ctx.fillRect(x, y + 8, TILE, 2);
    }
  }
}

function drawBlockTile(ctx: Ctx, theme: ThemeId, p: Palette, x: number, y: number, tx: number, ty: number, top: boolean): void {
  if (theme === "toys") {
    const c = BRICK_COLORS[Math.floor(hash2(tx, ty) * BRICK_COLORS.length)];
    ctx.fillStyle = c;
    ctx.fillRect(x, y, TILE, TILE);
    ctx.fillStyle = "rgba(255,255,255,0.25)";
    ctx.fillRect(x + 2, y + 2, TILE - 4, 4);
    ctx.fillStyle = "rgba(0,0,0,0.22)";
    ctx.fillRect(x, y + TILE - 4, TILE, 4);
    ctx.fillRect(x + TILE - 2, y, 2, TILE);
    if (top) {
      ctx.fillStyle = c;
      rr(ctx, x + 4, y - 5, 9, 6, 2);
      ctx.fill();
      rr(ctx, x + 19, y - 5, 9, 6, 2);
      ctx.fill();
    }
    return;
  }
  ctx.fillStyle = p.block;
  ctx.fillRect(x, y, TILE, TILE);
  ctx.strokeStyle = p.blockEdge;
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, TILE - 2, TILE - 2);
  if (theme === "river") {
    ctx.beginPath();
    ctx.moveTo(x + 3, y + 3);
    ctx.lineTo(x + TILE - 3, y + TILE - 3);
    ctx.moveTo(x + TILE - 3, y + 3);
    ctx.lineTo(x + 3, y + TILE - 3);
    ctx.stroke();
  } else if (theme === "jungle") {
    ctx.strokeStyle = "rgba(0,0,0,0.25)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x, y + 10);
    ctx.lineTo(x + TILE, y + 10);
    ctx.moveTo(x, y + 22);
    ctx.lineTo(x + TILE, y + 22);
    ctx.stroke();
    if (top) {
      ctx.fillStyle = "#4fae38";
      ctx.fillRect(x, y, TILE, 5);
    }
  } else if (theme === "home") {
    ctx.fillStyle = "rgba(0,0,0,0.06)";
    ctx.fillRect(x + 2, y + TILE - 8, TILE - 4, 6);
  } else if (theme === "storm") {
    ctx.strokeStyle = "rgba(255,255,255,0.08)";
    ctx.beginPath();
    ctx.moveTo(x + 6, y + 6);
    ctx.lineTo(x + 14, y + 16);
    ctx.lineTo(x + 10, y + 26);
    ctx.stroke();
  }
}

function drawPlankTile(ctx: Ctx, theme: ThemeId, p: Palette, x: number, y: number, tx: number, ty: number): void {
  if (theme === "toys") {
    const c = BRICK_COLORS[Math.floor(hash2(tx, ty) * BRICK_COLORS.length)];
    ctx.fillStyle = c;
    ctx.fillRect(x, y, TILE, 10);
    rr(ctx, x + 4, y - 4, 9, 5, 2);
    ctx.fill();
    rr(ctx, x + 19, y - 4, 9, 5, 2);
    ctx.fill();
    ctx.fillStyle = "rgba(0,0,0,0.2)";
    ctx.fillRect(x, y + 7, TILE, 3);
    return;
  }
  if (theme === "storm") {
    circle(ctx, x + 8, y + 6, 8, p.plankEdge);
    circle(ctx, x + 22, y + 5, 9, p.plankEdge);
    circle(ctx, x + 8, y + 4, 7, p.plank);
    circle(ctx, x + 22, y + 3, 8, p.plank);
    return;
  }
  ctx.fillStyle = p.plankEdge;
  ctx.fillRect(x, y, TILE, 11);
  ctx.fillStyle = p.plank;
  ctx.fillRect(x, y, TILE, 8);
  if (theme === "home") {
    ctx.fillStyle = "rgba(0,0,0,0.08)";
    ctx.fillRect(x, y + 11, TILE, 4);
  } else {
    ctx.fillStyle = "rgba(0,0,0,0.25)";
    ctx.fillRect(x + 4, y + 3, 2, 2);
    ctx.fillRect(x + TILE - 6, y + 3, 2, 2);
  }
}

function drawLadderTile(ctx: Ctx, theme: ThemeId, p: Palette, x: number, y: number, ty: number, t: number): void {
  if (theme === "jungle") {
    ctx.strokeStyle = p.ladder;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x + 16 + Math.sin(ty * 1.3 + t) * 2, y);
    ctx.quadraticCurveTo(x + 10, y + 16, x + 16 + Math.sin((ty + 1) * 1.3 + t) * 2, y + TILE);
    ctx.stroke();
    ctx.fillStyle = "#58c24a";
    ctx.beginPath();
    ctx.ellipse(x + 8, y + 10, 7, 3.5, -0.5, 0, Math.PI * 2);
    ctx.ellipse(x + 24, y + 24, 7, 3.5, 0.5, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  if (theme === "home") {
    // white window security bars (like the ones in the photos)
    ctx.fillStyle = "rgba(170,205,235,0.35)";
    ctx.fillRect(x + 3, y, TILE - 6, TILE);
    ctx.fillStyle = p.ladder;
    ctx.fillRect(x + 1, y, 4, TILE);
    ctx.fillRect(x + TILE - 5, y, 4, TILE);
    ctx.fillRect(x + 1, y + 6, TILE - 2, 4);
    ctx.fillRect(x + 1, y + 22, TILE - 2, 4);
    ctx.fillStyle = "rgba(0,0,0,0.12)";
    ctx.fillRect(x + 1, y + 10, TILE - 2, 1.5);
    ctx.fillRect(x + 1, y + 26, TILE - 2, 1.5);
    return;
  }
  ctx.fillStyle = p.ladder;
  ctx.fillRect(x + 4, y, 4, TILE);
  ctx.fillRect(x + TILE - 8, y, 4, TILE);
  ctx.fillRect(x + 4, y + 8, TILE - 8, 3);
  ctx.fillRect(x + 4, y + 24, TILE - 8, 3);
}

function drawSpikeTile(ctx: Ctx, theme: ThemeId, p: Palette, x: number, y: number, tx: number): void {
  if (theme === "river") {
    ctx.fillStyle = "#6f7279";
    ctx.beginPath();
    ctx.ellipse(x + 16, y + 26, 15, 10, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = p.spike;
    ctx.beginPath();
    ctx.ellipse(x + 14, y + 26, 11, 13, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.25)";
    ctx.beginPath();
    ctx.ellipse(x + 10, y + 19, 4, 2, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#555";
    ctx.fillRect(x, y + 26, TILE, 6);
    return;
  }
  if (theme === "jungle") {
    ctx.fillStyle = "#2f6b2a";
    ctx.beginPath();
    ctx.ellipse(x + 16, y + 26, 16, 10, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = "#e8e0c0";
    for (let i = 0; i < 4; i++) {
      const sx = x + 4 + i * 8;
      ctx.beginPath();
      ctx.moveTo(sx - 2, y + 20);
      ctx.lineTo(sx, y + 10 + (i % 2) * 4);
      ctx.lineTo(sx + 2, y + 20);
      ctx.fill();
    }
    ctx.fillStyle = "#2f6b2a";
    ctx.fillRect(x, y + 26, TILE, 6);
    return;
  }
  const colors = theme === "storm" ? ["#a678ff", "#7f56d9"] : [BRICK_COLORS[tx % BRICK_COLORS.length], "rgba(0,0,0,0.25)"];
  for (let i = 0; i < 2; i++) {
    const sx = x + i * 16;
    ctx.fillStyle = colors[0];
    ctx.beginPath();
    ctx.moveTo(sx + 1, y + TILE);
    ctx.lineTo(sx + 8, y + 12);
    ctx.lineTo(sx + 15, y + TILE);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = colors[1];
    ctx.beginPath();
    ctx.moveTo(sx + 8, y + 12);
    ctx.lineTo(sx + 15, y + TILE);
    ctx.lineTo(sx + 9, y + TILE);
    ctx.closePath();
    ctx.fill();
  }
}

function drawWaterTile(ctx: Ctx, x: number, y: number, t: number, top: boolean): void {
  ctx.fillStyle = "rgba(92,140,170,0.9)";
  ctx.fillRect(x, y + 8, TILE, TILE - 8);
  if (top) {
    ctx.fillStyle = "rgba(160,200,225,0.95)";
    ctx.beginPath();
    ctx.moveTo(x, y + 10);
    for (let i = 0; i <= 8; i++) ctx.lineTo(x + i * 4, y + 8 + Math.sin(t * 4 + (x + i * 4) * 0.15) * 2.5);
    ctx.lineTo(x + TILE, y + 14);
    ctx.lineTo(x, y + 14);
    ctx.fill();
  }
}

function drawCrumbleTile(ctx: Ctx, x: number, y: number, shaking: boolean, t: number): void {
  const ox = shaking ? Math.sin(t * 80) * 1.8 : 0;
  ctx.fillStyle = "#c99a62";
  ctx.fillRect(x + ox, y, TILE, TILE * 0.6);
  ctx.fillStyle = "#a87b45";
  ctx.fillRect(x + ox, y + TILE * 0.6 - 3, TILE, 3);
  ctx.strokeStyle = "#7d5a30";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x + ox + 0.75, y + 0.75, TILE - 1.5, TILE * 0.6 - 1.5);
  ctx.beginPath();
  ctx.moveTo(x + ox + 6, y + 2);
  ctx.lineTo(x + ox + 12, y + 9);
  ctx.lineTo(x + ox + 9, y + 16);
  ctx.stroke();
  // crayon scribble, like the cardboard-box car
  ctx.strokeStyle = "rgba(160,40,40,0.5)";
  ctx.beginPath();
  ctx.arc(x + ox + 22, y + 9, 4, 0, Math.PI * 1.6);
  ctx.stroke();
}

/**
 * Levels narrower than a wide screen are centred; the space beside them is
 * solid (Level.get treats it so), so paint it as solid ground walls.
 */
export function drawLevelSides(ctx: Ctx, level: Level, theme: ThemeId, camX: number, camY: number): void {
  const p = PAL[theme];
  const top = camY - 2;
  const h = VIEW_H + 4;
  const right = level.pxW;
  const paint = (x: number, w: number, edgeX: number) => {
    if (w <= 0) return;
    ctx.fillStyle = p.ground;
    ctx.fillRect(x, top, w, h);
    ctx.fillStyle = "rgba(20,16,40,0.28)";
    ctx.fillRect(x, top, w, h);
    ctx.fillStyle = p.groundEdge;
    ctx.fillRect(edgeX, top, 6, h);
  };
  if (camX < 0) paint(camX - 2, -camX + 2, -6);
  if (camX + VIEW_W > right) paint(right, camX + VIEW_W - right + 2, right);
}

export function drawTiles(ctx: Ctx, level: Level, theme: ThemeId, camX: number, camY: number, t: number): void {
  const p = PAL[theme];
  const x0 = Math.max(0, Math.floor(camX / TILE) - 1);
  const x1 = Math.min(level.w - 1, Math.floor((camX + VIEW_W) / TILE) + 1);
  const y0 = Math.max(0, Math.floor(camY / TILE) - 1);
  const y1 = Math.min(level.h - 1, Math.floor((camY + VIEW_H) / TILE) + 1);
  for (let ty = y0; ty <= y1; ty++) {
    for (let tx = x0; tx <= x1; tx++) {
      const tt = level.tiles[ty * level.w + tx];
      if (!tt) continue;
      const x = tx * TILE;
      const y = ty * TILE;
      const above = level.get(tx, ty - 1);
      const topExposed = above !== T.SOLID && above !== T.BLOCK;
      switch (tt) {
        case T.SOLID:
          drawGroundTile(ctx, theme, p, x, y, tx, ty, topExposed);
          break;
        case T.BLOCK:
          drawBlockTile(ctx, theme, p, x, y, tx, ty, topExposed);
          break;
        case T.ONEWAY:
          drawPlankTile(ctx, theme, p, x, y, tx, ty);
          break;
        case T.LADDER:
          drawLadderTile(ctx, theme, p, x, y, ty, t);
          break;
        case T.SPIKE:
          drawSpikeTile(ctx, theme, p, x, y, tx);
          break;
        case T.WATER:
          drawWaterTile(ctx, x, y, t, above !== T.WATER);
          break;
        case T.CRUMBLE: {
          const c = level.crumbleAt(tx, ty);
          if (c?.state === 2) {
            ctx.strokeStyle = "rgba(125,90,48,0.35)";
            ctx.setLineDash([4, 4]);
            ctx.strokeRect(x + 1, y + 1, TILE - 2, TILE * 0.6 - 2);
            ctx.setLineDash([]);
          } else drawCrumbleTile(ctx, x, y, c?.state === 1, t);
          break;
        }
      }
    }
  }
}

export function drawPlatform(ctx: Ctx, theme: ThemeId, x: number, y: number, w: number): void {
  const p = PAL[theme];
  if (theme === "jungle") {
    // big leaf
    ctx.fillStyle = "#3e9b36";
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + 6, w / 2 + 6, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#2b6e26";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 4, y + 6);
    ctx.lineTo(x + w + 4, y + 6);
    ctx.stroke();
    return;
  }
  if (theme === "toys") {
    for (let i = 0; i < w / TILE; i++) drawPlankTile(ctx, theme, p, x + i * TILE, y, i + 7, 3);
    return;
  }
  ctx.fillStyle = p.plankEdge;
  rr(ctx, x, y, w, 14, 4);
  ctx.fill();
  ctx.fillStyle = theme === "home" ? "#ffffff" : p.plank;
  rr(ctx, x, y, w, 10, 4);
  ctx.fill();
  ctx.fillStyle = "rgba(0,0,0,0.2)";
  for (let i = 8; i < w; i += 24) ctx.fillRect(x + i, y + 4, 3, 3);
}

export function drawSpring(ctx: Ctx, x: number, y: number, squash: number): void {
  const h = 20 - squash * 10;
  const by = y + 32;
  ctx.fillStyle = "#555";
  rr(ctx, x + 4, by - 5, 24, 5, 2);
  ctx.fill();
  ctx.strokeStyle = "#c0c0c0";
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i <= 4; i++) {
    const yy = by - 5 - (h - 6) * (i / 4);
    ctx.lineTo(x + (i % 2 === 0 ? 9 : 23), yy);
  }
  ctx.stroke();
  ctx.fillStyle = "#e3342f";
  rr(ctx, x + 2, by - h - 4, 28, 6, 3);
  ctx.fill();
}

export function drawFlag(ctx: Ctx, x: number, y: number, t: number): void {
  // x,y = base of pole (center bottom of the tile)
  ctx.fillStyle = "#d7d7d7";
  ctx.fillRect(x - 2, y - 96, 4, 96);
  circle(ctx, x, y - 98, 5, "#ffd34d");
  ctx.fillStyle = "#e3342f";
  ctx.beginPath();
  ctx.moveTo(x + 2, y - 92);
  for (let i = 0; i <= 10; i++) {
    const fx = x + 2 + i * 4.4;
    ctx.lineTo(fx, y - 92 + Math.sin(t * 6 - i * 0.6) * 3 * (i / 10));
  }
  for (let i = 10; i >= 0; i--) {
    const fx = x + 2 + i * 4.4;
    ctx.lineTo(fx, y - 64 + Math.sin(t * 6 - i * 0.6) * 3 * (i / 10));
  }
  ctx.closePath();
  ctx.fill();
  drawHeart(ctx, x + 24, y - 79 + Math.sin(t * 6 - 5 * 0.6) * 1.5, 7, "#fff");
  ctx.fillStyle = "#8a6d4c";
  rr(ctx, x - 12, y - 6, 24, 6, 2);
  ctx.fill();
}

/* ------------------------------------------------------------ backgrounds */

function cloud(ctx: Ctx, x: number, y: number, s: number, fill: string, shade?: string): void {
  if (shade) {
    circle(ctx, x, y + 6 * s, 26 * s, shade);
    circle(ctx, x + 30 * s, y - 4 * s + 6 * s, 34 * s, shade);
    circle(ctx, x + 64 * s, y + 6 * s, 24 * s, shade);
  }
  circle(ctx, x, y, 26 * s, fill);
  circle(ctx, x + 30 * s, y - 10 * s, 34 * s, fill);
  circle(ctx, x + 64 * s, y, 24 * s, fill);
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, 64 * s, 22 * s);
}

function wrap(v: number, period: number): number {
  return ((v % period) + period) % period;
}

function leaf(ctx: Ctx, x: number, y: number, len: number, ang: number, color: string): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(len / 2, 0, len / 2, len / 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,0.15)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(len, 0);
  ctx.stroke();
  ctx.restore();
}

export function drawBackground(ctx: Ctx, theme: ThemeId, camX: number, camY: number, t: number, flash: number): void {
  const W = VIEW_W;
  const H = VIEW_H;
  if (theme === "home") {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#f3ebe0");
    g.addColorStop(1, "#e2d5c3");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // tall windows with bars, parallax
    const px = camX * 0.3;
    const py = camY * 0.3;
    for (let i = -1; i < Math.ceil(W / 360) + 1; i++) {
      const wx = i * 360 - wrap(px, 360) + 60;
      for (let j = -1; j < 3; j++) {
        const wy = j * 420 - wrap(py, 420) + 40;
        const sky = ctx.createLinearGradient(0, wy, 0, wy + 300);
        sky.addColorStop(0, "#9fd0f5");
        sky.addColorStop(1, "#e3f2fc");
        ctx.fillStyle = "#fdfcfa";
        ctx.fillRect(wx - 10, wy - 10, 220, 320);
        ctx.fillStyle = sky;
        ctx.fillRect(wx, wy, 200, 300);
        cloud(ctx, wx + 40 + Math.sin(t * 0.2 + i) * 20, wy + 80, 0.6, "rgba(255,255,255,0.9)");
        ctx.fillStyle = "#ffffff";
        for (let k = 0; k < 10; k++) ctx.fillRect(wx, wy + 15 + k * 30, 200, 5);
        ctx.fillRect(wx + 97, wy, 6, 300);
      }
    }
    // soft light rays
    ctx.fillStyle = "rgba(255,250,230,0.18)";
    ctx.beginPath();
    ctx.moveTo(100, 0);
    ctx.lineTo(260, 0);
    ctx.lineTo(560, H);
    ctx.lineTo(320, H);
    ctx.fill();
    return;
  }
  if (theme === "toys") {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#fbe3ec");
    g.addColorStop(1, "#f4d0de");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    const px = camX * 0.15;
    ctx.fillStyle = "rgba(255,255,255,0.5)";
    const cols = Math.ceil((W + 120) / 60);
    for (let i = 0; i < cols; i++) {
      for (let j = 0; j < 10; j++) {
        circle(ctx, wrap(i * 60 + (j % 2) * 30 - px, cols * 60) - 60, j * 60 + 20, 5, "rgba(255,255,255,0.55)");
      }
    }
    // kid drawings on the wall (dino + house)
    const px2 = camX * 0.35;
    for (let i = 0; i < 4; i++) {
      const fx = wrap(i * 420 - px2, 1680) - 200;
      ctx.fillStyle = "#fff";
      ctx.fillRect(fx, 90, 110, 80);
      ctx.strokeStyle = "#d9c7b0";
      ctx.lineWidth = 3;
      ctx.strokeRect(fx, 90, 110, 80);
      if (i % 2 === 0) {
        ctx.fillStyle = "#7cc36b";
        ctx.beginPath();
        ctx.ellipse(fx + 55, 140, 26, 14, 0, 0, Math.PI * 2);
        ctx.fill();
        circle(ctx, fx + 82, 122, 9, "#7cc36b");
        ctx.fillRect(fx + 40, 148, 6, 14);
        ctx.fillRect(fx + 62, 148, 6, 14);
        circle(ctx, fx + 85, 120, 2, "#222");
      } else {
        ctx.fillStyle = "#6fb3e6";
        ctx.fillRect(fx + 30, 130, 50, 32);
        ctx.fillStyle = "#e0533f";
        ctx.beginPath();
        ctx.moveTo(fx + 24, 132);
        ctx.lineTo(fx + 55, 104);
        ctx.lineTo(fx + 86, 132);
        ctx.fill();
        ctx.fillStyle = "#f6c93b";
        ctx.fillRect(fx + 48, 144, 12, 18);
      }
    }
    // giant soft toy blocks
    const px3 = camX * 0.55;
    for (let i = 0; i < 8; i++) {
      const bx = wrap(i * 260 - px3, 2080) - 200;
      const c = BRICK_COLORS[i % BRICK_COLORS.length];
      ctx.globalAlpha = 0.28;
      ctx.fillStyle = c;
      const bh = 80 + (i % 3) * 50;
      ctx.fillRect(bx, H - 70 - bh, 120, bh);
      rr(ctx, bx + 14, H - 84 - bh, 30, 16, 5);
      ctx.fill();
      rr(ctx, bx + 76, H - 84 - bh, 30, 16, 5);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    return;
  }
  if (theme === "river") {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#56688a");
    g.addColorStop(0.45, "#a8b6ca");
    g.addColorStop(0.62, "#f1d8ac");
    g.addColorStop(0.72, "#c9cfd6");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // sun glow
    const sg = ctx.createRadialGradient(720, 150, 10, 720, 150, 200);
    sg.addColorStop(0, "rgba(255,240,200,0.9)");
    sg.addColorStop(1, "rgba(255,240,200,0)");
    ctx.fillStyle = sg;
    ctx.fillRect(0, 0, W, H);
    // dramatic clouds
    const px = camX * 0.08;
    for (let i = 0; i < 7; i++) {
      const cx = wrap(i * 230 - px - t * 6, 1610) - 200;
      cloud(ctx, cx, 90 + (i % 3) * 50, 1.3 + (i % 2) * 0.5, "#e9edf2", "#8e9ab0");
    }
    // tree line + bridge
    const px2 = camX * 0.3;
    ctx.fillStyle = "#3f5a3a";
    for (let i = 0; i < 40; i++) {
      const tx = wrap(i * 40 - px2, 1600) - 100;
      circle(ctx, tx, 318 - (i % 3) * 4, 16 + (i % 4) * 3, "#3f5a3a");
    }
    ctx.fillRect(0, 316, W, 12);
    const bx = wrap(-px2 + 200, 1600) - 300;
    ctx.fillStyle = "#cfc6b5";
    ctx.fillRect(bx, 312, 520, 7);
    for (let i = 0; i < 14; i++) ctx.fillRect(bx + i * 40, 318, 5, 12);
    // river
    const rg = ctx.createLinearGradient(0, 326, 0, H);
    rg.addColorStop(0, "#c7b8a2");
    rg.addColorStop(1, "#9c8c78");
    ctx.fillStyle = rg;
    ctx.fillRect(0, 326, W, H - 326);
    const px3 = camX * 0.5;
    ctx.strokeStyle = "rgba(255,255,255,0.35)";
    ctx.lineWidth = 2;
    for (let i = 0; i < 24; i++) {
      const wx = wrap(i * 70 - px3 + t * 20, 1680) - 100;
      const wy = 340 + (i % 6) * 14;
      ctx.beginPath();
      ctx.moveTo(wx, wy);
      ctx.lineTo(wx + 26, wy);
      ctx.stroke();
    }
    // grassy bank
    const px4 = camX * 0.75;
    ctx.fillStyle = "#6f9a4a";
    for (let i = 0; i < 30; i++) {
      const gx = wrap(i * 55 - px4, 1650) - 100;
      ctx.beginPath();
      ctx.moveTo(gx, 400);
      ctx.lineTo(gx + 8, 372 - (i % 4) * 6);
      ctx.lineTo(gx + 16, 400);
      ctx.fill();
    }
    ctx.fillRect(0, 398, W, 20);
    return;
  }
  if (theme === "jungle") {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#4b9be0");
    g.addColorStop(0.6, "#bfe1f6");
    g.addColorStop(1, "#e4f1e0");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    const px = camX * 0.06;
    for (let i = 0; i < 6; i++) cloud(ctx, wrap(i * 280 - px - t * 4, 1680) - 200, 80 + (i % 2) * 60 - camY * 0.05, 1.1, "#ffffff", "#d7e3ee");
    // far palms
    const px2 = camX * 0.25;
    for (let i = 0; i < 10; i++) {
      const tx = wrap(i * 180 - px2, 1800) - 150;
      const by = H - 60 - camY * 0.2;
      ctx.strokeStyle = "#5b7d4a";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(tx, by);
      ctx.quadraticCurveTo(tx + 14, by - 120, tx + 6, by - 220);
      ctx.stroke();
      for (let k = 0; k < 6; k++) leaf(ctx, tx + 6, by - 220, 70, -Math.PI + k * 0.6 + Math.sin(t + i) * 0.05, "#6c9a57");
    }
    // near banana leaves
    const px3 = camX * 0.5;
    for (let i = 0; i < 10; i++) {
      const tx = wrap(i * 210 - px3, 2100) - 200;
      const by = H + 20 - camY * 0.35;
      for (let k = 0; k < 5; k++) leaf(ctx, tx, by - 40, 140 + k * 8, -2.6 + k * 0.42 + Math.sin(t * 0.8 + i + k) * 0.04, k % 2 ? "#3f8f36" : "#4fa843");
    }
    return;
  }
  // storm
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#15112a");
  g.addColorStop(1, "#3e2c5a");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 8; i++) cloud(ctx, wrap(i * 200 - t * 10, 1600) - 200, 60 + (i % 3) * 40, 1.4, "#2b2443", "#1d182f");
  if (flash > 0) {
    ctx.fillStyle = `rgba(230,220,255,${Math.min(0.6, flash)})`;
    ctx.fillRect(0, 0, W, H);
  }
}

export function drawRain(ctx: Ctx, t: number, heavy: boolean): void {
  ctx.strokeStyle = "rgba(190,200,255,0.35)";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  const n = heavy ? 120 : 50;
  for (let i = 0; i < n; i++) {
    const x = wrap(hash2(i, 1) * VIEW_W + t * 80, VIEW_W);
    const y = wrap(hash2(i, 2) * VIEW_H + t * 700, VIEW_H);
    ctx.moveTo(x, y);
    ctx.lineTo(x - 4, y + 14);
  }
  ctx.stroke();
}

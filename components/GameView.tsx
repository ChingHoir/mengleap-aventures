"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { sound } from "@/lib/game/audio";
import { BRO_FACE, DAD_FACE, MOM_FACE, type CharacterDef } from "@/lib/game/characters";
import { setViewWidth, type LevelResult } from "@/lib/game/constants";
import { setCanvasFont } from "@/lib/game/draw";
import { Game } from "@/lib/game/engine";
import { Input, type Action } from "@/lib/game/input";
import type { LevelDef } from "@/lib/game/levels";
import type { SaveData } from "@/lib/game/save";

interface Props {
  level: LevelDef;
  character: CharacterDef;
  save: SaveData;
  onComplete: (r: LevelResult) => void;
  onRestart: () => void;
  onQuit: () => void;
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function TouchButton({ input, action, label, className }: { input: Input; action: Action; label: string; className: string }) {
  const down = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    input.setVirtual(action, true);
  };
  const up = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    input.setVirtual(action, false);
  };
  return (
    <button
      className={`tbtn ${className}`}
      onPointerDown={down}
      onPointerUp={up}
      onPointerCancel={up}
      onLostPointerCapture={up}
      onContextMenu={(e) => e.preventDefault()}
      aria-label={action}
    >
      {label}
    </button>
  );
}

/**
 * Floating virtual joystick (MOBA style). Touch anywhere in the left zone:
 * the stick appears under the thumb and steers left/right (and up/down for
 * ladders and aiming). Let go and it returns to its resting spot.
 */
function Joystick({ input }: { input: Input }) {
  const zoneRef = useRef<HTMLDivElement>(null);
  const baseRef = useRef<HTMLDivElement>(null);
  const knobRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; ox: number; oy: number; r: number } | null>(null);

  const reset = () => {
    drag.current = null;
    input.setStick({});
    const base = baseRef.current;
    const knob = knobRef.current;
    if (base) {
      base.style.left = "";
      base.style.top = "";
      base.style.bottom = "";
      base.classList.remove("active");
    }
    if (knob) knob.style.transform = "";
  };

  useEffect(() => () => input.setStick({}), [input]);

  const onDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (drag.current) return;
    const zone = zoneRef.current;
    const base = baseRef.current;
    if (!zone || !base) return;
    e.preventDefault();
    zone.setPointerCapture?.(e.pointerId);
    const zr = zone.getBoundingClientRect();
    const size = base.offsetWidth;
    const r = size / 2;
    // Keep the whole stick inside the zone.
    const cx = Math.min(Math.max(e.clientX, zr.left + r), zr.right - r);
    const cy = Math.min(Math.max(e.clientY, zr.top + r), zr.bottom - r);
    base.style.left = `${cx - zr.left - r}px`;
    base.style.top = `${cy - zr.top - r}px`;
    base.style.bottom = "auto";
    base.classList.add("active");
    drag.current = { id: e.pointerId, ox: cx, oy: cy, r };
    move(e.clientX, e.clientY);
  };

  const move = (x: number, y: number) => {
    const d = drag.current;
    if (!d) return;
    let dx = x - d.ox;
    let dy = y - d.oy;
    const len = Math.hypot(dx, dy);
    const max = d.r * 0.62;
    if (len > max) {
      dx = (dx / len) * max;
      dy = (dy / len) * max;
    }
    if (knobRef.current) knobRef.current.style.transform = `translate(${dx}px, ${dy}px)`;
    const nx = dx / max;
    const ny = dy / max;
    const live = len > d.r * 0.14;
    input.setStick({
      left: live && nx < -0.3,
      right: live && nx > 0.3,
      up: live && ny < -0.6,
      down: live && ny > 0.6,
    });
  };

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (drag.current?.id !== e.pointerId) return;
    e.preventDefault();
    move(e.clientX, e.clientY);
  };

  const onUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (drag.current?.id !== e.pointerId) return;
    reset();
  };

  return (
    <div
      ref={zoneRef}
      className="stick-zone"
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      onLostPointerCapture={onUp}
      onContextMenu={(e) => e.preventDefault()}
    >
      <div ref={baseRef} className="stick-base" aria-hidden>
        <div ref={knobRef} className="stick-knob" />
      </div>
    </div>
  );
}

const PORTRAIT_PHONE = "(orientation: portrait) and (max-width: 760px)";
let triedAutoFullscreen = false;

async function enterFullscreen(): Promise<void> {
  try {
    if (!document.fullscreenElement) await document.documentElement.requestFullscreen({ navigationUI: "hide" });
    const o = screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> };
    await o.lock?.("landscape").catch(() => {});
  } catch {
    // Not allowed here (e.g. iPhone Safari): the page still fills the screen.
  }
}

export default function GameView({ level, character, save, onComplete, onRestart, onQuit }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<Game | null>(null);
  const [input] = useState(() => new Input());
  const [paused, setPaused] = useState(false);
  const [ready, setReady] = useState(false);
  const [touch, setTouch] = useState(false);
  const [viewW, setViewW] = useState(960);
  const [portrait, setPortrait] = useState(false);
  const [canFullscreen, setCanFullscreen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const onCompleteRef = useRef(onComplete);
  // The save is only read when a run starts (upgrades can't change mid-level).
  const saveRef = useRef(save);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    setTouch(window.matchMedia("(pointer: coarse)").matches || "ontouchstart" in window);
    setCanvasFont(getComputedStyle(document.body).fontFamily);
    setCanFullscreen(!!document.fullscreenEnabled);
  }, []);

  // Fill the whole screen: widen the game's view to the screen's shape.
  useEffect(() => {
    const portraitMq = window.matchMedia(PORTRAIT_PHONE);
    const fit = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      setViewW(setViewWidth(w / h));
      setPortrait(portraitMq.matches);
    };
    const onFs = () => {
      setIsFullscreen(!!document.fullscreenElement);
      fit();
    };
    fit();
    window.addEventListener("resize", fit);
    window.addEventListener("orientationchange", fit);
    document.addEventListener("fullscreenchange", onFs);
    return () => {
      window.removeEventListener("resize", fit);
      window.removeEventListener("orientationchange", fit);
      document.removeEventListener("fullscreenchange", onFs);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    input.attach();
    Promise.all([loadImage(character.face), loadImage(MOM_FACE), loadImage(DAD_FACE), loadImage(BRO_FACE)]).then(([face, mom, dad, bro]) => {
      if (cancelled || !canvasRef.current) return;
      const g = new Game({
        canvas: canvasRef.current,
        def: level,
        character,
        save: saveRef.current,
        input,
        images: { face, mom, dad, bro },
        onComplete: (r) => onCompleteRef.current(r),
        onPauseRequest: () => setPaused(true),
      });
      gameRef.current = g;
      g.start();
      setReady(true);
    });
    return () => {
      cancelled = true;
      input.detach();
      gameRef.current?.stop();
      gameRef.current = null;
    };
  }, [level, character, input]);

  // Hold the game still while a phone is upright (the "turn your phone" card shows).
  const blocked = touch && portrait;
  useEffect(() => {
    gameRef.current?.setPaused(paused || blocked);
  }, [paused, blocked, ready]);

  const toggleFullscreen = () => {
    sound.play("click");
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else void enterFullscreen();
  };

  // On phones, go fullscreen on the first tap (browsers require a tap first).
  const onFirstTap = () => {
    if (!touch || triedAutoFullscreen || !document.fullscreenEnabled) return;
    triedAutoFullscreen = true;
    void enterFullscreen();
  };

  // Resume with Esc / P, and auto-pause when the tab is hidden.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (paused && (e.code === "Escape" || e.code === "KeyP")) {
        e.preventDefault();
        setPaused(false);
      }
    };
    const onVis = () => {
      if (document.hidden) setPaused(true);
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [paused]);

  return (
    <div className={`play-wrap${touch ? " is-touch" : ""}`} onPointerUpCapture={onFirstTap}>
      <div className="stage" style={{ "--view-w": viewW } as CSSProperties}>
        <canvas ref={canvasRef} className="game-canvas" width={960} height={544} />
        {!ready && <div className="stage-loading">Getting ready…</div>}
        <div className="top-btns">
          {canFullscreen && (
            <button className="round-btn" onClick={toggleFullscreen} aria-label={isFullscreen ? "Exit fullscreen" : "Fullscreen"}>
              {isFullscreen ? "⤡" : "⛶"}
            </button>
          )}
          <button
            className="round-btn"
            onClick={() => {
              sound.play("click");
              setPaused(true);
            }}
            aria-label="Pause"
          >
            ⏸
          </button>
        </div>

        {touch && (
          <div className="touch">
            <Joystick input={input} />
            <div className="action-pad">
              <TouchButton input={input} action="throw" label="🧱" className="t-throw" />
              <TouchButton input={input} action="jump" label="⤒" className="t-jump" />
            </div>
          </div>
        )}

        {blocked && (
          <div className="rotate-card">
            <div className="rotate-phone" aria-hidden>
              📱
            </div>
            <h2>Turn your phone sideways</h2>
            <p>The adventure plays best in landscape.</p>
          </div>
        )}

        {paused && (
          <div className="overlay">
            <div className="panel pause-panel">
              <h2>Paused</h2>
              <p className="muted">{level.name}</p>
              <div className="btn-col">
                <button className="btn btn-go" onClick={() => setPaused(false)}>
                  ▶ Resume
                </button>
                <button className="btn" onClick={onRestart}>
                  ↻ Restart level
                </button>
                <button className="btn btn-ghost" onClick={onQuit}>
                  🗺 Back to map
                </button>
              </div>
              <ControlsHelp touch={touch} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function ControlsHelp({ touch = false }: { touch?: boolean }) {
  if (touch) {
    return (
      <div className="controls-help">
        <span>🕹 left stick: move &amp; climb</span>
        <span>⤒ jump</span>
        <span>🧱 throw (stick up aims up)</span>
        <span>stick down + ⤒ drop down</span>
      </div>
    );
  }
  return (
    <div className="controls-help">
      <span>
        <kbd>←</kbd>
        <kbd>→</kbd> move
      </span>
      <span>
        <kbd>Space</kbd>/<kbd>Z</kbd>/<kbd>↑</kbd> jump
      </span>
      <span>
        <kbd>↑</kbd>
        <kbd>↓</kbd> climb
      </span>
      <span>
        <kbd>X</kbd>/<kbd>J</kbd> throw brick
      </span>
      <span>
        <kbd>↓</kbd>+<kbd>Space</kbd> drop down
      </span>
      <span>
        <kbd>Esc</kbd> pause
      </span>
    </div>
  );
}

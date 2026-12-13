"use client";

import { useEffect, useRef, useState } from "react";
import { sound } from "@/lib/game/audio";
import { BRO_FACE, DAD_FACE, MOM_FACE, type CharacterDef } from "@/lib/game/characters";
import type { LevelResult } from "@/lib/game/constants";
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

export default function GameView({ level, character, save, onComplete, onRestart, onQuit }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<Game | null>(null);
  const [input] = useState(() => new Input());
  const [paused, setPaused] = useState(false);
  const [ready, setReady] = useState(false);
  const [touch, setTouch] = useState(false);
  const onCompleteRef = useRef(onComplete);
  // The save is only read when a run starts (upgrades can't change mid-level).
  const saveRef = useRef(save);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    setTouch(window.matchMedia("(pointer: coarse)").matches || "ontouchstart" in window);
    setCanvasFont(getComputedStyle(document.body).fontFamily);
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

  useEffect(() => {
    gameRef.current?.setPaused(paused);
  }, [paused]);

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
    <div className="play-wrap">
      <div className="stage">
        <canvas ref={canvasRef} className="game-canvas" width={960} height={544} />
        {!ready && <div className="stage-loading">Getting ready…</div>}
        <button
          className="pause-btn"
          onClick={() => {
            sound.play("click");
            setPaused(true);
          }}
          aria-label="Pause"
        >
          ⏸
        </button>

        {touch && (
          <div className="touch">
            <div className="touch-left">
              <TouchButton input={input} action="left" label="◀" className="t-left" />
              <TouchButton input={input} action="right" label="▶" className="t-right" />
              <TouchButton input={input} action="up" label="▲" className="t-up" />
              <TouchButton input={input} action="down" label="▼" className="t-down" />
            </div>
            <div className="touch-right">
              <TouchButton input={input} action="throw" label="🧱" className="t-throw" />
              <TouchButton input={input} action="jump" label="⤒" className="t-jump" />
            </div>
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
              <ControlsHelp />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function ControlsHelp() {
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

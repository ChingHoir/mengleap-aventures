"use client";

import type { CSSProperties } from "react";
import { sound } from "@/lib/game/audio";
import { BRO_FACE, CHARACTERS, DAD_FACE, MOM_FACE, type CharacterDef } from "@/lib/game/characters";
import { LEVELS } from "@/lib/game/levels";
import { UPGRADES, totalStars, type SaveData } from "@/lib/game/save";
import type { ResultInfo } from "./GameApp";
import { ControlsHelp } from "./GameView";

const THEME_BG: Record<string, string> = {
  home: "linear-gradient(135deg,#fbe9d0,#cfe7fb)",
  toys: "linear-gradient(135deg,#ffd1e1,#c9d8ff)",
  river: "linear-gradient(135deg,#9db0cf,#f3d39d)",
  jungle: "linear-gradient(135deg,#9be38a,#67b7f0)",
  storm: "linear-gradient(135deg,#3e2c5a,#15112a)",
};

/** Mom's face, or the kid's when you are playing as Super Mommy (so she isn't shown twice). */
function companionFace(c: CharacterDef): string {
  return c.id === "mom" ? "/faces/smile.png" : MOM_FACE;
}

function fmtTime(t: number | undefined): string {
  if (t === undefined) return "--:--";
  const m = Math.floor(t / 60);
  const s = t % 60;
  return `${m}:${s.toFixed(1).padStart(4, "0")}`;
}

function difficultyLabel(difficulty: number): string {
  if (difficulty <= 2) return "Easy";
  if (difficulty <= 5) return "Adventure";
  if (difficulty <= 8) return "Tricky";
  return "Heroic";
}

function Stars({ stars, size = 22 }: { stars: boolean[]; size?: number }) {
  return (
    <span className="stars" style={{ fontSize: size }}>
      {[0, 1, 2].map((i) => (
        <span key={i} className={stars[i] ? "star on" : "star"}>
          ★
        </span>
      ))}
    </span>
  );
}

function Face({ src, size, className = "" }: { src: string; size: number; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt="" width={size} height={size} className={`face ${className}`} draggable={false} />;
}

const HERO_MARK: Record<string, string> = {
  climber: "↑",
  rider: "↠",
  builder: "◆",
  dad: "★",
  brother: "↟",
  super: "S",
  smile: "♥",
  retro: "✦",
  heart: "❤",
  mom: "✿",
};

/** A photo still feels personal, but the frame makes it read as a game avatar. */
function HeroIcon({ character, size, className = "" }: { character: CharacterDef; size: number; className?: string }) {
  return (
    <span
      className={`hero-icon ${className}`}
      style={{ "--hero-main": character.shirt, "--hero-dark": character.shirtDark, "--hero-accent": character.accent } as CSSProperties}
    >
      <Face src={character.face} size={size} />
      <i aria-hidden>{HERO_MARK[character.id] ?? "★"}</i>
    </span>
  );
}

function Sky() {
  return (
    <div className="sky" aria-hidden>
      <div className="cloud c1" />
      <div className="cloud c2" />
      <div className="cloud c3" />
      <div className="cloud c4" />
    </div>
  );
}

function TopBar({ save, onBack, backLabel = "← Back" }: { save: SaveData; onBack?: () => void; backLabel?: string }) {
  return (
    <div className="topbar">
      {onBack ? (
        <button className="btn btn-small btn-ghost" onClick={onBack}>
          {backLabel}
        </button>
      ) : (
        <span />
      )}
      <div className="wallet">
        <span className="chip">🧱 {save.bricks}</span>
        <span className="chip">★ {totalStars(save)} / {LEVELS.length * 3}</span>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ title */

export function TitleScreen({
  save,
  character,
  onPlay,
  onHeroes,
  onShop,
  onToggleMute,
}: {
  save: SaveData;
  character: CharacterDef;
  onPlay: () => void;
  onHeroes: () => void;
  onShop: () => void;
  onToggleMute: () => void;
}) {
  return (
    <main className="screen title-screen">
      <Sky />
      <button className="mute" onClick={onToggleMute} aria-label="Toggle sound">
        {save.muted ? "🔇" : "🔊"}
      </button>
      <div className="title-hero">
        <div className="hero-bob">
          <HeroIcon character={character} size={190} className="hero-icon-xl" />
          <div className="cape-flag" />
        </div>
        <div className="mom-peek">
          <Face src={companionFace(character)} size={96} />
          <span className="float-heart">❤</span>
        </div>
        <div className="dad-peek">
          <Face src={DAD_FACE} size={96} />
        </div>
        <div className="bro-peek">
          <Face src={BRO_FACE} size={84} />
        </div>
      </div>
      <h1 className="logo">
        <span>Little Hero&apos;s</span>
        <strong>Big Adventure</strong>
      </h1>
      <p className="tagline">Climb the windows, ride the riverbank, and chase away the Storm King!</p>
      <section className="home-status" aria-label="Adventure progress">
        <div className="home-hero-chip">
          <Face src={character.face} size={42} />
          <span>
            <small>Playing as</small>
            <b>{character.name}</b>
          </span>
        </div>
        <div className="home-stat">
          <span aria-hidden>★</span>
          <b>{totalStars(save)}</b>
          <small>stars</small>
        </div>
        <div className="home-stat">
          <span aria-hidden>🧱</span>
          <b>{save.bricks}</b>
          <small>bricks</small>
        </div>
      </section>
      <div className="btn-row">
        <button className="btn btn-go btn-big" onClick={onPlay}>
          ▶ Play
        </button>
        <button className="btn" onClick={onHeroes}>
          🦸 Heroes
        </button>
        <button className="btn" onClick={onShop}>
          🛒 Brick Shop
        </button>
      </div>
      <ControlsHelp />
    </main>
  );
}

/* --------------------------------------------------------------- heroes */

export function CharacterSelect({ save, onPick, onBack }: { save: SaveData; onPick: (id: string) => void; onBack: () => void }) {
  const stars = totalStars(save);
  return (
    <main className="screen list-screen">
      <Sky />
      <TopBar save={save} onBack={onBack} backLabel="← Map" />
      <h2 className="screen-title">Choose your hero</h2>
      <p className="muted">Each look has its own superpower. Collect stars to unlock more!</p>
      <div className="hero-grid">
        {CHARACTERS.map((c) => {
          const locked = stars < c.unlockStars;
          const selected = save.character === c.id;
          return (
            <button
              key={c.id}
              className={`hero-card ${selected ? "selected" : ""} ${locked ? "locked" : ""}`}
              onClick={() => {
                if (locked) {
                  sound.play("hurt");
                  return;
                }
                sound.play("checkpoint");
                onPick(c.id);
              }}
            >
              <div className="hero-face" style={{ background: `radial-gradient(circle, ${c.shirt}55, transparent 70%)` }}>
                <HeroIcon character={c} size={110} />
                {locked && <div className="lock">🔒</div>}
              </div>
              <h3>{c.name}</h3>
              <p className="hero-tag">“{c.tagline}”</p>
              <p className="perk">⚡ {c.perkText}</p>
              {locked ? (
                <span className="chip chip-dim">
                  Need ★ {c.unlockStars} (you have {stars})
                </span>
              ) : selected ? (
                <span className="chip chip-go">✔ Selected</span>
              ) : (
                <span className="chip">Tap to pick</span>
              )}
            </button>
          );
        })}
      </div>
    </main>
  );
}

/* ------------------------------------------------------------------ shop */

export function Shop({ save, onBuy, onBack }: { save: SaveData; onBuy: (s: SaveData) => void; onBack: () => void }) {
  return (
    <main className="screen list-screen">
      <Sky />
      <TopBar save={save} onBack={onBack} backLabel="← Map" />
      <h2 className="screen-title">🛒 Brick Shop</h2>
      <p className="muted">Spend the bricks you collect on permanent upgrades.</p>
      <div className="shop-list">
        {UPGRADES.map((u) => {
          const lvl = save.upgrades[u.id];
          const maxed = lvl >= u.cost.length;
          const cost = maxed ? 0 : u.cost[lvl];
          const afford = save.bricks >= cost;
          return (
            <div key={u.id} className="shop-item">
              <div className="shop-icon">{u.icon}</div>
              <div className="shop-info">
                <h3>{u.name}</h3>
                <p className="muted">{u.desc}</p>
                <div className="pips">
                  {u.cost.map((_, i) => (
                    <span key={i} className={i < lvl ? "pip on" : "pip"} />
                  ))}
                </div>
              </div>
              <button
                className={`btn ${maxed ? "btn-ghost" : afford ? "btn-go" : ""}`}
                disabled={maxed || !afford}
                onClick={() => {
                  sound.play("power");
                  onBuy({ ...save, bricks: save.bricks - cost, upgrades: { ...save.upgrades, [u.id]: lvl + 1 } });
                }}
              >
                {maxed ? "MAX" : `🧱 ${cost}`}
              </button>
            </div>
          );
        })}
      </div>
    </main>
  );
}

/* ------------------------------------------------------------------- map */

export function LevelMap({
  save,
  character,
  onPlay,
  onHeroes,
  onShop,
  onTitle,
}: {
  save: SaveData;
  character: CharacterDef;
  onPlay: (i: number) => void;
  onHeroes: () => void;
  onShop: () => void;
  onTitle: () => void;
}) {
  return (
    <main className="screen list-screen">
      <Sky />
      <TopBar save={save} onBack={onTitle} backLabel="← Title" />
      <div className="map-head">
        <HeroIcon character={character} size={64} />
        <div>
          <h2 className="screen-title">World Map</h2>
          <p className="muted">
            Playing as <b>{character.name}</b>
          </p>
        </div>
        <div className="map-actions">
          <button className="btn btn-small" onClick={onHeroes}>
            🦸 Heroes
          </button>
          <button className="btn btn-small" onClick={onShop}>
            🛒 Shop
          </button>
        </div>
      </div>
      <div className="level-path">
        {LEVELS.map((lv, i) => {
          const locked = i > save.unlocked;
          const stars = save.stars[lv.id] ?? [false, false, false];
          return (
            <button
              key={lv.id}
              className={`level-card ${locked ? "locked" : ""}`}
              style={{ background: THEME_BG[lv.theme] }}
              onClick={() => (locked ? sound.play("hurt") : onPlay(i))}
            >
              <span className="level-num">{i + 1}</span>
              <span className="level-emoji">{locked ? "🔒" : lv.emoji}</span>
              <h3 className={lv.theme === "storm" ? "light" : ""}>{lv.name}</h3>
              <p className={`level-sub ${lv.theme === "storm" ? "light" : ""}`}>{lv.subtitle}</p>
              <div className={`level-difficulty ${lv.theme === "storm" ? "light" : ""}`} aria-label={`Difficulty ${lv.difficulty} of 10, ${difficultyLabel(lv.difficulty)}`}>
                <span>{difficultyLabel(lv.difficulty)}</span>
                <div className="difficulty-pips" aria-hidden>
                  {Array.from({ length: 10 }, (_, n) => (
                    <i key={n} className={n < lv.difficulty ? "on" : ""} />
                  ))}
                </div>
              </div>
              <div className="level-foot">
                <Stars stars={stars} />
                <span className={`best ${lv.theme === "storm" ? "light" : ""}`}>⏱ {fmtTime(save.best[lv.id])}</span>
              </div>
              {lv.mode === "boss" && <span className="badge">BOSS</span>}
              {lv.mode === "ride" && <span className="badge badge-ride">RIDE</span>}
            </button>
          );
        })}
      </div>
      <p className="muted small">Every stage has 3 stars. In Storm King fights: win, take ≤3 hits, and beat the par time.</p>
    </main>
  );
}

/* --------------------------------------------------------------- result */

export function ResultScreen({
  info,
  character,
  hasNext,
  onNext,
  onReplay,
  onMap,
  onShop,
}: {
  info: ResultInfo;
  character: CharacterDef;
  hasNext: boolean;
  onNext: () => void;
  onReplay: () => void;
  onMap: () => void;
  onShop: () => void;
}) {
  const { result, prevBest, prevStars } = info;
  const lv = LEVELS[info.levelIndex];
  const newBest = prevBest === undefined || result.time < prevBest;
  const newStars = result.stars.filter((s, i) => s && !prevStars[i]).length;
  return (
    <main className="screen result-screen">
      <Sky />
      <div className="panel result-panel">
        <div className="result-faces">
          <Face src={character.face} size={110} className="bounce" />
          <Face src={companionFace(character)} size={80} className="bounce delay" />
          <Face src={DAD_FACE} size={80} className="bounce delay2" />
          <Face src={BRO_FACE} size={72} className="bounce delay3" />
        </div>
        <h2 className="screen-title">Level Clear!</h2>
        <p className="muted">{lv.name}</p>
        <div className="result-stars">
          <Stars stars={result.stars} size={52} />
        </div>
        {newStars > 0 && <p className="new">+{newStars} new star{newStars > 1 ? "s" : ""}!</p>}
        <div className="stat-grid">
          <div>
            <span>Bricks</span>
            <b>🧱 {result.bricks}</b>
          </div>
          <div>
            <span>Time</span>
            <b>
              {fmtTime(result.time)} {newBest && <em className="new">best!</em>}
            </b>
          </div>
          <div>
            <span>Ouches</span>
            <b>{result.hits}</b>
          </div>
          <div>
            <span>Baddies</span>
            <b>{result.enemies}</b>
          </div>
        </div>
        <div className="btn-row">
          {hasNext && (
            <button className="btn btn-go btn-big" onClick={onNext}>
              Next level ▶
            </button>
          )}
          <button className="btn" onClick={onReplay}>
            ↻ Replay
          </button>
          <button className="btn" onClick={onShop}>
            🛒 Shop
          </button>
          <button className="btn btn-ghost" onClick={onMap}>
            🗺 Map
          </button>
        </div>
      </div>
    </main>
  );
}

/* --------------------------------------------------------------- ending */

export function Ending({ info, character, onMap, onReplay }: { info: ResultInfo; character: CharacterDef; onMap: () => void; onReplay: () => void }) {
  return (
    <main className="screen ending-screen">
      <div className="rainbow" />
      <div className="confetti" aria-hidden>
        {Array.from({ length: 30 }, (_, i) => (
          <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 10) * 0.35}s`, background: ["#e3342f", "#3a7bd5", "#f6c93b", "#38a169", "#f28c28", "#9b59b6"][i % 6] }} />
        ))}
      </div>
      <div className="hug">
        <Face src={DAD_FACE} size={140} className="dad-big" />
        <Face src={companionFace(character)} size={150} className="mom-big" />
        <Face src={character.face} size={130} className="kid-big" />
        <Face src={BRO_FACE} size={130} className="bro-big" />
        <span className="hug-heart">❤</span>
      </div>
      <h1 className="logo small">
        <strong>The storm is gone!</strong>
      </h1>
      <p className="tagline">
        The sun is shining again, and Mom, Dad and Big Brother gave the biggest family hug ever.
        <br />
        You are a real hero!
      </p>
      <section className="completion-video" aria-label="Victory video">
        <video controls autoPlay playsInline preload="metadata">
          <source src="/completion-video.mp4" type="video/mp4" />
          Your browser does not support the victory video.
        </video>
      </section>
      <div className="stat-grid compact">
        <div>
          <span>Boss time</span>
          <b>{fmtTime(info.result.time)}</b>
        </div>
        <div>
          <span>Ouches</span>
          <b>{info.result.hits}</b>
        </div>
        <div>
          <span>Stars</span>
          <b>
            <Stars stars={info.result.stars} />
          </b>
        </div>
      </div>
      <div className="btn-row">
        <button className="btn btn-go btn-big" onClick={onMap}>
          🗺 World Map
        </button>
        <button className="btn" onClick={onReplay}>
          ↻ Fight again
        </button>
      </div>
      <p className="muted small">Thanks for playing! Try to find all {LEVELS.length * 3} stars and unlock every hero.</p>
    </main>
  );
}

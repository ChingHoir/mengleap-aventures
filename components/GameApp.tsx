"use client";

import { useCallback, useEffect, useState } from "react";
import { sound } from "@/lib/game/audio";
import { getCharacter } from "@/lib/game/characters";
import type { LevelResult } from "@/lib/game/constants";
import { LEVELS } from "@/lib/game/levels";
import { applyResult, loadSave, writeSave, type SaveData } from "@/lib/game/save";
import GameView from "./GameView";
import { CharacterSelect, Ending, LevelMap, ResultScreen, Shop, TitleScreen } from "./Screens";

export type Screen = "title" | "select" | "map" | "shop" | "play" | "result" | "ending";

export interface ResultInfo {
  result: LevelResult;
  levelIndex: number;
  prevBest: number | undefined;
  prevStars: boolean[];
}

export default function GameApp() {
  const [save, setSave] = useState<SaveData | null>(null);
  const [screen, setScreen] = useState<Screen>("title");
  const [levelIndex, setLevelIndex] = useState(0);
  const [runKey, setRunKey] = useState(0);
  const [info, setInfo] = useState<ResultInfo | null>(null);

  useEffect(() => {
    const s = loadSave();
    sound.setMuted(s.muted);
    setSave(s);
    // Browsers only allow audio after a user gesture.
    const unlock = () => sound.unlock();
    window.addEventListener("pointerdown", unlock);
    window.addEventListener("keydown", unlock);
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, []);

  useEffect(() => {
    if (screen === "play") return;
    sound.playMusic(screen === "result" || screen === "ending" ? 6 : 5);
  }, [screen]);

  const commit = useCallback((s: SaveData) => {
    setSave(s);
    writeSave(s);
  }, []);

  const go = useCallback((s: Screen) => {
    sound.play("click");
    setScreen(s);
  }, []);

  const play = useCallback((i: number) => {
    sound.play("click");
    setLevelIndex(i);
    setRunKey((k) => k + 1);
    setScreen("play");
  }, []);

  if (!save) return <div className="loading">Loading…</div>;

  const character = getCharacter(save.character);

  const handleComplete = (r: LevelResult) => {
    const next = applyResult(save, levelIndex, LEVELS.length, r);
    setInfo({ result: r, levelIndex, prevBest: save.best[r.levelId], prevStars: save.stars[r.levelId] ?? [false, false, false] });
    commit(next);
    setScreen(levelIndex === LEVELS.length - 1 ? "ending" : "result");
  };

  switch (screen) {
    case "title":
      return (
        <TitleScreen
          save={save}
          character={character}
          onPlay={() => go("map")}
          onHeroes={() => go("select")}
          onShop={() => go("shop")}
          onToggleMute={() => {
            const muted = !save.muted;
            sound.setMuted(muted);
            commit({ ...save, muted });
          }}
        />
      );
    case "select":
      return <CharacterSelect save={save} onPick={(id) => commit({ ...save, character: id })} onBack={() => go("map")} />;
    case "shop":
      return <Shop save={save} onBuy={(s) => commit(s)} onBack={() => go("map")} />;
    case "map":
      return <LevelMap save={save} character={character} onPlay={play} onHeroes={() => go("select")} onShop={() => go("shop")} onTitle={() => go("title")} />;
    case "play":
      return (
        <GameView
          key={runKey}
          level={LEVELS[levelIndex]}
          character={character}
          save={save}
          onComplete={handleComplete}
          onRestart={() => setRunKey((k) => k + 1)}
          onQuit={() => go("map")}
        />
      );
    case "result":
      return info ? (
        <ResultScreen
          info={info}
          character={character}
          hasNext={info.levelIndex + 1 < LEVELS.length}
          onNext={() => play(info.levelIndex + 1)}
          onReplay={() => play(info.levelIndex)}
          onMap={() => go("map")}
          onShop={() => go("shop")}
        />
      ) : null;
    case "ending":
      return info ? <Ending info={info} character={character} onMap={() => go("map")} onReplay={() => play(info.levelIndex)} /> : null;
  }
}

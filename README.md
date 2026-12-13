<div align="center">

# 🦸 Little Hero's Big Adventure

**A family-powered 2D platformer where the heroes are real people from family photos.**

Climb the window bars, race the motorbike along the river, swing through the banana grove,<br>
and send the grumpy Storm King away for good.

[![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)](https://nextjs.org)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Canvas](https://img.shields.io/badge/Engine-HTML5%20Canvas-E34F26?logo=html5&logoColor=white)](#-under-the-hood)
[![No assets](https://img.shields.io/badge/Art%20%26%20Music-100%25%20code-ff69b4)](#-under-the-hood)

[Quick start](#-quick-start) · [How to play](#-how-to-play) · [Heroes](#-heroes) · [Levels](#-the-campaign) · [Make it yours](#-make-it-yours) · [Development](#-development)

</div>

---

## ✨ Highlights

| Feature | What it means |
| --- | --- |
| 🗺️ **10-level campaign** | Four opening adventures, four faster remixes, and a two-part Storm King finale. |
| 🦸 **10 playable heroes** | Every hero wears a face from a family photo and has a superpower of their own. |
| 👨‍👩‍👦‍👦 **Family checkpoints** | Mom, Dad and Big Brother wait inside the levels to save your spot, refill your hearts and give you a hug. |
| ⭐ **30 hidden stars** | Three per level. Stars unlock new heroes. |
| 🧱 **Brick Shop** | Spend the bricks you collect on permanent upgrades. |
| 📱 **Phone, tablet or desktop** | Keyboard controls plus on-screen touch buttons. |
| 🎵 **Zero asset files** | All art is drawn in code and all music and sound effects are synthesized live. |

---

## 🚀 Quick start

You need [Node.js](https://nodejs.org) 20.9 or newer.

```bash
git clone https://github.com/ChingHoir/meleap-aventure.git
cd meleap-aventure
npm install
npm run dev
```

Then open **<http://localhost:3000>** and press **Play**.

For a production build:

```bash
npm run build
npm start
```

Progress is saved in your browser, so you can close the tab and continue later.

---

## 🎮 How to play

| Action | Keyboard | Touch |
| --- | --- | --- |
| Move | `←` `→` or `A` `D` | ◀ ▶ |
| Jump (hold for a higher jump) | `Space`, `Z`, `K` or `↑` | ⤒ |
| Climb window bars and vines | `↑` `↓` | ▲ ▼ |
| Throw a brick | `X`, `J` or `F` | 🧱 |
| Throw a brick upward | `↑` + throw | ▲ + 🧱 |
| Drop through a platform | `↓` + `Space` | — |
| Pause | `Esc` or `P` | ⏸ |

### 💡 Tips

- Stomp enemies or hit them with bricks. Each one you beat is worth bricks.
- Touching a family member saves a checkpoint and heals you.
- Some stars are hidden high up. Come back later with upgrades or a different hero.

---

## 🦸 Heroes

Six heroes are ready from the start. Collect stars to unlock the rest.

| Hero | Superpower | Unlock |
| --- | --- | --- |
| 🧗 **Tiny Climber** | Climbs window bars and vines twice as fast | Start |
| 🏍️ **Road Rider** | Runs and rides 15% faster | Start |
| 🧱 **Brick Builder** | Throws bricks faster, and bricks fly to him | Start |
| 💪 **Super Dad** | +1 heart, and his bricks hit twice as hard | Start |
| 🤓 **Big Brother** | Double jump from the very start | Start |
| 👑 **Super Mommy** | Heals 1 heart every 15 s, and bricks fly to her | Start |
| 🦸 **Super Kid** | Always wears a cape: hold Jump to glide | ⭐ 3 |
| 😁 **Big Smile** | Starts with +1 extra heart | ⭐ 6 |
| 😎 **Street Star** | Jumps higher than everyone | ⭐ 9 |
| 💖 **Heart Hero** | Family hugs give a 10-second shield | ⭐ 12 |

### 🧱 Brick Shop

| Upgrade | Effect | Levels |
| --- | --- | --- |
| ❤️ Extra Heart | +1 max heart per level | 2 |
| 🦘 Double Jump | Jump again in mid-air | 1 |
| 🧱 Brick Blaster | Throw bricks much faster | 2 |
| 🧲 Brick Magnet | Nearby bricks fly to you | 2 |
| 👟 Spring Boots | Jump a little higher | 1 |

---

## 🗺️ The campaign

| # | Level | Type | Difficulty |
| :-: | --- | --- | --- |
| 1 | The Great Window Climb | 🧗 Climb | 🟢 Easy |
| 2 | Toy Room Chaos | 🏃 Platform | 🟢 Easy |
| 3 | Riverbank Ride | 🏍️ Ride | 🟡 Adventure |
| 4 | Banana Grove | 🏃 Platform | 🟡 Adventure |
| 5 | Toy Room Rush | 🏃 Platform | 🟡 Adventure |
| 6 | Riverbank Sprint | 🏍️ Ride | 🟠 Tricky |
| 7 | Window Climb: Sky Route | 🧗 Climb | 🟠 Tricky |
| 8 | Banana Grove Run | 🏃 Platform | 🟠 Tricky |
| 9 | Storm King: First Clash | ⛈️ Boss | 🔴 Heroic |
| 10 | Storm King: Final Showdown | ⛈️ Boss | 🔴 Heroic |

The first two levels give you an extra heart while you learn. Beat the final showdown to see the victory video.

---

## 🎨 Make it yours

This game is designed to be personalised with your own family.

**Swap the faces.** Replace any PNG in [`public/faces/`](public/faces) with a square image (256 × 256 works well; transparent corners are fine). Keep the same file name, or point to a new one in [`lib/game/characters.ts`](lib/game/characters.ts).

| File | Used for |
| --- | --- |
| `climber.png`, `rider.png`, `builder.png`, `super.png`, `smile.png`, `retro.png`, `heart.png` | The kid heroes |
| `mom.png`, `dad.png`, `brother.png` | Super Mommy, Super Dad, Big Brother, and the family checkpoints |

**Rename heroes or change their powers.** Names, outfit colours, perks and unlock costs live in [`lib/game/characters.ts`](lib/game/characters.ts).

**Change the victory video.** Replace [`public/completion-video.mp4`](public/completion-video.mp4) with your own MP4.

**Build new levels.** Layouts, objectives and difficulty live in [`lib/game/levels.ts`](lib/game/levels.ts). Each level is drawn as a text grid, so you can design one by typing it out.

> [!NOTE]
> The faces in `public/faces/` are real family photos. If you fork this project, please replace them with your own.

---

## 🛠️ Under the hood

No game framework and no image or audio files: everything is written from scratch in TypeScript.

- **Engine.** A fixed 120 Hz physics step with tile collision, one-way platforms, ladders, moving platforms, springs and crumbling blocks.
- **Movement.** Coyote time, jump buffering, variable jump height, double jump, gliding, climbing and vehicle riding.
- **Enemies and boss.** Robots, beetles, flyers, monkeys and frogs, plus a multi-phase Storm King with lightning, rain and dive attacks.
- **Art.** Every sprite, tile and background is drawn procedurally on an HTML5 canvas, with the photo faces composited onto the heroes.
- **Audio.** Chiptune music and sound effects are synthesized with the Web Audio API.
- **Saving.** Progress, bricks, stars and upgrades are kept in `localStorage`.

### Project layout

```text
app/                    Next.js App Router: layout, page, global styles, favicon
components/
  GameApp.tsx           Screen flow and save handling
  GameView.tsx          Canvas host, pause menu, touch controls
  Screens.tsx           Title, heroes, map, shop, results, ending
lib/game/
  engine.ts             Game loop, physics, player, enemies, boss, pickups, HUD
  draw.ts               Procedural art for heroes, family, enemies, tiles, backgrounds
  levels.ts             The ten campaign levels
  level.ts              Tile map and MapBuilder helpers
  characters.ts         Hero roster and perks
  audio.ts              Synthesized music and sound effects
  input.ts              Keyboard and touch input
  save.ts               Save data and shop upgrades
public/
  faces/                Face photos used by heroes and family
  completion-video.mp4  Victory video
scripts/
  sim.ts                Headless test suite
```

---

## 🧪 Development

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server with hot reload |
| `npm run build` | Create a production build |
| `npm start` | Serve the production build |
| `npm run typecheck` | Check all TypeScript types |
| `npm test` | Run the headless game tests |

`npm test` runs the real game engine without a browser. It:

1. **Fuzzes** every level with every hero using random inputs, to catch crashes.
2. **Fights the boss** with a scripted player, to prove the Storm King can be beaten.
3. **Searches for a route** to the flag and to every star with a pathfinding bot, so no level is ever impossible.

---

<div align="center">

Made with ❤️ for a little hero and his family.

</div>
#   m e n g l e a p - a v e n t u r e s  
 
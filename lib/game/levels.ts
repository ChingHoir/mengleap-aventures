import type { LevelMode, ThemeId } from "./constants";
import { MapBuilder } from "./level";

/*
 Map legend
   #  ground          =  block            -  one-way platform     H  ladder / window bars / vine
   ^  spikes / rocks  ~  water            C  crumbling cardboard
   P  player start    F  goal flag        M / D / K  Mom / Dad / Big Brother (checkpoint + hugs)
   o  brick           *  star (3/level)   h  heart               p  cape power-up
   S  spring          m  moving platform (→ 5 tiles)   n  (→ 8 tiles)   v  moving platform (↑ 6 tiles)
   b  dust bunny/beetle   r  wind-up robot   j  toy jet/parrot   c  coconut monkey   g  frog   B  Storm King
*/

export interface LevelDef {
  id: string;
  name: string;
  subtitle: string;
  /** Campaign step: 1 is welcoming, 10 is the final challenge. */
  difficulty: number;
  /** Short persistent HUD reminder of the main play goal. */
  objective: string;
  theme: ThemeId;
  mode: LevelMode;
  music: number;
  parTime: number;
  emoji: string;
  build: () => string[];
}

function buildHome(): string[] {
  const b = new MapBuilder(30, 60);
  b.fill(0, 0, 0, 59, "#").fill(29, 0, 29, 59, "#").fill(1, 57, 28, 59, "#");
  b.set(3, 56, "P");
  b.bricks(6, 13, 55);
  b.set(18, 56, "b");

  // Window bars up to the first sill
  b.vline(24, 51, 56, "H");
  b.hline(16, 23, 51, "-").bricks(17, 22, 50);
  b.hline(10, 15, 47, "-").bricks(11, 14, 46);
  b.hline(2, 8, 43, "-").set(2, 42, "*").bricks(3, 5, 42);
  b.arc(9, 15, 44, 2);

  // Second climb, Mom waits on the long shelf
  b.vline(6, 37, 42, "H");
  b.hline(7, 18, 37, "=");
  b.set(11, 36, "M");
  b.set(15, 36, "^").set(16, 36, "^");
  b.arc(14, 17, 35, 2);

  // Cardboard steps (they crumble!)
  b.hline(20, 22, 33, "C").bricks(20, 22, 32);
  b.hline(23, 28, 30, "-").set(27, 29, "h");
  b.set(18, 24, "j");

  // Tall window bars to the top shelf
  b.vline(24, 19, 29, "H");
  b.hline(12, 23, 19, "-").bricks(15, 19, 17);
  b.set(13, 18, "S");
  b.set(20, 18, "b");

  // Spring up to the high sill
  b.hline(1, 10, 11, "=").set(1, 10, "*").set(4, 10, "p").bricks(6, 7, 10).set(9, 10, "K");
  b.arc(11, 14, 14, 3);
  b.set(12, 8, "m");
  b.arc(12, 20, 6, 1);
  b.hline(21, 28, 5, "-").bricks(21, 24, 4);
  b.set(16, 0, "*"); // needs a double jump (or super boots)
  b.set(26, 4, "F");
  return b.build();
}

function buildToys(): string[] {
  const b = new MapBuilder(180, 17);
  b.ground(0, 20, 14).ground(24, 45, 14).ground(58, 81, 14).ground(93, 179, 14);
  b.vline(0, 0, 16, "#").vline(179, 0, 16, "#");
  b.set(2, 13, "P");
  b.bricks(4, 9, 12);
  b.hline(8, 10, 11, "=").bricks(8, 10, 10);
  b.set(15, 13, "b");
  b.arc(19, 25, 12, 3);

  b.hline(28, 31, 11, "=").bricks(28, 31, 10);
  b.hline(34, 37, 8, "=").set(36, 7, "*").bricks(34, 35, 7);
  b.set(38, 13, "r");
  b.hline(41, 43, 13, "^").arc(40, 44, 12, 2);

  // Lego lift over the big gap
  b.set(47, 11, "m");
  b.arc(46, 57, 9, 2);

  b.set(62, 13, "K");
  b.hline(66, 69, 10, "-").bricks(66, 69, 9);
  b.hline(72, 75, 7, "-").set(74, 6, "h").bricks(72, 73, 6);
  b.set(70, 4, "j");

  // Cardboard bridge - keep running!
  b.hline(82, 92, 14, "C").bricks(83, 91, 11);

  b.bricks(96, 102, 12);
  b.vline(104, 6, 13, "H");
  b.hline(105, 112, 6, "=").set(109, 5, "r").bricks(106, 108, 4);
  b.set(118, 13, "S").hline(116, 120, 6, "-").set(118, 5, "*");
  b.set(124, 13, "b");

  // Spiky lego floor
  b.hline(128, 146, 13, "^");
  b.hline(127, 130, 10, "-").hline(134, 137, 10, "-").hline(141, 144, 10, "-");
  b.bricks(127, 130, 9).bricks(141, 144, 9).set(135, 9, "h");
  b.arc(130, 134, 9, 2).arc(137, 141, 9, 2);
  b.set(138, 5, "j");

  b.fill(150, 13, 151, 13, "=").fill(152, 12, 153, 13, "=");
  b.hline(154, 157, 10, "-").hline(159, 162, 7, "-").hline(164, 167, 4, "-");
  b.bricks(155, 157, 9).bricks(159, 161, 6).set(165, 3, "*");
  b.set(160, 13, "r");
  b.bricks(168, 172, 12);
  b.set(175, 13, "F");
  return b.build();
}

function buildRiver(): string[] {
  const b = new MapBuilder(240, 17);
  b.ground(0, 239, 13);
  b.set(2, 12, "P");
  const rock = (x: number) => b.set(x, 12, "^");
  const puddle = (x1: number, x2: number) => b.hline(x1, x2, 13, "~");

  b.bricks(6, 14, 12);
  rock(20);
  b.arc(18, 22, 11, 2);
  puddle(27, 28);
  b.arc(25, 30, 11, 2);
  rock(34);
  rock(35);
  b.arc(32, 37, 10, 3);
  puddle(42, 44);
  b.set(43, 7, "*");
  b.arc(40, 46, 11, 2);
  rock(50);
  b.arc(48, 52, 11, 2);
  b.pit(58, 60);
  b.arc(56, 62, 10, 3);
  b.set(68, 12, "g");
  b.bricks(72, 78, 12);
  b.hline(80, 90, 9, "-").bricks(80, 88, 8).set(89, 8, "*");
  rock(86);
  rock(96);
  rock(97);
  b.arc(94, 99, 10, 3);
  puddle(104, 106);
  b.arc(102, 108, 11, 2);
  b.set(112, 12, "g");
  b.bricks(115, 120, 12);
  b.set(122, 12, "D");
  b.pit(130, 133);
  b.arc(128, 135, 10, 3);
  rock(140);
  b.arc(138, 142, 11, 2);
  puddle(146, 148);
  b.arc(144, 150, 11, 2);
  rock(154);
  rock(155);
  b.arc(152, 157, 10, 3);
  b.set(160, 12, "g");
  b.pit(166, 169);
  b.arc(164, 171, 10, 3);
  b.hline(172, 177, 9, "-").bricks(172, 177, 8).set(175, 7, "h");
  rock(178);
  puddle(184, 187);
  b.arc(182, 189, 10, 3);
  rock(193);
  b.set(198, 12, "g");
  b.set(201, 12, "g");
  b.pit(206, 209);
  b.arc(204, 211, 10, 3);
  rock(214);
  rock(219);
  puddle(222, 223);
  b.arc(212, 224, 9, 2);
  b.set(225, 4, "*"); // a double-jump star
  b.bricks(226, 231, 12);
  b.set(234, 12, "F");
  return b.build();
}

function buildJungle(): string[] {
  const b = new MapBuilder(200, 20);
  b.vline(0, 0, 19, "#").vline(199, 0, 19, "#");
  b.ground(0, 30, 17);
  b.set(2, 16, "P");
  b.bricks(4, 9, 15);
  b.hline(10, 11, 14, "-").hline(14, 16, 12, "=").set(15, 11, "c").set(14, 11, "o").set(16, 11, "o");
  b.set(22, 16, "g");
  b.arc(24, 29, 15, 2);

  // Rising leaf platform out of the ravine
  b.set(32, 16, "v");
  b.ground(37, 60, 12);
  b.bricks(39, 44, 10).set(45, 11, "h").set(50, 11, "c");

  // Vine to the canopy
  b.vline(56, 4, 11, "H");
  b.hline(57, 70, 4, "=").bricks(58, 63, 3).set(65, 3, "*");

  b.set(62, 10, "m");
  b.arc(62, 69, 8, 2);
  b.ground(71, 120, 14);
  b.set(75, 13, "M");
  b.bricks(78, 82, 12);
  b.hline(84, 86, 11, "=").set(85, 10, "c");
  b.set(90, 13, "g");
  b.hline(96, 100, 13, "^").hline(95, 101, 10, "-").bricks(96, 100, 9);
  b.set(108, 13, "b");
  b.bricks(110, 116, 12);

  // Wobbly bridge over the river
  b.hline(121, 130, 14, "C").bricks(122, 129, 11);
  b.set(125, 7, "j");

  b.ground(131, 160, 14);
  b.set(134, 13, "D");
  b.vline(140, 7, 13, "H");
  b.hline(141, 150, 7, "=").set(147, 6, "c").set(150, 6, "*").bricks(142, 145, 6);
  b.set(155, 13, "S").hline(153, 158, 5, "-").bricks(153, 158, 4);
  b.pit(161, 165);
  b.hline(163, 167, 3, "-").set(166, 2, "*");
  b.ground(166, 198, 14);
  b.set(175, 13, "g");
  b.hline(180, 182, 11, "=").set(181, 10, "c");
  b.bricks(184, 190, 12);
  b.set(195, 13, "F");
  return b.build();
}

function buildStorm(): string[] {
  const b = new MapBuilder(30, 17);
  b.ground(0, 29, 14);
  b.vline(0, 0, 16, "#").vline(29, 0, 16, "#");
  b.hline(3, 8, 10, "-").hline(21, 26, 10, "-").hline(12, 17, 6, "-");
  b.set(4, 13, "P");
  b.set(2, 13, "M");
  b.set(27, 13, "D");
  b.set(15, 2, "B");
  return b.build();
}

export const LEVELS: LevelDef[] = [
  {
    id: "home",
    name: "The Great Window Climb",
    subtitle: "Climb the window bars all the way to the top!",
    difficulty: 1,
    objective: "Climb the window bars",
    theme: "home",
    mode: "platform",
    music: 0,
    parTime: 75,
    emoji: "🪟",
    build: buildHome,
  },
  {
    id: "toys",
    name: "Toy Room Chaos",
    subtitle: "Wind-up robots have taken over the brick room.",
    difficulty: 2,
    objective: "Jump, stomp, and reach the flag",
    theme: "toys",
    mode: "platform",
    music: 1,
    parTime: 90,
    emoji: "🧱",
    build: buildToys,
  },
  {
    id: "river",
    name: "Riverbank Ride",
    subtitle: "Hop on the motorbike and race the storm clouds!",
    difficulty: 3,
    objective: "Ride through rocks and puddles",
    theme: "river",
    mode: "ride",
    music: 2,
    parTime: 35,
    emoji: "🏍️",
    build: buildRiver,
  },
  {
    id: "jungle",
    name: "Banana Grove",
    subtitle: "Watch out for coconut-throwing monkeys.",
    difficulty: 4,
    objective: "Use vines and leaf platforms",
    theme: "jungle",
    mode: "platform",
    music: 3,
    parTime: 110,
    emoji: "🍌",
    build: buildJungle,
  },
  {
    id: "toy-rush",
    name: "Toy Room Rush",
    subtitle: "A faster run through the robots, cardboard bridges, and brick stacks.",
    difficulty: 5,
    objective: "Keep moving across the toy room",
    theme: "toys",
    mode: "platform",
    music: 1,
    parTime: 78,
    emoji: "🤖",
    build: buildToys,
  },
  {
    id: "river-sprint",
    name: "Riverbank Sprint",
    subtitle: "Ride hard through the puddles before the storm catches up.",
    difficulty: 6,
    objective: "Keep the bike rolling",
    theme: "river",
    mode: "ride",
    music: 2,
    parTime: 30,
    emoji: "🌊",
    build: buildRiver,
  },
  {
    id: "window-return",
    name: "Window Climb: Sky Route",
    subtitle: "Return to the house for a high-speed climb to the rooftop.",
    difficulty: 7,
    objective: "Find the fastest route upward",
    theme: "home",
    mode: "platform",
    music: 0,
    parTime: 62,
    emoji: "🪟",
    build: buildHome,
  },
  {
    id: "jungle-run",
    name: "Banana Grove Run",
    subtitle: "Keep moving through the canopy while the monkeys guard the path.",
    difficulty: 8,
    objective: "Dodge coconuts in the canopy",
    theme: "jungle",
    mode: "platform",
    music: 3,
    parTime: 94,
    emoji: "🌿",
    build: buildJungle,
  },
  {
    id: "storm",
    name: "Storm King: First Clash",
    subtitle: "Push back the grumpy cloud before it gathers more storm power.",
    difficulty: 9,
    objective: "Throw bricks and dodge lightning",
    theme: "storm",
    mode: "boss",
    music: 4,
    parTime: 100,
    emoji: "⛈️",
    build: buildStorm,
  },
  {
    id: "storm-final",
    name: "Storm King: Final Showdown",
    subtitle: "The whole family is counting on you. Send the storm away for good!",
    difficulty: 10,
    objective: "Defeat the Storm King",
    theme: "storm",
    mode: "boss",
    music: 4,
    parTime: 85,
    emoji: "⚡",
    build: buildStorm,
  },
];

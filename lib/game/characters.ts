export type PerkId = "climb" | "speed" | "builder" | "glide" | "tough" | "jump" | "hug" | "strong" | "double" | "mama";

export interface CharacterDef {
  id: string;
  name: string;
  face: string;
  tagline: string;
  perk: PerkId;
  perkText: string;
  unlockStars: number;
  shirt: string;
  shirtDark: string;
  accent: string;
  pants: string;
  pantsDark: string;
  shoes: string;
  /** Little printed dots on the pajamas / shirt. */
  dots?: string[];
  /** Drawing scale: grown-ups are a bit taller. */
  scale?: number;
  /** Wears a dress instead of trousers. */
  dress?: boolean;
  /** Hair tied in a bun. */
  bun?: boolean;
  /** Big emblem on the chest. */
  emblem?: "heart";
}

export const CHARACTERS: CharacterDef[] = [
  {
    id: "climber",
    name: "Tiny Climber",
    face: "/faces/climber.png",
    tagline: "No window is too high!",
    perk: "climb",
    perkText: "Climbs window bars & vines twice as fast",
    unlockStars: 0,
    shirt: "#3d4268",
    shirtDark: "#2a2e4c",
    accent: "#9aa3d6",
    pants: "#ece9f0",
    pantsDark: "#cfcbd8",
    shoes: "#e8b48f",
    dots: ["#e0533f", "#3a7bd5", "#f2b632"],
  },
  {
    id: "rider",
    name: "Road Rider",
    face: "/faces/rider.png",
    tagline: "Born to ride by the river.",
    perk: "speed",
    perkText: "Runs and rides 15% faster",
    unlockStars: 0,
    shirt: "#e1322b",
    shirtDark: "#a9211b",
    accent: "#ffd34d",
    pants: "#5c80aa",
    pantsDark: "#46668c",
    shoes: "#f1ecdc",
  },
  {
    id: "builder",
    name: "Brick Builder",
    face: "/faces/builder.png",
    tagline: "I can build anything!",
    perk: "builder",
    perkText: "Throws bricks faster & bricks fly to him",
    unlockStars: 0,
    shirt: "#f7efc7",
    shirtDark: "#e9c24a",
    accent: "#c9852c",
    pants: "#f4c542",
    pantsDark: "#d9a92a",
    shoes: "#e8b48f",
    dots: ["#c9852c"],
  },
  {
    id: "dad",
    name: "Super Dad",
    face: "/faces/dad.png",
    tagline: "Nobody messes with my family!",
    perk: "strong",
    perkText: "+1 heart and bricks hit twice as hard",
    unlockStars: 0,
    shirt: "#8fd0ee",
    shirtDark: "#62acd0",
    accent: "#2b7fa8",
    pants: "#3a3f4a",
    pantsDark: "#2a2e36",
    shoes: "#2b2b2b",
    scale: 1.18,
  },
  {
    id: "brother",
    name: "Big Brother",
    face: "/faces/brother.png",
    tagline: "Follow me, little bro!",
    perk: "double",
    perkText: "Double jump from the very start",
    unlockStars: 0,
    shirt: "#2350c8",
    shirtDark: "#183a96",
    accent: "#ffffff",
    pants: "#1d1d22",
    pantsDark: "#111114",
    shoes: "#f5f5f5",
    scale: 1.14,
  },
  {
    id: "mom",
    name: "Super Mommy",
    face: "/faces/mom.png",
    tagline: "Nobody is stronger than a mom!",
    perk: "mama",
    perkText: "Heals 1 heart every 15 s & bricks fly to her",
    unlockStars: 0,
    shirt: "#e0447f",
    shirtDark: "#b02c61",
    accent: "#ffffff",
    pants: "#e8b48f",
    pantsDark: "#d39c78",
    shoes: "#7b4b3a",
    scale: 1.12,
    dress: true,
    bun: true,
    emblem: "heart",
  },
  {
    id: "super",
    name: "Super Kid",
    face: "/faces/super.png",
    tagline: "Cape on. Let's fly!",
    perk: "glide",
    perkText: "Always wears a cape: hold Jump to glide",
    unlockStars: 3,
    shirt: "#2448a8",
    shirtDark: "#183379",
    accent: "#e23b3b",
    pants: "#2d55c2",
    pantsDark: "#203f93",
    shoes: "#e8b48f",
  },
  {
    id: "smile",
    name: "Big Smile",
    face: "/faces/smile.png",
    tagline: "Love makes me strong.",
    perk: "tough",
    perkText: "Starts with +1 extra heart",
    unlockStars: 6,
    shirt: "#1c1c22",
    shirtDark: "#0f0f13",
    accent: "#ffffff",
    pants: "#3b3b46",
    pantsDark: "#2a2a33",
    shoes: "#f5f5f5",
  },
  {
    id: "retro",
    name: "Street Star",
    face: "/faces/retro.png",
    tagline: "Cool jacket, cooler jumps.",
    perk: "jump",
    perkText: "Jumps higher than everyone",
    unlockStars: 9,
    shirt: "#1f3b6e",
    shirtDark: "#e2562b",
    accent: "#2ba7a0",
    pants: "#9fb6cf",
    pantsDark: "#86a0bc",
    shoes: "#fbfbfb",
  },
  {
    id: "heart",
    name: "Heart Hero",
    face: "/faces/heart.png",
    tagline: "Family hugs are my superpower.",
    perk: "hug",
    perkText: "Family hugs give a 10-second shield",
    unlockStars: 12,
    shirt: "#e3eaf4",
    shirtDark: "#c2cfe0",
    accent: "#3a6fd1",
    pants: "#e3eaf4",
    pantsDark: "#c2cfe0",
    shoes: "#e8b48f",
    dots: ["#3a6fd1", "#e2a531"],
  },
];

export const MOM_FACE = "/faces/mom.png";
export const DAD_FACE = "/faces/dad.png";
export const BRO_FACE = "/faces/brother.png";

/** Family members who appear in the levels as checkpoints. */
export type FamilyId = "mom" | "dad" | "bro";

export const FAMILY_FACES: Record<FamilyId, string> = { mom: MOM_FACE, dad: DAD_FACE, bro: BRO_FACE };

export function getCharacter(id: string): CharacterDef {
  return CHARACTERS.find((c) => c.id === id) ?? CHARACTERS[0];
}

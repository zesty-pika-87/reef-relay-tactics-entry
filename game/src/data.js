// Reef Relay content: unit classes, abilities and the three campaign maps.
// Terrain legend: . sand, K kelp cover, R coral rock, ~ current, V vent, B relay beacon.

export const COLS = 12;
export const ROWS = 8;

export const TERRAIN = {
  ".": { name: "Sand", moveCost: 1, cover: 0, blurb: "Open sand. No cover." },
  K: { name: "Kelp forest", moveCost: 2, cover: 25, blurb: "Kelp: slow to cross, shots into it miss 25% more." },
  R: { name: "Coral rock", moveCost: 99, cover: 0, blurb: "Coral rock blocks movement and line of sight." },
  "~": { name: "Current", moveCost: 1, cover: 0, blurb: "Current: ending a move here pushes the unit one tile east." },
  V: { name: "Thermal vent", moveCost: 1, cover: 0, blurb: "Vent heat: a unit standing here takes +2 damage from every hit." },
  B: { name: "Relay beacon", moveCost: 1, cover: 10, blurb: "The relay beacon. Hold it to charge the reef shield." },
};

export const CLASSES = {
  spear: {
    name: "Spear Diver", side: "player", hp: 22, move: 4, range: 1, damage: 8, speed: 7,
    weapon: "Harpoon spear", color: "#ffb454", dark: "#8a4d12",
    blurb: "Front-line diver. Heavy harpoon, short reach.",
    abilities: [
      { id: "lunge", name: "Lunge", ap: 1, cooldown: 2, blurb: "Strike at range 2 for full damage." },
      { id: "brace", name: "Brace", ap: 1, cooldown: 2, blurb: "Gain a shield that absorbs the next 6 damage." },
    ],
  },
  sonar: {
    name: "Sonar Tech", side: "player", hp: 16, move: 3, range: 3, damage: 5, speed: 9,
    weapon: "Sonar pulse", color: "#57c8ff", dark: "#155a80",
    blurb: "Long-range pulse. Marks targets for the squad.",
    abilities: [
      { id: "mark", name: "Mark", ap: 1, cooldown: 2, blurb: "Mark an enemy in range 4: allies deal +3 damage to it." },
      { id: "scramble", name: "Scramble", ap: 1, cooldown: 3, blurb: "Enemy in range 3 loses its next activation." },
    ],
  },
  medic: {
    name: "Reef Medic", side: "player", hp: 17, move: 4, range: 2, damage: 4, speed: 8,
    weapon: "Sting ray", color: "#5ee0a0", dark: "#14663f",
    blurb: "Keeps divers swimming. Heals and cleanses.",
    abilities: [
      { id: "heal", name: "Mend", ap: 1, cooldown: 1, blurb: "Heal an ally in range 3 for 8 HP." },
      { id: "cleanse", name: "Cleanse", ap: 1, cooldown: 2, blurb: "Heal 4 and remove mark / scramble from an ally." },
    ],
  },
  engineer: {
    name: "Net Engineer", side: "player", hp: 19, move: 3, range: 2, damage: 6, speed: 6,
    weapon: "Net launcher", color: "#ff8ac2", dark: "#7c2450",
    blurb: "Nets drones and charges the relay beacon.",
    abilities: [
      { id: "net", name: "Net", ap: 1, cooldown: 2, blurb: "Root an enemy in range 3: it cannot move next activation." },
      { id: "overcharge", name: "Overcharge", ap: 1, cooldown: 3, blurb: "Next attack deals +5 damage." },
    ],
  },
  drone: {
    name: "Zap Drone", side: "enemy", hp: 14, move: 3, range: 2, damage: 5, speed: 8,
    weapon: "Arc zapper", color: "#ff6b5e", dark: "#7c2119",
    blurb: "Rogue survey drone with an arc zapper.", abilities: [],
  },
  eel: {
    name: "Eel-bot", side: "enemy", hp: 18, move: 5, range: 1, damage: 7, speed: 10,
    weapon: "Shock bite", color: "#c792ff", dark: "#4b247c",
    blurb: "Fast mechanical eel. Bites hard up close.", abilities: [],
  },
  warden: {
    name: "Warden Rig", side: "enemy", hp: 34, move: 2, range: 3, damage: 8, speed: 5,
    weapon: "Pressure cannon", color: "#ff4757", dark: "#6e1220",
    blurb: "The rig that went rogue and seized the relay.", abilities: [],
  },
};

export const MISSIONS = [
  {
    id: "kelp-gate",
    name: "1 · Kelp Gate",
    objective: "Defeat every rogue drone. Use kelp cover — shots into kelp miss 25% more.",
    winText: "The kelp gate is clear. The relay hums again.",
    map: [
      "....KK......",
      ".K..KK..R...",
      "....~~..KK..",
      "..R.~~.K....",
      "....~~..R.K.",
      ".KK.~~......",
      "....KK..V...",
      "......K.....",
    ],
    players: [
      { cls: "spear", x: 1, y: 3 },
      { cls: "sonar", x: 0, y: 5 },
      { cls: "medic", x: 1, y: 6 },
      { cls: "engineer", x: 0, y: 2 },
    ],
    enemies: [
      { cls: "drone", x: 9, y: 2 },
      { cls: "drone", x: 10, y: 5 },
      { cls: "eel", x: 8, y: 4 },
      { cls: "drone", x: 10, y: 1 },
    ],
  },
  {
    id: "vent-fields",
    name: "2 · Vent Fields",
    objective: "Defeat the drones. Vents make targets take +2 damage — lure them in, stay out yourself.",
    winText: "Vent fields secured. The coral breathes easier.",
    map: [
      "..V....K....",
      "....R...V.K.",
      ".K....~~....",
      "....V.~~.R..",
      "..R...~~....",
      "....K.~~.V..",
      ".V....K.....",
      ".....R...K..",
    ],
    players: [
      { cls: "spear", x: 1, y: 4 },
      { cls: "sonar", x: 0, y: 2 },
      { cls: "medic", x: 1, y: 6 },
      { cls: "engineer", x: 0, y: 5 },
    ],
    enemies: [
      { cls: "eel", x: 9, y: 3 },
      { cls: "drone", x: 10, y: 1 },
      { cls: "drone", x: 9, y: 6 },
      { cls: "eel", x: 10, y: 5 },
      { cls: "drone", x: 8, y: 2 },
    ],
  },
  {
    id: "relay-warden",
    name: "3 · The Relay Warden",
    objective: "Destroy the Warden Rig guarding the beacon. Mark it, net its escorts, focus fire.",
    winText: "The Warden sinks. The relay shield blooms over the reef — campaign complete!",
    map: [
      "....K....K..",
      ".R....~~....",
      "....KK~~.R..",
      "..K...B.....",
      "....R.~~.K..",
      ".K....~~....",
      "....V...R.K.",
      "..K....K....",
    ],
    players: [
      { cls: "spear", x: 1, y: 3 },
      { cls: "sonar", x: 0, y: 5 },
      { cls: "medic", x: 1, y: 6 },
      { cls: "engineer", x: 0, y: 2 },
    ],
    enemies: [
      { cls: "warden", x: 9, y: 3 },
      { cls: "drone", x: 8, y: 1 },
      { cls: "drone", x: 8, y: 6 },
      { cls: "eel", x: 10, y: 5 },
    ],
  },
];

export function terrainAt(mission, x, y) {
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return null;
  return TERRAIN[mission.map[y][x]];
}

export function terrainChar(mission, x, y) {
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return "R";
  return mission.map[y][x];
}

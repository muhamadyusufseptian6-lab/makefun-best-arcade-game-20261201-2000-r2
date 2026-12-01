// LANTERNFALL — tuning in one place.
// Every number in the judge-brief lives here exactly once, so a balance
// change is one edit and the whole game stays honest about its own rules.

export const WORLD = {
  width: 1280,
  height: 720,
  groundY: 668, // where fallen light lands and dies
  keeperY: 616, // lantern rim height; the catch line the player guards
};

// LIGHT — the named deadline. 90 heartbeats of lantern oil; when it
// reaches zero the night takes the valley and the run ends.
export const LIGHT_START = 90; // seconds
export const LIGHT_PER_SHARD = 1.0; // seconds refilled per shard caught
export const LIGHT_PER_SUN = 3.0; // seconds refilled per sunshard caught
export const LIGHT_DANGER_COST = 5; // seconds burned by a danger catch

// Scoring — risk pays, safety pays less.
export const SHARD_POINTS = 10; // a star shard, caught anywhere
export const SUN_POINTS = 50; // a sunshard, only at the far edges
export const DANGER_POINTS = 25; // an ember caught on purpose: +25, -5s LIGHT
export const COMBO_STEP = 2; // one more multiplier every 2 catches in a row
export const COMBO_MAX = 8; // combo tops out at x8
export const CATCHES_PER_WAVE = 15; // a wave rises every 15 catches

export const FLAMES_START = 3; // lantern flames (lives); an ember touch burns one

// Movement and falling — measured from the keeper, not from a formula.
export const KEEPER_SPEED = 560; // px per second at full run
export const KEEPER_WIDTH = 116; // lantern rim width; the catch window
export const FALL_BASE_SPEED = 175; // px per second on wave 1
export const FALL_PER_WAVE = 22; // extra fall speed per wave
export const SPAWN_BASE_INTERVAL = 0.85; // seconds between spawns, wave 1
export const SPAWN_PER_WAVE = 0.06; // spawn interval shaved per wave
export const SPAWN_MIN_INTERVAL = 0.26; // spawns never get faster than this
export const SUN_EDGE = 0.12; // sunshards only spawn in the outer 12% left/right
export const EMBER_WALL_GAP = 150; // the one safe gap through an ember wall

export const PALETTE = {
  skyTop: '#0b1030',
  skyMid: '#1b2350',
  skyLow: '#3a2b5e',
  ground: '#171224',
  groundLine: '#4a3560',
  gold: '#ffd76a',
  goldDeep: '#f5a623',
  sunWhite: '#fff6d8',
  ember: '#ff4d3d',
  emberDeep: '#c2140a',
  lanternGlass: '#ffe9a8',
  teal: '#7fe7d2',
  ink: '#f4ead8',
  dim: '#9a8fc0',
};

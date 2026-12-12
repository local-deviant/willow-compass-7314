// config.js — every tuning number for Pip & the Emberwick Maze in one place.
export const VIEW = { width: 1280, height: 800 };
export const BOARD = { x: 36, y: 92, size: 672 };        // the maze square, left of the panel
export const PANEL = { x: 736, y: 92, width: 508, height: 672 };
export const STEP_MS = 115;                               // one grid step, animated
export const REVEAL_RADIUS = 3;                           // tiles the lantern maps around Pip
export const LANTERN_RADIUS = 5;                          // tiles mapped while the lantern flares
export const LANTERN_MAX = 100;                           // flare fuel; refills slowly
export const LANTERN_DRAIN = 16;                          // fuel per second while flaring
export const LANTERN_REFILL = 5;                          // fuel per second while resting
export const THORN_TIME_PENALTY = 5;                      // seconds a thorn trap adds
export const START_HEARTS = 3;
export const HEDGE_PERIOD_MS = 6000;                      // living hedges open and close on this beat

// Three gardens, harder for a stated reason each: size, then a locked gate, then living hedges.
export const LEVELS = [
  { name: 'The Dusk Garden', size: 15, seed: 11, timeLimit: 150, keys: 0, gates: 0, thorns: 3, hedges: 0,
    lesson: 'Learn the hedges. Follow the gold beacon to the Golden Gate.' },
  { name: 'The Locked Orchard', size: 21, seed: 12, timeLimit: 240, keys: 1, gates: 1, thorns: 6, hedges: 0,
    lesson: 'A brass gate bars the way. Find the Golden Key first.' },
  { name: 'The Emberwick Heart', size: 25, seed: 13, timeLimit: 330, keys: 1, gates: 1, thorns: 10, hedges: 5,
    lesson: 'The hedges here are alive: they open and close. Mind the thorns.' },
];

export const TILE = { WALL: 0, PATH: 1, GATE: 2, THORN: 3, HEDGE: 4, CUT: 5 };
export const DIRS = [
  { name: 'up', dx: 0, dy: -1 }, { name: 'right', dx: 1, dy: 0 },
  { name: 'down', dx: 0, dy: 1 }, { name: 'left', dx: -1, dy: 0 },
];
export const PALETTE = {
  skyTop: '#1b2340', skyBottom: '#3a2b4d', panel: '#232946', panelEdge: '#4a4e7d',
  hedgeDark: '#14532d', hedge: '#1d7a44', hedgeLight: '#3fae62', hedgeTop: '#7ed492',
  soil: '#c98d54', soilDark: '#a96f3c', soilLight: '#e6b57e',
  gold: '#ffd34d', goldDeep: '#e8a020', cream: '#fff3d6', ink: '#14182e',
  thorn: '#5b2a6e', thornTip: '#c084fc', red: '#ff5d6c', fog: 'rgba(10,12,32,0.55)',
};

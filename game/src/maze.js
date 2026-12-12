// maze.js — grows one Emberwick garden and answers every question about its paths.
// Recursive-backtracker hedges, then the gate, key, thorns and living hedges are
// placed from the same seed, each placement checked so the garden stays solvable.
import { LEVELS, TILE, DIRS } from './config.js';
import { mulberry32, shuffleWith } from './random.js';

export const keyOf = (x, y) => x + ',' + y;
export const inBounds = (maze, x, y) => x >= 0 && y >= 0 && x < maze.size && y < maze.size;
export const tileAt = (maze, x, y) => (inBounds(maze, x, y) ? maze.grid[y][x] : TILE.WALL);

// A tile Pip may stand on. A locked gate and a closed living hedge bar the way;
// an open living hedge, a cut hedge and a thorn (ouch) can all be entered.
export function isWalkable(maze, x, y, opts = {}) {
  const t = tileAt(maze, x, y);
  if (t === TILE.PATH || t === TILE.CUT || t === TILE.THORN) return true;
  if (t === TILE.GATE) return !!opts.hasKey || maze.gateOpen;
  if (t === TILE.HEDGE) return maze.hedgesOpen;
  return false;
}

// Breadth-first shortest path as a list of {x,y} steps (start excluded), or null.
export function findPath(maze, from, to, opts = {}) {
  if (from.x === to.x && from.y === to.y) return [];
  const prev = new Map([[keyOf(from.x, from.y), null]]);
  const queue = [{ x: from.x, y: from.y }];
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head];
    for (const d of DIRS) {
      const nx = cur.x + d.dx, ny = cur.y + d.dy, k = keyOf(nx, ny);
      if (prev.has(k) || !isWalkable(maze, nx, ny, opts)) continue;
      prev.set(k, cur);
      if (nx === to.x && ny === to.y) {
        const path = [];
        for (let node = { x: nx, y: ny }; node && !(node.x === from.x && node.y === from.y); node = prev.get(keyOf(node.x, node.y))) path.push(node);
        return path.reverse();
      }
      queue.push({ x: nx, y: ny });
    }
  }
  return null;
}
export function reachableSet(maze, from, opts = {}) {
  const seen = new Set([keyOf(from.x, from.y)]);
  const queue = [{ x: from.x, y: from.y }];
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head];
    for (const d of DIRS) {
      const nx = cur.x + d.dx, ny = cur.y + d.dy, k = keyOf(nx, ny);
      if (!seen.has(k) && isWalkable(maze, nx, ny, opts)) { seen.add(k); queue.push({ x: nx, y: ny }); }
    }
  }
  return seen;
}
function carveHedges(size, rng, loopsWanted) {
  const grid = Array.from({ length: size }, () => Array(size).fill(TILE.WALL));
  const stack = [{ x: 1, y: 1 }];
  grid[1][1] = TILE.PATH;
  while (stack.length) {
    const cur = stack[stack.length - 1];
    const options = shuffleWith(rng, DIRS.map(d => ({ x: cur.x + d.dx * 2, y: cur.y + d.dy * 2, wx: cur.x + d.dx, wy: cur.y + d.dy })))
      .filter(c => c.x > 0 && c.y > 0 && c.x < size - 1 && c.y < size - 1 && grid[c.y][c.x] === TILE.WALL);
    if (!options.length) { stack.pop(); continue; }
    const next = options[0];
    grid[next.wy][next.wx] = TILE.PATH;
    grid[next.y][next.x] = TILE.PATH;
    stack.push(next);
  }
  // Knock a few loops through so a wrong turn can be recovered, not only retraced.
  let loops = loopsWanted;
  for (let tries = 0; tries < 400 && loops > 0; tries++) {
    const x = 1 + Math.floor(rng() * (size - 2)), y = 1 + Math.floor(rng() * (size - 2));
    if (grid[y][x] !== TILE.WALL) continue;
    const horiz = grid[y][x - 1] === TILE.PATH && grid[y][x + 1] === TILE.PATH;
    const vert = grid[y - 1][x] === TILE.PATH && grid[y + 1][x] === TILE.PATH;
    if (horiz !== vert) { grid[y][x] = TILE.PATH; loops--; }
  }
  return grid;
}
function deadEnds(maze) {
  const out = [];
  for (let y = 1; y < maze.size - 1; y++) for (let x = 1; x < maze.size - 1; x++) {
    if (maze.grid[y][x] !== TILE.PATH) continue;
    const open = DIRS.filter(d => maze.grid[y + d.dy][x + d.dx] !== TILE.WALL).length;
    if (open === 1) out.push({ x, y });
  }
  return out;
}

export function buildLevel(index) {
  const spec = LEVELS[index];
  const rng = mulberry32(spec.seed);
  const maze = {
    index, spec, size: spec.size, grid: carveHedges(spec.size, rng, spec.gates ? 2 : 5),
    start: { x: 1, y: 1 }, exit: { x: spec.size - 2, y: spec.size - 2 },
    keyTile: null, gateTile: null, gateOpen: false, hedgesOpen: false, hedgeTiles: [], thornTiles: [],
  };
  const solution = findPath(maze, maze.start, maze.exit);
  const onSolution = new Set(solution.map(p => keyOf(p.x, p.y)));
  if (spec.gates) {
    // The gate stands at a choke point: with it shut there is NO way to the
    // exit at all, so the key hunt can never be skipped. Score every choke
    // point by how much garden lies before it and pick one near the middle,
    // so the key hunt covers real ground and the gate is met late.
    const pathTiles = maze.grid.flat().filter(t => t === TILE.PATH).length;
    let spot = solution[Math.floor(solution.length * 0.62)], bestScore = Infinity;
    for (let y = 1; y < spec.size - 1; y++) for (let x = 1; x < spec.size - 1; x++) {
      if (maze.grid[y][x] !== TILE.PATH || (x === 1 && y === 1)) continue;
      if (x === maze.exit.x && y === maze.exit.y) continue;
      maze.grid[y][x] = TILE.GATE;
      const before = reachableSet(maze, maze.start, { hasKey: false });
      const shut = !before.has(keyOf(maze.exit.x, maze.exit.y));
      maze.grid[y][x] = TILE.PATH;
      if (!shut) continue;
      const share = before.size / pathTiles;
      const onRoute = solution.some(p => p.x === x && p.y === y) ? 0 : 0.35;
      const score = Math.abs(share - 0.55) + onRoute;
      if (score < bestScore) { bestScore = score; spot = { x, y }; }
    }
    maze.grid[spot.y][spot.x] = TILE.GATE;
    maze.gateTile = { x: spot.x, y: spot.y };
    // The key hides in a dead end reachable WITHOUT the gate: farthest one wins.
    const beforeGate = reachableSet(maze, maze.start, { hasKey: false });
    const candidates = deadEnds(maze)
      .filter(p => beforeGate.has(keyOf(p.x, p.y)) && !(p.x === 1 && p.y === 1))
      .sort((a, b) => (Math.abs(b.x - 1) + Math.abs(b.y - 1)) - (Math.abs(a.x - 1) + Math.abs(a.y - 1)));
    maze.keyTile = candidates[0] || { x: 1, y: spec.size - 2 };
  }
  if (spec.hedges) {
    // Living hedges are extra doors through walls: lovely shortcuts while open,
    // never the only way through, so closing can strand a plan but not the run.
    let placed = 0;
    for (let tries = 0; tries < 600 && placed < spec.hedges; tries++) {
      const x = 1 + Math.floor(rng() * (spec.size - 2)), y = 1 + Math.floor(rng() * (spec.size - 2));
      if (maze.grid[y][x] !== TILE.WALL) continue;
      const horiz = maze.grid[y][x - 1] !== TILE.WALL && maze.grid[y][x + 1] !== TILE.WALL;
      const vert = maze.grid[y - 1][x] !== TILE.WALL && maze.grid[y + 1][x] !== TILE.WALL;
      if (horiz !== vert) { maze.grid[y][x] = TILE.HEDGE; maze.hedgeTiles.push({ x, y }); placed++; }
    }
  }
  if (spec.thorns) {
    // Thorn traps wait in dead ends off the true route: a wrong turn has a price.
    const spots = shuffleWith(rng, deadEnds(maze).filter(p =>
      !onSolution.has(keyOf(p.x, p.y)) && !(maze.keyTile && p.x === maze.keyTile.x && p.y === maze.keyTile.y)));
    for (const p of spots.slice(0, spec.thorns)) { maze.grid[p.y][p.x] = TILE.THORN; maze.thornTiles.push(p); }
  }
  maze.solutionLength = solution.length;
  return maze;
}

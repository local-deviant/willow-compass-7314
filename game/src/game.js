// game.js — the run itself: Pip, the clock, the tools and every rule that bites.
// Pure state transitions only; rendering, input and sound live in their own files,
// so the whole game can be played headlessly by the logic tests.
import { LEVELS, TILE, DIRS, STEP_MS, REVEAL_RADIUS, LANTERN_RADIUS, LANTERN_MAX,
  LANTERN_DRAIN, LANTERN_REFILL, THORN_TIME_PENALTY, START_HEARTS, HEDGE_PERIOD_MS } from './config.js';
import { buildLevel, findPath, isWalkable, tileAt, keyOf } from './maze.js';

export function newRun() {
  return { levelIndex: 0, totalTime: 0, totalSteps: 0, phase: 'playing', message: '',
    level: null, finishedLevels: [] };
}
export function startLevel(run, index) {
  const maze = buildLevel(index);
  run.levelIndex = index;
  run.phase = 'playing';
  run.level = {
    maze, x: maze.start.x, y: maze.start.y, drawX: maze.start.x, drawY: maze.start.y,
    facing: 'right', steps: 0, elapsed: 0, hearts: START_HEARTS,
    hasKey: false, keyTaken: false, shears: 1, lantern: LANTERN_MAX, flaring: false,
    explored: new Set(), trail: [keyOf(maze.start.x, maze.start.y)],
    queue: [], moveT: 0, fromX: maze.start.x, fromY: maze.start.y,
    bumpT: 0, shakeT: 0, flashT: 0, hedgeT: 0, events: [],
  };
  revealAround(run.level, REVEAL_RADIUS);
  run.message = maze.spec.lesson;
  return run.level;
}
export function revealAround(level, radius) {
  for (let y = level.y - radius; y <= level.y + radius; y++)
    for (let x = level.x - radius; x <= level.x + radius; x++)
      if (x >= 0 && y >= 0 && x < level.maze.size && y < level.maze.size &&
          Math.hypot(x - level.x, y - level.y) <= radius + 0.4) level.explored.add(keyOf(x, y));
}
const emit = (level, type) => level.events.push(type);
export function drainEvents(level) { const e = level.events; level.events = []; return e; }

// One deliberate step. Returns what happened so tests and sound can react.
export function tryStep(run, dirName) {
  const level = run.level, maze = level.maze;
  if (run.phase !== 'playing') return 'idle';
  const dir = DIRS.find(d => d.name === dirName);
  level.facing = dirName;
  const nx = level.x + dir.dx, ny = level.y + dir.dy;
  const tile = tileAt(maze, nx, ny);
  if (tile === TILE.GATE && !level.hasKey && !maze.gateOpen) {
    level.bumpT = 1; level.shakeT = 0.35; emit(level, 'locked');
    run.message = 'Locked. The Golden Key is hidden somewhere in this garden.';
    return 'locked';
  }
  if (!isWalkable(maze, nx, ny, { hasKey: level.hasKey })) {
    level.bumpT = 1; level.shakeT = 0.35; emit(level, 'bump');
    return 'bump';
  }
  level.fromX = level.x; level.fromY = level.y;
  level.x = nx; level.y = ny; level.moveT = 1; level.steps++;
  level.trail.push(keyOf(nx, ny));
  revealAround(level, level.flaring ? LANTERN_RADIUS : REVEAL_RADIUS);
  emit(level, 'step');
  if (tile === TILE.GATE && !maze.gateOpen) {
    maze.gateOpen = true; level.hasKey = false; emit(level, 'unlock');
    run.message = 'The brass gate swings open. The Golden Gate is close now.';
  }
  if (maze.keyTile && !level.keyTaken && nx === maze.keyTile.x && ny === maze.keyTile.y) {
    level.keyTaken = true; level.hasKey = true; emit(level, 'key');
    run.message = 'Golden Key found! Take it to the brass gate.';
  }
  if (tile === TILE.THORN) {
    maze.grid[ny][nx] = TILE.PATH;
    level.hearts--; level.elapsed += THORN_TIME_PENALTY; level.flashT = 1; level.shakeT = 0.6;
    emit(level, 'thorn');
    run.message = 'Thorns! A heart lost and ' + THORN_TIME_PENALTY + ' seconds gone.';
    if (level.hearts <= 0) { run.phase = 'lost'; emit(level, 'lose'); return 'lost'; }
  }
  if (nx === maze.exit.x && ny === maze.exit.y) return finishLevel(run);
  return 'moved';
}
export function finishLevel(run) {
  const level = run.level;
  run.totalTime += level.elapsed; run.totalSteps += level.steps;
  run.finishedLevels.push({ name: level.maze.spec.name, time: level.elapsed, steps: level.steps, hearts: level.hearts });
  emit(level, 'win');
  run.phase = run.levelIndex >= LEVELS.length - 1 ? 'won' : 'level-clear';
  run.message = run.phase === 'won' ? 'THE MAP IS COMPLETE' : 'Garden mapped! The next hedge maze awaits.';
  // The whole garden is charted now: the finished map is the trophy.
  for (let y = 0; y < level.maze.size; y++) for (let x = 0; x < level.maze.size; x++) level.explored.add(keyOf(x, y));
  return run.phase;
}
export function nextLevel(run) {
  if (run.phase === 'level-clear') startLevel(run, run.levelIndex + 1);
  return run;
}
export function restartLevel(run) { startLevel(run, run.levelIndex); return run; }

// Hedge shears: cut the hedge Pip faces, once per garden, and walk the new route.
export function useShears(run) {
  const level = run.level, maze = level.maze;
  if (run.phase !== 'playing') return 'idle';
  if (level.shears <= 0) { run.message = 'The shears are spent for this garden.'; return 'spent'; }
  const dir = DIRS.find(d => d.name === level.facing);
  const tx = level.x + dir.dx, ty = level.y + dir.dy;
  if (tileAt(maze, tx, ty) !== TILE.WALL || tx === 0 || ty === 0 || tx === maze.size - 1 || ty === maze.size - 1) {
    run.message = 'Face a hedge wall to cut through it with the shears (G).';
    return 'no-hedge';
  }
  maze.grid[ty][tx] = TILE.CUT;
  level.shears--; level.explored.add(keyOf(tx, ty));
  emit(level, 'cut');
  run.message = 'Snip! A new route through the hedge.';
  return 'cut';
}
// Click-to-walk: queue the BFS route to a clicked tile; preview uses the same path.
export function pathTo(run, tx, ty) {
  const level = run.level;
  return findPath(level.maze, { x: level.x, y: level.y }, { x: tx, y: ty }, { hasKey: level.hasKey });
}
export function queueWalk(run, tx, ty) {
  const path = pathTo(run, tx, ty);
  if (!path) { run.message = 'No route there — yet. A key, a cut hedge or an open living hedge may change that.'; return null; }
  run.level.queue = path;
  return path;
}
function stepToward(run, target) {
  const level = run.level;
  const dir = DIRS.find(d => level.x + d.dx === target.x && level.y + d.dy === target.y);
  return dir ? tryStep(run, dir.name) : 'idle';
}

// Advance the clock: queued walking, lantern fuel, living hedges, the deadline.
export function tick(run, dtMs) {
  const level = run.level;
  if (!level || run.phase !== 'playing') return;
  const dt = dtMs / 1000;
  level.elapsed += dt;
  if (level.moveT > 0) level.moveT = Math.max(0, level.moveT - dtMs / STEP_MS);
  level.drawX = level.fromX + (level.x - level.fromX) * (1 - level.moveT);
  level.drawY = level.fromY + (level.y - level.fromY) * (1 - level.moveT);
  if (level.bumpT > 0) level.bumpT = Math.max(0, level.bumpT - dt * 4);
  if (level.shakeT > 0) level.shakeT = Math.max(0, level.shakeT - dt * 2.4);
  if (level.flashT > 0) level.flashT = Math.max(0, level.flashT - dt * 2);
  if (level.flaring && level.lantern > 0) {
    level.lantern = Math.max(0, level.lantern - LANTERN_DRAIN * dt);
    revealAround(level, LANTERN_RADIUS);
    if (level.lantern === 0) { level.flaring = false; run.message = 'The lantern gutters — let it recover.'; }
  } else level.lantern = Math.min(LANTERN_MAX, level.lantern + LANTERN_REFILL * dt);
  if (level.maze.hedgeTiles.length) {
    level.hedgeT += dtMs;
    if (level.hedgeT >= HEDGE_PERIOD_MS) {
      level.hedgeT = 0;
      level.maze.hedgesOpen = !level.maze.hedgesOpen;
      emit(level, level.maze.hedgesOpen ? 'hedge-open' : 'hedge-close');
      run.message = level.maze.hedgesOpen ? 'The living hedges rustle open…' : 'The living hedges close with a sigh.';
    }
  }
  if (level.queue.length && level.moveT === 0) {
    const target = level.queue[0];
    const result = stepToward(run, target);
    if (result === 'moved' || result === 'level-clear' || result === 'won') level.queue.shift();
    else level.queue = [];
  }
  if (level.elapsed >= level.maze.spec.timeLimit && run.phase === 'playing') {
    run.phase = 'lost'; emit(level, 'lose');
    run.message = 'Darkness falls over Emberwick. The lantern is out.';
  }
}
export function formatTime(seconds) {
  const m = Math.floor(seconds / 60), s = seconds - m * 60;
  return String(m).padStart(2, '0') + ':' + s.toFixed(1).padStart(4, '0');
}
export function compassToExit(level) {
  const dx = level.maze.exit.x - level.x, dy = level.maze.exit.y - level.y;
  return { angle: Math.atan2(dy, dx), distance: Math.abs(dx) + Math.abs(dy) };
}

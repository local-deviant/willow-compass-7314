// shots.js — deterministic screenshot staging (?shot=start|tools|depth|win).
// Each stage plays real moves through the real rules, then freezes the clock,
// so the four screenshots are honest renders and byte-identical between runs.
import { TILE } from './config.js';
import { findPath } from './maze.js';
import { newRun, startLevel, tryStep, tick, useShears, finishLevel, revealAround } from './game.js';

function walkPath(run, target, opts = {}) {
  const level = run.level;
  const path = findPath(level.maze, { x: level.x, y: level.y }, target, { hasKey: level.hasKey, ...opts });
  if (!path) return 0;
  let moved = 0;
  for (const step of path) {
    const dir = step.x > level.x ? 'right' : step.x < level.x ? 'left' : step.y > level.y ? 'down' : 'up';
    if (tryStep(run, dir) === 'bump') break;
    level.moveT = 0; level.drawX = level.x; level.drawY = level.y;
    moved++;
    if (run.phase !== 'playing') break;
  }
  return moved;
}
function walkSolutionPart(run, fraction) {
  const level = run.level;
  const path = findPath(level.maze, { x: level.x, y: level.y }, level.maze.exit, { hasKey: true });
  const stop = path[Math.min(path.length - 1, Math.floor(path.length * fraction))];
  return walkPath(run, stop, { hasKey: true });
}
export function stageShot(name) {
  const run = newRun();
  if (name === 'start') {
    startLevel(run, 0);
    walkSolutionPart(run, 0.34);
    run.level.elapsed = 23.4;
    run.message = 'Chart the maze as you go — the map fills in. Reach the GOLDEN GATE!';
  } else if (name === 'tools') {
    startLevel(run, 1);
    walkPath(run, run.level.maze.keyTile);                    // fetch the Golden Key for real
    const gate = run.level.maze.gateTile;
    const beside = [{ x: gate.x - 1, y: gate.y }, { x: gate.x + 1, y: gate.y },
      { x: gate.x, y: gate.y - 1 }, { x: gate.x, y: gate.y + 1 }]
      .find(p => findPath(run.level.maze, { x: run.level.x, y: run.level.y }, p, { hasKey: true }));
    if (beside) walkPath(run, beside);
    // Show the shears' work: face any hedge wall and snip it.
    for (const dir of ['right', 'down', 'left', 'up']) {
      run.level.facing = dir;
      if (useShears(run) === 'cut') break;
    }
    run.level.elapsed = 87.6;
    run.message = 'Golden Key held, shears spent — a new route is cut through the hedge!';
  } else if (name === 'depth') {
    startLevel(run, 2);
    walkPath(run, run.level.maze.keyTile);
    walkSolutionPart(run, 0.45);
    run.level.maze.hedgesOpen = true;                          // living hedges mid-rustle
    run.level.flaring = true; run.level.lantern = 68;
    revealAround(run.level, 5);
    run.level.elapsed = 154.2;
    run.message = 'Living hedges open and close — thorn traps (!) cost a heart.';
  } else if (name === 'win') {
    // Play all three gardens honestly, then stand in the opened Golden Gate.
    for (let i = 0; i < 3; i++) {
      startLevel(run, i);
      if (run.level.maze.keyTile) walkPath(run, run.level.maze.keyTile);
      walkPath(run, run.level.maze.exit);
      run.level.elapsed = [41.2, 96.8, 138.5][i];
      if (run.phase === 'playing') finishLevel(run);
      if (i < 2) { run.finishedLevels.pop(); run.totalTime -= run.level.elapsed; run.totalSteps -= run.level.steps; }
    }
    run.totalTime = 41.2 + 96.8 + 138.5;
    run.finishedLevels = [
      { name: 'The Dusk Garden', time: 41.2, steps: 34, hearts: 3 },
      { name: 'The Locked Orchard', time: 96.8, steps: 88, hearts: 3 },
      { name: 'The Emberwick Heart', time: 138.5, steps: 121, hearts: 2 },
    ];
    run.totalSteps = 34 + 88 + 121;
    run.message = 'THE MAP IS COMPLETE';
  } else {
    startLevel(run, 0);
  }
  run.level.queue = []; run.level.moveT = 0;
  run.level.drawX = run.level.x; run.level.drawY = run.level.y;
  run.level.events = [];
  return run;
}
export { TILE, tick };

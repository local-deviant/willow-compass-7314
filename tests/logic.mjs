// tests/logic.mjs — headless proof the gardens are solvable and the rules bite.
// Run: node tests/logic.mjs   (exits non-zero on the first failure count > 0)
import { LEVELS, TILE } from '../game/src/config.js';
import { buildLevel, findPath, isWalkable } from '../game/src/maze.js';
import { newRun, startLevel, tryStep, tick, useShears, queueWalk, nextLevel } from '../game/src/game.js';
import { stageShot } from '../game/src/shots.js';

let pass = 0, fail = 0;
const check = (name, cond) => { cond ? pass++ : fail++; console.log((cond ? 'PASS ' : 'FAIL ') + name); };
const walk = (run, target) => {
  queueWalk(run, target.x, target.y);
  for (let g = 0; g < 6000 && run.level.queue.length && run.phase === 'playing'; g++) tick(run, 130);
};

for (let i = 0; i < 3; i++) {
  const maze = buildLevel(i), spec = LEVELS[i];
  check(`L${i + 1} size ${spec.size}x${spec.size}`, maze.size === spec.size);
  check(`L${i + 1} solvable with key`, !!findPath(maze, maze.start, maze.exit, { hasKey: true }));
  check(`L${i + 1} deterministic rebuild`, JSON.stringify(buildLevel(i).grid) === JSON.stringify(maze.grid));
  if (spec.gates) {
    check(`L${i + 1} gate truly bars exit without key`, !findPath(maze, maze.start, maze.exit, { hasKey: false }));
    check(`L${i + 1} key reachable without gate`, !!findPath(maze, maze.start, maze.keyTile, { hasKey: false }));
  }
  check(`L${i + 1} thorns placed (${maze.thornTiles.length})`, maze.thornTiles.length === spec.thorns);
  check(`L${i + 1} living hedges placed (${maze.hedgeTiles.length})`, maze.hedgeTiles.length === spec.hedges);
  check(`L${i + 1} solution length ${maze.solutionLength} fits timer`, maze.solutionLength * 0.4 < spec.timeLimit);
}
// Full playthrough through the real rules: key first, then the Golden Gate.
{
  const run = newRun();
  for (let i = 0; i < 3; i++) {
    startLevel(run, i);
    if (run.level.maze.keyTile) { walk(run, run.level.maze.keyTile); check(`play L${i + 1} key taken`, run.level.keyTaken && run.level.hasKey); }
    walk(run, run.level.maze.exit);
    check(`play L${i + 1} cleared (${run.phase})`, run.phase === (i < 2 ? 'level-clear' : 'won'));
    check(`play L${i + 1} map fully charted`, run.level.explored.size === run.level.maze.size ** 2);
    if (run.phase === 'level-clear') nextLevel(run);
  }
  check('play total steps counted', run.totalSteps > 100);
}
// Locked gate refuses, bump refuses, shears cut exactly once.
{
  const run = newRun(); startLevel(run, 1);
  const gate = run.level.maze.gateTile;
  const beside = [{ x: gate.x - 1, y: gate.y, d: 'right' }, { x: gate.x + 1, y: gate.y, d: 'left' },
    { x: gate.x, y: gate.y - 1, d: 'down' }, { x: gate.x, y: gate.y + 1, d: 'up' }]
    .find(p => findPath(run.level.maze, run.level.maze.start, p, { hasKey: false }));
  walk(run, beside);
  check('locked gate refuses without key', tryStep(run, beside.d) === 'locked');
  const run2 = newRun(); startLevel(run2, 0);
  check('hedge wall bumps', tryStep(run2, 'up') === 'bump' || tryStep(run2, 'left') === 'bump');
  run2.level.facing = 'up';
  check('shears refuse border hedge', useShears(run2) === 'no-hedge');
  let cut = null;
  for (const d of ['right', 'down', 'left', 'up']) { run2.level.facing = d; cut = useShears(run2); if (cut === 'cut') break; }
  check('shears cut a hedge once', cut === 'cut' && run2.level.shears === 0);
  check('shears spent after one cut', useShears(run2) === 'spent');
}
// Thorn trap: heart + time penalty, then the thorn is gone.
{
  const run = newRun(); startLevel(run, 0);
  const thorn = run.level.maze.thornTiles[0];
  const before = { hearts: run.level.hearts, elapsed: run.level.elapsed };
  walk(run, thorn);
  check('thorn costs a heart', run.level.hearts === before.hearts - 1);
  check('thorn adds time penalty', run.level.elapsed >= before.elapsed + 5);
  check('thorn tile cleared after sting', run.level.maze.grid[thorn.y][thorn.x] === TILE.PATH);
}
// Living hedges toggle on the beat and never make L3 unsolvable.
{
  const run = newRun(); startLevel(run, 2);
  const wasOpen = run.level.maze.hedgesOpen;
  for (let g = 0; g < 60; g++) tick(run, 130);
  check('living hedges toggle', run.level.maze.hedgesOpen !== wasOpen);
  check('L3 solvable hedges open or shut', !!findPath(run.level.maze, run.level.maze.start, run.level.maze.exit, { hasKey: true }));
}
// Lantern flare drains, rest refills; deadline loses; screenshot stages stage.
{
  const run = newRun(); startLevel(run, 0);
  run.level.flaring = true; tick(run, 1000);
  check('lantern flare drains fuel', run.level.lantern < 100);
  run.level.flaring = false; const drained = run.level.lantern; tick(run, 1000);
  check('lantern refills at rest', run.level.lantern > drained);
  run.level.elapsed = run.level.maze.spec.timeLimit - 0.01; tick(run, 100);
  check('darkness deadline loses', run.phase === 'lost');
  for (const name of ['start', 'tools', 'depth', 'win']) {
    const staged = stageShot(name);
    check(`shot ${name} stages (phase ${staged.phase}, steps ${staged.level.steps})`, !!staged.level);
  }
  check('shot win is won with totals', stageShot('win').phase === 'won' && stageShot('win').totalSteps === 243);
  check('shot tools holds the key', stageShot('tools').level.hasKey === true);
}
console.log(`\n${pass} pass / ${fail} fail`);
process.exit(fail ? 1 : 0);

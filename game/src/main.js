// main.js — boots Pip & the Emberwick Maze and runs the frame loop.
// Normal play is real-time; ?shot=<stage> freezes a staged, honest render;
// ?test=1 auto-plays all three gardens and reports into the page for tests.
import { VIEW } from './config.js';
import { newRun, startLevel, tryStep, tick, useShears, queueWalk, pathTo,
  nextLevel, restartLevel, drainEvents } from './game.js';
import { findPath } from './maze.js';
import { drawScene } from './render.js';
import { attachInput } from './input.js';
import { playEvent, setMuted, isMuted } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = VIEW.width; canvas.height = VIEW.height;
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

let run = shot ? stageShot(shot) : (() => { const r = newRun(); startLevel(r, 0); return r; })();
let preview = null;
const ui = { time: shot ? 4200 : 0, preview: null };

function announce() {
  const level = run.level;
  status.textContent = run.message + ' Garden ' + (run.levelIndex + 1) + ', ' +
    level.steps + ' steps, ' + level.hearts + ' hearts.';
}
function playEvents() { for (const type of drainEvents(run.level)) playEvent(type); }

const input = attachInput(canvas, {
  mazeSize: () => run.level.maze.size,
  onDirection(dir) {
    if (shot) return;
    run.level.queue = [];
    tryStep(run, dir); playEvents(); announce();
  },
  onFlare(on) { if (!shot && run.phase === 'playing') run.level.flaring = on && run.level.lantern > 0; },
  onShears() { if (!shot) { useShears(run); playEvents(); announce(); } },
  onRestart() { if (!shot) { restartLevel(run); announce(); } },
  onMute() { setMuted(!isMuted()); run.message = isMuted() ? 'Sound off.' : 'Sound on.'; },
  onPause() {
    if (shot) return;
    if (run.phase === 'playing') run.phase = 'paused';
    else if (run.phase === 'paused') run.phase = 'playing';
  },
  onConfirm() {
    if (shot) return;
    if (run.phase === 'level-clear') { nextLevel(run); announce(); }
    else if (run.phase === 'won') { run = newRun(); startLevel(run, 0); announce(); }
    else if (run.phase === 'lost') { restartLevel(run); announce(); }
  },
  onHover(tx, ty) {
    if (shot || run.phase !== 'playing') { ui.preview = null; return; }
    ui.preview = pathTo(run, tx, ty);
  },
  onClickTile(tx, ty) {
    if (shot || run.phase !== 'playing') return;
    queueWalk(run, tx, ty); announce();
  },
});

let last = null, heldT = 0;
function frame(now) {
  if (last === null) last = now;
  const dt = Math.min(100, now - last); last = now;
  if (!shot) {
    ui.time += dt;
    if (run.phase === 'playing') {
      heldT += dt;
      const held = input.heldDirections();
      if (held.length && heldT > 150 && run.level.moveT === 0) {
        heldT = 0; run.level.queue = []; tryStep(run, held[held.length - 1]); playEvents();
      }
      tick(run, dt); playEvents();
    }
  }
  ui.preview = preview && !shot ? ui.preview : ui.preview;
  drawScene(ctx, run, ui);
  requestAnimationFrame(frame);
}
announce();
requestAnimationFrame(frame);

// Headless self-test: solve every garden through the real rules, then report.
if (params.get('test') === '1') {
  const report = { levels: [], errors: [] };
  try {
    const testRun = newRun();
    for (let i = 0; i < 3; i++) {
      startLevel(testRun, i);
      const level = testRun.level;
      if (level.maze.keyTile) queueWalk(testRun, level.maze.keyTile.x, level.maze.keyTile.y);
      for (let guard = 0; guard < 4000 && level.queue.length; guard++) tick(testRun, 130);
      const gotKey = !level.maze.keyTile || level.keyTaken;
      queueWalk(testRun, level.maze.exit.x, level.maze.exit.y);
      for (let guard = 0; guard < 6000 && testRun.phase === 'playing'; guard++) tick(testRun, 130);
      report.levels.push({ level: i + 1, gotKey, phase: testRun.phase, steps: level.steps, hearts: level.hearts });
      if (testRun.phase === 'level-clear') nextLevel(testRun);
    }
    report.finalPhase = testRun.phase;
    report.totalSteps = testRun.totalSteps;
  } catch (err) { report.errors.push(String(err && err.stack || err)); }
  const pre = document.createElement('pre');
  pre.id = 'test-report';
  pre.textContent = JSON.stringify(report);
  document.body.appendChild(pre);
  document.title = 'TEST ' + (report.finalPhase === 'won' && !report.errors.length ? 'PASS' : 'FAIL');
}
export { findPath };

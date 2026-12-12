// render.js — paints the dusk garden, Pip, the Golden Gate beacon and the HUD.
// Everything is drawn with canvas shapes and seeded speckle: no image files.
import { VIEW, BOARD, PANEL, TILE, PALETTE, LANTERN_MAX } from './config.js';
import { tileHash } from './random.js';
import { keyOf } from './maze.js';
import { formatTime, compassToExit } from './game.js';
import { drawMinimap, roundRect, star } from './minimap.js';

export function tileSize(maze) { return BOARD.size / maze.size; }
export function tileCenter(maze, tx, ty) {
  const s = tileSize(maze);
  return { x: BOARD.x + (tx + 0.5) * s, y: BOARD.y + (ty + 0.5) * s, s };
}
export function drawScene(ctx, run, ui) {
  const level = run.level, t = ui.time;
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  sky.addColorStop(0, PALETTE.skyTop); sky.addColorStop(1, PALETTE.skyBottom);
  ctx.fillStyle = sky; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  drawStars(ctx, t);
  drawHeader(ctx, run);
  ctx.save();
  if (level.shakeT > 0) ctx.translate(Math.sin(t / 18) * 5 * level.shakeT, Math.cos(t / 22) * 4 * level.shakeT);
  drawBoard(ctx, run, ui);
  ctx.restore();
  drawPanel(ctx, run, ui);
  if (level.flashT > 0) { ctx.fillStyle = 'rgba(255,60,80,' + (0.22 * level.flashT) + ')'; ctx.fillRect(0, 0, VIEW.width, VIEW.height); }
  if (run.phase !== 'playing') drawOverlay(ctx, run, ui);
  const vig = ctx.createRadialGradient(640, 400, 420, 640, 400, 900);
  vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, 'rgba(5,5,20,0.42)');
  ctx.fillStyle = vig; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}
function drawStars(ctx, t) {
  ctx.fillStyle = 'rgba(255,243,214,0.8)';
  for (let i = 0; i < 90; i++) {
    const x = tileHash(i, 7, 1) * VIEW.width, y = tileHash(i, 13, 2) * 300;
    const tw = 0.4 + 0.6 * Math.abs(Math.sin(t / 900 + i));
    ctx.globalAlpha = tw * 0.75;
    ctx.fillRect(x, y, 2.2, 2.2);
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#f7e7bd'; ctx.beginPath(); ctx.arc(1218, 46, 24, 0, 7); ctx.fill();
  ctx.fillStyle = PALETTE.skyTop; ctx.beginPath(); ctx.arc(1206, 38, 21, 0, 7); ctx.fill();
}
function drawHeader(ctx, run) {
  const level = run.level;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.gold; ctx.font = 'bold 40px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText('Pip & the Emberwick Maze', 36, 42);
  ctx.fillStyle = PALETTE.cream; ctx.font = 'bold 21px Georgia, serif';
  ctx.fillText('Garden ' + (run.levelIndex + 1) + ' of 3 · ' + level.maze.spec.name, 38, 72);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#fff'; ctx.font = 'bold 38px "Courier New", monospace';
  ctx.fillText(formatTime(level.elapsed), 900, 42);
  ctx.font = 'bold 17px Georgia, serif'; ctx.fillStyle = PALETTE.cream;
  const left = Math.max(0, level.maze.spec.timeLimit - level.elapsed);
  ctx.fillText('lantern dark in ' + formatTime(left) + ' · ' + level.steps + ' steps', 900, 72);
  ctx.textAlign = 'left';
}
function drawBoard(ctx, run, ui) {
  const level = run.level, maze = level.maze, s = tileSize(maze), t = ui.time;
  ctx.fillStyle = '#0e2a1a'; roundRect(ctx, BOARD.x - 10, BOARD.y - 10, BOARD.size + 20, BOARD.size + 20, 14); ctx.fill();
  ctx.strokeStyle = PALETTE.goldDeep; ctx.lineWidth = 3; ctx.stroke();
  for (let y = 0; y < maze.size; y++) for (let x = 0; x < maze.size; x++) drawTile(ctx, level, x, y, t);
  if (ui.preview && ui.preview.length) {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (const p of ui.preview) { const c = tileCenter(maze, p.x, p.y); ctx.beginPath(); ctx.arc(c.x, c.y, Math.max(2.6, s * 0.11), 0, 7); ctx.fill(); }
  }
  if (maze.keyTile && !level.keyTaken) drawKey(ctx, level, t);
  drawPip(ctx, level, t);
  // Fog of war: uncharted ground sits in dusk shadow, charted ground glows warm.
  for (let y = 0; y < maze.size; y++) for (let x = 0; x < maze.size; x++) {
    if (level.explored.has(keyOf(x, y))) continue;
    ctx.fillStyle = PALETTE.fog;
    ctx.fillRect(BOARD.x + x * s, BOARD.y + y * s, s + 0.5, s + 0.5);
  }
  drawBeacon(ctx, level, t);
  drawLanternGlow(ctx, level, t);
}
function drawTile(ctx, level, x, y, t) {
  const maze = level.maze, s = tileSize(maze);
  const px = BOARD.x + x * s, py = BOARD.y + y * s, tile = maze.grid[y][x];
  const explored = level.explored.has(keyOf(x, y));
  if (tile === TILE.WALL || (tile === TILE.HEDGE && !maze.hedgesOpen)) {
    ctx.fillStyle = tile === TILE.HEDGE ? '#6d4c1f' : PALETTE.hedgeDark;
    ctx.fillRect(px, py, s + 0.5, s + 0.5);
    ctx.fillStyle = tile === TILE.HEDGE ? '#8a6428' : PALETTE.hedge;
    roundRect(ctx, px + 1.5, py + 1.5, s - 3, s - 3, Math.min(7, s * 0.24)); ctx.fill();
    ctx.fillStyle = tile === TILE.HEDGE ? '#c99b4a' : PALETTE.hedgeLight;
    roundRect(ctx, px + 2.5, py + 2.5, s - 5, s * 0.42, Math.min(6, s * 0.2)); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    for (let i = 0; i < 3; i++) {
      const hx = px + 3 + tileHash(x, y, i) * (s - 6), hy = py + 3 + tileHash(y, x, i + 9) * (s * 0.5);
      ctx.beginPath(); ctx.arc(hx, hy, Math.max(1.2, s * 0.055), 0, 7); ctx.fill();
    }
    if (tile === TILE.HEDGE) { // living hedge: warning chevrons, it will move
      drawChevrons(ctx, px + s / 2, py + s / 2, s, PALETTE.gold);
    }
    return;
  }
  ctx.fillStyle = (x + y) % 2 ? PALETTE.soil : PALETTE.soilLight;
  ctx.fillRect(px, py, s + 0.5, s + 0.5);
  ctx.fillStyle = 'rgba(120,72,30,0.5)';
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(px + 3 + tileHash(x, y, i + 20) * (s - 6), py + 3 + tileHash(y, x, i + 30) * (s - 6), Math.max(1, s * 0.045), 0, 7);
    ctx.fill();
  }
  if (tile === TILE.CUT) {
    ctx.strokeStyle = '#6d4c1f'; ctx.lineWidth = Math.max(2, s * 0.09);
    ctx.beginPath(); ctx.moveTo(px + s * 0.2, py + s * 0.8); ctx.lineTo(px + s * 0.8, py + s * 0.2); ctx.stroke();
    ctx.fillStyle = PALETTE.hedgeLight;
    ctx.beginPath(); ctx.arc(px + s * 0.3, py + s * 0.72, s * 0.16, 0, 7); ctx.arc(px + s * 0.68, py + s * 0.3, s * 0.13, 0, 7); ctx.fill();
  }
  if (tile === TILE.THORN) {
    ctx.fillStyle = PALETTE.thorn;
    ctx.beginPath(); ctx.arc(px + s / 2, py + s / 2, s * 0.4, 0, 7); ctx.fill();
    ctx.strokeStyle = PALETTE.thornTip; ctx.lineWidth = Math.max(1.6, s * 0.07);
    for (let i = 0; i < 7; i++) {
      const a = i * Math.PI * 2 / 7 + tileHash(x, y, i) * 0.5;
      ctx.beginPath(); ctx.moveTo(px + s / 2, py + s / 2);
      ctx.lineTo(px + s / 2 + Math.cos(a) * s * 0.48, py + s / 2 + Math.sin(a) * s * 0.48); ctx.stroke();
    }
    if (explored) { ctx.fillStyle = '#fff'; ctx.font = 'bold ' + Math.max(10, s * 0.5) + 'px Georgia, serif'; ctx.textAlign = 'center'; ctx.fillText('!', px + s / 2, py + s / 2 + 1); ctx.textAlign = 'left'; }
  }
  if (tile === TILE.GATE) drawGate(ctx, level, px, py, s);
  if (tile === TILE.HEDGE && maze.hedgesOpen) {
    ctx.strokeStyle = '#8a6428'; ctx.lineWidth = Math.max(2, s * 0.08); ctx.setLineDash([4, 3]);
    ctx.strokeRect(px + 3, py + 3, s - 6, s - 6); ctx.setLineDash([]);
    drawChevrons(ctx, px + s / 2, py + s / 2, s, '#6d4c1f');
  }
  if (x === maze.start.x && y === maze.start.y) {
    ctx.font = 'bold ' + Math.max(9, s * 0.34) + 'px Georgia, serif'; ctx.textAlign = 'center';
    const sw = ctx.measureText('START').width + 8;
    ctx.fillStyle = 'rgba(20,40,24,0.8)'; roundRect(ctx, px + s / 2 - sw / 2, py + s * 0.72, sw, Math.max(13, s * 0.44), 4); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillText('START', px + s / 2, py + s * 0.72 + Math.max(13, s * 0.44) / 2 + 1); ctx.textAlign = 'left';
  }
}
function drawChevrons(ctx, cx, cy, s, color) {
  ctx.fillStyle = color;
  for (const flip of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(cx, cy + flip * s * 0.34);
    ctx.lineTo(cx - s * 0.2, cy + flip * s * 0.08);
    ctx.lineTo(cx + s * 0.2, cy + flip * s * 0.08);
    ctx.closePath(); ctx.fill();
  }
}
function drawGate(ctx, level, px, py, s) {
  const open = level.maze.gateOpen;
  ctx.fillStyle = open ? 'rgba(255,211,77,0.35)' : '#4a2f10';
  ctx.fillRect(px, py, s, s);
  ctx.fillStyle = '#8a6428'; ctx.fillRect(px, py, s * 0.16, s); ctx.fillRect(px + s * 0.84, py, s * 0.16, s);
  if (!open) {
    ctx.fillStyle = '#d9a441';
    for (let i = 0; i < 3; i++) ctx.fillRect(px + s * (0.3 + i * 0.2), py + s * 0.08, s * 0.09, s * 0.84);
    ctx.fillStyle = PALETTE.gold; ctx.beginPath(); ctx.arc(px + s / 2, py + s / 2, s * 0.21, 0, 7); ctx.fill();
    ctx.fillStyle = '#4a2f10'; ctx.beginPath(); ctx.arc(px + s / 2, py + s * 0.46, s * 0.08, 0, 7); ctx.fill();
    ctx.fillRect(px + s / 2 - s * 0.035, py + s * 0.5, s * 0.07, s * 0.16);
  } else {
    ctx.fillStyle = '#fff3d6'; ctx.font = 'bold ' + Math.max(10, s * 0.42) + 'px Georgia, serif';
    ctx.textAlign = 'center'; ctx.fillText('OPEN', px + s / 2, py + s / 2); ctx.textAlign = 'left';
  }
}
function drawBeacon(ctx, level, t) {
  const maze = level.maze, c = tileCenter(maze, maze.exit.x, maze.exit.y), s = c.s;
  const beam = ctx.createLinearGradient(0, BOARD.y - 6, 0, c.y);
  beam.addColorStop(0, 'rgba(255,211,77,0)');
  beam.addColorStop(1, 'rgba(255,211,77,' + (0.5 + 0.16 * Math.sin(t / 320)) + ')');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(c.x - s * 0.16, BOARD.y - 4); ctx.lineTo(c.x + s * 0.16, BOARD.y - 4);
  ctx.lineTo(c.x + s * 0.62, c.y); ctx.lineTo(c.x - s * 0.62, c.y); ctx.closePath(); ctx.fill();
  const glow = ctx.createRadialGradient(c.x, c.y, 2, c.x, c.y, s * 2.1);
  glow.addColorStop(0, 'rgba(255,225,130,0.95)'); glow.addColorStop(1, 'rgba(255,180,40,0)');
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(c.x, c.y, s * 2.1, 0, 7); ctx.fill();
  // The Golden Gate arch itself.
  ctx.strokeStyle = PALETTE.goldDeep; ctx.lineWidth = Math.max(3.4, s * 0.16);
  ctx.beginPath(); ctx.arc(c.x, c.y + s * 0.42, s * 0.42, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = PALETTE.gold;
  ctx.fillRect(c.x - s * 0.5, c.y - s * 0.02, s * 0.16, s * 0.5);
  ctx.fillRect(c.x + s * 0.34, c.y - s * 0.02, s * 0.16, s * 0.5);
  ctx.fillStyle = '#fff7dd'; star(ctx, c.x, c.y - s * 0.1, s * 0.3, s * 0.14);
  ctx.font = 'bold ' + Math.max(13, s * 0.54) + 'px Georgia, serif'; ctx.textAlign = 'center';
  const label = '★ GOLDEN GATE ★', w = ctx.measureText(label).width + 16;
  const lx = Math.min(Math.max(c.x, BOARD.x + w / 2 + 4), BOARD.x + BOARD.size - w / 2 - 4);
  const ly = c.y - s * 1.28;
  ctx.fillStyle = 'rgba(20,16,4,0.82)';
  roundRect(ctx, lx - w / 2, ly - 13, w, 27, 7); ctx.fill();
  ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.fillStyle = PALETTE.gold; ctx.fillText(label, lx, ly + 1);
  ctx.textAlign = 'left';
}
function drawKey(ctx, level, t) {
  const c = tileCenter(level.maze, level.maze.keyTile.x, level.maze.keyTile.y), s = c.s;
  const bob = Math.sin(t / 260) * s * 0.07;
  const glow = ctx.createRadialGradient(c.x, c.y + bob, 1, c.x, c.y + bob, s * 0.95);
  glow.addColorStop(0, 'rgba(255,225,130,0.9)'); glow.addColorStop(1, 'rgba(255,180,40,0)');
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(c.x, c.y + bob, s * 0.95, 0, 7); ctx.fill();
  ctx.strokeStyle = '#b8860b'; ctx.lineWidth = Math.max(3, s * 0.13);
  ctx.beginPath(); ctx.arc(c.x - s * 0.16, c.y + bob, s * 0.19, 0, 7); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(c.x, c.y + bob); ctx.lineTo(c.x + s * 0.42, c.y + bob); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(c.x + s * 0.3, c.y + bob); ctx.lineTo(c.x + s * 0.3, c.y + bob + s * 0.18);
  ctx.moveTo(c.x + s * 0.42, c.y + bob); ctx.lineTo(c.x + s * 0.42, c.y + bob + s * 0.24); ctx.stroke();
}
function drawPip(ctx, level, t) {
  const s = tileSize(level.maze);
  const cx = BOARD.x + (level.drawX + 0.5) * s, cy = BOARD.y + (level.drawY + 0.5) * s;
  const bump = level.bumpT > 0 ? Math.sin(level.bumpT * Math.PI) * s * 0.14 : 0;
  const dirVec = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[level.facing];
  const x = cx - dirVec[0] * bump, y = cy - dirVec[1] * bump + Math.sin(t / 240) * s * 0.02;
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.ellipse(x, y + s * 0.42, s * 0.34, s * 0.12, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#b03a48'; // Pip's red cartographer cloak
  ctx.beginPath(); ctx.moveTo(x, y - s * 0.34);
  ctx.quadraticCurveTo(x + s * 0.42, y + s * 0.1, x + s * 0.36, y + s * 0.44);
  ctx.lineTo(x - s * 0.36, y + s * 0.44);
  ctx.quadraticCurveTo(x - s * 0.42, y + s * 0.1, x, y - s * 0.34); ctx.fill();
  ctx.fillStyle = '#f2c79b'; ctx.beginPath(); ctx.arc(x, y - s * 0.2, s * 0.24, 0, 7); ctx.fill();
  ctx.fillStyle = '#31572c'; // wide mapper's hat
  ctx.beginPath(); ctx.ellipse(x, y - s * 0.36, s * 0.42, s * 0.13, 0, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y - s * 0.38, s * 0.24, Math.PI, 0); ctx.fill();
  ctx.fillStyle = PALETTE.gold; ctx.fillRect(x - s * 0.24, y - s * 0.42, s * 0.48, s * 0.07);
  ctx.fillStyle = '#222';
  ctx.beginPath(); ctx.arc(x + dirVec[0] * s * 0.09 - s * 0.09, y - s * 0.18 + dirVec[1] * s * 0.05, Math.max(1.6, s * 0.045), 0, 7);
  ctx.arc(x + dirVec[0] * s * 0.09 + s * 0.09, y - s * 0.18 + dirVec[1] * s * 0.05, Math.max(1.6, s * 0.045), 0, 7); ctx.fill();
  // The lantern, held toward the facing side, is the light source of the garden.
  const lx = x + dirVec[0] * s * 0.46, ly = y + s * 0.14 + dirVec[1] * s * 0.2;
  ctx.strokeStyle = '#5a3a12'; ctx.lineWidth = Math.max(2, s * 0.06);
  ctx.beginPath(); ctx.moveTo(x + dirVec[0] * s * 0.2, y + s * 0.08); ctx.lineTo(lx, ly - s * 0.14); ctx.stroke();
  ctx.fillStyle = '#3a2a10'; roundRect(ctx, lx - s * 0.13, ly - s * 0.16, s * 0.26, s * 0.34, 3); ctx.fill();
  ctx.fillStyle = level.flaring ? '#fff3b0' : PALETTE.gold;
  roundRect(ctx, lx - s * 0.09, ly - s * 0.11, s * 0.18, s * 0.24, 2); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = 'bold ' + Math.max(11, s * 0.42) + 'px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('PIP', x, y - s * 0.62); ctx.textAlign = 'left';
}
function drawLanternGlow(ctx, level, t) {
  const s = tileSize(level.maze);
  const cx = BOARD.x + (level.drawX + 0.5) * s, cy = BOARD.y + (level.drawY + 0.5) * s;
  const radius = s * (level.flaring ? 5.4 : 3.4) * (1 + 0.03 * Math.sin(t / 300));
  const glow = ctx.createRadialGradient(cx, cy, s * 0.4, cx, cy, radius);
  glow.addColorStop(0, 'rgba(255,214,110,0.30)'); glow.addColorStop(1, 'rgba(255,180,60,0)');
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(cx, cy, radius, 0, 7); ctx.fill();
}

function panelBox(ctx, x, y, w, h, title) {
  ctx.fillStyle = 'rgba(35,41,70,0.92)'; roundRect(ctx, x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 2; ctx.stroke();
  if (title) {
    ctx.fillStyle = PALETTE.gold; ctx.font = 'bold 19px Georgia, serif'; ctx.textAlign = 'left';
    ctx.fillText(title, x + 16, y + 22);
  }
}
function drawPanel(ctx, run, ui) {
  const level = run.level, maze = level.maze;
  ctx.textBaseline = 'middle';
  panelBox(ctx, PANEL.x, PANEL.y, PANEL.width, PANEL.height, null);
  ctx.fillStyle = PALETTE.gold; ctx.font = 'bold 24px Georgia, serif';
  ctx.fillText("PIP'S MAP — fills as you explore", PANEL.x + 20, PANEL.y + 30);
  const mapSize = 252;
  drawMinimap(ctx, level, PANEL.x + 24, PANEL.y + 56, mapSize, ui.time);
  const charted = Math.round(100 * level.explored.size / (maze.size * maze.size));
  ctx.fillStyle = PALETTE.cream; ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText(charted + '% charted', PANEL.x + 24, PANEL.y + 56 + mapSize + 34);
  // Compass + run counters beside the map.
  const cx = PANEL.x + 400, cy = PANEL.y + 150;
  const compass = compassToExit(level);
  ctx.fillStyle = '#171c36'; ctx.beginPath(); ctx.arc(cx, cy, 62, 0, 7); ctx.fill();
  ctx.strokeStyle = PALETTE.goldDeep; ctx.lineWidth = 3; ctx.stroke();
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(compass.angle);
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath(); ctx.moveTo(48, 0); ctx.lineTo(-16, -15); ctx.lineTo(-6, 0); ctx.lineTo(-16, 15); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.fillStyle = PALETTE.cream; ctx.font = 'bold 17px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('GOLDEN GATE', cx, cy + 84);
  ctx.fillText(compass.distance + ' tiles away', cx, cy + 108);
  ctx.textAlign = 'left';
  const statsY = PANEL.y + 356;
  statChip(ctx, PANEL.x + 20, statsY, '⏱ TIME', formatTime(level.elapsed));
  statChip(ctx, PANEL.x + 180, statsY, '👣 STEPS', String(level.steps));
  statChip(ctx, PANEL.x + 340, statsY, '♥ HEARTS', '♥'.repeat(Math.max(0, level.hearts)) || '—');
  statChip(ctx, PANEL.x + 20, statsY + 78, '🔑 KEY', maze.keyTile ? (level.keyTaken ? (level.hasKey ? 'HELD' : 'USED') : 'HIDDEN') : 'NONE NEEDED');
  statChip(ctx, PANEL.x + 180, statsY + 78, '✂ SHEARS (G)', level.shears ? 'READY ×1' : 'SPENT');
  statChip(ctx, PANEL.x + 340, statsY + 78, '🏮 LANTERN', Math.round(level.lantern) + '%');
  // Lantern fuel bar.
  ctx.fillStyle = '#171c36'; roundRect(ctx, PANEL.x + 20, statsY + 150, PANEL.width - 40, 16, 8); ctx.fill();
  ctx.fillStyle = level.lantern > 30 ? PALETTE.gold : PALETTE.red;
  roundRect(ctx, PANEL.x + 20, statsY + 150, (PANEL.width - 40) * level.lantern / LANTERN_MAX, 16, 8); ctx.fill();
  // The garden's lesson / latest event, big enough to read at a glance.
  ctx.fillStyle = 'rgba(255,243,214,0.12)'; roundRect(ctx, PANEL.x + 20, statsY + 180, PANEL.width - 40, 62, 10); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 20px Georgia, serif';
  wrapText(ctx, run.message, PANEL.x + 36, statsY + 198, PANEL.width - 72, 24, 2);
  ctx.fillStyle = PALETTE.cream; ctx.font = '17px Georgia, serif';
  ctx.fillText('WASD / arrows move · click a path to walk there', PANEL.x + 20, PANEL.y + PANEL.height - 52);
  ctx.fillText('Hold SPACE lantern flare · G shears · R restart · M mute', PANEL.x + 20, PANEL.y + PANEL.height - 26);
}
function statChip(ctx, x, y, label, value) {
  ctx.fillStyle = 'rgba(255,255,255,0.08)'; roundRect(ctx, x, y, 148, 66, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(255,211,77,0.4)'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = PALETTE.cream; ctx.font = 'bold 15px Georgia, serif'; ctx.fillText(label, x + 12, y + 18);
  ctx.fillStyle = '#fff';
  let size = 25; ctx.font = 'bold ' + size + 'px Georgia, serif';
  while (ctx.measureText(value).width > 126 && size > 13) { size -= 2; ctx.font = 'bold ' + size + 'px Georgia, serif'; }
  ctx.fillText(value, x + 12, y + 46);
}
function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
  const words = text.split(' '); let line = '', lines = 0;
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, y + lines * lineHeight); lines++; line = word;
      if (lines >= maxLines) return;
    } else line = test;
  }
  if (line && lines < maxLines) ctx.fillText(line, x, y + lines * lineHeight);
}
function drawOverlay(ctx, run, ui) {
  const level = run.level;
  ctx.fillStyle = 'rgba(10,10,28,0.45)'; ctx.fillRect(BOARD.x - 10, BOARD.y - 10, BOARD.size + 20, BOARD.size + 20);
  const cx = BOARD.x + BOARD.size / 2, cy = BOARD.y + BOARD.size / 2;
  ctx.fillStyle = 'rgba(24,20,44,0.94)'; roundRect(ctx, cx - 300, cy - 150, 600, 300, 18); ctx.fill();
  ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 3; ctx.stroke();
  ctx.textAlign = 'center';
  if (run.phase === 'won') {
    ctx.fillStyle = PALETTE.gold; ctx.font = 'bold 46px Georgia, serif';
    ctx.fillText('★ THE MAP IS COMPLETE ★', cx, cy - 92);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 27px Georgia, serif';
    ctx.fillText('Pip reached the Golden Gate before dark!', cx, cy - 38);
    ctx.font = 'bold 25px "Courier New", monospace';
    ctx.fillText('Total time ' + formatTime(run.totalTime) + ' · ' + run.totalSteps + ' steps', cx, cy + 6);
    ctx.font = '20px Georgia, serif'; ctx.fillStyle = PALETTE.cream;
    run.finishedLevels.forEach((f, i) =>
      ctx.fillText(f.name + ' — ' + formatTime(f.time) + ', ' + f.steps + ' steps, ' + f.hearts + ' hearts left', cx, cy + 42 + i * 28));
    ctx.fillStyle = PALETTE.gold; ctx.font = 'bold 21px Georgia, serif';
    ctx.fillText('Press ENTER to map Emberwick again', cx, cy + 128);
  } else if (run.phase === 'level-clear') {
    ctx.fillStyle = PALETTE.gold; ctx.font = 'bold 44px Georgia, serif';
    ctx.fillText('✦ GARDEN MAPPED ✦', cx, cy - 78);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 26px Georgia, serif';
    ctx.fillText(level.maze.spec.name + ' charted in ' + formatTime(level.elapsed), cx, cy - 24);
    ctx.fillText(level.steps + ' steps · ' + level.hearts + ' hearts left', cx, cy + 16);
    ctx.fillStyle = PALETTE.cream; ctx.font = '21px Georgia, serif';
    ctx.fillText('The finished map glows on the right →', cx, cy + 62);
    ctx.fillStyle = PALETTE.gold; ctx.font = 'bold 23px Georgia, serif';
    ctx.fillText('Press ENTER for the next garden', cx, cy + 112);
  } else if (run.phase === 'lost') {
    ctx.fillStyle = PALETTE.red; ctx.font = 'bold 44px Georgia, serif';
    ctx.fillText('🌑 DARKNESS FALLS', cx, cy - 70);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 24px Georgia, serif';
    wrapTextCentered(ctx, run.message, cx, cy - 14, 520, 32);
    ctx.fillStyle = PALETTE.cream; ctx.font = '21px Georgia, serif';
    ctx.fillText('The garden keeps its shape — try the same maze again.', cx, cy + 62);
    ctx.fillStyle = PALETTE.gold; ctx.font = 'bold 23px Georgia, serif';
    ctx.fillText('Press R to retry this garden', cx, cy + 112);
  } else if (run.phase === 'paused') {
    ctx.fillStyle = PALETTE.gold; ctx.font = 'bold 44px Georgia, serif';
    ctx.fillText('⏸ PAUSED', cx, cy - 30);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 22px Georgia, serif';
    ctx.fillText('Press P or ESC to keep mapping', cx, cy + 24);
  }
  ctx.textAlign = 'left';
}
function wrapTextCentered(ctx, text, cx, y, maxWidth, lineHeight) {
  const words = text.split(' '); let line = '', lines = 0;
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxWidth && line) { ctx.fillText(line, cx, y + lines * lineHeight); lines++; line = word; }
    else line = test;
  }
  if (line) ctx.fillText(line, cx, y + lines * lineHeight);
}

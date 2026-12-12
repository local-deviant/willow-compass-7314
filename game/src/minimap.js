// minimap.js — Pip's hand-drawn chart: blank parchment that fills in as she
// explores, so the map itself is proof of the journey (and the win trophy).
import { TILE, PALETTE } from './config.js';
import { keyOf } from './maze.js';

export function drawMinimap(ctx, level, x, y, size, frozenTime) {
  const maze = level.maze, cell = size / maze.size;
  ctx.save();
  ctx.fillStyle = '#e8d5a8'; roundRect(ctx, x - 8, y - 8, size + 16, size + 16, 10); ctx.fill();
  ctx.strokeStyle = '#8a6a35'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#d9c08a'; ctx.fillRect(x, y, size, size);
  for (let ty = 0; ty < maze.size; ty++) for (let tx = 0; tx < maze.size; tx++) {
    if (!level.explored.has(keyOf(tx, ty))) continue;
    const t = maze.grid[ty][tx];
    ctx.fillStyle = t === TILE.WALL || t === TILE.HEDGE ? '#2e6b3e'
      : t === TILE.GATE ? (maze.gateOpen ? '#b8860b' : '#7c4a12')
      : t === TILE.THORN ? '#7e3a9e' : t === TILE.CUT ? '#9ccc65' : '#f4e3b2';
    ctx.fillRect(x + tx * cell, y + ty * cell, Math.ceil(cell), Math.ceil(cell));
  }
  // Golden Gate star, always charted: the way out is worth finding, never hidden.
  const ex = x + (maze.exit.x + 0.5) * cell, ey = y + (maze.exit.y + 0.5) * cell;
  const pulse = 1 + 0.18 * Math.sin(frozenTime / 280);
  ctx.fillStyle = PALETTE.goldDeep;
  star(ctx, ex, ey, cell * 0.95 * pulse, cell * 0.45 * pulse);
  if (maze.keyTile && !level.keyTaken && level.explored.has(keyOf(maze.keyTile.x, maze.keyTile.y))) {
    ctx.fillStyle = '#b8860b';
    ctx.beginPath(); ctx.arc(x + (maze.keyTile.x + 0.5) * cell, y + (maze.keyTile.y + 0.5) * cell, cell * 0.42, 0, 7); ctx.fill();
  }
  // Pip's ink dot with a white ring, plus her dotted trail.
  ctx.strokeStyle = 'rgba(90,60,20,0.55)'; ctx.lineWidth = Math.max(1.4, cell * 0.22);
  ctx.setLineDash([cell * 0.5, cell * 0.4]); ctx.beginPath();
  level.trail.forEach((k, i) => {
    const [tx, ty] = k.split(',').map(Number);
    const px = x + (tx + 0.5) * cell, py = y + (ty + 0.5) * cell;
    i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
  });
  ctx.stroke(); ctx.setLineDash([]);
  const px = x + (level.drawX + 0.5) * cell, py = y + (level.drawY + 0.5) * cell;
  ctx.fillStyle = '#c62828'; ctx.beginPath(); ctx.arc(px, py, Math.max(3.4, cell * 0.5), 0, 7); ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
  ctx.restore();
}
export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
export function star(ctx, cx, cy, outer, inner) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? inner : outer, a = -Math.PI / 2 + i * Math.PI / 5;
    const px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r;
    i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
  }
  ctx.closePath(); ctx.fill();
}

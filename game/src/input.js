// input.js — keyboard and mouse, translated into game intentions.
// WASD/arrows step, click walks the BFS route, SPACE flares the lantern.
import { BOARD } from './config.js';
import { tileSize } from './render.js';

const KEY_DIRS = {
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
};
export function attachInput(canvas, handlers) {
  const held = new Set();
  window.addEventListener('keydown', (event) => {
    if (KEY_DIRS[event.code]) { held.add(KEY_DIRS[event.code]); handlers.onDirection(KEY_DIRS[event.code]); event.preventDefault(); }
    else if (event.code === 'Space' || event.code === 'ShiftLeft' || event.code === 'ShiftRight') { handlers.onFlare(true); event.preventDefault(); }
    else if (event.code === 'KeyG') handlers.onShears();
    else if (event.code === 'KeyR') handlers.onRestart();
    else if (event.code === 'KeyM') handlers.onMute();
    else if (event.code === 'KeyP' || event.code === 'Escape') handlers.onPause();
    else if (event.code === 'Enter') handlers.onConfirm();
  });
  window.addEventListener('keyup', (event) => {
    if (KEY_DIRS[event.code]) held.delete(KEY_DIRS[event.code]);
    if (event.code === 'Space' || event.code === 'ShiftLeft' || event.code === 'ShiftRight') handlers.onFlare(false);
  });
  const toTile = (event) => {
    const rect = canvas.getBoundingClientRect();
    const px = (event.clientX - rect.left) * (canvas.width / rect.width);
    const py = (event.clientY - rect.top) * (canvas.height / rect.height);
    const size = handlers.mazeSize(), s = BOARD.size / size;
    return { tx: Math.floor((px - BOARD.x) / s), ty: Math.floor((py - BOARD.y) / s), px, py };
  };
  canvas.addEventListener('mousemove', (event) => { const t = toTile(event); handlers.onHover(t.tx, t.ty); });
  canvas.addEventListener('click', (event) => { const t = toTile(event); handlers.onClickTile(t.tx, t.ty); });
  return { heldDirections: () => [...held] };
}
export { tileSize };

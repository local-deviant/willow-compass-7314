// tests/browser.mjs — real-browser proof + the four screenshots.
// Serves game/ locally, drives headless Chrome: ?test=1 must auto-play all
// three gardens to a win with no page errors, and each ?shot= stage is
// captured at 1280x800 and saved as a JPEG under screenshots/.
// Run: node tests/browser.mjs   (CHROME_BIN overrides the Chrome path)
import { spawn, execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('..', import.meta.url));
const chrome = process.env.CHROME_BIN ||
  join(homedir(), '.cache/ms-playwright/chromium-1255/chrome-linux64/chrome');
const port = 18741;
const server = spawn('node', ['serve.ts', '--port', String(port)], { cwd: here, stdio: 'ignore' });
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
await sleep(700);
let pass = 0, fail = 0;
const check = (name, cond) => { cond ? pass++ : fail++; console.log((cond ? 'PASS ' : 'FAIL ') + name); };
function chromeRun(args) {
  return execFileSync(chrome, ['--headless=new', '--no-sandbox', '--disable-gpu',
    '--hide-scrollbars', '--window-size=1280,800', '--virtual-time-budget=6000', ...args],
    { encoding: 'utf8', timeout: 60000 });
}
try {
  const dom = chromeRun(['--dump-dom', `http://127.0.0.1:${port}/?test=1`]);
  const match = dom.match(/<pre id="test-report">([^<]+)<\/pre>/);
  check('browser self-test report present', !!match);
  const report = match ? JSON.parse(match[1]) : {};
  check('browser plays all 3 gardens to won', report.finalPhase === 'won');
  check('browser no page errors', Array.isArray(report.errors) && report.errors.length === 0);
  for (const level of report.levels || [])
    check(`browser L${level.level} key=${level.gotKey} phase=${level.phase} steps=${level.steps}`, level.gotKey);
  mkdirSync(join(here, 'screenshots'), { recursive: true });
  const shots = JSON.parse(readFileSync(join(here, 'shots.json'), 'utf8'));
  for (const shot of shots) {
    const png = join(here, 'screenshots', shot.name.replace('.jpg', '.png'));
    chromeRun([`--screenshot=${png}`, `http://127.0.0.1:${port}/${shot.query}`]);
    check(`screenshot ${shot.name} captured`, existsSync(png) && statSync(png).size > 10000);
  }
  // PNG -> JPEG at quality that keeps every shot under the 256 KiB cap.
  execFileSync('python3', ['-c', `
from PIL import Image
import glob, os
for png in sorted(glob.glob('screenshots/*.png')):
    img = Image.open(png).convert('RGB')
    assert img.size == (1280, 800), (png, img.size)
    jpg = png[:-4] + '.jpg'
    for q in (88, 82, 76, 70):
        img.save(jpg, 'JPEG', quality=q)
        if os.path.getsize(jpg) <= 250000: break
    os.remove(png)
    print(jpg, os.path.getsize(jpg))
`], { cwd: here, stdio: 'inherit' });
  for (const shot of shots) {
    const file = join(here, 'screenshots', shot.name);
    check(`jpeg ${shot.name} ${existsSync(file) ? statSync(file).size : 0} bytes <= 256KiB`,
      existsSync(file) && statSync(file).size <= 262144);
  }
} finally { server.kill(); }
console.log(`\n${pass} pass / ${fail} fail`);
process.exit(fail ? 1 : 0);

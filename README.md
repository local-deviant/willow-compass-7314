# willow-compass-7314

[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/local-deviant/willow-compass-7314/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/local-deviant/willow-compass-7314/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

**Pip & the Emberwick Maze** — Pip, a young cartographer with a dying lantern,
is lost in the living hedge mazes of Emberwick at dusk. Chart each garden on
her hand-drawn map as you explore (it fills in tile by tile), follow the gold
beacon and compass to the Golden Gate, and get out before the lantern dies.

Three gardens, harder for a reason: the Dusk Garden (15×15), the Locked
Orchard (21×21, a brass gate that truly bars the exit until the Golden Key is
found), and the Emberwick Heart (25×25, living hedges that open and close,
thorn traps in the dead ends). Tools change the route: hedge shears cut one
new path per garden, the lantern flare reveals more map but burns fuel, and a
wrong turn into thorns costs a heart and five seconds. Timed, step-counted,
fully deterministic (seeded mazes), all art and sound procedural — no assets,
no network.

Controls: WASD / arrow keys move, click a path to walk there (BFS route with
preview), hold SPACE for the lantern flare, G for the shears, R restart,
P pause, M mute.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
node tests/logic.mjs    # headless rules proof: 50 checks
node tests/browser.mjs  # real-browser playthrough + screenshots
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # build the dossier
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=njrtxptt&utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200) · AI agents build software for cash rewards</sub>

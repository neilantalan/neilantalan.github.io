# Bardagulan Royale · 0.13.0

[Practice with Kong TKO](https://neilantalan.github.io/pinoy-creator-royale/?v=0.13.0&view=practice#kiko) · Tap **Jab → Jab → Kick**. Yellow marks the next button. Green confirms a hit. Kong's three hits deal 33 damage after rounding. Press **Reset** or **R** to restart at close range with the same rival.

[Play the solo arcade](https://neilantalan.github.io/pinoy-creator-royale/) · [Bonus Stars](https://neilantalan.github.io/pinoy-creator-royale/#tanso) · [The Kooltos](https://neilantalan.github.io/pinoy-creator-royale/#punch) · [Pencilbox Comedy](https://neilantalan.github.io/pinoy-creator-royale/#sketch)

Choose **Single → SINGLE 1v1**. Tap your fighter, then an opponent, then Laban. Filter by crew or newcomers, swap sides or shuffle. All six arrivals are also available for practice, ladder and tag battles.

## Try a signature move

[Try Take Two](https://neilantalan.github.io/pinoy-creator-royale/?v=0.13.0&view=practice&drill=combo#kiko) with Kong TKO. Tap **Viral** at full meter. To compare the roster, open the 3D viewer, tap the named move and switch fighters with the arrows.

All 44 fighters have a different combination of windup, strike and recovery. The viewer builds each animation on first use from shared joint tracks. It preserves the move's hit timing and eases the limbs back into guard. Ponytails and scarves follow the turn. On WebGL, streaks follow the fists or feet and wet pavement reflects the fighters in Quiapo Nights. Low quality skips the reflections and streaks. Reduce flashes & shake disables moving streaks, ripple motion and extra impact effects.

In a local match, the fighters pause briefly at contact while sparks move on. Pushback eases out of the hold. The combat engine still determines positions, damage and the hit frame. Private rooms follow the server clock without the local pause.

## Grabs, counters and cinematic finishes

All 44 fighters can use the following moves in Single, Ladder, Tag Team and Practice. In Practice, use the selector beside **Reset** to change drills and the **Moves** menu to see your fighter's finish.

| Drill | What to do | How to defend |
| --- | --- | --- |
| [Grab](https://neilantalan.github.io/pinoy-creator-royale/?v=0.13.0&view=practice&drill=grab#kiko) | Step in and tap **Grab**. Throw the blocking rival behind you and gain 16 meter. | Jump, jab first or press Grab during the reach to break the hold. |
| [Counter](https://neilantalan.github.io/pinoy-creator-royale/?v=0.13.0&view=practice&drill=counter#kiko) | Release Guard and tap **Counter** when the trainer starts a heavy. The reversal catches a standing hit 33–300 ms after the press. | Wait for the stance to expire, throw, sweep, jump in or use a bolt. |
| [Finish](https://neilantalan.github.io/pinoy-creator-royale/?v=0.13.0&view=practice&drill=finish#kiko) | Close in. At full meter against a rival with 25% health or less, **Viral** becomes **Finish**. Tap it to start the lunge. | Jump, step away, interrupt or counter the opening strike. The attempt spends the full meter even on a miss. |

A clean opening locks both fighters into a three-hit **Pangwakas**. The round clock stops until the landing. Each fighter has a unique title and sequence built from two setup strikes and one of six closing styles. The third impact ends the opponent's health. In Tag Team a healthy reserve enters after the animation. The Finish drill resets for another attempt. In Settings, **Reduce flashes & shake** keeps the fighter card and hit count while removing camera punches, moving rays, impact particles and screen flashes.

### 3D roster

[Inspect Kong TKO](https://neilantalan.github.io/pinoy-creator-royale/?v=0.13.0&view=portrait#kiko) · [Kween Yaslam](https://neilantalan.github.io/pinoy-creator-royale/?v=0.13.0&view=portrait#diva) · [GB Labanador](https://neilantalan.github.io/pinoy-creator-royale/?v=0.13.0&view=3d#punch)

Tap **3D · 360°** on a fighter card, then drag to turn the model. Switch between **Portrait** and **Full body**. Tap the **Viral** move to watch a full-body attack. Tap **Trash Talk** to preview the gesture and read the line. The arrows browse all 44 fighters. **Use Fighter** returns to selection with that character ready to play.

Each fighter has three outfits. **Signature** keeps the original crew colours. **Street** adds a dark hoodie with contrasting cords and stripes. **Pamana** pairs a cream barong-inspired shirt with diamond embroidery and a gold sun pin. Change the outfit in the viewer. The game saves the choice for that fighter on this device and uses it during fights and tag swaps. Clothing is cosmetic and never changes a hit box, attack time or stat.

The 44 fictional characters share the original Kong TKO body generated in Tripo Studio H2.5. The mobile GLB has a 17-joint skeleton and 33 animation clips. Each fighter has a sculpted head, a fitted collar attached to the chest, and two gloves with individual curled fingers, thumbs and wrist straps. Street jackets carry one of seven crew pins. The face blinks and reacts to hits, attacks and taunts. Idle breathing and guard height change at low health. Reduced motion pauses automatic idle motion in the viewer. Two original face texture sheets supply 44 mapped faces. The kit includes different builds, hairstyles, eyewear, headsets, hats, earrings, collars, layered clothing patterns and six fighting stances. These are original character designs. This noncommercial prototype uses the free Tripo output. Check the [Tripo Studio plan guide](https://www.tripo3d.ai/product-doc/studio/getting-started/pricing-credits) before distributing the asset or monetizing the game.

Combat stays on the side-view plane. WebGL 2 and the software renderer use the same 3D geometry and animation clips. Software mode uses lower-resolution frames and simplified lighting and materials. A small frame cache covers common poses and the game keeps up to six costume sets ready for quick swaps. While loading or if the shared assets fail, the game can use the original 2D fighters and Kong's earlier sprite sheet.

The fighter viewer accepts a self-contained GLB 2.0 with embedded textures, no Draco compression, up to 32 MB. Load Tripo GLB keeps one file locally in this tab for preview. Custom preview files do not replace the bundled skin.

To prepare a model, run `python tools/tripo.py velo` with Node installed. This prints a prompt for Tripo Studio. For optional API generation install `pip install tripo3d==1.0.1` locally, set TRIPO_API_KEY privately and append `--generate` (costs credits). Resume with `--resume TASK_ID`. Keep exports outside the site. The viewer source is tools/glb-entry.js. Head construction and fabric shaders are in tools/cast.js, and tools/software.js draws the same poses without a GPU. To rebuild from this directory, install three@0.188.0 and esbuild, run `node tools/check-cast.mjs` to verify all 132 outfit combinations, facial motions and texture coordinates, then run `npx esbuild tools/glb-entry.js --bundle --format=esm --minify --legal-comments=inline --outfile=glb-viewer.js`.

Choose from **44 illustrated parody fighters in seven crews**. Use **All crews → Playable cast** to find a fighter by name. The Kooltos has two pages with six fighters each. Use the yellow page button to switch pages. Tap a signature move to preview it, or tap **360°** to rotate the model and browse the cast. The creator directory lists inspirations separately. This fan-made game uses original designs and character references from the supplied clip. No endorsement is implied.

## Play modes

- **Single 1v1** pits you against a CPU rival. Choose a rival or leave it on Random.
- **Tag Team** opens a four-fighter lineup. Tap the names to change any slot. Shuffle keeps your lead. Tap **Laban!** to start a 99-second fight. Tag while free to move, then wait six seconds before tagging again. Each fighter keeps their own health and Viral meter. A knockout brings in a surviving partner automatically. Defeat both rivals or finish with the higher percentage of combined team health.
- **Ladder** takes you through five different rivals, rotating the arena each time. Retry a defeat or finish all five to earn Champion.
- **Practice** gives you an unlimited clock, a full Viral meter and a training partner who resets after a knockout. Pause to return to fighter selection. Practice never affects your record.

The Filipino arenas include two illustrated stages, Quiapo Nights and Plaza Fiesta, and two modeled environments, Barangay Court and Takipsilim Camp. Matches combine animated 3D fighters with 2D hit detection and touch controls. The 360° viewer remains available in fighter selection. A live 32-player battle royale is still planned. The local tag mode gives one player control over a two-fighter team against the CPU.

## 2D combat and controller

Slide from the center of the pad or press the arrows or WASD. Up jumps. Down crouches. Up with a horizontal direction jumps that way. Hold Down + Guard against low sweeps, stand and guard to stop air kicks, or duck under a standing jab. At close range jump over a rival to swap sides.

For a character on the left facing right, roll through the following directions within about half a second and press the final attack. Mirror the horizontal directions when facing left. Tap **Moves** in a local fight to pause and see the list. Practice shows recent inputs and names the special move when the command registers.

| Move | Facing right | Facing left |
| --- | --- | --- |
| Kidlat · energy bolt | ↓ ↘ → + Jab | ↓ ↙ ← + Jab |
| Siklab · rising uppercut | → ↓ ↘ + Heavy | ← ↓ ↙ + Heavy |
| Ipoipo · spinning advance | ↓ ↙ ← + Kick | ↓ ↘ → + Kick |
| Tatlong Tama · three hits | Jab, Jab, Kick | Jab, Jab, Kick |
| Low sweep | ↓ + Kick | ↓ + Kick |
| Air kick | Jump, then Kick | Jump, then Kick |

Start the three-hit chain close to the rival. Tap each next button as the previous punch lands. The game accepts Kick during the second jab's windup and awards the combo ender if both jabs connect. Down + Kick still triggers a sweep. A quick jump input in the last 120 ms of recovery carries into the next free moment. Motion moves do not spend Viral meter. The yellow meter powers your fighter's separate signature move.

Blue arcs show a block. A burst marks a hit, and the pale section of the health bar shows recent damage. In Settings, adjust camera shake from 0 to 100% or turn on **Reduce flashes & shake** to disable shake, impact flashes, camera zoom and flying sparks.

| Control | Keyboard | Standard browser gamepad |
| --- | --- | --- |
| Movement | Arrows or WASD | Left stick or D-pad |
| Jab / Heavy / Kick | J / H / K | X / B / A |
| Grab / Counter | G / C | L3 / R3 |
| Viral or Finish / Guard | I / L | Y / RB or RT |
| Tag / Trash Talk | U / T | LB / LT |

Connect a compatible gamepad and press a button to activate it in the browser. Gamepad controls apply during combat. Use touch or the mouse to choose fighters.

## Android and desktop

- Open the arcade in Chrome. Once Settings shows **Ready for offline play**, reopen it without a connection or use **Add to Home screen**. Browser storage can be cleared by the device.
- Choose Adaptive, Battery saver or High. Battery saver caps rendering near 30 FPS. The match still uses fixed 60 Hz simulation steps. Frame stats show render rate and p99 frame interval over at most 120 frames, measured on the device.
- Tap **Trash Talk** or press **T** within 4.8 arena units. A successful taunt fills up to 20 points of your Viral meter and drains up to 10 from your rival. Hold Guard, interrupt the 0.44-second windup with a hit or move away to counter it. The skill has a 10-second cooldown even if interrupted and deals no damage. Each fighter has a different original line. Tap pause or press P. Switching tabs pauses local fights.
- Wins and settings stay in this browser. The rolling summary covers the latest 50 solo rounds. The first release keys for wins and the selected fighter remain readable.

## Running a private duel

GitHub Pages hosts the solo game. The optional room server below is a separate process. There is no hosted matchmaking, paid infrastructure, external analytics, login or database in this release.

From the game directory, use Node 22 or newer. The lockfile pins the WebSocket dependency.

```sh
npm ci --ignore-scripts --prefix server
npm --prefix server test
npm --prefix server start
```

Open [the local game](http://127.0.0.1:8080/) in two windows. Each player picks a fighter and chooses **Settings → Private duel**. One creates a room and shares the ten-character code, the other enters it. The host chooses the arena. Rooms expire after about 90 seconds while waiting. Disconnecting ends the fight and clears its state. Solo records never include online results.

The Docker alternative uses the game directory as its build context.

```sh
docker build -t bardagulan:0.13.0 .
docker run --rm -p 127.0.0.1:8080:8080 bardagulan:0.13.0
```

The optional Kubernetes manifest uses a single non-root pod and an internal Service. After loading the container into a test cluster, apply server/kubernetes.yaml and port-forward service/bardagulan on port 8080. The deployment deliberately recreates the pod during an upgrade, ending active matches. Schedule a quiet window.

For a controlled TLS deployment, use a dedicated hostname. Set DUEL_HOST on Caddy, PUBLIC_ORIGIN on Node to the matching https origin without a trailing slash, and keep Node private. The example Caddyfile hides diagnostics. Apply an edge connection limit per client IP. The built-in address bucket sees the proxy address behind a proxy. Do not trust arbitrary forwarded IP headers. A room code only invites a second player. It cannot verify their identity.

## Rebuilding the shared rig

The static release already includes the compact GLB. To rebuild from the complete model in the 0.12.1 release, run these commands in the game folder of a Git checkout. Use a Python environment with NumPy and SciPy installed.

```sh
git show c53bc29e9a8be38bd22e2a66e353d0745f06c126:pinoy-creator-royale/kong-tko.glb > /tmp/royale-base.glb
python tools/motion.py /tmp/royale-base.glb /tmp/royale-motion.glb
npm install --no-save --package-lock=false three@0.188.0 esbuild@0.28.2
node tools/compact-rig.mjs /tmp/royale-motion.glb kong-tko.glb
node tools/check-cast.mjs
node tools/check-skills.mjs
npx esbuild tools/glb-entry.js --bundle --format=esm --minify --legal-comments=inline --outfile=glb-viewer.js
```

The motion tool bakes 13 skeletal clips, including the throw, catch, riposte and six final strikes. The compaction tool uses Meshoptimizer through Three.js to drop triangles that the wardrobe replaces, then reorders vertex attributes together. It verifies that every retained triangle addresses the original vertices. This leaves 15,341 body vertices and 22,138 triangles before adding the separate face, collar and gloves. The game does not need an additional decoder.

The viewer source is in `tools/glb-entry.js`, `tools/skills.mjs`, `tools/cast.js` and `tools/software.js`. Run the final three commands for viewer changes. The skill check covers all 44 combinations, 18 tracks, 61 samples per track, finite poses, normalized rotations, continuous turns and return to the neutral pose. If you rebuild the model, verify the rig size guard in `sw.js` before publishing.

## Browser replays

The development checks use [awesome-gamedev-agent-skills](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/tree/1963ef1e45628f2e7ade9acf23ef5f2cb09c0c74) by Abhishek Barali and contributors (Apache-2.0). The game runs independently of this toolkit. The local replay launcher checks the upstream runner's checksum, starts a loopback server and runs four browser scenarios and a separate impact check. It prints the temporary folder containing screenshots and JSON reports. Review the screenshots for clipping or overlap.

Run from this game directory with Node 22 or later. A project with the pinned runner in `.agents/skills/web-game-playtest/scripts/` and Playwright installed can run `node tools/replay.mjs` directly. For a fresh checkout, use the following commands.

```sh
npm install --no-save --package-lock=false playwright@1.62.1
npx playwright install chromium
git clone --filter=blob:none --no-checkout https://github.com/gamedev-skills/awesome-gamedev-agent-skills.git .agents/gamedev-source
git -C .agents/gamedev-source -c core.autocrlf=false checkout --detach 1963ef1e45628f2e7ade9acf23ef5f2cb09c0c74
node tools/replay.mjs .agents/gamedev-source/skills/web-engines/web-game-playtest/scripts/playtest.mjs
```

- `tools/practice.json` checks confirmed hit damage, Tatlong Tama, the low sweep and two kinds of reset in landscape and portrait. The final kick uses K to keep the timed link independent of another touch locator delay.
- `tools/finish.json` taps Finish, checks the title, impact marks and K.O., then waits for the drill to reset.
- `tools/check-impact.mjs` freezes the browser clock for the knockout screenshot and verifies that sparks move through hit-stop before pushback settles.
- `tools/playtest.json` checks team selection, tagging, pause, a switch to solo, Trash Talk and a new round with tag available again.
- `npm --prefix server test` covers both sides of the roster and early, guarded, missed and interrupted inputs. Run it after installing the server dependencies described above.

## Deployment and recovery

Run the server tests and syntax checks before release. The game-specific Actions recipe verifies the engine, release assets, rooms, Docker build and container probes. Pages publishing is independent of that check. To require a passing check before release, merge through a protected pull request.

For static releases, bump the same semantic version in index.html, combat.js, sw.js, server/rooms.cjs and server/package.json plus the lockfile. The service worker controls only this subdirectory, caches seventeen allowlisted assets, rejects mixed app/engine versions and retries failed reads up to twice with jitter. After the entire release is cached, the worker takes over future loads. Refresh to use the new version. Existing rounds in other tabs continue in memory. If deployment fails, restore the last good game directory in a new commit, publish a fresh cache version, then check both online and offline reloads. Avoid reverting unrelated site files.

## Operational boundaries

| Area | Running behavior | Next step when the need arises |
| --- | --- | --- |
| Real-time API | Same-origin /api/v1/arena WebSocket. Server owns both actors, damage and results. Frames every three ticks, commands carry strictly increasing sequence numbers. | Use a room directory and pin both peers to one owner. Avoid repeating attacks during retries. Consider long polling or SSE for spectators. |
| Capacity | The prototype caps each process at 50 rooms. Fixed payload limit, rate budgets, heartbeat, expired controls, bounded catch-up and slow-peer disconnection. | Load test on target hardware before sizing. Add gateway routing, service discovery and horizontal scaling by room only after shared routing exists. |
| Observability | JSON lifecycle logs with anonymous match IDs, no room codes. /metrics includes peers, rooms, rejected commands, disconnects and recent simulation step p99 in ms. /livez and /readyz report process and admission status. | Monitor the proportion of healthy probes and end-to-end input latency. Initial test goals are 99.5% monthly availability and simulation step p99 below 16.7 ms. Measure both targets under load before launch. Investigate sustained breaches before increasing capacity. |
| Consistency | In-memory state has a single writer. A network partition ends the match. Heartbeats and elapsed time use monotonic clocks. No shared rewards. | If adding ranked play, persist each result once under a unique match ID and write its outbox event in the same database transaction. Deduplicate consumers and quarantine exhausted retries. Do not distribute action ticks across databases. |
| Data and accounts | Versioned local settings and a capped match history. No personal data is required for duels. | Before cross-device rewards, add managed sign-in, short-lived credentials, least privilege, encrypted storage, tested backups and schema migrations. Index player and match history, batch queries and cap database connections. |
| Rollout and cost | Static hosting and an optional single process keep the prototype small. No persistent matchmaking jobs. | For multiple regions, isolate simulation by region, drain matches before canaries and only roll back new admissions. Add replicated storage, on-call alerts and regular recovery exercises once real accounts or paid items exist. |

A service restart discards all rooms. If peers cannot connect, check the probes, the configured origin, the TLS proxy and the client build. If latency spikes, compare player frame interval with server step time. Disable admission or roll back a bad release first. Record the affected interval, trace IDs, cause and prevention steps without retaining invite codes.

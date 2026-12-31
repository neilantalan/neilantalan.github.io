# Bardagulan Royale · 0.6.0

[Play the solo arcade](https://neilantalan.github.io/pinoy-creator-royale/) · [Bonus Stars](https://neilantalan.github.io/pinoy-creator-royale/#tanso) · [The KoolPals](https://neilantalan.github.io/pinoy-creator-royale/#punch) · [Pencilbox Comedy](https://neilantalan.github.io/pinoy-creator-royale/#sketch)

Pick one of 32 original fighters, choose a CPU opponent and arena, then tap **Fight Now**. Use **All crews** to see the cast. Tap the move name to preview it. Tap **360°** to inspect a fighter, drag to rotate, or switch to a portrait. Browse with the arrows, then choose **Use fighter**. The crew names identify fan themes. The creator directory is a separate list of references. The creators listed as inspirations are not depicted and have not endorsed this game. Both modes support one player per side. A 32-player online battle is future work.

## Android and desktop

- Open the arcade in Chrome. Once Settings shows **Ready for offline play**, reopen it without a connection or use **Add to Home screen**. Browser storage can be cleared by the device.
- Choose Adaptive, Battery saver or High. Battery saver caps rendering near 30 FPS. The match still uses fixed 60 Hz simulation steps. Frame stats show render rate and p99 frame interval over at most 120 frames, measured on the device.
- Move with the pad or WASD. Use J to jab, K to kick, L to hold guard and I for a full-meter Viral move. Tap **Trash Talk** or press **T** within 4.8 arena units. A successful taunt fills up to 20 points of your Viral meter and drains up to 10 from your rival. Hold Guard, interrupt the 0.44-second windup with a hit or move away to counter it. The skill has a 10-second cooldown even if interrupted and deals no damage. Each fighter has a different original line. Tap pause or press P. Switching tabs pauses local fights.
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
docker build -t bardagulan:0.6.0 .
docker run --rm -p 127.0.0.1:8080:8080 bardagulan:0.6.0
```

The optional Kubernetes manifest uses a single non-root pod and an internal Service. After loading the container into a test cluster, apply server/kubernetes.yaml and port-forward service/bardagulan on port 8080. The deployment deliberately recreates the pod during an upgrade, ending active matches. Schedule a quiet window.

For a controlled TLS deployment, use a dedicated hostname. Set DUEL_HOST on Caddy, PUBLIC_ORIGIN on Node to the matching https origin without a trailing slash, and keep Node private. The example Caddyfile hides diagnostics. Apply an edge connection limit per client IP. The built-in address bucket sees the proxy address behind a proxy. Do not trust arbitrary forwarded IP headers. A room code only invites a second player. It cannot verify their identity.

## Deployment and recovery

Run the server tests and syntax checks before release. The game-specific Actions recipe verifies the engine, release assets, rooms, Docker build and container probes. Pages publishing is independent of that check. To require a passing check before release, merge through a protected pull request.

For static releases, bump the same semantic version in index.html, combat.js, sw.js, server/rooms.cjs and server/package.json plus the lockfile. The service worker controls only this subdirectory, caches five allowlisted assets, rejects mixed app/engine versions and retries failed reads up to twice with jitter. After the entire release is cached, the worker takes over future loads. Refresh to use the new version. Existing rounds in other tabs continue in memory. If deployment fails, restore the last good game directory in a new commit, publish a fresh cache version, then check both online and offline reloads. Avoid reverting unrelated site files.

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

# Manila Run / Jasper Racing 3D

## Pasada v0.7 — Transit and delivery expansion
- Transit is the first-run landing experience; racing remains an optional activity.
- Added original low-poly models and independent passenger fares for habal-habal, Philippine sidecar tricycle, and tuk-tuk; all three are available to existing and new saves.
- Habal-habal displays an onboard passenger. Kamote NPC scooter riders periodically animate a four-stage arcade Superman pose; the playable scooter can score a stunt in free drive.
- Removed overhead racing arches and replaced them with flat road-painted checkpoints and two-coin checkpoint bonuses.
- Expanded traversable road shoulders through shallow gutters to the outer wall boundary. Existing traffic collisions, damage, upgrades, and repairs remain.
- Migrates previous nine-vehicle saves, preserving existing progress and adding three free transit vehicles. Saves remain local per device/browser.

Tests: run `node manila-run/tests/simulation.cjs` at repository root for actual game logic against the HTML entrypoint (fare calculation, stunt reward/cooldown, gutters and wall limits, checkpoint reward, mesh format, and old/new save handling). Physical Android device, Unreal build, and performance benchmarking are separate milestones. Models and poses are original prototype assets, not AAA-quality recreations.

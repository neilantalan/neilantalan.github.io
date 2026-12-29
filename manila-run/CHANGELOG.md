# Manila Run / Jasper Racing 3D

## Pasada v0.15 · Bay Run and manual stops

- Hold **Brake** or **S / ↓** to stop in the gold ring. Coasting to a standstill works too. Passing a pickup or drop-off at speed leaves the job active. GPS provides a braking cue and directs you back. A held brake stays at zero inside the stop instead of selecting reverse.
- Watch a passenger pass the fare to the driver or a delivery rider hand over a parcel. Resolve any incident first. One transfer pays once. The camera then returns to the road.
- Earn a five-star rating on each of the five maps for a one-time 75-coin passport bonus. Open Quests to check your stamps. Saves stay in the current browser and device. Clearing site data removes the save.
- Turn right at the Bay Run signs east of Ermita for a new 1.60 km trial on a curving causeway. Follow the painted arrows for 25% nitro and up to five coins at intermediate checkpoints. The new course has its own best time.
- Luneta has a 1.19 km garden circuit. Kaybiang winds through a 1.72 km coastal road with a tunnel. Tagaytay follows a 1.85 km ridge. Baguio has 2.80 km of mountain bends. All use fictional geography. The selection preview, GPS, road meshes, traffic, stops and walls follow the same routes.
- Cross small gutters and curbs in either direction. The suspension follows the road and an e-bike can restart on a wet incline even with maximum wear. Portable barriers topple and return when clear. Light wall contact preserves forward motion. Larger hits create a direction-dependent jolt, suspension rebound and sparks. Damage scales with closing speed.
- Versions 0.8 through 0.14 below were development milestones included with this release.

### Play and verify

Open **index.html** in a modern browser. Landscape works best. Use **F** for routes, **G** for the garage, **J** for quests and **Q** for quality. Use **WASD** or arrows to drive. Hold **Space** for nitro. Open the garage to repair your current ride for five coins.

The game includes its assets and uses WebGL 2 or a software 3D fallback. The browser edition is independent of the Unreal source prototype. Android device performance and native packaging still need physical-device testing.

Run the tests from this folder with Node.js. The last check uses Python and Mesa EGL/GLES.

```sh
node tests/simulation.cjs
node tests/stops.cjs
node tests/road-contact.cjs
node tests/software-smoke.cjs
python3 tests/glsl-validate.py index.html
```

## Pasada v0.14 — Service contracts and driver progression
- Select Regular, Careful (+8 coins), or Priority (+12 coins) for any passenger vehicle or delivery scooter. Careful rewards a clean smooth trip; Priority adds a route-length-based generous timer starting after pickup. Missed challenges never reduce the ordinary clean-trip fare.
- Driver ratings (2–5 stars), five-star trip totals, contract wins and Rookie/Bronze/Silver/Gold ranks are tracked locally. New ranks award 20, 50 and 100 coins at five, fifteen and thirty-five five-star trips.
- The route board previews the optional bonus and service description. The live GPS HUD shows service status and the priority countdown. Completed trips show stars, earned bonuses and rank rewards.
- Older local saves retain all vehicles and coins. Tests cover all three modes, late/rough/impact outcomes, one-time payout, rank reward, persistence, route board controls and prior gameplay/rendering.

## Pasada v0.13 — Filipino roadside waiting sheds
- Added 30 permanent waiting shelters at the named stations across Manila, Luneta, Kaybiang, Tagaytay and Baguio, with five region-inspired roof/post finishes. Meshes include gabled corrugated roofing, open benches, a SAKAY sign, illuminated strip, timetable and litter bin.
- Baked each shelter base height from the actual regional terrain and surveyed the roof footprint. Foundations follow hillside height changes while the structure remains upright. All shelters stay outside the vehicle driving envelope; shoulders and gutters remain drivable.
- Shared original lightweight meshes between stops; nearby scenery is drawn using the same culling as traffic in both renderers. No extra downloads or save changes.
- Verified all 30 placements, driveable-road clearance samples, mesh decoding and existing gameplay/render tests.

## Pasada v0.12 — Reactive traffic and rain-aware queues
- NPC vehicles now accelerate and brake independently, keep their own route and travel clocks, slow for same-lane traffic and a stopped player, then resume driving when the lane clears.
- Wet weather reduces cruising speed and braking grip. Provincial corners are slower; kamote stunt animations no longer activate while braking. Opposing lanes retain independent movement.
- NPC brake lamps respond to their own braking, not the player controls. Amber dots on the minimap indicate braking traffic. Wheel animation uses each vehicle’s actual travel.
- Verified dry/rain stopping and resumption behind a parked player, 133,200 continuous traffic updates across all maps, lane isolation, existing fares, collisions, GPS and rendering.

## Pasada v0.11 — Animated transit wheels and a redesigned tuk-tuk
- Rebuilt original scooter, habal-habal, tricycle and stunt-bike assets with separate wheels. Wheels rotate with actual travel distance, reverse correctly, and front wheels turn with steering input; traffic wheels also animate.
- Two detail tiers use rounded tires, alloy hubs and spokes on High/Ultra, with simpler 12-segment wheels on Eco/Balanced. Chassis banking, pitch, suspension and hills carry the wheel transforms.
- The tuk-tuk has a chamfered body, rounded fabric canopy, seated driver, windshield trim, side steps, lights and visible cabin passengers. Occupants and parcels follow the moving sprung chassis.
- Verified mesh decoding, rigid wheel transforms, quality tiers, four moving vehicle render paths, provincial gameplay, GPS, save compatibility, and GLES 3 shader linking.

## Pasada v0.10 — Road-aware delivery and transit GPS
- Route planning now follows the actual street grid in Manila and perimeter roads in Luneta, Kaybiang, Tagaytay, and Baguio instead of drawing straight lines through buildings.
- Automatically recalculates after a wrong turn, shows upcoming left/right turns, U-turn guidance and remaining route distance. Minimap highlights the complete road-aligned path.
- Low-profile mint chevrons appear along the upcoming travel lane during active pickups and deliveries. No overhead structures and no change to existing trip rewards or local saves.
- Verified 450 routes and 80,375 sampled points within drivable roads, direction and stop cues, automatic rerouting, software-rendered frames and existing gameplay regression tests.

## Pasada v0.9 — Provincial traffic and occupied passenger vehicles
- Luneta, Kaybiang, Tagaytay, and Baguio now have 50 moving local vehicles in total across their distinct maps, plus 30 walking NPCs. Each map includes habal-habal, Pinoy tricycles and tuk-tuks alongside other local traffic.
- Two-way lane-following trajectories use rounded turns, local map speed, and 30 Hz NPC position updates. Provincial kamote riders weave and occasionally use the arcade stunt pose on straight sections.
- Regional vehicle collisions now affect damage and clean-trip rewards, without treating shallow gutters as walls. Minimap shows traffic on provincial roads.
- Tricycle and tuk-tuk occupants appear onboard, and traffic vehicles no longer inherit player roll simply because they use the same mesh.
- Tested over 39,000 sampled NPC positions, dynamic movement, route changes, collisions/damage, software-rendered frames of all four maps and the previous weather/saves/vehicle tests.

## Pasada v0.8 — Tropical weather and city lighting
- Added a simulated 24-hour clock (12 minutes of driving) with smooth daylight/sunset/night transitions, plus fixed day, sunset and night presets.
- Added rain, a capped screen-space rain effect, reduced grip and longer wet braking; rain and time settings are stored on the device.
- Both renderers now use time-dependent skies, fog and building lighting. Night includes road headlight and streetlight pools; WebGL also adapts wet reflections and haze.
- Change environment in Routes, or press V (time) and H (rain) on desktop. Default Auto starts at 17:00, near sunset.
- Simulation tests cover old and new saves, time presets and clock wrap, wet braking and unchanged existing fares/stunts. OpenGL ES 3 shaders compile and link in a headless Mesa test (`python manila-run/tests/glsl-validate.py manila-run/index.html` on Linux with EGL/GLES installed).

## Pasada v0.7 — Transit and delivery expansion
- Transit is the first-run landing experience; racing remains an optional activity.
- Added original low-poly models and independent passenger fares for habal-habal, Philippine sidecar tricycle, and tuk-tuk; all three are available to existing and new saves.
- Habal-habal displays an onboard passenger. Kamote NPC scooter riders periodically animate a four-stage arcade Superman pose; the playable scooter can score a stunt in free drive.
- Removed overhead racing arches and replaced them with flat road-painted checkpoints and two-coin checkpoint bonuses.
- Expanded traversable road shoulders through shallow gutters to the outer wall boundary. Existing traffic collisions, damage, upgrades, and repairs remain.
- Migrates previous nine-vehicle saves, preserving existing progress and adding three free transit vehicles. Saves remain local per device/browser.

Tests: run `node manila-run/tests/simulation.cjs` at repository root for actual game logic against the HTML entrypoint (fare calculation, stunt reward/cooldown, gutters and wall limits, checkpoint reward, mesh format, and old/new save handling). Physical Android device, Unreal build, and performance benchmarking are separate milestones. Models and poses are original prototype assets, not AAA-quality recreations.

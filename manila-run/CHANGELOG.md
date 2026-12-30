# Manila Run / Jasper Racing 3D

## Pasada v0.23 · Lakbay Luzon

- Drive continuously from Kaybiang to Tagaytay, Manila, Luneta and Baguio. Each connecting region has a main road and a scenic fork. The geography is fictional and compressed for arcade play.
- Pass beach bancas in Batangas Cove, volcanic foothills in Silang, rice farms in Bulacan and terraced mountain roads in Benguet. Watch for traffic on the main roads.
- Open **Routes & Jobs** with the map button or F. Choose a destination in **Lakbay Luzon**. **Set GPS** guides you from your current position. **Start Nearby** resets your run and places you on the approach to a business. End an active shift to select a new road trip.
- Visit MekDito, JolliBiyahe, Kare Kanto, Silog Sa Silang, Mami Mia, Goto Know, Inn Ka Na, Higa Na Inn, Check Inn Mo and Sana All Suites. Two chains have multiple branches. Select each stop and brake to a standstill inside its ring. First visits pay 10 coins per location, up to 120 per device save.
- Active jobs keep their original route, fare and passenger count across boundaries. Start and end points for regular shifts remain local. Driving through a ring never forces a stop.
- Open index.html directly for offline play. For installation and offline caching, serve the complete directory over HTTPS. Run each tests/*.cjs file with Node.js 22 or newer, run python tests/glsl-validate.py index.html with Mesa GLES and run python tools/road_assets.py to verify the world meshes. The generator reads the embedded surveys and builds the new terrain and shops from tools/lakbay.py.

## Pasada v0.22 · Living tropical skies

- Added slowly drifting, world-directional procedural cloud cover for the day, sunset and night skies. Rain thickens and darkens the cover, with a soft horizon fade. No new texture download is required.
- The software fallback samples clouds at coarse intervals with interpolation; higher detail tiers add a third noise layer. The WebGL shader only evaluates the cloud field for sky fragments, not road or vehicle surfaces.
- Verified 1,920 direction samples, wet/dry coverage, motion, both shader stages, actual GLES sky pixels and software-rendered weather; previous delivery, road and save tests remain intact.

## Pasada v0.21 · Driver road camera

- Press C or tap the camera to cycle chase, close chase, cinematic side and the new driver-height road view. The forward camera uses seating-height profiles for all 12 vehicles, a wider field of view, bounded head movement and terrain/suspension-following motion. It shows an unobstructed view of the road, not a simulated dashboard.
- Delivery handoff cinematics and showroom views override it temporarily. All stop, fare, steering and collision physics are unchanged.
- Verified all 12 seating profiles, ten rendered software views across five maps and both orientations, camera controls, cinematic override and unchanged simulation values.

## Pasada v0.20 · Two-style arcade stunts

- Free-drive scooter players can select the Superman or new Wheelie animation using the game’s style control (X on desktop). Stunts are arcade game actions, not a real-world riding simulator. Delivery and transit jobs cannot enter stunt mode.
- The new wheelie animation pivots the original modeled chassis around its rear axle, lifts the front wheel with the body, and returns smoothly to its driving pose. NPC kamote riders now alternate the two animations.
- Coins are awarded only after a clean virtual recovery: Superman +3, Wheelie +4. A distinct second completed style within the combo window adds +5 coins. Impacts cancel pending rewards. The HUD shows the next style for a combo; personal stunt totals and your selected style are saved on the device.
- Verified the 3D axle pivot, front-wheel lift, rendered frames, single payout, mixed-style combo, impact cancellation, job restriction and old-save migration. v0.19 adaptive quality and all v0.18 road features remain included.

## Pasada v0.19 · Adaptive graphics and low-end performance

- Auto graphics is now the default, starting at Balanced on mobile/software or High on desktop WebGL. Sustained slow frame rates lower a quality tier; sustained fast frames increase it with long hysteresis. Pause, menus and background gaps do not affect the decision. Tap the quality badge or press Q to choose a fixed tier. Choice is saved per browser.
- The CPU fallback now skips static map batches entirely outside the camera frustum while retaining triangle order. This reduces unnecessary projection and raster work without changing the visible geometry. Mesh buffers size to the largest loaded mesh, including future maps.
- Fifteen software-rendered scenes across all five maps, camera directions, rain and night produced byte-identical pixels with and without culling. Adaptive mode, persistence, delivery handoffs, flyovers, rain puddles, traffic signals and existing game tests pass. The sample benchmark showed a modest reduction in CPU render time; Android FPS still needs real-device testing.
- All v0.18 manual stops, pothole physics, seven flyovers, DPWH work zones and local saves are preserved.

## Pasada v0.18 · Flyovers, potholes and DPWH roadworks

Open **Routes** with **F** or the **Transit & Delivery** button. Choose **Manila**, **Kaybiang**, **Tagaytay** or **Baguio**, then press **Drive Flyover** in free drive. If a job is active, finish it or end the shift first. To see the road crew, choose **Manila** and **Free Drive**, then drive straight from Baywalk.

- Seven elevated stretches rise 7–13 metres above the local terrain. Manila has two on Bay Run, Kaybiang has one, and Tagaytay and Baguio each have two. Luneta keeps its garden loop. The camera, traffic, wheels, GPS arrows and gravity follow the ramps. Look for purple lines on the map.
- Starting a new drive or job changes the pothole layout on all five maps. Resuming keeps the saved layout on this device. Each wheel responds separately. Rough pavement briefly reduces grip and moves the suspension. Rain fills the holes with water. Crossing a pothole never triggers a wall impact.
- Orange triangles mark 16 fictional DPWH work zones across the five maps. Watch for blinking signs, cones, asphalt patches, a worker with a tamper and a roller. Traffic slows and moves around the work. Signs and cones fold down on contact. The driver controls braking throughout.
- The update includes the traffic signals and offline web app from the two earlier development builds below. No change to saved coins, unlocks, repairs or fare rules.

### Road assets and tests

The playable file already contains the meshes. To verify their sources, run `python3 tools/road_assets.py` with Python 3.10 or newer. To edit a ramp, change its start, end and peak in the `Flyovers` table in the HTML, then run `python3 tools/road_assets.py --write`. Distances and heights use metres. Keep ramps clear of stops and the tunnel.

The road tests sample 300 randomized layouts, 96 wet and dry vehicle passes, 20,153 deck positions and 17,768 road vertices. See **Play and verify** below for the full suite. Physical Android device testing is still needed.

## Pasada v0.17 · Working Manila traffic signals

- Added 35 signalized city intersections, with 140 far-side traffic masts and clearly colored red, amber and green lamps. Phases stagger by intersection and include all-red clearance intervals.
- City NPCs slow and queue for a red signal, then accelerate when green. Vehicles already in an intersection clear it; rain changes braking distance. The player remains in full manual control and receives only a helpful signal cue. Bay Run and provincial roads are unchanged.
- Masts stay outside the drivable boundary, and signal arms have overhead vehicle clearance. Shared lightweight meshes and view culling avoid a large performance cost.
- Automated tests verify 16,800 non-conflicting phase samples, all mast positions, dry/wet stopping and resumption, live software rendering, existing manual-stop and PWA logic.

## Pasada v0.16 · Installable Android browser edition

- Added a standalone landscape web-app manifest, three original Pasada icons including a maskable icon, and a browser installation button when supported. On compatible Android browsers, use Install app or Add to home screen. This is an installable web app, not a native APK.
- A service worker caches the complete self-contained game for offline use after a successful online load. The game checks for updated content when online and serves the cached game if the connection fails. Existing browser/device saves are preserved.
- The offline cache is restricted to Manila Run; the homepage, app-ads.txt, and unrelated applications are not intercepted. Directly opening the HTML file still works without the service worker.
- Verified offline navigation simulation, versioned URL fallback, cache isolation, manifest/icons, existing 70 manual-stop tests, road contact, GPS and rendering. Actual installation on a physical Android phone remains unverified.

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
node tests/pwa.cjs
node tests/signals.cjs
node tests/road-contact.cjs
node tests/roads.cjs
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

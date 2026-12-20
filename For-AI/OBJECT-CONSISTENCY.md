# Game-object consistency verification

This protocol owns physical interaction, pedestrian routing, camera visibility, sprite depth and relative scale in the canonical root game. `game.js` owns simulation and collision; `world3d.js` renders that state; `3d.html` is the direct diagnostic entry. Reuse their existing geometry, actors, movement and material paths. A new physics engine, navigation service or second world is unnecessary. The user requested these independent review gates on 2026-10-08.

## Required reviewers and acceptance

For every candidate that changes world objects, placement, movement, collision, pedestrian behavior, animation, camera effects, sprite layering, model fitting or scale, the integrator assigns **two independent read-only subagents**:

- **Physics consistency reviewer:** only solid-object separation, body-clear pedestrian routes/crossings, passing/yielding, corner recovery, displacement-driven animation and bounded road-based police-car driving (P6) and complete-body off-map car lifecycle (P7). No source writes or approval of their own implementation.
- **Camera and scale consistency reviewer:** only actual obstruction, camera/material fade, 2D/3D depth ordering, model/fallback bounds and people/car/door/building/landmark proportions. No source writes or approval of their own implementation.

Both review the same integrated candidate, identified by base commit plus SHA-256 of every affected source/test/asset (or a clean commit). Freeze that candidate while reviews run. They may consume evidence from the author but label it supplied; their fresh checks and findings remain separate. After repairs, rerun the affected matrix rows and return both reviewers to the new candidate. The author cannot be the sole approver. If agent tools are unavailable, record the unrun review and keep acceptance outstanding; do not silently replace independent review with self-review.

Only a task unrelated to world behavior (for example isolated documentation or dialogue spelling) may omit these roles, with an explicit scope reason in its report. A skipped or unexecuted check is `NOT RUN`, never `PASS`. The optional ChatDev graph includes separate read-only `Physics` and `Camera` agents before `Review` and `QA`; a focused production stage still needs these two reviews before world-change acceptance. ChatDev has no browser/image/device tool, so its source review cannot establish rendered correctness.

Use the [shared review report](./chatdev/README.md#shared-contracts-and-convergence): candidate; reviewer and role; `PASS`/`FAIL`/`NOT RUN` **per matrix row and evidence type**; actual commands/scenarios; measured values and evidence paths; supplied vs fresh evidence; limits; findings and repair owner. Overall acceptance stays outstanding while a required check is `FAIL` or `NOT RUN`. Static graph validation establishes available roles and tool scopes, not that any review ran.

Before dispatch, the integrator selects affected rows and records a reason for any out-of-scope row. Both specialist roles remain mandatory for a world-affecting candidate. Collision/routing changes require P1–P4, gait changes P4–P5, vehicle-driving changes also require P6–P7, visibility/material/depth changes C1–C4, and scale/placement changes P1–P2 plus C1–C5. X1 covers the affected browser scenarios. A visibility change always includes proximity-negative, loaded/fallback and restoration cases; a scale change always includes the human/car/door/landmark comparison. Broader regression coverage is warranted by a new failure, not automatically by every spelling change.

For suitable numeric/state invariants, use `property-based-testing` with production seams, bounded generators, explicit tolerances and reproducible failing seeds/counterexamples. Avoid properties that repeat the implementation or ignore intentional gameplay exceptions. Generated CPU cases supplement this matrix; they never replace either specialist reviewer or required rendered/device evidence.

## Ground and rendering contracts

- Ground solids have a collision footprint that covers their blocking visible body. For furniture, use declared fitted ground dimensions and the procedural fallback footprint; height is not a substitute for depth. Explicit fixture radii and typed norm-object radii must be shared by actor, vehicle, traffic and train contacts. Decorations and airborne actors may differ only through an explicit existing gameplay rule. A faded wall remains physically solid. Trains and vehicles need their complete oriented body and swept path, rather than only their center point. Spawning, following, escorting, ordinary walking and collision recovery obey the same separation rules.
- Ordinary citizens stay on the union of sidewalks, pedestrian walkways and marked crossings, including their body radius and clearance. Sampling only the center is insufficient. Route changes, quiz approaches, side steps, spawn points and recovery must preserve this rule. The player's intentional jaywalking and authored police pursuit remain gameplay actions; do not use them as permission for ordinary crowd routes to cut across roads or grass.
- People cannot pass through each other, the player or ground solids. Opposing walkers use available lateral space; if there is insufficient width, yield/wait or choose another legal route. A crowded legal passage must not be solved by disabling collision, teleporting, trespassing or making walking frames imply progress while feet stay planted. Turning and planted reaction frames are distinct from walking progress.
- For an ordinary pedestrian with a presented painted locomotion atlas, its certified body-avoidance leg persists through planted turns and lane correction until its geometric target or invalidation. Every actual step still uses native collision and route permissions. Recovery measures accepted progress along that leg; held turns do not age the stall window. Route initialization clears the maneuver, and changed root, intent, route or blocker geometry invalidates it. Without that presentation, preserve native movement and forward-progress recovery.
- A presented painted atlas owns its planted locomotion turns. The hidden legacy fallback may maintain orientation and gait, but its turn state must not pause that painted owner's route. Before painted admission and after its presentation is released, the legacy turn guard applies normally.
- Police cars drive with bounded signed speed, acceleration, braking, steering angle/rate and a wheelbase-based curved path. They cannot spin while stationary, strafe like pedestrians, instantly reverse velocity or turn their body through people/walls. Sweep the complete oriented body through translation and rotation. Use road-clear interception targets; off-road pursuit belongs to foot officers. When blocked, brake and use a bounded collision-safe reversing/turning maneuver or wait. Sirens and pursuit never excuse solid-body overlap or teleportation.
- Cars enter from beyond the full map boundary and drive out before removal or lane recycling. Live appearance/removal requires the complete car envelope outside both WORLD and the actual camera view, including loaded/fallback geometry, steering and platform elevation. Initial level population may be preplaced. Clearing police response marks cars for physical departure, preserving collision until they leave. Only the explicit vortex swallowing effect may remove a car on-map; its replacement still begins outside the map and camera.
- Fade a building **only when its currently visible opaque geometry intersects the segment from the actual camera to the player's visible body or, during active conversation, to the visible speaker’s head or chest**. Retain the normal player samples, including all six for the articulated body. Use only the player during exterior transitions. Run the [speaker checks](./SPEAKER-CHECKS.md). Footprint overlap, contact, distance, a screen-space bounding rectangle or a ground-only ray cannot alone establish obstruction. Check actual loaded meshes and procedural fallback meshes, their height, rotation, visibility and current world transforms. Authored transparent glass is not an opaque blocker. A building beside/behind the player, a low roof below all sampled sightlines and a gap/archway with a clear sightline stay unchanged.
- Fade and restoration interpolate by elapsed time with bounded delay and no edge flicker. Only the obstructing building instances fade, including multiple simultaneous blockers. Clone per-instance materials, multiply their authored opacity by the fade, and restore authored opacity, transparency and depth-writing state. Native glass must retain its authored transparency throughout.
- Sprites stay camera-facing with stable foot pivots. Opaque parts obey real depth, and transparent atlas pixels do not hide later geometry. A person in front of a wall is visible, a person behind an opaque wall is hidden, and the player is readable through an intentionally faded blocker. Avoid global always-on-top character layers and sorting that puts a person in front of every building.
- Compare rendered world-space extents after fitting, including procedural fallbacks; source GLB bounds or parcel area alone do not prove scale. Human doors clear the displayed person, cars read as cars beside people, and a major government landmark is visibly much larger than ordinary shops/office parcels. Preserve authored landmark proportions through uniform scale and align displayed bases with their collision parcel. Perspective must not be used to conceal a miniature Bundestag. Any intentional caricature/monument exaggeration belongs in its existing owning product document and still gets a relational scale review.

The user's explicit 2026-10-10 Bürgeramt requirement renders every office person
after visual effects while respecting the room's depth buffer and camera-depth
order between people.
Fading room surfaces retain their existing depth-write policy. Restore the
ordinary actor layer on office close;
this does not change city/building occlusion. See `BUERGERAMT.md` for ownership.
The shared Spark batch sorts at active native paint anchors or its visible body
positions after those anchors retire; its camera-attached tunnel must not move
that depth proxy. Keep the comparator until synchronous owner disposal. The
actual-body near/far-person and opaque-wall GPU probes are required alongside
ordinary sprite probes; Spark's scene origin alone cannot establish body depth.

## Painted sprite depth protocol

Use this protocol for every new or changed painted character/prop. It supplements
C1–C4 below; it does not replace their building-fade or device checks.

1. **Declare the anchor.** Use the simulation's ground X/Z, platform elevation
   and the atlas's registered sole pivot, frame dimensions and displayed height.
   The same pivot applies to idle, walking, speech, mirrored and fallback paint.
   Do not infer ground position from the middle of the visible texture. Legacy
   square sheets without sole metadata use the simulation ground point explicitly.
   **Camera perspective rule.** Resolve the current city camera before posing
   people. Use `citySpriteFacing` in `billboard-ground.js` for each painted body.
   The ordinary ground bearing runs from that person's sole to the eye. During
   a street close-up, orbit toward one shoulder and turn only the speaking
   front toward the player within the viewing limit. Turn the player's visual
   root toward that same person. Leave both simulation headings, foot positions
   and other people's normal camera bearings intact. Keep upright paint
   vertical through 45° of elevation, then tilt only by the excess to keep the
   viewing angle within 45° of the plane normal. Previously fully tilted paint
   follows the full sightline. Apply the rotation about the sole, compensating
   for parent rotation and carrying held props with it. Preserve the actor's
   actual heading, collision body, animation frames and scale.
2. **Separate silhouette from depth.** World depth belongs to an upright plane
   through the feet facing the same eye in X/Z. `sprite-depth.js` installs this
   rule on street, police, atlas, neighbor and procedural fallback paint, including
   replacement geometry. The fragment shader intersects each camera ray with that
   plane and tests and writes its projected depth. A tilted billboard's upper body must not
   drift behind a wall that is behind its feet. Near-overhead views use the
   existing geometric depth when the upright plane becomes edge-on. Fixed upright
   office paintings and genuinely articulated world meshes use their real depth.
   Install this depth rule after a speech owner clones a material, preserving
   the native mouth shader. Articulated rigs retain their real geometry depth.
3. **Respect painted coverage.** People and solid painted props keep depth testing
   and depth writing enabled, with alpha rejection before a pixel can occlude
   anything. Preserve the family's alpha threshold and premultiplied-alpha setup.
   Transparent atlas padding must never hide another person, roof or prop. Pure
   glows, smoke and intentionally fading surfaces retain their authored policy.
4. **Keep scene ownership.** City people use the ordinary world layer/order. Do
   not fix an overlap with a global front layer or an actor-specific order number.
   The office's required late person pass retains the room's depth buffer; solid
   painted props write depth before it. Office people write depth within that
   pass. Preserve its equal person order, Gaussian isolation and layer restoration.
   New fixed props must declare a plausible world plane; a person-shaped quad
   cannot stand in for arbitrary volumetric furniture.
5. **Check both sides and crossing.** Render front/behind an opaque wall, a low
   obstacle, a roof/overhang and a faded wall; cross two people's depth; inspect
   alpha margins and feet. Vary camera yaw/pitch, platform height, viewport/aspect,
   paused/modal state and loaded/fallback art. Include the standing-to-moving
   handover and room entry/exit. Record actual scene/actor/camera coordinates and
   screenshots, rather than judging order from object creation order alone.
6. **Gate changes with real pixels.** Run `node --test tests/sprite-depth.test.mjs
   tests/billboard-ground.test.mjs tests/neighbor-sprites.test.mjs`, then
   `node tools/test-browser.mjs stress --suite ./tools/sprite-depth-suite.mjs`.
   The suite uses the production atlas and office material/prop constructors on
   WebGL, with desktop and Android portrait/landscape emulation. Pixel probes
   cover camera angles, walls, low props, elevation, people crossing, alpha
   padding, overhead fallback and the office's retained-depth person pass. Its
   second scenario renders the actual courier Spark body with the production
   shared owner, no native paint anchor, and a camera-local tunnel: opaque/faded
   walls and near/far native people must respect that body's depth. These
   controlled fixtures complement actual game views from
   `node tools/playtest-object-consistency.mjs`; they do not prove the full natural
   gameplay chain or physical Android. Keep the failing baseline when repairing a
   defect. Both independent specialists review the same frozen candidate.

The implementation adds no asset requests, texture variants, timer or render
pass. It adds one three-component sole attribute per existing vertex and a small
fragment-depth calculation. Existing cache/geometry disposal owns its lifetime;
the material installer uses weak ownership and composes existing mouth/breath
shader hooks. Measure browser cost under the shared playability gate; a correct
pixel probe alone does not establish frame-time or device acceptance.

## Executable verification matrix

Record initial position, route/heading, actor radii/solid dimensions, elapsed simulated time, frame step, camera transform and loaded/fallback state for each scenario. Use existing deterministic Node harnesses against production functions, then reproduce representative cases in the browser. A source-regex assertion is source evidence only; a CPU geometry check does not establish rendered depth, animation, visual fade or device performance. A screenshot proves one frame; record a timed sequence for collision recovery and smooth fade. For articulated or pitched cars, verify transformed mesh vertices or precise post-transform bounds at attainable steering/ramp extrema; upright dimensions alone can miss a projecting bonnet, while transforming already-conservative mesh bounding corners can overestimate it.

Use frame steps of 1/60 s and 1/30 s plus a 0.1 s delayed frame. Check every accepted movement substep/swept segment, not only endpoints. For ordinary grounded circles use minimum center distance `rA + rB` with at most 0.01 simulation-unit numerical tolerance; for static bodies use their production inflated footprint and the same tolerance. If the runtime uses another justified contact epsilon, record it and prove it does not permit a visibly overlapping body. The deadlines below are acceptance limits, not new runtime configuration.

| ID / owner | Execute against the candidate | Pass condition / evidence |
| --- | --- | --- |
| P1 / Physics | Drive player, featured walker, ordinary citizen, officer and vehicle into each building side/corner, tree, furniture, mission solid and train/vehicle body. Run max speed with the delayed frame; sweep across a thin obstacle. Try invalid overlapping spawn/re-entry. | No new penetration or tunneling on any substep. Initial overlap resolves to a legal separated position without crossing another solid. Fade state does not change collision. Report separation minima and the tested solid classes. |
| P2 / Physics | Walk one full horizontal and vertical route per region, turn at junctions, traverse marked crossings, and approach/leave a quiz. Place a prop at a route edge so a side step is needed. Repeat with a body almost touching the curb. | The complete ordinary citizen body remains on legal pedestrian ground throughout, crossings connect both pavements, and traffic-light behavior matches the existing citizen rules. No diagonal corner cut across road/grass, illegal recovery or unreachable doorway. |
| P3 / Physics | Send two citizens head-on and overtaking on a wide pavement, then a narrow doorway; add player, opposite crowd and a stationary prop. Repeat at least 20 s with both initial avoidance sides. | No people/body overlap. On a wide route they pass within 5 s; on a narrow blocked route they wait/yield or select a legal alternative, without mutual shoving or repeated side swapping. A clear route does not leave them permanently stalled. |
| P4 / Physics | Aim a walking sprite diagonally into an outer corner, an inside L corner and a prop beside a facade; repeat with another citizen blocking the favored side. Keep recording requested motion, actual displacement, route target and gait. | With a legal exit, side step/reverse/reroute makes at least one body diameter of net legal progress within 5 s. With no exit, the actor holds a planted pose and retries/yields reasonably; no continuous walk-in-place, wall vibration, runaway turn loop or teleport. |
| P5 / Physics | Pause/unpause, start/stop, collide, wait at a crossing, play a planted reaction and resume. Watch both accepted towel atlases and featured bitmap walkers. | Gait advances from actual ground displacement and stops when blocked/paused; intentional turn/reaction frames finish within their authored duration. Feet remain grounded and direction matches actual travel. Node state checks plus fresh rendered sequence. |
| P6 / Physics | Start/stop a police car, turn through an intersection, intercept a moving player, and stop at a pedestrian, vehicle and wall. Put the target off-road; request a turn at zero speed. Block the nose, reverse/turn around the obstruction, then resume forward pursuit. Repeat at 30/60 fps and a delayed frame, including spawn and lane wrap. | Measured speed/acceleration/braking/steering stay within runtime limits. Yaw follows signed travel and wheelbase; zero speed causes no body spin. No lateral walking sidestep, instant direction flip, teleport, swept-body penetration or roadside trespass. Off-road targets resolve to drivable road positions; a blocked car brakes and performs a bounded safe maneuver or waits without jitter. Report forward/reverse path, signed speed, steering, yaw, minimum body clearance and browser sequence. |
| P7 / Both | Populate a fresh level, then follow live civilian lane wraps, vortex respawn and police dispatch/retirement at both map ends. Stand at each edge and change camera aspect/framing; block an approach with a person, prop, car or train. Drop wanted tier and retire a car currently in view. | Initial level population may be preplaced. Every live ordinary spawn, cyclic wrap and removal requires the complete visible/collision body outside WORLD and outside the current camera view; visible cars enter/exit by continuous collision-safe road driving. A center-only, distance-only or off-camera-but-on-map test fails. Retiring cars remain solid and drive out before removal. Loaded/fallback cars, full steering, platform slope and mirrors/lamps are covered. The explicitly authored vortex swallow may disappear on-map; its replacement must enter from a hidden off-map endpoint. Record coordinates, body/camera bounds, lifecycle event and a rendered sequence. |
| C1 / Camera | Put the player behind an opaque loaded building, then its forced procedural fallback. Include a low hall/roof that hides only the legs while the upper body remains visible. Move the camera so the player is revealed while remaining the same distance from the building. Repeat for ordinary family, power plant and Bundestag. | Only the actual blocking instance fades, smooth onset reveals the player within 0.5 s, and a clear sightline restores authored appearance within 1 s. Partial lower-body obstruction also triggers fading. Same rules for loaded and fallback geometry. Record camera/player coordinates, opacity trace and video/frames. |
| C2 / Camera | Stand alongside/touching a facade with clear camera-to-body sightlines; put a building behind the player/camera; test a roof below every player-body sightline, empty mesh gap/archway, glass-only sightline and camera directly overhead. | No extra fade from proximity/contact/footprint or nonblocking glass. Actual opaque geometry determines the result at every camera angle/height. These negative cases are mandatory even if C1 passes. |
| C3 / Camera | Sweep around a silhouette edge at slow/fast speed; hold still there; change zoom/aspect and portrait/landscape. Place two opaque blockers along the sightline and a third neighboring sibling. | Both real blockers fade, the sibling stays authored, stationary edges do not flicker, and onset/restoration are smooth at both frame rates. No source-material leak; material opacity, transparency and depth-write restore exactly, including native glass. |
| C4 / Camera | Place player and NPC sprites in front of, alongside and behind an opaque wall, porch, balcony/roof and transparent/faded building. Cross the camera-depth order of two sprites; inspect foot/alpha edges from desktop and portrait mobile. | Correct foreground/behind order and stable feet. NPCs remain hidden behind opaque walls; the intentionally faded blocker reveals the player; no black/opaque atlas rectangles, invisible transparent-pixel depth masks, roof pokethrough or globally frontmost sprites. |
| C5 / Camera | At matched camera distance, measure post-fit world bounds and take a common-ground frame with person, passenger car, door, shop, ordinary office and Bundestag. Repeat loaded/fallback. Record person height, car length/width/height, door clearance and landmark facade/height ratios to each ordinary building. | Human/car/door relationships are legible and clearance works. The Bundestag occupies a major parcel and its actual facade and height read as a large landmark relative to ordinary buildings, with uniform authored shape. A parcel-only enlargement, tiny displayed GLB, stretched dome or absurd car/person mismatch fails. Capture before/after ratios for any scale repair. |
| X1 / Both | Load `index.html` and `3d.html`; repeat affected P3/P4/P6/P7 and C1–C5 cases in isolated silent Chromium desktop and Android portrait/landscape. Include model-load failure, resize, paused/modal state and browser console. | Root remains authoritative; diagnostic agrees with its shared layout/rendering contract. No regressions in controls or visible errors. Label desktop, Android emulation and physical Android results independently. |

Focused executable gates are `node --test tests/object-physics-consistency.test.mjs tests/city-models.test.mjs` and `node tools/playtest-object-consistency.mjs`. The browser fixture uses actual Three.js geometry/materials plus silent city screenshots; inspect its returned evidence and state which matrix scenarios it exercises. It does not by itself establish all animation, crowd, mobile/device or scale judgments. Relevant existing entry points also include `tests/collision-dynamics.test.mjs`, `tests/crossing-layout.test.mjs`, `tests/stereotype-pedestrians.test.mjs`, `tests/sprite-pipeline.test.mjs`, `tests/bundestag-model.test.mjs`, `tests/vehicle-models.test.mjs` and `tests/train-consists.test.mjs`. Use new focused production-function cases only when the existing suite cannot detect a changed invariant; update old assertions that deliberately permitted pass-through or instantaneous fade. Run `node --check game.js`, `node --check world3d.js` and the affected Node tests. Workflow-only checks are `python tools/validate-chatdev.py` and `python -m unittest discover -s tests -p test_chatdev_tools.py`.

Police-driving and lifecycle repairs additionally run `node --test tests/police-driving.test.mjs tests/vehicle-lifecycle.test.mjs` for P6–P7. Citizen routes currently stay within a bounded sidewalk/platform corridor; they reverse or yield there rather than using a cross-street navigation graph. Six west/east station-platform routes cross their new approach roads on authored zebra crossings. Check those full-body crossing routes separately. Cross-city junction navigation remains unauthored; do not infer it from corridor or platform checks. Player crossing rules remain in `GAMEPLAY.md`.

The current kinematic driver bounds propulsion and controlled braking; rejecting an unsafe swept step can immediately set speed to zero. Record these contact/road-boundary stops separately from controlled braking, with raw signed-speed changes and body legality. They do not prove realistic collision impulses or bounded braking during contact, and cannot excuse over-rate propulsion or a direct forward/reverse velocity flip.

Browser sessions follow [silent background testing](./AGENT-START.md#silent-background-browser-tests): isolate and mute media, Web Audio and speech before navigation, keep focus unchanged, and do not mute the user's PC. Keep audio state active for timing tests. Physical-device, perceptual listening and browser evidence are separate; report unavailable coverage as `NOT RUN`. No external paid ChatDev/model execution, credential access or publishing is implied by this protocol.

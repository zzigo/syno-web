# WORLD — DBAP, physical arrays, hearing reach and L rooms

Historical integration snapshot. Current Three.js / Canvas / GLB / Sims behavior and verification supersede renderer and asset limits here: see [ASSETS-RENDERER-STATUS.md](ASSETS-RENDERER-STATUS.md) and [world.md](../world.md).

2026-12-02. Authorized scope: keep Canvas, discard Three.PositionalAudio, connect WORLD to existing DBAP/physical arrays, show speakers, add hearing reach, reuse L-system rooms/passages, register World studies and a ten-object scene. No commit, push or deployment; preserve concurrent SCORE work.

## Implemented

- `src/core/spatial.ts`: shared `dbapMetres` kernel. WORLD uses metric positions and array-relative regularization; translating array and scene together preserves gains. The existing normalized p path passes its historical regularization explicitly, preserving previous numeric results and channel semantics.
- `src/packages/world/audio.ts` / `listening.ts`: one post-effects mono source distributed by DBAP into N independent gains and a channel merger. Fixed physical array when !spk is declared; listener-relative virtual DBAP pair otherwise. No Three audio, PannerNode spatial stage or ambisonic encode/decode.
- `src/audio/engine.ts`: physical layout passed to emitter, child buses/feedback remain in their ordinary DSP until the root object output; avoids a second spatialization. Existing non-WORLD p[o]/p[x] paths and stereo monitor remain. N offline render traverses the same object output adapter.
- `src/packages/world/model.ts`: x[spk] view flag; hear[range,reference]; room placement/linking; metric L[] generator. `src/core/parser.ts` accepts !spk on sound-object scores, validates overlay layout and rejects competing spatial p inside the attached expression.
- `src/packages/world/procedural.ts` reuses existing `deriveLSystem` and `turtleGeometry`. The turtle now has an opt-in unnormalized geometry path; all previous calls keep their default display normalization. Planar XZ rooms, deterministic IDs, merged coincident origins, passages connecting room faces; room/expansion budgets remain enforced.
- `src/visuals/spatial-colors.ts`: shared SPACE_COLORS palette used by Spatial Output and WORLD; speaker labels/glyphs use #e5bb7e.
- `src/packages/world/geometry.ts`, renderer and WORLD component: shared room origins, connected views/hearing, continuous room entry detection, wireframe corridors and labelled physical speaker markers. Both WORLD and Spatial Output import the same SPACE_COLORS.speaker palette entry (#e5bb7e), so glyphs and labels stay consistent. Invalid drafts retain the last valid speaker layout. Minimal canvas/R UI and touch controls remain.
- `library/world/`: six registered Library → World examples, including 26-room L-system and ten distinct sonorous objects in an eight-speaker scene. Sound examples explicitly load Loop ON; pure geometry loads Loop OFF. `scripts/sync-library.mjs` and generated public/source manifests include the category. Identified FYRDRØM pieces remain unregistered.
- HELP remains its own final chapter 10; README/help and docs/world.md share the current syntax. New tests cover array invariance, radius, procedural topology, resource limits and complete example compilation. Existing preset validation now correctly accepts a world-only scene as an executable preset.

## Semantics

`x[spk]` visualizes the score's !spk layout. Expanded speaker positions and world coordinates use exactly the same metres; no implicit fit/scale/recentering is applied. Room-local positions receive their room origin once. `hear[12,2]` is full listening gain through 2 m, then inverse-distance amplitude with a squared fade to silence at 12 m. This reach changes level separately from DBAP distribution; yaw never rotates a physical speaker field. Unconnected rooms are isolated; connected rooms use Euclidean distance without wall occlusion.

`L[2:F/90 F>F[+F]F[-F]F,6,3,1]` uses existing deterministic rewriting and turtle stepping: 2 generations, F axiom, 90° turns, step 6 m, rooms 3 m, passage width 1 m. Result: 26 rooms, 25 passages. One L before room/prop/player references. Manual variants use place[room1[6,0,0]] and link[room0,room1,1]. Limits: 32 rooms, 64 passages; no physics/collision.

## Validation

### Check

`npm run check`: exit 0, 0 errors and 0 warnings.

### Tests

`npm test`: 622 tests, all passed. Focused WORLD / Spatial Output / existing L tests: 40 passed. An intermediate global run encountered a stale continuous-sequence delay/reverb expectation while another agent was changing that feature; its final updated test passes. No unrelated test was changed by WORLD beyond accepting legitimate world-only presets.

### Build

`npm run build`: exit 0; review anonymity check passes. Existing Vite warning about chunks >500kB remains. No Three.js or other dependency added.

### Browser and audio

Eight end-to-end groups pass in Chromium: Library → World (six studies, ten sound props and eight speakers, Loop ON), real physical speaker overlay and retention on invalid drafts, eight-lane offline PCM matching expected DBAP gains for plain/reverb/feedback sources, fixed array under listener yaw, reach edits with WORLD closed without rebuilding voices, continuous procedural passage travel into room1, 380px touch navigation/minimal UI, and no runtime errors. A separate visual check confirms WORLD speaker glyphs/labels render the shared Spatial Output amber #e5bb7e. Captures were inspected.

Evidence in ignored `output/spatial/`: `world-dbap-browser.mjs`, `dbap-browser-results.json`, `dbap-verification.json`, dbap logs, `world-dbap-ten-objects.png`, `world-l-rooms.png`, `world-l-mobile.png`, `world-speaker-palette.png`, and `world-palette-browser.mjs`. Tests use already-installed local Chromium/Playwright.

Dev remains http://127.0.0.1:5191/. No commit, push or deployment. Concurrent SCORE and other changes remain preserved.

## Remaining physical boundary

The browser still listens through the existing stereo monitor. Discrete N-channel offline output is tested numerically. Actual interface channel assignment and PA diffusion require the intended hardware; this work adds no native driver, service or bridge. No ambisonics, HRTF, Three.js migration, occlusion, autonomous movement, networking or physics was added. Live listener paths are not saved as a trajectory log.

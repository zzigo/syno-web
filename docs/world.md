# WORLD — wireframe scenes, DBAP and procedural rooms

Open **WORLD** with the cube icon, palette, or **Cmd/Ctrl+6**. It also opens by itself: a valid patch that declares **x[]** — or nests native **v[]**, a shader field or a timed **h[]** director — brings the pod up when that patch becomes active, including when a library study replaces the text of the same editor tab. Ordinary edits in the open patch do not reopen a pod closed by hand; moving to a patch that no longer needs WORLD forgets the automatic choice, so its next WORLD patch opens again. It previews the current valid score; geometry-only scenes preview without audio; Sims also run their motion transport with Play. The pod has no navigation bars: canvas and one small transparent R at the upper right. Three.js is the default graphics renderer, retaining the pure wireframe palette and camera. `!xcanvasmode` preserves the original Canvas perspective; remove it or use `!xthreemode` to return to Three. Rendering is lazy-loaded and independent of DBAP. No Three.PositionalAudio, HRTF or ambisonic stage. A WebGL creation failure reports an explicit Canvas fallback.

## Metres and geometry

```syno
x[
  room0[6,3,6]
  cube[room0[1.5,1.5,2],.6]
  sphere[room0[4,1.5,2],.7]
  player[room0[3,1.5,5]]
]
```

One root x[] per score. Room IDs are local world names. A referenced room is created automatically; default 3×3×3 m. Coordinates are direct signed metres, Y up, room origin at a corner. An explicit position is never multiplied by room size. Room dimensions .1–1e9 m; positions ±1e9 m. Scientific notation works. Large finite Z tunnels are valid; mathematical infinity is not syntax.

`cube[roomN[position],size]` uses edge length, `sphere[...]` diameter; default .35 m, accepted .01–1e9 m. An omitted location uses the final room centre. The default player is at half-width, half-height and 85% depth, looking toward −Z. A later room dimension declaration therefore affects omitted locations but not written metre positions.

Rooms default to origin [0,0,0] and remain independent until linked. `place[room1[6,0,0]]` sets a room's origin in shared world metres. Object/player positions stay room-local; rendering, hearing and physical routing add the room origin once. `link[room0,room1,1]` connects them with a 1 m wide passage (default 1 m, height up to 2.5 m). Linked rooms are visible/audible as one connected space; independent rooms stay isolated. Rooms are wireframe geometry, not collision or acoustic walls.

Limits: 32 rooms, 256 props, 64 passages, one player and one explicit dimension declaration per room. No JS evaluation, random expressions or scalar references inside the spatial block. Numeric controls in x[] are text edits, excluded from musical PLAY faders.

## Navigation

Focus canvas: WASD moves, Q/E moves vertically, arrows move/turn, Shift accelerates 10× (normal 1 m/s per axis). Drag looks; Shift-drag translates sideways/up; wheel travels forward/back. Touch: one finger looks, two fingers translate, pinch travels. Pinch changes camera position rather than the lens. R resets. Page Up/Down or [ / ] switches local rooms. Entering a connected room automatically changes the current room; moving through a passage remains continuous.

Compatible geometry/audio edits preserve camera position/orientation. A changed written player or active editor resets spawn. Invalid drafts retain the last valid scene, including speaker markers. Closing/reopening the pod resets its camera. Closing WORLD leaves the last audio listener in place. Another editor cannot steer the playing editor's listener. Camera movement is not yet logged as a reproducible trajectory.

## Sound objects and reach

```syno
drone=s110v1e0'30
x[
  hear[12,2]
  room0[6,3,20]
  sphere[room0[3,1.5,3],.6,sound[drone]]
  player[room0[3,1.5,10]]
]
```

Define ordinary musical expressions before x[]. `sound[name]` attaches one instance to a cube/sphere/asset/Sims entity, after the optional size. `cube[room0,sound[drone]]` uses default size/location. Required function arguments need defaults; arguments within sound[] are not implemented. Each sound binding (whole object or Sims part) creates one outer output bus; regular per-voice effects, shared buses and feedback run inside it. All objects use the existing score clock and global Play/Stop/Loop/U modes. A short phrase repeats with the complete score, not on an invented independent clock. Limits on voices and 32 total output buses still apply. A raw/XYZ spatial p in an attached expression is rejected because the object owns its placement; ordinary stereo effects may occur inside the object and are folded to mono before DBAP.

The listening control is **hear[range,reference]**, in metres. `hear[12]` sets a 12 m hearing radius and default 1 m full-gain reference (or half the radius for radii below 2 m). `hear[12,2]` is full gain to 2 m and silent from 12 m. Reference must be positive and smaller than range. Beyond reference, inverse-distance amplitude is multiplied by a squared fade to zero at range. Without hear[], the original 1/max(1,d) reach remains unbounded. Hearing uses Euclidean distance, without wall occlusion, Doppler or acoustic simulation.

Changing hear[] or object positions updates gain smoothly over 25 ms without restarting voices. Changing/removing sound bindings or their musical definitions remains a musical edit under U/Play. Listening reach controls amplitude separately from speaker distribution.

## Physical speakers and DBAP

```syno
!spk[[1 0 1.5 0] [2 6 1.5 0] [3 6 1.5 6] [4 0 1.5 6]]
drone=s165v1e0'30
x[spk hear[18,2] room0[6,3,6]
  sphere[room0[2,1.5,2],.6,sound[drone]]
  player[room0[3,1.5,4.5]]]
```

`spk` inside x[] enables orange speaker glyphs labelled with their output IDs, using the existing score !spk layout. It requires a declared layout; the flag itself changes no audio. Expanded !spk coordinates and WORLD share physical world metres directly, without normalizing, fitting or silently translating the array. Existing compact/preset !spk semantics, including !room scaling, remain unchanged; use expanded rows to specify physical locations exactly.

A WORLD object's signal is folded to mono after its effects and distributed through the **same DBAP kernel as Spatial Output** into N independent GainNodes and one discrete N-channel merger. No stereo positional node precedes this distribution. Child buses and feedback retain their normal stereo DSP until the object output; they are not spatialized a second time. Ordinary non-WORLD voices retain existing raw/XYZ routing.

With !spk, source world position determines the fixed array gains. Camera yaw never rotates the physical array. Player distance still controls the separate reach gain. Physical metre DBAP regularization depends on array radius, so translating source and array together leaves gains unchanged; legacy normalized p routing preserves its previous regularization and results. LFE remains excluded from DBAP as in Spatial Output.

Without !spk, the same kernel feeds two virtual listener-relative channels for stereo audition; distance is handled separately from direction. This is a DBAP monitor, not binaural HRTF.

The browser retains the existing **stereo monitor** of the N-channel graph. N-channel offline render outputs the discrete feeds in !spk row order; the existing interface/PA playback path must be verified on actual hardware. No new native backend or network service was installed. Offline rendering uses the written/default listener, not live camera movement; live stereo capture receives movement but does not save a trajectory log.

## L-system rooms and passages

```syno
root=s110v1e0'30
branch=t220v.8e0'30
x[
  hear[24,2]
  L[2:F/90 F>F[+F]F[-F]F,6,3,1]
  sphere[room0[1.5,1.5,1.5],.4,sound[root]]
  cube[room1[1.5,1.5,1.5],.4,sound[branch]]
  player[room0[1.5,1.5,2.5]]
]
```

`L[iterations:axiom/angle rules,step,roomSize,passageWidth]` adapts existing SyNo rewriting and turtle functions to a metric XZ floor plan. It does not alter musical L syntax. Header example: `2:F/90 F>F[+F]F[-F]F`; defaults axiom F, angle 90°, step 6 m, room size 3 m, passage width 1 m. Step must exceed room size; width cannot exceed room size. Values .1–1e6 m; existing rewrite symbol/iteration limits apply.

F advances and creates a room; +/− turn, [ ] restore branch position/heading; other uppercase symbols are rewrite-only unless they eventually produce F. Rewriting is deterministic. Turtle geometry skips FOLD's display normalization, retaining metric steps. Coincident origins merge; branches become passages between room faces. Room IDs are assigned in traversal order starting at room0. One L[] must precede room/prop/player references; spk and hear[] may precede it. Then attach sound props to generated room IDs. The illustrated generation yields 26 rooms and 25 passages; excessive generations fail before rendering.

This is planar growth and free flight through wireframe passages. It adds no collision, portal, hyperbolic metric, autonomous agent or rigid-body physics.

## Local GLB assets

Drop one or more self-contained **.glb** files onto the editor (including its empty orbit surface), or use the existing **Import score or GLB** picker on mobile. First the original is validated and stored unchanged in IndexedDB, then one undoable editor transaction inserts a named entity and opens WORLD. A corrected score is required for insertion; a file already stored is retained if the draft is invalid. Leave performance mode before insertion.

An inserted line looks like:

```syno
x[asset[sculpture_ab12cd34,room0[1.5,1.5,1],1,name[sculpture01]]]
```

Use the alias actually produced by your file, not this example placeholder. Alias = sanitized filename + first 8 SHA-256 digits; full SHA-256 is the storage key. Identical original bytes deduplicate even if renamed. Instance names increment to avoid existing entity names. The loader preserves all internal node transforms and bones; an outer wrapper recentres and uniformly scales the imported bounds. `size` is maximum bounding dimension in metres (default 1), not a scale factor.

Automatic placement chooses the current viewed room, or written player room if WORLD has not been opened. It floats at room mid-height, ahead of the observer, capped at 1 m and fitted/clamped so the **complete initial bounds** fit inside the room with margin. Position/size are written into source and remain editable; explicitly written coordinates stay free. Animation may extend outside the initial bounds: no collision constraint or animated-bounds guarantee.

### Embedded clips on the score clock

```syno
x[room0[6,4,6]
  asset[kunstfigur01,room0[3,1,3],2,name[figure01],clip[atem'4 marsch'2 kreisel'8,1,.3]]]
```

`clip[...]` is a looping program of embedded GLB clips. A step is a clip **name** (as stored in the GLB; unnamed clips are `clip0`, `clip1`…) or a zero-based **index**, optionally followed by `'seconds` on stage. Without `'seconds` a step lasts one natural clip length divided by the rate. After the steps, `,rate` scales the clip's own time (default 1; .01–64) and `,fade` crossfades consecutive steps in seconds (default 0, smoothstep, clamped to the shortest step). A single step loops that clip. `*n` after a step scales that step alone (multiplied by the global rate); `*0` holds the clip's first pose and needs `'seconds`, e.g. `atem*0'8` for stasis. Up to 32 steps. Examples: `clip[0]`, `clip[kreisel]`, `clip[kreisel,.5]`, `clip[marsch'6 kreisel'6,1,.15]`.

Clip programs read WORLD's own time, never a wall clock: while stopped, the pod's preview time; while this editor plays, the transport's audible time. Play, Stop, Loop and section audition therefore move every figure together, and the same score time gives the same pose (`src/packages/world/clip-motion.ts`, pure and tested). The first cycle starts without a fade-in; later cycles fade from the last step. STEP-interpolated clips stay stepped. Unknown clip names are reported in the pod with the list of available clips; the score itself stays valid, because compilation never reads asset bytes.

### Walking · path[]

```syno
asset[kunstfigur01,room0[1,1,1],2,name[fig],
  path[room0[1,1,1]'2 room0[1,1,1]'4 room0[5,1,1]'4 room1[1,1,1]'2],
  clip[atem*0'2 marsch'10]]
```

`path[roomN[x,y,z]'seconds …]` moves an asset along waypoints on the same clock as clips and shots. Each waypoint is followed by the seconds spent walking to the next one (default 2 s); the last walks back to the first, so the path loops over the sum. Repeat a waypoint to stand still. Walking is linear (constant speed); the figure faces its way (heading 0 = glTF front +Z) and turns over at most 0.35 s at each waypoint; while standing it keeps its last heading. Waypoints may lie in other (linked) rooms; up to 64. The written location remains the entity's declaration but the path decides where it is. Rendering (Three and Canvas proxy), DBAP emission, offline gain automation (50 ms grid) and `cam[]` targets all read the same pure function (`src/packages/world/path-motion.ts`); shots are framed in the walker's own front, so a travelling follows it. Time the walking clip (`marsch`) to the same seconds. Assets only in this slice; there is no collision or foot-ground solver, so stride length is the composer's choice of clip rate.

### Camera direction · cam[]

```syno
x[room0[6,4,6] asset[kunstfigur01,room0[3,1,3],2,name[fig]]
  cam[wide[fig]'4 track[fig,2.5,3]'4 close[fig]'2 zoom[fig,6,.6]'6 top[room0,5]'3]]
```

`cam[kind[target,a,b]'seconds …]` is one looping shot list per world, on the same time as clips (preview time while stopped, transport time while this editor plays). Shots cut; motion inside a shot is eased (smoothstep). Default shot length 4 s, at most 128 shots. Targets are entity `name[]`s (an asset's or primitive's anchor, a Sims root as it moves) or room IDs (room centre). Distances default to multiples of the target size s:

| shot | arguments (defaults) | camera |
|---|---|---|
| `wide` | dist 2.2s, height .15s | in front, looking at the centre |
| `close` | dist .55s | head height (centre + .36s), level |
| `zoom` | from 3s, to .6s | dolly in front; aim slides from centre to head |
| `track` | dist 1.6s, span 2.5s | lateral travelling, parallel, looking straight (−Z) |
| `orbit` | dist 1.8s, turns .5 | circles the chest, looking at it |
| `low` | dist 1.4s | from below, looking up at the head |
| `side` | dist 2s | profile from +X |
| `top` | height 2.5s | plan view straight down |

“Front” is +Z, the glTF front of an unrotated asset. The directed camera is the WORLD view **and the DBAP listener** while this editor plays: a close-up brings its figure near and centred, a wide shot recedes. Any navigation (keys, drag, wheel, touch) frees the camera; the label at the lower left shows the shot or `free · C`; **C** toggles direction, **R** resets and returns to it. Pure and tested in `src/packages/world/camera-direction.ts`. Offline N-channel render still uses the written listener; the film camera is not yet automated offline.

### Image processes · view[]

```syno
x[room0 asset[kunstfigur01,room0[1.5,1,1.5],2,name[fig]]
  view[v0>1'4 s.25>1'14 54c0>40'20 70h8 72h0 94v1>0'4]
  cam[wide[fig]'98]]
```

`view[…]` processes the whole WORLD frame on the same clock as `cam[]`, clips and paths, and loops with `cam[]` (or over its own end when there is no camera). Each segment is: optional onset in seconds, one letter, a value or a ramp `a>b`, and `'seconds` (default 1 for a ramp; a single value holds from its onset). Per letter, the latest segment that has started wins; it interpolates until its end, then holds.

| letter | process | range | default |
|---|---|---|---|
| v | light: 0 black (fades), 1 normal, >1 overexposed | 0–4 | 1 |
| f | blur in pixels, an image low-pass | 0–40 | 0 |
| x | contrast | 0–4 | 1 |
| s | saturation (0 grey) | 0–4 | 1 |
| c | hue rotation in degrees | −360–360 | 0 |
| i | invert | 0–1 | 0 |
| h | strobe: a square gate on the light at h Hz | 0–30 | 0 |
| k | colorize: a self-made tint (sepia to one hue, turned by c) | 0–1 | 0 |
| d | disruption: a displacement glitch, re-seeded 12×/s from the score clock | 0–1 | 0 |

It is applied as a CSS filter on the WORLD canvas (Three and Canvas alike), so it costs no extra GPU pass; l_ subtitles stay unprocessed above it. Pure and tested in `src/packages/world/view-fx.ts`. Why not Hydra: `h[]` already renders its own layer behind the editors, would need the WORLD canvas routed in as a texture and would load Hydra for a fade; a `src(world)` bridge remains possible later for experimental processing. Not recorded by the scene capture (which records FOLD).

### Chimera · a procedural face on the score clock

`chimera[roomN[x,y,z],size,name[n],face[…]]` draws a wireframe head from
primitives (cranium, jaw, lips, tongue, brows) — no GLB, no samples, no vocal
tract DSP. It is the expressive layer: seven articulation channels, 0–1, driven
by a `face[…]` timeline.

```
x[room0[7,4,7]
  chimera[room0[3.5,0,3.5],.95,name[head],
    face[jaw.06 lips.15 spread0 tongue.3 tonguey.5 velum.05 brow.1 '0.8
         jaw.55 lips.75 spread.2 tongue.15 tonguey.4 velum0 brow.5 '0.9]]]
```

Channels: `jaw` opening, `lips` pucker, `spread` spread/funnel, `tongue`
raised, `tonguey` forward (0.5 centred), `velum` soft palate, `brow` raise.
Segments run in order; each lasts its `'seconds`, `a>b` interpolates across it,
and the timeline loops over its own period (with `cam[]` for the film clock).
The Three view animates the head parts per frame; the Canvas view keeps its
box/sphere proxies. No mouth sound is synthesised here: attach music as usual
(`sound[…]`) or leave it silent for a pure visual study.

## Credits · credits[]

```syno
credits[scroll'1,1.2
  Kunstfigur
  a small film in six scenes

  Figures, kunstfigur01
  Camera, eight kinds of shot

  with the support of, logo-<syno>
]
```

`credits[static'pause,seconds …]` (default static, pause 1 s, 3 s per screen) or `credits[scroll'pause,seconds …]` (1.4 s per line). They start after the film: the later of the music's end and the end of `cam[]`, plus the pause; the score's duration is extended to cover them and the frame goes black underneath. A line without a comma is a title; `role, name` is two columns (split at the first comma); `caption, logo-<name, name>` is a caption over a row of logos; a blank line starts a new screen (static) or a gap (scroll). Up to 64 lines.

Logos come from the shared registry `../packages/brand` (manifest + SVGs, also the source for didas footers), copied at build time into `public/brand/logos` by `scripts/sync-logos.mjs`: `npm run build` (anonymous) copies only logos marked anonymous (`syno`), `npm run build:identified` and `npm run dev` copy all. `check-review` fails an anonymous build that carries an identifying logo. A missing logo shows its name as text. Two builds are therefore deployed: the anonymous `dist` to Pages, the identified one to the VPS. Film time (cam, clips, paths, view, credits) follows the score cycle, so a loop restarts the film together with its credits.

### Library assets and persistence

`kunstfigur01` ships with the Library at `public/library/world/assets/kunstfigur01.glb` (generator: `tools/world-assets/build_kunstfigur.py`). Library GLBs use a **bare alias** without hash suffix and are fetched from the same origin on first use, then cached for the session; they need no drop. A dropped GLB with the same alias in IndexedDB takes precedence. A file you drop is stored once per browser origin: every score on that origin can name its alias without dropping it again. Another origin, browser or device still needs the original.

Without `clip[]` the loaded pose is held. Skin cloning and AnimationMixer preserve independent instance bones and support embedded glTF animation tracks. `sound[priorDefinition]` adds the existing mono/DBAP output at the entity's anchor, not at each moving joint. No sound is imported from GLB. Material appearance is wireframe in this stage; original materials/textures remain intact in storage. Canvas shows a labelled bounding proxy for imported GLB, while primitives and Sims retain their wireframe geometry.

Storage: database `syno.world.assets.v1`, object store `originals`, keyed by full content hash, unique alias index; record includes original filename, bytes, bounds, rig flag, mesh/vertex counts and clip names/durations. Undo removes notation, not the original. Assets survive page reload on the same browser **origin**; another port, browser or device has separate storage. `.syn` exports/share links contain references only, so keep and transfer original GLBs with their original filenames alongside the score and drop them again at the destination. Browser eviction/clearing site data can remove them. No asset upload, server registry or portable bundle exists yet. Missing originals leave a wireframe proxy and a restore message.

First importer: glTF 2 GLB, ≤50 MiB, ≤8192 nodes, hierarchy depth ≤128, ≤2 million referenced vertices; no external buffers/images or network fetches, no required Draco/Meshopt/KTX2 decoders. Empty/nonfinite geometry fails before insertion. Runtime decodes bounded input but browser memory still depends on textures, skin and clip complexity. No arbitrary scripts are evaluated. See [GLTFLoader](https://threejs.org/docs/pages/GLTFLoader.html).

## Sims internal assets and taxonomy

```syno
voice=s110v.7e0'30
x[room0[6,4,8]
  sims[room0[3,2,3],2,seed[42],evolve[4,8],name[creature01],sound[voice]]
  player[room0[3,2,6]]]
```

`sims[location,size,seed[uint32],evolve[generations,population],name[id],sound[expression]]` creates a reproducible articulated champion. Defaults 1 m / score seed / 4 generations / 8 individuals. Budget 0–12 generations and 2–16 individuals; fixed-step surrogate evaluation, tournament/crossover/mutation/elitism. Sims rest at the written spawn until **Play**, then their spring/damper joint motors, gravity, floor contacts and room-boundary reflections produce motion at fixed 1/60 s steps. **Stop/panic** returns spawn and initial pose. Geometry-only Sims keep playing until Stop even with Loop OFF; sounding scenes follow normal score duration/Loop, with motion continuous across musical loop boundaries. This is a simplified motor/contact surrogate, not full rigid-body dynamics or Sims' original neural controller. The camera still moves freely without collisions. Oversized bodies cannot be physically contained by a smaller room.

```syno
body=s110v.6e0'30
limb=t330v.4e0'30
x[room0[8,4,10] sims[room0[4,2,4],3,seed[42],evolve[4,8],
  part[0,sound[body]],part[1,sound[limb]]]]
```

**`part[index,sound[expression]]`** assigns one independent existing musical voice/bus to the centre of a Sims segment. Zero-based: 0 root body, 1 first child, up to the champion's actual count minus one. Unassigned parts are silent. The compiler rejects duplicates, noninteger indices, missing segments and undefined voices; errors give the actual segment count for the chosen seed. The maximum is eight parts, but a particular evolved champion may have fewer. Whole-creature `sound[]` remains an optional **additional** root output; it does not automatically sound all segments.

Both renderers and DBAP use the same fixed-step pose. Audio updates from the engine scheduler, including when WORLD is hidden or closed; no UI frame rate drives physics/audio. Live gains smooth over 25 ms; offline render automates moving gains on a 50 ms grid, interpolated by Web Audio. The written/default listener is used offline, with the same deterministic body trajectory. Emission is from each segment centre, not its mesh vertices. This first per-part syntax applies to Sims, not imported GLB bone names. Shared voice/bus limits still apply. Playing another editor does not advance the idle world's Sims. [Sims provenance](spatial/SIMS-PROVENANCE.md) records the supplied experiment and exact differences.

[Entity/component matrix](spatial/ENTITY-COMPONENTS.md) separates resource, entity, transform, geometry, rig, animation, sound, behavior and perception, marking implemented versus future capabilities. A GLB skin alone does not create an autonomous character. [Abstract asset references](spatial/ABSTRACT-ASSET-REFERENCES.md) distinguishes experimental art communities, artists and reusable open resources.

## Examples and history

**Library → World** corresponds to `library/world/`: first geometry, hearing reach, physical quad, octophony, L rooms/passages and ten scattered instruments with ten distinct sound identities, plus original Canvas, Sims genetic creatures, a GLB-drop starter, moving sound parts, a triadic ballet after Schlemmer with the Library figure `kunstfigur01` and clip programs, and a 98 s six-scene film: walking figures (`path[]`), `cam[]` shots as staged listening, voice-off and a closing close-up on the `kopf` head loop. The generic examples are registered in the anonymous library without piece identity. `library/world/README.md` provides the tour.

The earlier identified studies remain in `library/pieces/2026-syNo-FYRDRØM/`, unregistered in the review library. Imported context in `docs/spatial/SYNO-FYRDRØM-HANDOFF.md` stays historical: its normalized coordinates, Cmd+5 and initial stereo-only limits are superseded here. Current integration record: `docs/spatial/SIMS-PLAY-PARTS-STATUS.md`. HELP keeps WORLD in its own final chapter 10.

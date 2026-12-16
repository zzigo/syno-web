# Native visual fields and dome preview

Status: the first executable field layer is available in the local dev. S/M/R cover geometric processes; K/D/O add masks, difference and opacity; W adds coordinate displacement. Further perceptual processes remain open. This is the substrate for studies originating in Purjinke collective, perceptual thresholds, symmetry, interference and adaptation; it implements image procedures for such studies, without a model of observer physiology.

## Executable grammar

```syn
v[s12:s3i0>4>0v0>6>0'16]
```

A statement-level `v[...]` opens the native visual domain, with its own plum/pink highlighting. `x[...]` retains the blue WORLD scope; audio volume controls outside the visual domain retain their existing meaning. Visual numbers never become musical PLAY controls.

- `s12`: a sinusoidal field, twelve cycles across the horizontal 180-degree angular coordinate. The field evaluates hemisphere directions, rather than stretching an ordinary square image over the dome.
- `n16`: seeded spatial noise in the same phase coordinate; no advancing random clock.
- `:s3` or `:n3`: spatial phase modulation. `i` is depth in radians, default 1. `i0` restores the carrier exactly.
- `p0>6.2831853072`: phase position in radians. Before `:` it belongs to the carrier; after `:` it belongs to the modulator. Default zero, bounds ±36000; signed paths use the full event duration. At statement start, `p.02` still draws a point.
- `v0>6>0`: linear image level on a 0–9 scale. Values joined with `>` form evenly spaced linear waypoints across the event duration. Multiple fields add, then clip to display range.
- `'16`: duration in seconds, default 10. Frequency range is 0.001–512; index 0–32; duration 0.001–86400 seconds. Limits do not guarantee spatial resolvability at every output resolution.
- Whitespace separates concurrent fields. An onset prefix offsets a field (`.5s12`); `;` inside a block advances to the latest field end. At score level, the ordinary `;` clock includes visual duration alongside sound duration. Use whitespace between score-level actions.

The field layer supports s/n, one spatial phase modulator, numeric paths, onset and duration; S/M/R and p/b add scoped geometry and localized marks. It rejects unsupported operators rather than silently ignoring them. Temporal `[=expression]` and `[name]` controls now reuse bounded control curves; see [visual temporal functions](perception/visual-functions.md). Named visual bodies and colour remain future work. There is no automatic temporal flicker. The shader attenuates unresolved phase detail using screen-space derivatives; this is an image filter, not a calibrated optical model.

## Carrier and modulator phase paths

```syn
# Carrier phase moves; the modulator phase stays fixed.
v[s12p0>6.2831853072:s3p0i3v4'4]
# Modulator phase moves; the carrier phase stays fixed.
v[s12p0:s3p0>6.2831853072i3v4'4]
# Independent paths move in opposite directions, then return.
v[s12p0>6.2831853072>0:s3p0>-6.2831853072>0i3v4'4]
```

Phase is an authored position, not a new velocity operator. Existing `>` paths interpolate 2–16 positions evenly across the event duration. No implicit wrap or shortest-angle interpolation occurs: a sine path from 0 to 2π makes a full cycle, while 2π to 0 reverses it. Seeded noise accepts phase offsets too, but has no corresponding 2π period. Changing phase does not move the spectator, rotate geometry or change spatial frequency or PM depth.

The signed generator equation is `wave(2π*f*q + carrierPhase + i*modWave(2π*fm*q + modulatorPhase))`. `i0` restores the carrier with its authored phase, regardless of modulator phase. The shader uses spatial q; marked audio uses elapsed event seconds at sample rate. With `!`, both phase paths are sent to the same native AudioWorklet; changing phase over time therefore also changes the audio's instantaneous frequency. This is additive phase synthesis, without a separate pitch mapping or velocity control. Selected-section audition preserves phase-path age, and live phase edits use the existing automation update mechanism.

`p` is a field modifier after an s/n generator, and a localized point atom at the start of a visual expression. Its highlight and contextual help distinguish these roles. Audio pan `p` outside v[] is unchanged. A field accepts one carrier p before its colon and one modulator p after it; repeated p on the same generator is rejected.

Library → Dome → **Native · phase motion** has three four-second sections: carrier phase, modulator phase and relative motion. Spatial frequencies, depth and level stay fixed. Independent sounds mark seconds 0/4/8; uncommenting or writing a marked field is a deliberate alternative. `tests/native-phase.test.ts` and `node tools/fulldome/verify-native-phase.mjs` check phase binding, sine periodicity, zero-depth equivalence, actual GPU paths, audio-rate worklet samples, selected-section phase continuity, musical edit identity and the browser study.

## Scoped geometry: S, M and R

```syn
v[
 S6(R0>120(p.025x.5v6'12))
 M90i0>1>0(R-35>35(b.015,.15x-.65y.2v4'12))
]
```

`S`, `M` and `R` take a parenthesized body. They operate on inverse sampling coordinates in the unit-radius domemaster disc, centred on the zenith. Composition reads outermost first; the same transforms apply to fields and localized marks. The circular master mask remains fixed.

- `S6(...)`: cyclic coordinate folding into six equal sectors. The order is one integer from 1 to 32; S1 is identity.
- `M90(...)`: bilateral coordinate folding across the axis at 90 degrees, the vertical master axis. M0 uses the horizontal axis. The canonical half-plane is the one whose dot product with the axis normal (-sin(angle), cos(angle)) is nonnegative. M90 therefore samples the left half and reflects it into the right.
- `R0>360(...)`: one counterclockwise revolution in the master over the scope's complete duration. This is a rotation of the authored image about the zenith, independently of the spectator camera.
- Optional `i0>1>0` in an S/M header interpolates the sampling coordinates between their original and fully folded positions. This can break, establish and break symmetry. Intermediate states are geometric deformations, not an opacity crossfade. Ordinary `i` inside a field retains its phase-depth meaning. R takes an angle path without this strength parameter.

Each scope has one clock spanning its body, including delayed children and local ; sections. A child starting later joins the scope's current transform phase. Selected-section playback retains that phase. Up to eight scopes may nest; limits remain 256 elements per visual block and 16 simultaneously active elements. Geometry folding does not expand the event list or multiply s! voices. Existing audio sends continue to evaluate their original generator; geometric sampling is not an implicit new audio scan trajectory.

## Localized marks and flash-lag study

`p.025` draws a point with radius .025; `b.025,.12` draws a bar with full width .025 and height .12. Sizes and x/y positions use the unit-radius master disc: x points right, y up, and the front rim is at y=-1. Marks accept numeric paths for size, position and v, plus the ordinary onset and duration. They are visual elements, not audio generators; ! and phase modulation on marks are rejected.

```syn
v[
 p.012v2'6
 R-90>2070(b.025,.12x.48v6'6)
 1b.12,.025y-.64v6'1/60
 3b.12,.025y-.64v6'1/60
 5b.12,.025y-.64v6'1/60
]
```

The moving inner bar makes six turns in six seconds. At seconds 1, 3 and 5 it is aligned with a brief outer bar in the front direction. Durations may use a literal fraction of seconds: '1/60 is one sixtieth of a second. At 60 fps each of these frame-aligned flashes occupies exactly one exported frame; at 30 fps the display timing differs. Frame export uses half-open event gates with a 1 ns numerical tolerance at boundaries. The positions are objectively aligned; the implementation does not draw an artificial lag or guarantee an observer's response.

Library → Dome contains cyclic symmetry, symmetry lost and recovered, one revolution, and flash-lag alignment studies. The flash-lag study is a silent baseline with spk5.1 for access to the existing exporter. Use WORLD → E with PNG selected at 60 fps, then inspect the exported frames at 0.983 / 1.000 / 1.017 s. The CLI requires --fps 60 explicitly for this study. Physical audiovisual timing and projection appearance remain venue-dependent.

## Composition: masks, difference and opacity

Receiver notation is the preferred writing form. A parenthesized body produces a result, then attached K/D/O suffixes process it from left to right:

```syn
v[
 (s12p0>6.2831853072:s3i2v6'8)K(R0>180(b.35,1.8x.35v9'8))O0>1>0
]
```

`(A)K(B)D(C)O.5` has the same image tree and clocks as the compatible prefix form `O.5(D(K(A)(B))(C))`, with A/B/C denoting visual bodies. K/D take one additional parenthesized body; O takes its amount only, default 1. K/D amounts also default to 1. A branch can contain another chain, for example `(A)K((B)D(C))`. Prefix geometry remains available inside the receiver or a branch; wrap its result explicitly to process it, as in `(R0>90(s12'8))O.5`.

Attach the suffix directly to the receiver's closing parenthesis. Whitespace ends a chain and starts another expression: `(A) K(B)(C)` is an independent A followed by a prefix mask of B and C. Separate independent bodies with whitespace or a semicolon. `>` remains a value path, and semicolons retain their temporal meaning. Plain parentheses group a body and its local clock without creating an extra layer or adding a process. Up to 32 nested body delimiters are accepted, while the existing semantic limit remains eight geometry/composition operations along any branch, including chained operations.

Each suffix owns the duration of the result accumulated so far. An earlier process keeps its original clock:

```syn
# Opacity spans the four-second result of the mask.
v[(s12'2)K(s3'4)O0>1]
# Opacity spans the original two-second receiver, before applying the mask.
v[(s12'2)O0>1K(s3'4)]
```

Both examples last four seconds. At second 1, their opacity amounts are respectively 0.25 and 0.5; the later mask does not stretch the earlier opacity path. Onsets, local semicolons, selected-section ages and explicit child audio sends preserve these clocks. No JavaScript execution or object interpreter is introduced: receiver and prefix spellings compile to the same bounded native composition graph.

Library → Dome → **Native · receiver chains** is a twelve-second study with independent audio cues at 0/4/8. **Native · masks and layers** retains the prefix spelling for comparison. `tests/native-chain.test.ts` checks algebraic equivalence, left association, branch chains, distinct before/after clocks, lexical isolation and bounds. `node tools/fulldome/verify-native-chain.mjs` compares real GPU pixels and six-channel audio for equivalent prefix/receiver scores, verifies clock-dependent opacity and exports all 360 study frames.

The prefix spelling remains supported:

```syn
v[
 s2v.5'8
 K(s12p0>6.2831853072:s3i2v6'8)(R0>180(b.35,1.8x.35v9'8))
 O0>1>0(b.12,1.8v0'8)
]
v[D(s18v7'8)(s18p0>.6v7'8)]
```

- `K(material)(mask)` uses the second body's image level as continuous coverage for the first. White passes the material, black makes it transparent, and intermediate values give partial coverage. A moving mask has its own geometry, phase, marks and timing. Optional `K0>1(...) (...)` moves from unmasked material to the complete mask.
- `D(A)(B)` forms the absolute difference of the two bodies. Identical opaque images produce opaque black. Small phase or frequency differences reveal their discrepancies. Optional `D0>1(...) (...)` moves from A to its difference with B.
- `O0>1>0(material)` controls opacity from 0 to 1 independently of `v`. At opacity zero, a black layer reveals the earlier image; at one it covers it with black. Default O amount is 1. The same alpha semantics apply to marks and complete nested compositions.

The two bodies of K/D start at the same process origin. The process clock spans the later end of either body, including delayed children and each body's local semicolons. All amount paths use the existing 2–16-point `>` interpolation across that complete duration. Onset prefixes and selected-section audition retain the process age. An inactive branch is transparent: a fully active K needs both material and mask to show an image. All geometry and composition scopes share the eight-level nesting limit. Mask leaves count toward the existing sixteen simultaneous elements and 256-per-block bounds.

Ordinary sibling fields retain their additive/clipped behavior. K/D/O form layers and composite over earlier siblings in written order. Inside each body, the same rule applies recursively. Internally the GPU carries premultiplied image level and alpha; additive coverage is clipped to one, difference uses the union of the bodies' coverage, and masks use the mask's premultiplied level. Transparency survives the native resource and `src(v)` upload; the final circular domemaster is composited over black. The export PNG/MP4 are delivery masters, not transparent intermediate assets.

These are visual composition operations. They do not scale, multiply, mask or subtract audio. Explicit `!` sends on child fields retain their existing synthesis and timing; edits to K/D/O header amounts preserve musical identity. A marked mask field remains a musical generator, so edits to its own synthesis controls still update audio. Shared duration changes still affect the score clock. A future signed product operator would require its own audio contract; W supplies visual coordinate displacement without an implicit audio transformation.

Library → Dome → **Native · masks and layers** is a twelve-second audiovisual study: moving aperture, small phase difference, then a black layer with changing opacity. Independent sounds enter at 0/4/8 seconds. `tests/native-composition.test.ts` checks layer algebra, body clocks, nesting, bounds, selected playback and audio isolation. `node tools/fulldome/verify-native-composition.mjs` checks actual RGBA pixels, transparent versus opaque black, native→Hydra alpha continuity, shader-program reuse/disposal, all 360 export frames, twelve-second 5.1 audio and desktop/mobile playback.

## Coordinate displacement: W

```syn
v[
 (s12p0>6.2831853072:s3i2v6'8)W0>.15>0(R90(s2p0>6.2831853072v9'8))
]
```

`(A)W0>.15>0(B)` samples the complete receiver A at horizontally displaced coordinates controlled by B. It works on fields, localized marks, differences, masks and opacity layers. B is evaluated at the current coordinate; A is reevaluated at the displaced coordinate. This is a procedural resampling operation, not a colour mix or another phase parameter on one oscillator.

Strength uses unit-radius master-disc coordinates: .15 is fifteen percent of the radius, x points right. Bounds are -1…1, default .1. Positive control values push material right; negative strength reverses the direction. The signed control is `2 * premultipliedLevel - alpha`: opaque white is +1, middle grey is zero, opaque black is -1, and transparent regions are neutral. O on the driver attenuates its displacement; reducing v changes its level and therefore also its centre. Use a full-level sine (`v9`) for a balanced bipolar driver.

The sampling equation is `A(x - strength * (2*B.level - B.alpha), y)`. Values of A sampled beyond its unit disc are transparent; the final domemaster circle stays fixed. With W0 the driver branch is discarded from the image graph and the original rendering program is reused, providing exact zero-strength pixel identity. Clocks still span both authored bodies, including a longer driver and subsequent operators. Driver expiry makes the displacement neutral; material expiry leaves no material to deform.

Order matters. `R90((A)W.2(B))` rotates the complete displaced construction, including the displacement axis. `(R90(A))W.2(B)` applies horizontal displacement after rotating A. The renderer retains the interleaved order of geometry and composition and evaluates bounded, nonrecursive GPU sampling functions. Geometry preserves the existing additive/source-over layer order; it does not silently create extra layers. Amount paths reuse shader programs; zero/nonzero topology changes dispose the preceding program. Nested warps share the eight-process semantic depth and sixteen-active-leaf limits.

Receiver notation is preferred; `W.2(A)(B)` remains an equivalent prefix spelling. W is visual, like S/M/R: explicit child `!` sends retain their original generator equations, phases and levels. It introduces no audio resampling, pitch mapping or hidden listener movement. Independent audio can share scene origins and form while these coordinate processes evolve.

Library → Dome → **Native · coordinate displacement** has three four-second scenes: one field bends another, a symmetric constellation deforms, and an entire difference/mask composition bends. Independent sound cues enter at 0/4/8 seconds. `tests/native-warp.test.ts` verifies signed neutrality, geometry order, layer order, clipping, clocks, bounds, selected-section ages and audio isolation. `node tools/fulldome/verify-native-warp.mjs` checks actual GPU pixel identity at W0, white/black displacement, grey/transparent neutrality, noncommuting geometry, animated sampling, shader reuse, all 360 export frames, twelve-second 5.1 audio and desktop/mobile playback.

## Sending a generator to audio

Inside v[], place `!` immediately after the carrier atom: `s!12` (or `n!12`). The marker sends the complete field expression to the audio renderer, including its modulator, index, level path, onset and duration. The unmarked expression remains video only. `!` has its own highlighted token inside the visual scope; it does not alter root configuration syntax.

```syn
1s110:s55i2v3'10
v[
 0s!12:s3i0>4v0>7>0'10
 1s12:s3i0>4v0>7>0'10
]
```

The first field begins at zero and also sounds. At second 1, the second field begins visually alongside the independent 110 Hz sound outside v[]. Both visual events overlap until second 10; the complete score lasts 11 seconds. Explanatory prose in executable scores must be prefixed with `#`.

The marked generator retains its written 12 and 3 values as temporal Hz; there is no added pitch parameter or octave remapping. The sound is the bipolar field function evaluated at elapsed event seconds, while the image evaluates that field across hemisphere coordinates. Phase depth and numeric paths use the same event age. Existing audio master gain scales the sound independently of display brightness; the v contour is shared. A marked field uses the native field phase equation, rather than substituting the ordinary outside-v[] FM oscillator.

An AudioWorklet evaluates the generator at audio sample rate for both live playback and offline rendering; no image readback, video-rate audio or complete per-voice audio buffer is required. Selected-section playback preserves the field's original coordinate age. Native frequency paths evaluate the written field at the current coordinate; they are not integrated as a separate oscillator phase. Noise uses the corresponding seeded field equation, with the existing cross-GPU floating-point limits.

Marked-field changes are musical edits. Unmarked field values remain visual edits, and visual timing changes are conservatively treated as clock changes. Library → Dome → Native · coupled and independent contains the executable example above. The marker is an audio send; it does not add an XY vector display mode.

## Running it

Open Library → Dome → Native · spatial carrier, Native · spatial phase modulation, or Native · threshold study. WORLD opens automatically, retaining its existing pod identity and shortcut. No new pod is needed.

Dome displays the master on an inward-facing hemisphere. Drag to look around, choose centre/left/right seats, or reset with R. Master displays the circular equidistant fisheye, with front at the lower rim and zenith at the centre. D/M switches the view and the transparent FPS selector offers 60/30. Play uses the audible score-cycle clock, including selected sections. E opens the integrated export modal with MP4/ST, 5.1 WAV, PNG sequence, stereo WAV and .syn selections. Invalid drafts retain the last valid visual study.

The threshold study adds three timed sound sections with `spk5.1`. Its Export button opens the existing offline exporter with the score. The existing CLI supports native v[] (including marked audio sends) at the requested output size and frame rate, sequential PNG, and the existing six-channel audio package. A native-only score can render silent multichannel audio when it declares spk5.1. Use h[src(v).out()] to route the native source through Hydra into the final master. Unconnected untimed h[] and v[] export masters are rejected explicitly; timed h[] scenes explicitly own the final output.

```sh
npm run fulldome -- --help
```

## Camera roles and generated resources

`NativeVisualTexture` owns a reusable source canvas, evaluated only from compiled visual events, score time and seed. The same resource implementation feeds export and the textured preview hemisphere. Neither the source renderer nor the dome spectator camera owns an audio listener. Preview navigation never sends WORLD listener, proximity or panning updates. Authored audio follows its independent graph to the multichannel master, with the existing stereo monitor.

The general intended pipeline remains: v[] field → generated texture → x[] material/surface → authored content-camera fulldome render → final domemaster → export and spectator preview. This first implementation takes the direct field-to-master route for standalone studies. It does not yet expose material binding syntax, texturing arbitrary authored x[] objects, authored 3D scene dome export, or x[] scene-to-v[] render-texture inputs. Those routes remain open architectural extensions. Source textures and final composed scene masters must remain distinct.

v[] and x[] may coexist in a score. WORLD offers Visual/Scene selection; Scene preserves the existing authored WORLD navigation and interactive audio behaviour. Merely including v[] never globally disables that behaviour. The exporter still rejects authored WORLD scenes until their final dome rendering is implemented. The spectator preview is geometric, not a calibrated simulation of the venue's projection, luminance or colour.

## Verification

`tests/native-visual.test.ts` covers compilation, shared section timing, contour age on section playback, bounds, simultaneous-layer limits, scalar-volume compatibility, Help and executable Library studies. Existing visual-domain tests cover highlighting and numeric-role isolation.

`node tools/fulldome/verify-native.mjs` checks actual GPU output: zero-depth pixel equivalence, a changed modulated image, sequential native PNG export, a 30-second six-channel audio render, main-app WORLD opening, Play, spectator independence from listener updates, and desktop/380 px layouts. Evidence is saved in output/native-visual/.

GPU noise uses deterministic shader hashing for fixed inputs on the rendering implementation; bit-identical pixels across GPU vendors are not promised. Retinal adaptation, colour vision, clinical effects and venue calibration are not inferred from this renderer.

`tests/native-audio-send.test.ts` verifies the author's coupled/independent example, marker scope, musical identity, selected-section age, and actual worklet sample values. `node tools/fulldome/verify-native-send.mjs` checks the real browser worklet against the field equation at scheduled sample frames, repeatable six-channel renders, simultaneous live voices, editor highlighting and a 380 px layout. Evidence is saved in output/native-audio-send/.

`tests/native-geometry.test.ts` covers S/M/R composition, scope clocks, symmetry invariants, mirror strength, mark paths, bounds, audio-send independence, selected-section playback and exact flash frames. `node tools/fulldome/verify-native-geometry.mjs` checks GPU symmetry/mirror/rotation pixels, before/during/after flash frames, native 60 fps export, silent six-channel audio, exported frame boundaries and desktop/mobile WORLD. Evidence is saved in output/native-geometry/.

## Hydra as an adjacent image processor

`src(v)` inside h[] explicitly wires the native source into Hydra. NativeVisualMaster owns the generated resource, optional Hydra processing and circular final target; WORLD and export use that same graph. Previous-output feedback can be transformed using Hydra scale/rotate/colour operations. WORLD replays history at a fixed 60 Hz, independently of the selected 30/60 output fps when seeking or restarting, independently of its spectator camera and audio listener. The existing !vh/FOLD live view accepts the native source too.

The native source and processed result remain distinct. This first route is v[] → Hydra → final master; arbitrary Hydra-to-v[] input syntax and authored x[] texture bindings remain pending. Feedback delay is currently one render step, not arbitrary seconds. The native scalar h chopper is still pending. See [hydra.md](hydra.md#native-visual-wiring-and-feedback) for supported signals, replay rules, studies, tests and the video-feedback reference.

Timed h[] scenes own duration and expose global $t, local $e and normalized $u. Use m1 to carry memory, m0 to reset, or m0>1 followed by a quoted duration to crossfade two evolving states. Library → Native · Hydra scene director aligns independent audio with video sections at 0/4/8 seconds and a dissolve over 8–10. See [Hydra scene timing](hydra.md#macroformal-time-and-independent-audio).

## Growth excitation templates

Inside a growth body, `sound v[material]` fits the visual template to the immediately preceding sound's actual node events. This also works after a named sound call. No external cue generator is needed. The whole visual timeline fits each final excitation gate; `v9` follows the written source level and excitation envelope. Node birth values `$x/$y/$z/$gen/$born/$energy/$kin` are available only in that linked context. Independent root-level `v[]` keeps its existing timing and audio-send behaviour. See [Growth visuals](perception/growth-visuals.md) and Library → Dome → 16 · Growth excitations. This does not yet add texture binding or 3D scene export.

## Quilt shader inside v[]

`v[q[expression]]` declares the one UV shader used by `texture[q]` on a tunnel or world surface. `q[48]` at score level remains the square oscillator; the shader is scoped to the visual material. Mask gates on two 0–1 drawings are `or` (max), `and` (product), `diff` (absolute difference), `xor` (`a+b-2ab`) and `blend(a,b,t)`. An untimed `a>b>c` path has 2–16 points and runs linearly across the score on `$u`. `a<b<c` walks the same points backward. A path uses one direction. `^` stays a power, so an exponential rate is `a*(b/a)^$u`. Parentheses hold a path inside a product: `v*(12>30)`. See [Quilt shader](../src/core/quilt.ts) and [particle studies](../docs/43-particle-studies.md).


`!vsystems` selects Systems inside FOLD, showing hybrid regimes, guards, compiled trace and host genealogy. It is a read-only view. During Play switching Systems/geometry preserves the running source and pending edits; stopped choices write the visual message.

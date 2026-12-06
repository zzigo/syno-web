# Native visual fields and dome preview

Status: the first executable field layer is available in the local dev. S/M/R cover the first geometric processes; further perceptual process glyphs remain open. This is the substrate for studies originating in Purjinke collective, perceptual thresholds, symmetry, interference and adaptation; it does not yet implement those perceptual processes or a model of observer physiology.

## Executable grammar

```syn
v[s12:s3i0>4>0v0>6>0'16]
```

A statement-level `v[...]` opens the native visual domain, with its own plum/pink highlighting. `x[...]` retains the blue WORLD scope; audio volume controls outside the visual domain retain their existing meaning. Visual numbers never become musical PLAY controls.

- `s12`: a sinusoidal field, twelve cycles across the horizontal 180-degree angular coordinate. The field evaluates hemisphere directions, rather than stretching an ordinary square image over the dome.
- `n16`: seeded spatial noise in the same phase coordinate; no advancing random clock.
- `:s3` or `:n3`: spatial phase modulation. `i` is depth in radians, default 1. `i0` restores the carrier exactly.
- `v0>6>0`: linear image level on a 0–9 scale. Values joined with `>` form evenly spaced linear waypoints across the event duration. Multiple fields add, then clip to display range.
- `'16`: duration in seconds, default 10. Frequency range is 0.001–512; index 0–32; duration 0.001–86400 seconds. Limits do not guarantee spatial resolvability at every output resolution.
- Whitespace separates concurrent fields. An onset prefix offsets a field (`.5s12`); `;` inside a block advances to the latest field end. At score level, the ordinary `;` clock includes visual duration alongside sound duration. Use whitespace between score-level actions.

The field layer supports s/n, one spatial phase modulator, numeric paths, onset and duration; S/M/R and p/b add scoped geometry and localized marks. It rejects unsupported operators rather than silently ignoring them. Analytic controls, named visual functions, phase velocity, colour and further perceptual procedures remain future work. There is no automatic temporal flicker. The shader attenuates unresolved phase detail using screen-space derivatives; this is an image filter, not a calibrated optical model.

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

Library → Visuals contains cyclic symmetry, symmetry lost and recovered, one revolution, and flash-lag alignment studies. The flash-lag study is a silent baseline with spk5.1 for access to the existing exporter. Use WORLD → E with PNG selected at 60 fps, then inspect the exported frames at 0.983 / 1.000 / 1.017 s. The CLI requires --fps 60 explicitly for this study. Physical audiovisual timing and projection appearance remain venue-dependent.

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

Marked-field changes are musical edits. Unmarked field values remain visual edits, and visual timing changes are conservatively treated as clock changes. Library → Visuals → Native · coupled and independent contains the executable example above. The marker is an audio send; it does not add an XY vector display mode.

## Running it

Open Library → Visuals → Native · spatial carrier, Native · spatial phase modulation, or Native · threshold study. WORLD opens automatically, retaining its existing pod identity and shortcut. No new pod is needed.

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

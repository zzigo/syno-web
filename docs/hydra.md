# Hydra in syNo · h[] material, !vh, audio-clock signals

Status (2026-11-29): implemented. User-facing reference: Help → "Hydra · h[] visual material · $ signals · !vh".

## Decisions (composer)

- `h[...]` is material and action, not a system message, so it is not `!h`. `h` keeps its chopper meaning inside a sound (`s220h3`, `s220h[1 3]`); `h[` at a statement start is visual matter. One key, many meanings by position: the score is a hypermedia keyboard.
- `!vh` enters Hydra in FOLD and behind the editors only when the score holds `h[]`; otherwise the view stays on FOLD.
- `!mon` declares the monitor colour (shelves, drive, +3 dB). Default output is neutral.

## Architecture

```mermaid
flowchart LR
  T[score text] --> R[lyricRanges / hydraRanges<br/>literal protection]
  T --> P[Reader.nodes · h&#91; at statement start]
  P --> H[parseHydra · whitelist from HYDRA_FUNCTIONS]
  H --> C[compile · emit · HydraCue t = section base]
  C -->|score.hydra| L[HydraLayer · Growth.svelte]
  E[AudioEngine.schedule] -->|onsetLog · 120 ms early| B[hydra-bridge · one snapshot per frame]
  E -->|audibleContextTime · upcomingOnsets · spectrum| B
  B -->|$signals as functions| L
  L -->|data only| I[/hydra.html frame · own CSP/]
  I -->|whitelisted synth calls · no score eval| Y[hydra-synth · regl · WebGL]
  F[FOLD 2D canvas] -->|src&#40;fold&#41; = s0| Y
```

- Parser: `src/core/hydra.ts` (data only; positions map to the score for diagnostics).
- Literal protection: `h[]` joins lyrics/titles in `lyricRanges` (comments, PLAY, number roles, separators), except Alt arrows, which nudge numbers inside `h[]`.
- Musical identity: `musicalCanonical` removes `h[]` and view messages, so visual edits keep playback running (visual-only update path).
- Clock: Hydra `time` = score time heard at the speakers (`engine.audibleTime`, output latency compensated with `getOutputTimestamp`); Hydra `bpm` = first written `!b`. Stopped: free-running from the last value.
- Instances: one Hydra per displaying Growth (stage background and FOLD pod). On `syno:document-moved` (pod detached/redocked) the layer is disposed and rebuilt in the new document from the same data.
- No score evaluation: `vite.config.ts` swaps Hydra's sandbox module for `src/vendor/hydra-sandbox.js`, so h[] text can never run as JavaScript. Hydra is excluded from dev pre-bundling so the swap also applies in `npm run dev`.
- CSP isolation: regl (Hydra's WebGL layer) compiles its own draw commands with `Function`, so Hydra runs in a transparent same-origin frame, `/hydra.html` (`src/visuals/hydra-frame.ts`), whose `_headers` rule removes the site CSP and allows `'unsafe-eval'` for that document only (`frame-ancestors 'self'`, no network). The editor, audio and agents keep `script-src 'self' 'wasm-unsafe-eval'`. The frame reads the FOLD canvas and the signal bridge directly (same origin); it receives h[] only as data. `! Content-Security-Policy` is Cloudflare Pages syntax: verify the response headers of /hydra.html after deploying.
- Verified 2026-11-29 in headless Chrome under the production CSP: Hydra renders behind the editor and in FOLD; `$a` ramps during the 0.5 s before each written onset, `$o` peaks at the attack and decays with the release.

## Upgrading Hydra

Regenerate `src/core/hydra-functions.ts` from `hydra-synth/src/glsl/glsl-functions.js` (names, types, `inputs.length`), check that only `lib/sandbox.js` evaluates code (`grep -rn "eval\|Function(" node_modules/hydra-synth/src`), and re-run `npm test` and `npm run build`.

## Not yet

Camera/video/screen sources (`initCam`), arrow functions, `update=` hooks, Hydra in offline video render (capture records the live canvas only), PLAY faders on `h[]` numbers.

## External sources (camera, screen, image, video)

Hydra's four external sources `s0`–`s3` bring the outside world in, exactly as
in Hydra:

```
s0.initCam()              the webcam
s1.initScreen()           a screen or window share
s2.initImage("https://…") an image
s3.initVideo("https://…") a video
```

Initialise a source, then sample it with `src(sN)` and chain transforms as
usual:

```
h[s0.initCam() src(s0).color(-1,1).modulate(osc(6,.1),.02).out()]
```

`initCam` / `initScreen` ask the browser for permission the first time the
material runs; the Hydra frame carries the `camera; display-capture`
permissions. A source is re-initialised only when its own statement changes, so
editing the rest of the chain never re-prompts. The FOLD growth canvas is a
separate internal source and stays available as `src(fold)`, independent of
`s0`–`s3`. `initImage` / `initVideo` load cross-origin media, which the frame's
CSP currently allows only from same-origin — host the asset alongside the app,
or expect the browser to block a remote URL until its host is added.

## Fulldome offline

`domeGrating()` and `domeRings()` are native hemisphere sources. The dedicated `/fulldome.html` page and local frame-by-frame exporter support fixed scores, cleared feedback, and `$t/$b/$c/$s`. Existing live canvas capture is unchanged. See [fulldome.md](fulldome.md) for supported inputs, WAV compatibility and limitations. Keep these two sources in the catalogue when regenerating it.

## Native visual wiring and feedback

Implemented 2026-12-06: `src(v)` reads the generated native v[] master as a Hydra texture. It is an input, alongside src(fold) and external s0–s3; it cannot be an out() destination. The compiler requires v[] material in the same score. Internal s4/s5 indices are not exposed as source notation.

```syn
spk5.1
v[R-90>630(p.025x.35v4'8)]
h[
 src(o0).scale(1.012).rotate(.018)
 .color(.97,.97,.97,1)
 .add(src(v),1).out(o0)
]
```

The generated resource flows from native v[] into Hydra and then to a circular final master used by WORLD and the offline exporter. A bridge score is selected explicitly by src(v); an unrelated untimed v[] plus h[] pair remains ambiguous for export and is rejected; timed Hydra scenes explicitly own the final output. Native generator audio sends remain independent of this image postprocessing.

Hydra's existing output framebuffers supply a previous-image return, with its usual scale, rotation, colour and mix operations. This is a one-step image feedback loop: WORLD/export simulate at 60 Hz, so its step is 1/60 s at either 30 or 60 output fps. Return gain and transformations are applied per step. This does not yet implement an arbitrary delay in seconds or a native d/g feedback grammar. A future delay bank must keep authored time, frame quantization and GPU memory explicit. The scalar h chopper inside v[] is a separate pending operation; h[...] continues to name Hydra material.

WORLD's NativeVisualMaster and the exporter use the same fixed-step render graph. Seeking backwards, changing source/seed, or restarting a cycle clears all feedback buffers and replays from score time zero. Paused redraws do not advance history. UI replay is bounded per animation frame; offline export renders the complete history before writing each frame. The WORLD pipeline/status label and Save PNG control were removed in favour of E and the export modal. Selected-section playback prerolls the full written visual score to retain image history. A native source is distinct from the processed final master.

The deterministic WORLD/export bridge accepts self-contained sources and $t/$b/$c/$s/$e/$u. Other live signals, camera/media and FOLD input must first be recorded for replay; they produce explicit diagnostics here. The established !vh/FOLD Hydra view remains a live instrument with its existing signals and external-source behaviour, and now also accepts src(v). Untimed live material keeps its free-running history. Timed scene scores use the shared director in FOLD as well. WORLD spectator navigation never affects feedback state or audio.

The iframe/CSP boundary remains in place: the score is parsed data and only whitelisted Hydra calls are invoked. Native uploads use Hydra's normal source orientation and premultiplied alpha, accounting for its display pass; the internal source path uses high-precision shader coordinates. Texture and display passes can resample antialiased edges, so a passthrough is tested for registration and bounded pixel error rather than promised byte-identical to the source canvas. The final circular master is shared directly with export, avoiding a second circular-edge clip.

Library → Visuals includes Native · Hydra wire, Native · Hydra feedback orbit, and Native · feedback after the seed. The seed study deliberately continues rendering after its source stops: this is digital image memory, not a physiological afterimage.

`tests/native-hydra.test.ts` verifies source routing, missing inputs, output restrictions, deterministic-input validation and executable studies. `node tools/fulldome/verify-native-hydra.mjs` checks actual source registration, feedback after injection ends, repeatable seek replay, frozen paused history, native/Hydra export, silent six-channel audio, camera independence and desktop/380 px layouts. Evidence is saved in output/native-hydra/.

The author's reference [alexjball/video-feedback](https://github.com/alexjball/video-feedback) also explores render-target-backed portals and camera/space maps. This first bridge implements 2D image feedback with the existing Hydra engine; authored 3D scene/portal feedback and Hydra-output-to-native-input bindings remain future routes. No code from that reference project was copied.

## Macroformal time and independent audio

Implemented 2026-12-06. A scene can own duration without a sound or native field as a placeholder:

```syn
spk5.1
;<Source>
v[R-90>150(S6(p.022x.45v4'4))]
s880'0.04v2.4>0e0
h[src(v).out(o0)]'4m0
;<Return>
v[R150>390(S6(p.022x.45v4'4))]
s660'0.04v2.4>0e0
h[src(o0).scale(1.008).add(src(v)).out(o0)]'4m1
;<Dissolve>
v[R390>630(S6(p.022x.45v4'4))]
s440'0.04v2.4>0e0
h[src(v).rotate($e*.3).out(o0)]'4m0>1'2
```

The apostrophe sets scene duration; existing seconds, fractions, beat units and scalar aliases apply. `$t` is global score time, `$e` elapsed scene seconds, and `$u` elapsed/duration clamped to 0–1. Timed scenes also receive local elapsed time as Hydra's implicit `time`; untimed legacy cues keep global implicit time. Pure timed h[] scores open WORLD and advance transport without audio. Audio outside v[] remains independent: the three marker tones above share scene origins 0, 4 and 8 seconds without an audio send or pitch mapping.

`m1` carries feedback state (the default), `m0` clears it on entry, and `m0>1'2` starts a fresh incoming state and crossfades for two seconds. Both outgoing and incoming programs keep evolving during the fade, with independent local clocks and the current global native input. Outgoing phase clamps at 1 after its gate. A maximum of two processors are active. Fade duration cannot exceed the scene, and another scene cannot interrupt an unfinished fade. Memory modifiers require scene duration. A gap after scene expiry clears history and falls back to the native source, or black without v[]. A fade with no outgoing scene begins from that fallback.

A semicolon advances to the latest end of **all** preceding material; a four-second h[] does not shorten a twelve-second v[] or sound. Write native phrases within their intended sections, as in the example. Timed scenes cannot accompany a recurring root period; finite groups inside sections remain available. Editing shader/memory preserves musical identity, while changing scene duration changes the authored timeline.

WORLD, timed FOLD and export simulate feedback at 60 Hz. Output fps samples that history and no longer changes its decay or resets it. Output rates that do not divide 60 sample the most recent simulation state. Seeking reconstructs history from zero; selected-section audition prerolls the full visual score while its audio starts at the selected section. The manifest records simulation cadence, scene origins, durations, memory and transition times. Arbitrary-second d/g delay remains future work.

Library → Visuals → **Native · Hydra scene director** is a twelve-second audiovisual study with seven independent audio events. Short marker tones enter at 0/4/8; the last scene's outgoing FM voice fades over 8–10 while a new voice rises to its peak at 10, matching the visual dissolve. **Native · scene clocks** is a pure Hydra study. `tests/hydra-scenes.test.ts` checks the compiled audio/video timeline; `node tools/fulldome/verify-hydra-scenes.mjs` checks live outgoing/incoming GPU states, local clocks, 30/60 fps history equality, seek replay, silent transport, six-channel PCM cue onsets and desktop/mobile layout. Physical projection/audio latency remains a venue measurement.

## Scene-duration paths inside Hydra arguments

syNo now accepts numeric paths directly in h[]: `h[domeRings(24,0>-48).modulate(voronoi(3>9>3,.04,0),0>.12>0).out()]'8m0`. Each 2–16-point path interpolates once across the active scene's normalized `$u`, with evenly spaced linear segments and clamped endpoints. Ordinary arithmetic binds inside each endpoint; parentheses may apply an operation to a complete path. A comma always ends an argument. Paths are parsed data and passed through whitelisted numeric callbacks; arbitrary JavaScript remains unavailable.

Hydra `.smooth()` / `.ease()` arrays remain cyclic and tempo-based, while `$u`/`$e` formulas support analytic scene curves. WORLD includes a Zenith view preset, and its stopped preview follows the main selected section. See [Z-tunnel temporal studies](z-tunnel.md) for the six-section, 48-second patch, comparisons, replay policy and test/review command.

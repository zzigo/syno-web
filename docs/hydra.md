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

The generated resource flows from native v[] into Hydra and then to a circular final master used by WORLD and the offline exporter. A bridge score is selected explicitly by src(v); an unrelated v[] plus h[] pair remains ambiguous for export and is rejected. Native generator audio sends remain independent of this image postprocessing.

Hydra's existing output framebuffers supply a previous-image return, with its usual scale, rotation, colour and mix operations. This is a one-step image feedback loop: at 60 fps its step is 1/60 s, and at 30 fps it is 1/30 s. Return gain and transformations are applied per step. This does not yet implement an arbitrary delay in seconds or a native d/g feedback grammar. A future delay bank must keep authored time, frame quantization and GPU memory explicit. The scalar h chopper inside v[] is a separate pending operation; h[...] continues to name Hydra material.

WORLD's NativeVisualMaster and the exporter use the same fixed-step render graph. Seeking backwards, changing source/seed/fps, or restarting a cycle clears all feedback buffers and replays from score time zero. Paused redraws do not advance history. UI replay is bounded per animation frame and displays Rebuilding feedback while catching up; Save PNG waits for completion. Selected-section playback prerolls the full written visual score to retain image history. A native source is distinct from the processed final master.

The deterministic WORLD/export bridge accepts self-contained sources and $t/$b/$c/$s. Other live signals, camera/media and FOLD input must first be recorded for replay; they produce explicit diagnostics here. The established !vh/FOLD Hydra view remains a live instrument with its existing signals and external-source behaviour, and now also accepts src(v). Its free-running history is not the fixed-score export clock. WORLD spectator navigation never affects feedback state or audio.

The iframe/CSP boundary remains in place: the score is parsed data and only whitelisted Hydra calls are invoked. Native uploads use Hydra's normal source orientation, accounting for its display pass; the internal source path uses high-precision shader coordinates. Texture and display passes can resample antialiased edges, so a passthrough is tested for registration and bounded pixel error rather than promised byte-identical to the source canvas. The final circular master is shared directly with export, avoiding a second circular-edge clip.

Library → Visuals includes Native · Hydra wire, Native · Hydra feedback orbit, and Native · feedback after the seed. The seed study deliberately continues rendering after its source stops: this is digital image memory, not a physiological afterimage.

`tests/native-hydra.test.ts` verifies source routing, missing inputs, output restrictions, deterministic-input validation and executable studies. `node tools/fulldome/verify-native-hydra.mjs` checks actual source registration, feedback after injection ends, repeatable seek replay, frozen paused history, native/Hydra export, silent six-channel audio, camera independence and desktop/380 px layouts. Evidence is saved in output/native-hydra/.

The author's reference [alexjball/video-feedback](https://github.com/alexjball/video-feedback) also explores render-target-backed portals and camera/space maps. This first bridge implements 2D image feedback with the existing Hydra engine; authored 3D scene/portal feedback and Hydra-output-to-native-input bindings remain future routes. No code from that reference project was copied.

## Macroformal time: current behaviour and next contract

The score owns the macro clock. Current h[] blocks are cues activated at the current section origin; native v[] and sounding events supply section duration. A later cue changes the program without automatically clearing its output buffers. A new program can continue reading an earlier o0 return, or replace it by writing a new source. NativeVisualMaster reconstructs that sequence when seeking.

The next design needs explicit cue-owned duration (for example h[...]'60, proposed only), scene elapsed time tau=T-T0 and normalized scene phase u=tau/D, alongside the global score time T. Native > paths already use event/scope durations; Hydra automation should bind to these authored clocks. Ordinary Hydra implicit time currently receives score time, not a newly implemented scene-local clock. No new local-time signal glyphs are allocated here.

Scene entry and feedback memory are separate decisions: carry the return, reset it, or transition between two evolving scene states. Reset/carry/fade policies are not yet new notation. Live crossfades between independent evolving histories require two states, rather than an unlabelled frozen screenshot. Selected-section audition also needs an explicit history policy; current WORLD replay prerolls from score zero.

Current feedback cadence is one step per selected render frame, so changing fps changes the number of returns per second. For a robust long-form temporal model, author the simulation cadence or delay in time independently of output sampling. The present manifest reports its step; it does not claim fps-independent decay. Arbitrary-second d/g returns will require a bounded history store and explicit frame quantization. These timing decisions belong to the next grammar discussion, not to an implicit change in the existing Hydra language.

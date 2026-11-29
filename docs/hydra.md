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

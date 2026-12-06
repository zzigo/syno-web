# Z-tunnel · six temporal studies

Open Library → Visuals → **Z-tunnel · six temporal studies**. The source is `library/visuals/25-Hydra-Z-tunnel.syn`; an editable project copy lives in the sibling planetarium project's `scores/z-tunnel-studies.syn`.

The patch lasts 48 seconds and uses six eight-second Hydra scenes, with independent audio cues at 0/8/16/24/32/40. Select **Zenith view** in WORLD to look up from the centre seat, or M to inspect the complete domemaster. The view is a spectator camera preset; it does not move the audio listener or change the master export. R restores the selected view after dragging.

Use the main section selector to audition each example. While stopped, WORLD previews the selected section's origin. Feedback scenes reconstruct their preceding image history; export always follows the full written score. Each h[] owns its quoted duration, so no placeholder note or native v[] is needed to establish section time. A semicolon still advances past the latest audio or video end; when shortening a complete scene, adjust its matching sound gates too. This is a radial-flow sketchbook, not a calibrated 3D Z projection.

| Start | Scene | Temporal experiment |
|---|---|---|
| 0 s | Linear approach | `0>-48` travels once through ring phase over eight seconds. |
| 8 s | Accelerating phase | `-48*$u*$u` gives a continuously accelerating phase trajectory; colour uses > paths. |
| 16 s | Cells approach | A static Voronoi texture expands with `.scale(.55>2.2)`, with slight ring modulation. |
| 24 s | Cellular rings | Ring density, Voronoi density and deformation each have independent > paths. |
| 32 s | Breathing in beats | A cyclic four-value array uses `.smooth(1).ease("easeInOutQuad")`, at one eight-second cycle with !b60. |
| 40 s | Forward memory | m1 carries the preceding image; scale/return injection follow local > paths, while `$t` keeps a global ring phase. |

## Three ways of interpolating inside h[]

```syn
# One-shot macro path; each waypoint occupies an equal fraction of this scene.
h[domeRings(24,0>-48).out()]'8m0

# Analytic curve in normalized scene phase.
h[domeRings(24,-48*$u*$u).out()]'8m0

# A repeating sequence in Hydra time and the written tempo.
!b60
h[domeRings([16,24,40,24].fast(.5).smooth(1).ease("easeInOutQuad").offset(.5),-$e*6).out()]'8m0
```

`>` inside a numeric Hydra argument is a syNo extension, not a JavaScript comparison. It reads 2–16 expression endpoints, interpolates linearly at normalized scene phase `$u`, and clamps to the first/last endpoint outside 0–1. There is no automatic wrap or added oscillator. Endpoint expressions may also read signals: the waypoint position clamps, while a signal-valued endpoint continues following its signal. Use parentheses to multiply a whole path, for example `(0>1)*.5`; ordinary arithmetic has higher precedence than the path separator. Commas remain argument boundaries: `0>,1` is rejected. Hydra's arrays remain numeric sequences; use > outside arrays rather than nesting paths inside them.

Hydra arrays loop independently of the scene's end. Their speed follows local implicit Hydra time, !b tempo and `.fast`; smoothing/easing shapes the transitions. The patch offsets the sequence by .5 so its first eased interval starts at its first value. The installed Hydra implementation handles wrapped negative interpolation indices. See the upstream [array, smoothing and easing reference](https://hydra.ojack.xyz/docs/docs/learning/sequencing/arrays/).

`$u` is normalized scene phase, `$e` is local elapsed seconds, and `$t` is global score seconds. Constant-endpoint paths and `$u` hold at their final value while an outgoing scene continues during a crossfade; `$e` formulas and cyclic arrays may continue evolving. `speed=` affects Hydra's implicit time/arrays, while the authored scene clock and > paths stay on score time. Prefer explicit quoted h[] durations for macroformal paths; legacy untimed cues infer phase from the next cue or score end.

Scenes 2–5 crossfade for one second with m0>1'1. The final scene instead carries history with m1. Both processors evolve during a fade; feedback simulation remains fixed at 60 Hz, independently of 30/60 output fps. Changing > values is a visual edit; changing scene duration changes the authored timeline.

## Verification and review

`tests/hydra-paths.test.ts` checks interpolation, arithmetic, argument boundaries, bounds, array coexistence, local scene resets and the six-section audio/video schedule. `node tools/fulldome/verify-z-tunnel.mjs` checks actual GPU paths, cyclic/eased arrays, all six scene images, replayed feedback, the zenith camera, transport and 380 px layout.

Add `--review` to render a 512-square, 30 fps MP4 with stereo audio, a PCM24/48 kHz stereo WAV, the exact source and export metadata into `output/z-tunnel/`. It verifies 1440 video frames, exact 48-second audio/video duration and decoded AAC alignment against the WAV at all six cue positions. The review is for exploration; use WORLD → E for the selected delivery resolution and outputs. The original 5.1 synthesis remains independent of the image processing.

# Simulation: excitation, timing and body

The Simulation library contains original procedural syNo studies. They use the
existing noise, microsound, envelope, modulation, filter and resonator grammar.
Their parameters describe an authored sound model rather than a calibrated
measurement of a physical object.

## Start with the dry noise comparison

`00-Noise-bursts.syn` has four four-second sections:

1. Continuous white noise, without filtering or room.
2. The same source with periodic `h4` cuts.
3. Asynchronous white-noise grains with genuine gaps and exponential decay.
4. The irregular excitation driving a damped resonant body.

`n1` is white noise; `n2` and `n3` are the existing coloured sources. `n4` is
crackle: the two-sample map `abs(y1 * chaos - y2 - 0.05)`, chaos 1–2, default
1.5 (`n4,1.32`). It runs for the whole gate. The first sample is seeded; the
pair is not restarted by a looped buffer. `h` is a periodic gate, with period
`0.1 + h * 0.8 / 9` seconds. Thus `h0` is fastest, `h9` slowest, and `h4>9`
slows down. The chopper scale is preserved. `s220h1` still closes to silence.
`toneh1[air]` plays a sound defined earlier in the closed half, on that same
clock. `toneh[air'0.1'0.9]` makes the two times the clock and keeps `h` as
the fade. A name that is already a control or a GEN stays that binding.

For irregular white bursts, write for example:

```syno
M?6(n1'?[0.03:0.1]eX)'4v4e0
```

`M?6` sets asynchronous arrivals at a mean six grains per second. Every grain
gets fresh seeded noise, a length in the written range, and an exponential
window. `e0` on the cloud leaves these internal gaps exposed. Reverb can fill
those gaps with a tail; a wet output is therefore not a useful test of gate
silence. Seeded randomness is reproducible, not a claim that playback never
repeats.

## Models

| Study | Excitation and timing | Body and control |
| --- | --- | --- |
| 01 Friction / grasp | Millisecond contact noise; asynchronous slip grains whose density rises | Damped modes, real band-pass, pressure in Hz |
| 02 Rain / glass | Independent short noise-impact and fine-spray streams | A fixed glass modal bank; variable impact length and location |
| 03 Fire | Low turbulence, gas hiss, irregular pressure bursts and fractures | Shared heat envelope, low/bright bands, rising/falling fracture density |
| 04 Bubbles | Irregular damped pitch glides | Moving water band; authored cavity gestures |
| 05 Insects | Longer asynchronous calls with 43/57 Hz internal amplitude motion | Two carrier bands and spatial groups |
| 06 Wind | Continuous broad turbulence and a narrow edge resonance | Shared gust contour links level and spectral opening |
| 07 Rebounds | One decreasing time/impact recipe | Wood versus metal modal body |
| 08 Panel | One load/density path with short impulses | Regular versus irregular arrivals through the same body |
| 09 Rotor | Speed-linked blade-pass modulation and motor pitch | Open air versus screened sound |
| 10 Footsteps | Six identical heel-to-toe gestures | Timber modes versus granular gravel |
| 11 Bell | One two-strike gesture and fixed modal bank | Soft dark contact versus short bright contact |
| 12 Signals | One raw noise tap | Rectification/following and shared pressure definitions at audio rate |
| 13 Contacts | Threshold crossings in a conditioned noise signal | Fixed release versus release energy from the previous waiting interval |

The additional five studies each contain two named comparison sections. Their
capability analysis and next implementation priorities are in
[Procedural synthesis: capability map](procedural-synthesis-capabilities.md).
The next pair implements a first signal/trigger layer; its syntax, state
ownership and limits are described in [Audio formulas](audio-signal-functions.md).

The previous friction study used `f` while describing a band-pass; `fb` now
expresses that band explicitly. Its contact ring is excited by noise rather
than added as an unrelated sine note. Rain uses broadband impacts through
persistent modes. Fire exposes short exponentially decaying fractures instead
of an increasingly sparse hand-written list. Wind remains continuous rather
than adding a metronomic interruption.

Existing mechanisms remain distinct: `f` is low-pass, `fh` high-pass, and `fb`
band-pass; values at least 20 are literal Hz, smaller values use the existing
perceptual scale. `j[...]` adds a modal body with decay times. `eX` shapes an
individual excitation; the modal body continues after it. A common GEN table
such as `heat` or `gust` coordinates component levels over the larger gesture.

## Verification and listening comparisons

```sh
node tools/simulation/verify-simulation.mjs
node tools/simulation/verify-live.mjs
```

The browser verification renders every score through the actual AudioEngine,
checks finite PCM, measures the open and closed parts of dry `n1h4`, and checks
that asynchronous grain intervals vary. Results and stereo WAVs are written
to `output/simulation-review/`. `--before` reads preserved original scores
from that output directory to make a comparison without modifying the library.
The baseline source folder must be prepared before changing the studies.
`node tools/simulation/listening-copies.mjs` uses FFmpeg to produce review
copies: original first, 0.75 seconds of silence, then the revised score. One
common linear gain is applied to both halves of each pair, preserving their
relative levels. The dry noise study is a separate four-part listening copy.
The live check reads the running engine before a muted master and verifies
both periodic gate silence and actual AudioWorklet noise-grain output.

Unit tests cover the score contracts, reproducible grain plans, pressure
bands and the common fire envelope. These checks establish correct signal
construction and timing; the listening copies are for judging the resulting
material character.

## WORLD foley

WORLD has a separate contact and rolling implementation in
`src/packages/world/foley.ts`, driven by `move[...]`, impacts and material
properties. These Simulation studies can be used as custom `foley[name]`
expressions. The existing built-in material foley retains its own synthesis.

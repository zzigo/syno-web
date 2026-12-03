# `z` · pulse-driven phase modulation, and `x` · distortion

Two new one-character operators, both audio-only (no Visuals, no notation).

## `z` — the 140-character SuperCollider tweet

```
z'10                      # the original: rates 4 / 4.005, decay 1000, pitch 50, fb 1, drive 1, delay 64
z4,4.5,600,60,0.9,1.5,64'8
```

Arguments (all optional): `z<rate1>,<rate2>,<decay>,<pitch>,<feedback>,<drive>,<delaySamples>`;
defaults are the tweet. Gate with `'`; `v p r d f` work as usual.

Implementation: `src/audio/sc-tweet.worklet.js` (AudioWorklet, 0BSD), one node per voice,
registered once per AudioContext; also used by the offline render path.

Facts measured while porting (they matter for fidelity):

- `SinOsc` phase is in **radians**; `LocalIn` adds one control block (64 samples).
- `.distort` is **`x / (1 + |x|)`**, not tanh.
- `Decay` is a **leaky integrator** (`env = impulse + coef*env`) whose time is the
  60 dB time, so the envelope *accumulates* the 4 Hz impulses and the sine frequency
  climbs 50, 100, 150 … Hz; the dominant partials (~273/318/358 Hz) are harmonics
  of that climbing carrier.

Verified against SuperCollider 3 rendered on the same machine: same RMS/pitch cluster
(spectrograms in `experiments/sc-tweet/comparison.png`).

Caveats: the worklet is a new code path (browsers without AudioWorklet produce silence);
`z` is not notated in SCORE because it is a rate, not a pitch; per-voice z parameters are
fixed after scheduling (a change rebuilds on the next Play).

## Open `z` — pulse-driven phase modulation

The tweet form above stays valid and unchanged; it is now one configuration of an open voice.
A bracket after `z` selects the open form:

```
z220[4 6 9]j-30y.4~mi0>3'4     base 220 Hz, three pulse trains, each pulse −30 Hz,
                               memory T60 0.4 s, PM from the memory, index sweeping 0→3
z[4 4.005]j50y~1000~i1'10      the tweet, written as the open voice
z330[]~ni2'2                   no pulses: a 330 Hz carrier phase-modulated by noise
z110[2]'2                      two pulses/s that kick the pitch up 50 Hz, no PM
```

| piece | syntax | meaning | default |
|---|---|---|---|
| base | `z<Hz>` before `[` | carrier frequency, 0–20000 | 0 |
| A pulse | `[r1 r2 …]` | up to eight impulse trains 0.01–2000 Hz, one channel each (2 = hard L/R, more = equal-power spread); `[]` = none | — |
| C jump | `j<Hz>` | carrier += jump × memory; signed | 50 with pulses, else 0 |
| B memory | `y<T60>` / `y~<κ>` | leaky integrator, fixed 60 dB time in s, or T60 = κ·\|loop\| (the tweet) | `y~1000` |
| D phase | `~` / `~m` / `~n` | PM source: the loop (self), the memory, seeded noise; omitted = no PM | none |
| D index | `i` | PM index β, rampable (`i0>6`) | 1 |

Colliding letters were checked: `j` and `y` are free sound suffixes; `~` keeps its rest meaning everywhere except after an open `z` (which cannot appear in lists). Loop feedback 1, drive 1 and the one-block delay (64 samples) are fixed in the open form; use the positional tweet form to change them. The open voice and the tweet share one worklet; a test renders both the original prototype and the open voice configured as the tweet and requires bit-identical output. The analysis behind the decomposition is in the composer's notes (*PM por pulsos*).

## `x` — distortion

```
s220'2x6          # soft curve, drive 6
s220'2x6,2        # hard clip
soundA220x8,1     # a named call carries it to every event
s110'2x2>8        # sweeps the drive over the gate
```

Drive 0–9, optional curve 0–7: **0** soft `x/(1+|x|)` (SuperCollider's distort), **1** tanh,
**2** hard clip, **3** wavefold, **4** wrap, **5** amp, **6** fuzz, **7** octave.

Extended form: `x<drive>,<curve>,<tone>,<tight>,<bias>,<mix>` (all after curve 0–9):

- tight: high-pass before the clipper, 20 → 900 Hz; keeps palm mutes and low riffs hard instead of farting out.
- bias: shifts the operating point, y = f(x+b) − f(b): asymmetric clipping, even harmonics.
- tone: a cabinet after the clipper (85 Hz high-pass, +3 dB thump at 110 Hz, a mid scoop at 550 Hz that deepens with tone, two low-passes from 1.8 to 9 kHz); 0 = no cabinet.
- mix: dry/wet, 9 = all wet.
- curve 5 amp: tight → +6 dB mid push at 720 Hz → drive (up to ×127) → asymmetric triode-like stage → ×3 → tanh stage → DC block → cabinet. Defaults tone 5, tight 4, bias 2.
- curve 6 fuzz: asymmetric hard clip (bias default 6); curve 7 octave: full-wave rectifier, an octave-up fuzz.
- Extended chains oversample 4×. Without the extra fields, curves 0–4 keep their original chain exactly.

```
pm=k*(82.41),12,*(0.1),t'0.09x8,5,5,6,3     palm mute: amp, tight 6, bias 3
ld=k*(82.41),12,*(0.25),t'0.26x9,5,7,3,2    lead: brighter cabinet
a1318.51^82.41'1.4x9,6,6,2,7                 the dive through the fuzz
``` It sits between source/convolution and the
amplitude envelope, with makeup gain. A per-cell list (`x[2 5 8]`) is rejected on purpose:
the waveshaper is one node per voice, so articulate cells when the drive must move.
Curves are precomputed Float32Array tables in `src/audio/engine.ts`.

A full arrangement is in the Library: `advanced/08-Metal-solo.syn`
(*22-mt · classic heavy metal solo*) — 18-gt steel string through `x`, palm-muted
gallops, power chords, a pentatonic lead with `r7`/`d0.18`, a whammy dive and six
sections (intro, riff, verse, chorus, solo, outro).

Why `x`: `q` stays free for the planned EQ (as the composer requested); `b` is tempo/flat,
`g` is feedback-return/growth and `x` was unused in a *sound suffix* (the circuit cross
control lives in the `{…}g…` namespace, a different slot).

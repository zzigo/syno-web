# Distortion `x` · and where `z` went

`z` is the **pulse-modulation sentence**, documented command by command in
[`docs/pulse-modulation/`](pulse-modulation/README.md): `z` pulses, `j` jump,
`y` memory, `~` phase, `i` index, plus the reference experiment
([tweet.md](pulse-modulation/tweet.md)) that z reproduces bit-identically.
This file keeps only the distortion operator, which is a different idea: `x`
shapes a voice inside its own gain stage.

## `x` — distortion

```
s220'2x6          # soft curve, drive 6
s220'2x6,2        # hard clip
soundA220x8,1     # a named call carries it to every event
s110'2x2>8        # sweeps the drive over the gate
```

Families (`x<drive>,<curve>`): **0** soft, **1** tanh, **2** hard clip,
**3** wavefold, **4** wrap, **5** amp, **6** fuzz, **7** octave.
Drive is 0–9; a per-cell list is a precise error (articulate the cells if the
drive must move).

Curve extras:

- tone: high shelf after the clipper, 0 → dark, 9 → bright.
- tight: high-pass before the clipper, 20 → 900 Hz; keeps palm mutes and low
  riffs hard instead of farting out.
- bias: DC offset into the clipper, 0–9; asymmetric saturation.
- mix: dry/wet 0–9.

The drive multiplies into the shaper's input; the amp curves add their own
makeup so the level does not collapse. `x` inserts between the source (or the
convolution/FM stage) and the gain, per voice; buses keep their own `x` inside
`{…}g…` feedback circuits.

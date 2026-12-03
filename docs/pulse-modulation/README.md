# Pulse modulation · `z`

`z` is the **pulse-modulation sentence**, not a port of the SuperCollider tweet. The
sentence has four parts, each a discrete command:

```
pulses  →  memory  →  jump  →  carrier
  [ … ]      y          j       z<Hz>
                 ↘  phase modulation  ↗
                        ~ / ~m / ~n  ·  i<index>
```

| command | role | default |
|---|---|---|
| `z<Hz>` | carrier pitch | 0 Hz |
| `z[4 4.005]` | pulse trains, one channel each, 0.01–2000 Hz, up to 8 | no pulses |
| `j<Hz>` | jump: carrier += jump × memory, signed −8000…8000; ramp `j50>10` | 50 with pulses, else 0 |
| `y<T60>` | memory: leaky-integrator 60 dB time in seconds; ramp `y3.5>1` | 1000 s |
| `y~<κ>` | memory that follows the loop: T60 = κ·\|loop\|; ramp `y~1000>50` | — |
| `~` / `~m` / `~n` | phase-modulation source: loop / memory / seeded noise | none |
| `i<index>` | phase-modulation index, 0–20, rampable (`i0>6`) | 1 |

`j`, `y` and `i` interpolate over the event gate with the usual direction forms: `a>b` rises, `a<b` falls, `a^b` rises exponentially. They are scheduled into the worklet's AudioParams, so a ramp is sample-accurate and follows the gate.

The same letters after a normal sound mean something else (`y` is not a sound
suffix, `~` is a rest, `i` is FM index): the pulse-modulation reading only exists
after an **open `z`** (`z<Hz>[ … ]`), which cannot appear inside a list.

## Why this is not "the tweet"

The 140-character SuperCollider tweet
`{a=LocalIn.ar; LocalOut.ar(Mix.ar(x=SinOsc.ar(Decay.ar(Impulse.ar([4,4.005]),1e3*a.abs)*50, a).distort)); x;}.play`
is **one configuration** of this sentence: two pulses (4 / 4.005 Hz), a memory
whose T60 follows the loop (`y~1000`), a jump of 50 Hz (`j50`), self phase
modulation (`~`), and an `x/(1+|x|)` distortion *inside* the loop. The open
sentence keeps the audible result (`z[4 4.005]j50y~1000~i1'10` renders
bit-identically to the legacy `z'10`) while exposing the parts as commands.

What is still hard-wired in the open form is the loop itself: feedback gain 1,
drive 1 and one control block (64 samples) of delay. The legacy positional form
`z4,4.005,1000,50,1,1,64` still exposes them. The goal is to make those discrete
too — see [tweet.md](tweet.md) for the status and the open naming problem.

## Files

- [z.md](z.md) — pulses and the carrier, many examples.
- [j.md](j.md) — the jump, many examples.
- [y.md](y.md) — the memory, many examples.
- [tilde.md](tilde.md) — phase modulation and index.
- [tweet.md](tweet.md) — the reference experiment, decomposed.
- Distortion `x` lives in [../z-and-distortion.md](../z-and-distortion.md).

## Determinism and scheduling

`z` is audio-only and not notated in SCORE (it is a rate, not a pitch). Its
parameters are fixed once scheduled; changing them rebuilds the voice on the
next Play. `~n` uses the score seed, never `Math.random`. Everything else is
plain arithmetic: the same score and seed give the same output.

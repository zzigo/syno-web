# The reference experiment · the 140-character tweet

This page is background, not the definition of `z`. The operator is the pulse
modulation sentence in [README.md](README.md); the tweet is the experiment that
proved the sentence could reach the same sound.

## The tweet

```supercollider
{a=LocalIn.ar;
 LocalOut.ar(Mix.ar(
   x=SinOsc.ar((Decay.ar(Impulse.ar([4,4.005]), 1e3*a.abs) * 50), a).distort
 ));
 x;
}.play
```

## Decomposed into the sentence

| tweet part | what it is | `z` command |
|---|---|---|
| `Impulse.ar([4,4.005])` | two pulse trains, left 4 Hz, right 4.005 Hz | `z[4 4.005]` |
| `Decay.ar(…, 1e3*a.abs)` | leaky integrator, T60 proportional to the loop | `y~1000` |
| `* 50` | carrier += 50 × memory | `j50` |
| `SinOsc.ar(…, a)` | phase modulation from the loop | `~` + index `i1` |
| `.distort` | `x/(1+\|x\|)` inside the loop | fixed (see below) |
| `LocalIn`/`LocalOut` | one control block of feedback delay | fixed, 64 samples |
| `x` | the sine is the output | the `z` voice |

So the tweet is **one configuration**:

```
z[4 4.005]j50y~1000~i1'10      the tweet, written as commands
z4,4.005,1000,50,1,1,64'10     the legacy positional form (same audio)
```

A test renders both and requires bit-identical output
(`tests/z-distortion.test.ts`), so the sentence is not a different sound: it is
the same sound described in steps.

## What is still hard-wired, and why it matters

In the open sentence the loop is fixed: feedback gain 1, drive (the `x/(1+|x|)`
inside the loop) 1, and one block of delay (64 samples). The legacy positional
form still exposes all three (`z<rate1>,<rate2>,<decay>,<pitch>,<feedback>,<drive>,<delaySamples>`),
so today a user who wants them writes the tweet form, which is exactly the
anti-syNo part we want to remove: a special case named after an experiment.

The next step is to give the loop its own commands, e.g.

```
z[4 4.005]j50y~1000~i1g1k1d64'10    proposal only, letters not decided
```

but the letters collide with existing meanings (`g` feedback elsewhere, `k`
struck body, `d` delay time), so this needs a careful decision in the grammar.
Until then the status is: **the sentence is command-level up to the loop; the
loop is exposed only through the legacy positional configuration**.

## Why not keep the tweet as an operator

- It is named after an artefact, not after a musical idea.
- It hides six commands behind four numbers, so nothing can be changed one step
  at a time.
- It makes the grammar depend on one historical patch instead of a principle.

The reference stays useful as a **regression target**: the sentence must keep
rendering it bit-identically while we make the remaining loop parameters
discrete.

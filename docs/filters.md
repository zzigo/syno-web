# Filters — the f family

syNo's filter is one concept with three types and a vowel bank.

| notation | filter      |
|----------|-------------|
| `f`      | low-pass    |
| `fh`     | high-pass   |
| `fb`     | band-pass   |

## Scale

A filter value below 20 is the 0..9 perceptual scale (`f0` dark … `f9` open),
mapped exponentially 40 Hz → 18 kHz. A value of 20 or above is a literal Hz
cutoff. So `f6` is perceptual, `f1200` is 1200 Hz. Every existing `f0..f9`
score keeps its meaning.

## Sequencing

A filter takes a sequence like any other parameter; inside `[ ]` the values are
discrete cutoff steps spread across the gate:

```
s100f[400 800 1600 3200]   a rising low-pass staircase (Hz)
n2fh2>8'4                  a perceptual high-pass sweep
a220fb1200,6               a narrow band-pass at 1.2 kHz, Q 6
```

All three types take optional `,Q` after the cutoff: `f1000,10`, `fh1000,2`
or `fb1200,6`. Q is greater than zero and at most 36; lists also accept a
trailing Q. Written Q is the ordinary resonance factor, converted to the
backend's low/high-pass representation. Without a comma the previous response
is preserved. Q is scalar; cutoff remains sequenceable and modulable.
See [pulse width, resonance and phrase clocks](pwm.md) and Library → Timbre → Modulation
→ 10 · Resonant filter.

## Vowel filter

`f[a e i o u]` is a formant filter: three bandpasses tuned to a vowel's
formants (F1/F2/F3), stepping through the vowels across the gate. It stamps the
vowel onto any source — tone, saw, noise, or sample — so an oscillator can be
made to speak. A single vowel `f[a]` is a fixed formant.

Neutral formant table (Hz): a 800/1150/2800, e 400/1700/2600, i 320/2300/3000,
o 400/800/2600, u 320/700/2500. The bank is wet (no dry path); the vowel list
only accepts a e i o u, and `fh`/`fb` do not take vowels.

See library/advanced/06-Filters.syn.

## On a bus

The whole family works on a plain `{…}` bus, so one filter colours several
voices at once: `{s300 s450 s600}f[300 600 1200 300]` sweeps all three through
the same Hz staircase across the bus gate, and `{a220 a277 a330}f[a o u]`
stamps one vowel contour over a chord. `fh`/`fb` and the `,Q` work there too.
A feedback circuit (`{…}g…`) keeps a scalar 0..9 filter; sequence, Hz and vowel
filters apply only to plain buses.

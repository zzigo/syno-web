# Spectral · `X`

`X` is the first spectral processor in syNo: a short-time Fourier transform
before the voice envelope, with five amounts written as 0–9 values in this
order:

```syno
s220'4X9,4,2,1,3
s220'4X0>9                 # freeze opens across the gate
{s220'4}X9>0               # the same on a plain output bus
```

| Amount | 0 | 9 |
| --- | --- | --- |
| freeze | live spectrum | hold the first full spectrum |
| blur | no smoothing | heavy temporal magnitude smoothing |
| stack | one frame | phase-locked average of the last four frames |
| morph | untouched | spectral envelope smoothed in frequency |
| scatter | coherent phases | random bin phase diffusion |

Bare `X` means full freeze. `X9,4` freezes and blurs; `X0` keeps the transform
but processes nothing.

## What it does

The worklet is an STFT: N = 1024, hop = 256, Hann analysis and synthesis,
overlap-add. It reads the voice before its amplitude envelope. Freeze stores
magnitude and phase of the first frame that has a complete 1024-sample active
window, then advances each bin by its measured instantaneous frequency so
overlapping frames do not cancel. Blur is a one-pole magnitude follower. Stack
averages the magnitude of the last one to four frames with the current phase
(“synchronized” means the phases stay those of the present frame). Morph
interpolates each bin toward its three-bin neighbourhood, a spectral-envelope
morph rather than a crossfade between two sounds. Scatter adds a seeded random
phase per bin per frame, the usual decorrelation move.

## Limits of this slice

- Voice and plain `{…}` bus; no call suffix and no cloud bus.
- Each amount accepts `>` (or `<`/`^`) and ramps linearly across the event or
  bus gate: `X0>9`, `X9,0>6`, `X9>0,0,0,0>8`. The amounts are AudioParams but
  there are no arbitrary multi-point contours yet.
- There is no second input to morph between. Morph changes the spectral
  envelope of one sound; a true A/B spectral morph needs two spectra.
- No FFT size choice, no bin editing, no freeze of a selected band.
- The output is mono, like the voice before panning.
- The first frame is captured only after 1024 active samples; a voice scheduled
  in advance does not freeze silence.

## Why this slice

The SuperCollider Book's microsound chapter (de Campo, ch. 16) and Wishart's
Imago use freeze, blur, stack and spectral diffusion as compositional
operations, not as presets. This is the smallest implementation that makes
those operations audible and composable with the existing voice chain; the
remaining work is a bus version, ramps, a second spectrum for morphing and
band-selective freeze.

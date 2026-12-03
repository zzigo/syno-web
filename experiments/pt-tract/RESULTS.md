# PT-style tract spike · results (2026-12-03)

Own implementation, no code copied: `tract.js` is a Rosenberg glottis feeding a
44-section Kelly–Lochbaum waveguide (reflection coefficients from area ratios),
lip radiation (first difference) and a minimal nasal branch, driven by the same
articulator channels the WORLD chimera face uses (tongue index/diameter, lips,
velum, tenseness). Deterministic seeded noise.

```
node experiments/pt-tract/render.mjs      # /tmp/pt-tract/*.wav + CPU figures
```

## CPU (Node, 48 kHz, 1 s of audio unless noted)

| case | ms | × realtime |
|---|---|---|
| one voice, vowel a | 15.5 | 64× |
| one voice, vowel i | 9.5 | 105× |
| one voice, glide a→u (2.5 s) | 25.3 | 40× |
| four voices, 2 s each | 100.7 | 20× |

Stability: with intensity 0 the output is exactly silent (no self-oscillation);
four voices mixed stay finite with peak 1.0 after the 0.4 mix trim.

## Spectrum (1 s, pitch 220 Hz, steady window)

Formant estimation with LPC was unreliable in this quick pass; band energy is
clearer and shows the problem:

| vowel a | <1 kHz | 1–3 kHz | 3–8 kHz | >8 kHz |
|---|---|---|---|---|
| RMS | 0.023 | 0.033 | 0.051 | 0.092 |

The output is **too bright**: a real vocal tract attenuates hard above ~4–5 kHz
(radiation impedance + wall/viscous losses). The waveguide here is almost
lossless (0.9992 per section) and the lip differentiator boosts highs, so the
harmonics above 8 kHz dominate. That is also why the vowels do not yet sound
like vowels.

## Verdict

- **Architecture and CPU are proven**: 100× realtime per voice in plain JS, so
  as an AudioWorklet it is trivial; no risk of the resource wall you hit with
  the full Chimera app.
- **Audio is not convincing yet**, so the formant bank behind `y` stays for now.
  Do not swap it on these numbers.

## First calibration attempt (same day)

Added radiation impedance (one-pole ~4.2 kHz on the lip output) and stronger
wall losses (0.9962 per section), then wrote `calibrate.mjs`: it renders each
candidate preset, estimates formants from an LPC envelope (Levinson–Durbin,
order 16) and grid-searches tongue index/diameter and lip opening against the
neutral table.

Result: **no formants were found at all**. The LPC envelope is almost flat
(≈0.65 from 200 Hz to 4 kHz with a shallow 2.6 kHz bump), i.e. the waveguide is
not behaving as a resonator — it is closer to a delay line plus broadband
transients. This is a bug in the waveguide, not a tuning problem: rms 0.158 and
peak 0.6 are healthy, so it is not silence, just untuned sound.

So the swap behind `y` is NOT done: the current formant bank stays. Next step is
to debug the waveguide itself with an impulse response: check reflection
coefficients (junction scattering sign/energy), the glottal and lip terminations,
and verify that a uniform tube produces the expected quarter/half-wave
resonances before touching presets again.

## Next tuning step (before any integration)

1. Add the missing physics: radiation impedance (a low-pass on the lip output,
   ~4–5 kHz), wall/viscous losses per section (stronger than 0.9992, frequency
   dependent is even better), and a proper glottal flow model instead of the
   Rosenberg derivative approximation.
2. Calibrate the articulator presets against measured spectra: for each of
   a e i o u, adjust tongue index/diameter, lip opening and velum until F1/F2
   land near the neutral table (a 800/1150, e 400/1700, i 320/2300,
   o 400/800, u 320/700).
3. Use LPC (not peak picking) on a harmonic-free window to estimate formants,
   and compare paired vowels (a vs i) rather than absolute numbers.
4. Then re-record the four-voice CPU case and only if the spectrum matches the
   table, move the DSP into `src/audio/vocal-tract.worklet.js` and swap it in
   behind `y` (the articulation channels and the chimera face stay unchanged).

The spike is deliberately excluded from the bundle: `experiments/` is not
imported by the app.

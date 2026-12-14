# Vocal tract · `y`

`y` is a **minimal singing-voice engine**: a glottal-flow source with a light
vibrato, shaped by three vowel formant resonances.

```
y[a]220'2          # vowel a, 220 Hz, two seconds
y[a e i]220'2      # the vowel list glides the formants across the gate
y220'2             # vowel a by default
y[hello world]196'2.4   # text: each word yields its vowel letters (e o o)
```

## Syntax

```
y[vowels]<Hz>'seconds
```

- Vowels come **first**: `a e i o u`, one to sixty-four steps; default `a`.
  The list spreads evenly across the gate and each step sets the three formant
  frequencies (a 800/1150/2800, e 400/1700/2600, i 320/2300/3000,
  o 400/800/2600, u 320/700/2500 Hz).
- The pitch is a normal syNo frequency: `y220`, `y110>220`, a list or a sweep
  (20–20000 Hz). Write the vowels before the pitch: `y[a i]220`, not
  `y220[a i]`.
- Normal suffixes follow: `v`, `p`, `r`, `d`, `f`, envelopes, named calls, chords
  and growth apply as for any tonal sound.

## Text instead of vowels

`y[hello world]` maps words to vowels, not phonemes: each word contributes its
vowel letters in order (a word without vowels becomes `a`). The phrase spreads
over the gate like a vowel list; the written gate (or a word-count default) is
the duration. This is enough for a sung phrase with the usual effects, and it
keeps the same articulator values the chimera face can mirror.

## What is inside

- Source: a `PeriodicWave` with harmonics `1/n^1.6`, the spectral tilt of a
  glottal flow (not a plain saw).
- Vibrato: 5.2 Hz sine, depth 0.4 % of the pitch (voice only).
- Tract: three parallel bandpass resonators at F1/F2/F3 of the current vowel,
  the same neutral table the `f[a e i o u]` filter uses; steps are scheduled
  with `setValueAtTime` across the gate.
- The rest of the voice path is shared: envelope, drive `x`, delay, filter,
  chopper, pan, reverb, buses and spatial output all work unchanged.

Cost: one oscillator, one LFO, three biquads per voice. No AudioWorklet, no
per-sample DSP in JavaScript — it cannot block the page.

## Visualisation · `!vg`

`!vg` turns the right-hand canvas into the vocal tract: the **44 tube sections**
from glottis (left) to lips (right), shaped by the vowels of the `y[]` voice at
the playhead. Regions are colour-coded like the chimera face: glottis amber,
tongue rose, lips cyan, velum green. The header shows the current vowel, the
phrase's vowels, the tongue index/diameter, lips and velum, and the progress
inside the event. Pick it from the footer More menu or write `!vg` in the score;
the study 10 uses it.

## A chant demo

`library/lyrics/05-Gregorian-Kyrie.syn` is a free D-dorian Kyrie that puts the
whole idea together without pretending to be a research model:

- **vowels**: `y[i]146.83` for each syllable (the formant voice);
- **consonants**: short filtered-noise bursts — `kb` k, `rb` r, `sb` s, `tb` t,
  `mb` m, `bb` b/v — placed just before the vowel;
- **breath**: a longer filtered-noise inhale between phrases;
- **cathedral**: each phrase is a shared `{ … }r8` bus.

It is honest about the limits: noise bursts approximate consonants, there is no
coarticulation or phoneme alignment, and the melody is a free modal chant, not a
transcription. `!vg` shows the 44 tubes moving with each vowel.

## Honest limits

This is the **minimum** application of the singing-engine idea, not the full
physical model. Pink Trombone / Chimera simulate a waveguide tract with dozens of
tube sections and a glottal model; that is the next slice and would replace the
formant bank *behind the same `y` atom* (and can add consonants, breath,
tract-shape parameters and the articulation data that a face could follow).
Today: vowels only, no consonants, no breath noise, no tongue/jaw parameters —
just pitch, vowel sequence and the normal syNo effects.

Deterministic: no randomness; the same score renders the same audio.

See Library → Timbre → Advanced processing → `10 · Vocal tract`.

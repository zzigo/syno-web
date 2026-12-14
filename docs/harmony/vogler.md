# Vogler: chromatic models and three-tone unity

These four syNo examples are pedagogical realizations, not transcriptions of the supplied scan.

## Sources and distinctions

The supplied `Vogler.pdf` is *Handbuch zur Harmonielehre und für den Generalbaß, nach den Grundsätzen der Mannheimer Tonschule* (Prague, 1802), 171 scanned PDF pages. It has no text layer. Targeted OCR was checked against page images:

- Printed p.3 (PDF page31): the dictionary defines the Dreiklang as a three-tone unity arising in a vibrating string or pipe.
- Printed pp.13–14 (PDF pages41–42): the monochord discussion contrasts arithmetic partition and harmonic relationships, and gives an organ-register illustration.

This supports an acoustic realization of a triad as several tones heard together. It does not establish a separate progression called “trinitarian harmony.” Peter Singer attributes that expression to Vogler in his 1847 *Metaphysische Blicke in die Tonwelt*, translated in Joscelyn Godwin, *The Harmony of the Spheres* (1993), pp.362–365. The 1:3:5 study here is our musical interpretation of that account, not a composition copied from Vogler.

For the chromatic models, the historical comparison is supported by:

- [Luke Dahn, Omnibus Explorations, after Telesco](https://www.lukedahn.net/TeachingMaterials/Omnibus_Exercises_Telesco_KEY.pdf): ordinary and Vogler variants side by side. The latter substitutes fully diminished seventh links for particular dominant-seventh inversions. The examples here transpose the model and give it their own syNo realization.
- [Thomas William Posen, Music Theory Online 29.4 (2023), §§3.31–3.36](https://mtosmt.org/issues/mto.23.29.4/mto.23.29.4.posen.html): circles and chromatic perturbations in Vogler's earlier *Gründe*. This is a different historical source from the supplied 1802 handbook.

Starting at a diminished seventh is a useful way to enter the cycle, but starting point alone does not identify every difference between these related models. The A/B example exposes the characteristic substitutions explicitly.

## Library → Pitch → Vogler

1. **Diminished departure**: four independent fixed lines, beginning on C#dim7/Bb, then A7, C#minor/G#, C#dim7/G and F#7. Bass: Bb2–A2–Ab2–G2–F#2. Upper voices hold or rise. Register and voice identities remain explicit.
2. **Omnibus comparison**: identical timbres/registers, ordinary model first and Vogler variant second. Only the two characteristic links change. The highest voice stays E4; the rising exchange passes through inner voices. No claim that the soprano rises at every step.
3. **Alberti wheel**: the same diminished-first harmonic path through `[c ...]`, using explicit `'alberti`. The two hands redistribute chord tones, so this is an adaptation rather than preservation of the four written lines.
4. **Three in one**: 55,165,275 Hz enter separately (1:3:5), fuse in one bus, then return as a justly tuned Alberti triad. This is an acoustic/metaphorical study, not another omnibus cycle.

## Executable spellings

```syno
s[c c#d7/bb a7 c#m/g# c#d7/g f#7]v0.7r2
```

`d` means diminished triad (0,3,6 semitones); `d7` fully diminished seventh (0,3,6,9). `m7b5` is half-diminished (0,3,6,10), not a synonym. This quality is local to the chord list; ordinary sound `d` remains delay.

Accidentals after a specified chord quality no longer require dots:

```syno
s[c g7#9#5 e7#9#5 g7b9b5]
```

The dotted spellings remain valid aliases. `g.#11` still distinguishes an added #11 on G from `g#11`, a chord whose root is G#. Existing postfix `+/-` quality spellings remain compatible; no global rewrite of scores is performed.

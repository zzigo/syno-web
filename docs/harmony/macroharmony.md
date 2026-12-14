# Named collections and macroharmony

Implemented 2026-11-28, following the composer's decision: `n` means one-based positions in the active tuning, including in named chord data. There is no zero-based pitch-class dialect.

```syno
chordTym = [n 2 4 1 4 1 7]
chordOpen = [n 1 3 5]
!b60
uMAJ o220
se1322[c chordTym chordOpen g7 chordTym]v0.8r3
```

`chordTym` is data; defining it emits no audio or time. Names start with a lowercase letter/underscore and have at least two characters; subsequent letters can be uppercase, so camelCase works. Spaces around `=` are allowed. Define collections before their use. `[c ...]` can mix named collections, chord symbols, rests and nested rhythmic lists. A bare collection name is not an executable sound; wrap it in `s[c name]` or a named musical expression.

The `n` collection is resolved at each use against the active `u` and `o`. Change the tuning and reuse the same data to hear another reservoir. An unmarked list, such as `glassChord=[220 275 330]`, contains Hz. Numeric definitions are flat, literal lists: no rests, nested timing, random cells or function parameters in this first version. Those belong in the surrounding musical expression. The source preserves repeated positions; the chord realization prefers distinct pitch classes.

Chord lists now default to a sustained pad: all chord tones sound together for the chord gate, 60 BPM when no explicit `!b` is active. The explicit `'alberti` articulation requests the former two-hand pattern: four complementary attacks per hand in a bar. Time written on the sound is the whole chord-cell time. Numeric collections preserve their resolved intervals modulo octave while the voicer assigns hand registers. They are not silently converted to major/minor triads. Use at most six distinct pitches when every tone must fit the hand voicing; larger collections receive a six-tone reduction. A macroharmonic reservoir can be articulated across several smaller chords to expose all its tones.

## Musical source and limits

Dmitri Tymoczko, *A Geometry of Music: Harmony and Counterpoint in the Extended Common Practice* (Oxford University Press, 2011), chapter 5:

- §5.1, pp.154–156: macroharmony concerns the pitch collection heard across a span of time. The order and rate of chord changes affect it; it is not synonymous with a large simultaneous chord.
- §5.2, pp.156–158: the size of gaps in a reservoir affects the chord types it can contain. Diatonic, whole-tone and octatonic examples here have maximum cyclic gaps of two semitones; the comparison hexatonic has three-semitone gaps.
- §5.5, pp.164–166: circulation rate and consistency of the local collections describe different aspects of a passage.

Library → **Macroharmony** contains original pedagogical syNo studies, not transcriptions of the book's musical figures or historical pieces:

1. **Remembered fields**: identical inventories/counts of triads arranged in two orders. Grouped regions expose seven-note fields; rapid alternation traverses twelve classes sooner.
2. **Six five six**: a reusable degree pattern passes through whole-tone, pentatonic and whole-tone reservoirs. This illustrates the field transition discussed around *Voiles*, without quoting its score.
3. **Gaps and options**: diatonic, whole-tone, octatonic and hexatonic reservoirs with constant articulation.
4. **One reservoir three bodies**: three independent timbral layers circulate through one Dorian collection.
5. **Growing penumbra**: a maternal phrase, apomictic daughters and phyllotaxis retain a justly tuned harmonic field.

These examples do not implement Tymoczko's analytical circulation graphs, global macroharmonic profiles, or a full optimal voice-leading geometry. Tests verify the studies' actual pitch-class inventories, matching chord counts, tuning changes and stated cyclic gap sizes.

## Extended chord spellings

Chords → **08 · Suspended alterations** contains the two composer-supplied progressions:

```syno
se1322[c c.2/e fm11 ab7+9 g7#9#5]v0.9r3
se1322[c e7#9#5 f7+ ab7+9 g7#9#5]v0.9r3
```

`.2` is sus2 (no third), distinct from existing `2`/add2. `7+9` means major seventh plus ninth, distinct from `9+`/raised ninth. `7+11` and `7+13` extend the same family. Dotted alterations can coexist; `7.#9.#5` replaces the natural fifth with #5 and adds #9 while retaining the dominant seventh. Duplicate alterations of one degree are rejected. `/e` changes the lowest bass pitch, even outside the chord.

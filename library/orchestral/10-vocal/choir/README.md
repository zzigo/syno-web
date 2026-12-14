# Choir · 10 vocal

The choir instrument lives in this folder. `instrument.json` is the source of
truth for its catalogue number, alias, default, sample banks, vowel/voice
facets and dynamic layout; the audio files remain on the sample service.

- Instrument: `choir`; alias: `cho`.
- Catalogue folder: **10 vocal**.
- Audio base: `/samples/lib/choir/`.
- Default: `choir` (male, ah, forte).
- Sustained banks: male `ah eh ee ih oh oo uh mm` with `p`/`f` layers; female
  `ah oh oo`; the base `choir` bank is male ah forte.

Play it like a generator:

```syno
choir                       # bare name: the default already sounds
cho200                      # target pitch
cho.oh [n c a f]            # vowel for the whole phrase
cho[n4 c.ah d.oh f g a.ah]  # stateful vowel articulations
choir[c cm fm.oh g.ah a.#9.oh]  # chord alterations and vowels share the dot
cho.?[n4 c f a]             # a new vowel is chosen for each note
```

`d` remains the delay operator; selected vowels are sample articulations.
Volume `v` is the dynamic: the closest available `p`/`f` layer is used when one
exists, and the gap is covered by gain. Female banks have a single layer, so
their dynamics are gain-only. The `playbackRate` method selects the nearest
recorded root for the target pitch.

Not mapped yet: choir releases, staccato, consonants, clusters and sustain
loops. The folder's `instrument.json` describes the sustained banks that are
available to syNo. The study `choir.syn` is the executable example. The
separate low-level sample source remains available as `s[choir]`.

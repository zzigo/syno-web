# Piano · 04 keyboard

The sample instrument lives in this folder. `instrument.json` is the source of
truth for its catalogue number, aliases, default, sample banks and dynamic
layout; the audio files remain on the sample service.

- Instrument: `piano`; alias: `pno`.
- Catalogue folder: **04 keyboard**.
- Audio base: `/samples/lib/piano/`.
- Bank: `piano`, with recorded roots C1–C8.

Play it like a generator:

```syno
piano                       # bare name: the default already sounds
pno200                      # target pitch
pno[c c c7+ f g7]           # chord clef c, then C · Cmaj7 · F · G7, pad by default
pno[n4 c d e f g]'n2        # note list and timing
```

The recorded root nearest the target pitch is chosen and transposed with
`playbackRate`; no time stretching is used. The piano has no recorded dynamic
layers or vowel articulations, so volume `v` is the dynamic and selects the
sample gain. The folder's `instrument.json` keeps the semantic dynamic labels
and the single-layer bank map.

The study `piano.syn` is the executable example. The separate low-level sample
source remains available as `s[piano]`.

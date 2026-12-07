# Dome song · melody, chords and taleas

Library → Visuals → **Dome song · melody, chords and taleas**.
Source: `library/visuals/26-Dome-song-form.syn`.

A two-minute, sample-free D-minor song form at 96 BPM in 4/4. This example
puts conventional melodic/harmonic writing beside timed dome scenes. Audio
and image share the section timeline and beat clock; the image does not
measure or follow the output audio signal.

| Section | Seconds | Bars | Music and image |
| --- | --- | --- | --- |
| Intro | 0–20 | 1–8 | Sparse four-note colour, root bass, blue radial flow |
| Bridge | 20–40 | 9–16 | Longer melody, Gm–Dm–Bb–A, expanding cells |
| Lineup | 40–60 | 17–24 | Eight pitches against six talea attacks, octave bass, folded rings |
| Chorus | 60–100 | 25–40 | Straight eighth-note hook, Dm–Bb–F–C, pulsing layered rings |
| Coda | 100–120 | 41–48 | Cadence in D minor, early final attacks, shared tail and fade to black |

Choose **Zenith view** in WORLD. Select a section in the main transport to
preview its origin and audition it. Open SCORE, choose **S** (scroll) and
**M** (marked only): exactly three staves appear in every system, named
`melody`, `chords`, and `bass`. The score spans multiple systems in time.

The `_` immediately after an atom (`s_`, `t_`) sends that material to SCORE.
Named expressions stamp a stable voice name even when each section changes
the phrase. The unmarked noise and quiet FM ornaments remain audible without
adding staves. The bass uses low notes in its own voice; SCORE selects its
clef from the register. No new suffix or operator is introduced.

Talea and pitch colour remain independent. In Intro the melody has four
pitches and four attacks in a five-second rhythm pass. Bridge has eight
pitches and four attacks, so its phrase spans two passes (ten seconds).
Lineup has eight pitches and six attacks: their common return needs 24
notes, four five-second passes. Chorus puts eight pitches on eight attacks
in five seconds: straight eighth notes at 96 BPM. Chords change once per
2.5-second bar, and bass roots follow the same progression.

Each `h[]` duration owns a section. `$b` is the global beat phase and
`1-$b` creates a falling beat pulse. `$e` advances the radial motion, while
`>` slowly changes density, colour, modulation or scale across the scene.
Scenes 2–4 dissolve for two seconds; Coda dissolves for three. These visual
dissolves overlap musical phrase changes, while reverb tails overlap the
same boundaries.

Each section has one shared reverb bus with a 1.8-second room. In Coda,
`v9>9>9>0'20` follows the reverb in the processing chain and fades the complete
result during the last 6⅔ seconds. Its explicit twenty-second duration
preserves the macroform. Image brightness follows the same three-segment
fade. The final five seconds contain no fresh musical attacks.

Run the browser verification and optional complete audiovisual review:

```sh
node tools/fulldome/verify-dome-song.mjs --review
```

This checks section/scene alignment, 120-second duration, three marked
staves, talea phrase lengths, bass roots, actual GPU frames, SCORE engraving,
and, with `--review`, complete MP4 + stereo WAV export including tail bounds.

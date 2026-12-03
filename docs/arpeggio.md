# Arpeggio orders · `'arp`

`'arp` is a chord articulation: it takes the tones of a chord list and plays
them as sixteenth-note attacks across each chord gate, at the written tempo.
The reference is the CodePen arpeggio player (Jake Albaugh): a chord voicing is
spread over octaves and read through an order pattern.

```
!b100
s[cm gm fm]'arp5s
```

## Reading the operator

```
'arp[span][s|d|l][order|obbligato][?]
```

- **span** is the highest chord-tone index, `0`–`15`. Index 0 is the lowest note
  of the voicing; when the index passes the voicing length it continues in the
  next octave (`5` on a five-note voicing is the root an octave up).
- **s** straight up, **d** straight down, **l** looped up–down. Defaults:
  `'arp` is `0 1 2 3`, `'arpd` is `4 3 2 1 0`, `'arp5l` is `0 1 2 3 4 5 4 3 2 1`.
- a **written order** after `s` or `d` replaces the default: `'arp5s014235`.
- a trailing **?** makes the attacks seeded random: `'arp5s?` randomises every
  attack, `'arp5s15?` keeps the first fifteen obbligato and randomises the rest.

The gate is divided into sixteenth notes at the written tempo: a 4/4 bar at
60 BPM is sixteen attacks; `'arp5s` then runs `0 1 2 3 4 5 0 1 2 3 4 5 0 1 2 3`.
Up to 64 attacks per chord.

## Examples

| operator | attacks per cycle |
|---|---|
| `'arp` | 0 1 2 3 |
| `'arpd` | 4 3 2 1 0 |
| `'arp5s` | 0 1 2 3 4 5 |
| `'arp5l` | 0 1 2 3 4 5 4 3 2 1 |
| `'arp5s014235` | 0 1 4 2 3 5 |
| `'arp5s15?` | the straight order for 15 attacks, then random |
| `'arp5s?` | random tones on every attack |

Determinism: `?` uses the score seed and the chord's position, so the same
score and seed give the same arpeggio; a new seed or a different chord position
gives a different one. No `Math.random`.

## Header envelope viewer

![arpeggio attack train in the header ADSR viewer](arpeggio-envelope.png)

While the caret sits inside an `'arp` operator, the ADSR viewer in the header
switches from the sounding envelope to the arpeggio: an **amber attack train**,
one spike per attack of one cycle, with the operator name (`arp 5l`) and the
cycle length. The rest of the time it shows the usual green ADSR of the event
at the caret.

## Interactions

- Chord lists only: `'arp` after a single-pitch sound leaves that sound alone.
- Articulation styles are exclusive per sound: `'pad`, `'block`, `'up`, `'down`,
  `'alberti`, `'strum` or `'arp`; the last one written wins.
- The arpeggio reads the voicing `voiceChord` produces (the same two-hand
  voicing the Alberti default uses), so extended chords beyond six tones use the
  reduced voicing.
- Named instruments and chord collections (`chordTym = [n 1 3 5]`) work the
  same way; write the operator inside the definition.
- `'arp` is also accepted inside the bracket operator form: `'[arp5s]`.

See Library → Chords → `11 · Arpeggio orders`.

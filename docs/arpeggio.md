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

## Editor highlight

![arpeggio operator in amber with its parts tinted](arpeggio-highlight.png)

The operator is amber in the editor, the same amber as the envelope viewer: `'arp`
keeps the keynote tone, the span number is a dimmer amber, the order letter a
warmer orange, the written order / obbligato dimmer still and `?` the brightest
gold. `'bass` belongs to the same family. Comments and titles keep their own
colour, so `# 'arp5s` is never highlighted as an operator.

## Bass synchronous with the chords

A chord list belongs to one voice, so the bass reads the same progression and the
same gate in its own sound; then every chord change moves the bass with it.

```
!b60
{ s[cm7 gm9 fm13]'arp5?'n1 a[cm7 gm9 fm13]'bass'n1 }r5v9f4>9>4
```

`'bass` plays one held note per chord: the slash bass if written, otherwise the
root, in the bass register (C2 for Cm7, Bb2 for Cm7/Bb). For a pumping
sixteenth-note bass derived from the same chords, use the arpeggio's lowest tone
instead: `a[cm7 gm9 fm13]'arp0s`. Keep the two lists in step — different
progressions, or a gate on one list and not the other (`'8`), make the bass
drift against the chords.

## Header envelope viewer

![order contours: arp 0123, arp5s 012345, arp5l 0123454321 and arp5s014235](arpeggio-envelope.png)

While the caret sits inside an `'arp` operator, the ADSR viewer in the header
switches from the sounding envelope to the arpeggio: the **contour of its order
numbers**, in the same amber. That is all it is — the original player's little
number contour: straight is a rising line, looped is the up–down triangle, a
written order is its own zigzag, and `?` only changes which attacks are played,
not the shape. The label names the operator (`arp 5l`) and the step count. The
rest of the time the viewer shows the usual green ADSR of the event at the caret.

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

See Library → Pitch → Arpeggios → `11 · Arpeggio orders`.

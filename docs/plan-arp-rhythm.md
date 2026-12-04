# `'arp` from a note, and rhythm units · syntax plan (not implemented)

The composer's decisions: **`m1`…`m16` are MIDI channels** (see the MIDI plan),
fields use **single-letter suffixes** (`m1n`, `m1v`, `m1g`), there is **no `P`**:
`'arp` itself does tap and arpeggio from a note. This document fixes the
`'arp` extension and parks the rhythm-duration problem.

## 1. Two `'arp` contexts

`'arp` already reorders **chord tones** when the sound carries a chord list:
`s[cm gm]'arp5` = indices 0…5 of the voicing, with `s/d/l`, written orders and
`?`. That meaning stays.

On a **single note or a sequence cell** there are no chord tones, so the number
is an **interval in semitones** (12-TET, signed). The context decides:

```
s[cm gm]'arp5          # chord tones, index 0…5 (unchanged)
s[n3 1 2 3 4'arp5]'n1  # the 4th cell echoes a fourth up, then a fifth, …
```

## 2. Grammar (note/sequence context)

```
'arp <interval> [ ' <unit> ] [ ) <count> ]
```

- **interval**: signed semitones, `-36…36`, default `7`. The steps accumulate:
  step *k* is at `k × interval` from the seed note (0, +7, +14, …). `'arp0` is
  a tap: the same note repeated.
- **unit**: after another `'`, the duration of each step.
  - `/N` = the parent gate divided by N (N 1–16): `'/2` = half the note,
    `'/3` = a triplet of the note, `'/1` = the note itself;
  - a written figure (`n4`, `n8`, `b1`) = that figure at the written tempo;
  - a literal in seconds (`.25`).
  Default `/2`.
- **count**: `)N` after the unit, 1–64; default `3`.
- Defaults law: bare `'arp` = `'arp7'/2)3` — fifths at half the parent, three
  times (the composer's expression).
- Steps extend the score past the parent's gate (echoes, like the impro pod's
  taps), unless the count and unit fit inside it. The exact clip/extension rule
  is open.

Examples:

```
'arp                    # 0 +7 +14, each half the parent gate
'arp5'/2)3              # fourths (5, 10, 15)
'arp0'/2)3              # three taps on the note
'arp-12'/1)2            # octave down, each the parent's length
'arp7'n8)4              # fifths, each an eighth note
'arp7'0.25)4            # fifths, each 250 ms
```

## 3. Local application

Inside a sequence bracket, a rhythm operator after a cell applies to that cell
only:

```
s[n3 1 2 3 4'arp5]'n1          # only the 4th cell arpeggiates (always)
s[n3 1 2 3 4?1['arp5']]'n1     # the 4th cell arpeggiates 10% of the time
s[n3 1 2 3 4?4['arp5']]'n1     # 40%
```

The conditional form reuses the existing conditional grammar (`?N[…]`), so it is
deterministic per seed and highlights only when it fires. Outside the bracket,
`'arp` after the sound applies to the whole sound or sequence (today's talea
position).

## 4. Harmony with the tap/arpeggio families of the impro pod

| impro | syNo |
|---|---|
| `tap DIV 0 500` | `'arp0'/2)1` (or `'/2` and any count) |
| `tap A 7 500` | `'arp7'0.5)1` |
| `arpU 7 …` | `'arp7'/2)3` |
| `arpD` | `'arp-7'/2)3` |
| `arpB` (up and back) | later: a direction token, `'arp7b` or a sign list |
| `rep/every/stretch/decay/tail` | later: rhythm/echo modifiers on `'arp` |

## 5. The rhythm-duration problem (parked)

The composer's "most annoying" case:

```
s[n4 1 2 3 4]'n1      # n1 is the duration of the whole series …
```

… but there is no way to say how long **each** cell lasts. The rhythm operator
(`'`) currently sets a total or a figure, and `<`/`>` are reserved for
interpolation. Candidates:

1. **Cell durations in the rhythm operator**: a list of fractions, one per cell:
   `s[n4 1 2 3 4]'[1/8 1/8 1/4 1/4 1/4]` (or with figures: `'[n8 n8 n4 n4 n4]`).
2. **Per-cell annotation inside the sequence**: `n4 1:1/8 2:1/8 3:1/4 4:1/4`
   (colon is already FM/argument territory; risky).
3. **Parent-relative fractions in the cell suffix**: `1/8` written after a cell
   means "a fraction of the parent gate": `s[n4 1/8 2/8 3/4 4/4]`.
4. **Strudel/Tidal-style postfixes on figures**: `n8@3` (hold ×3), `n8!3`
   (repeat), `n8_` (shorten), adapted to the one-character law.
5. **Duration distribution**: `'n1/5` = five equal parts, and a deviation list
   for the exceptions.

The composer mentioned Strudel/Tidal's functions and `<`/`>` being reserved; the
design needs a music-literate rhythm layer, not more number parsing. Decision
deferred: this document records the need and the candidates.

## 6. Questions for the composer

1. Echoes **extend** past the parent gate (impro-style) or are **clipped** inside
   it?
2. Is `'arp0` the tap, or should a tap drop the interval entirely (`'arp'/2)3`)?
3. The unit `/N` covers half and triplets; are figures (`n8`) wanted in the same
   slot, or is `/N` enough?
4. Count syntax `)3` is the composer's; confirm it against `*3` / `(…)3`
   conventions.
5. Direction tokens for up-and-back (`arpB`): `'arp7b`, `'arp7d`, or a sign list
   (`'arp[0 7 14 7 0]`) later?
6. Which rhythm-duration candidate is the most urgent: per-cell durations,
   parent-relative fractions, or the figure postfixes?

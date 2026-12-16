# syNo in one page

A score is text. One line is one action; lines play in parallel. A valid edit
sounds; an invalid edit keeps the last audio. The whole language is built from
a handful of decisions.

## 1 · Sound

```sy
!b120
s220'1                         # sine at 220 Hz for one beat
s[110 165 220 330]:n8           # four cells, one eighth each
s[cm dm fm7 g7]'arp5l'n4        # chord list, arpeggiated, one chord per beat
a[cm dm fm7 g7]'bass'n4         # the same harmony, one bass note per beat
```

`s t a q` are tonal atoms; `s[...]` is also a sample/colour list. `v` intensity,
`f` filter, `e` ADSR, `r` reverb, `d` delay, `h` chopper, `p` pan.

## 2 · Time

```sy
s[n 1 2 3 4]'n1    # one whole note for the phrase; the cells divide it
s[n 1 2 3 4]:n4    # every cell is a quarter
s[n 1 2 3 4]:[n 8 16 16 '1 .25] # :[n starts figure mode; ' returns to seconds
```

`'` = phrase total. `:` = cell durations. Writing both is an error. A numeric
prefix shifts the onset: `0.5s220'1`. A section marker `;` advances the origin;
`;n4` waits a quarter, `;10` waits ten seconds.
Inside a duration list, a bare `n` sets a talea clef: following bare numbers are
note figures (`8`, `16`, …). A bare `'` switches back to seconds; explicit
`n8` and `b2` still work in either mode. Sample-instrument note lists also
accept per-note durations that persist until renewed:
`ban[n4 c6'n8 b4'n16 a4 g4 a4'n4 c4]`.

## 3 · The gate rule

> An explicit gate commands; a free gate uses the default grid.

```sy
s[cm]'arp5l'n4    # five attacks in the quarter: quintuplet, 0.2 s each
s[cm]'arp3l'n4    # triplet
s[cm]'arp5l       # no gate: sixteenth grid, sixteen attacks
```

With a gate, a written order contributes one attack per number:
`s[cm]'arp3s021012'n1` is six attacks inside n1. A child's own gate wins over a
group gate, and a group gate descends into nested groups:

```sy
(s220 a330)'n1
(s220'1 a330)'n1
```

## 4 · Cells, groups, repetition

- `[a b c]` — sequence; nested lists subdivide a cell.
- `(a b)` — group/stack; `(a b)N` repeats its contents as siblings, and
  `[(a b)N]` keeps that repeated group inside one slot. Brackets group and
  subdivide; they do not take a repetition count.
- `|a b|` — alternation, one alternative per transport cycle.
- `(a b)'n1` — shared duration for a multi-action group.
- `{a b}` — shared audio bus; `{a b}g` — feedback circuit.
- `(a b)v4r3` — shared ordered output processing.

## 5 · Harmony

```sy
s[c c f g7 c]v1r2
se1322[c c.2/e fm11 ab7+9 g7#9#5]v0.9r3
s[cm gm fm]'arp5l'n4
a[cm gm fm]'bass'n4
```

`c` inside `[ ]` selects chord names. `7+`/`maj7` major seventh, `9-` flat
ninth, `5+` augmented fifth, `m` minor, `d` diminished, `/bass` slash bass.
`'arp` orders chord tones: `s` up, `d` down, `l` loop, `?` seeded random.
`'bass` holds one bass tone per chord.

## 6 · Growth and randomness

```sy
G132@pof s165'0.5
A132@pof qe1322[c c+f# eb7+ a7#11]v0.45r2.5
L[3:F/90 F>F[+F]F[-F]F] s220'0.4
```

`G` phyllotaxis, `A` apomixis, `S` stolon, `H` apical dominance, `R` tropism,
`K` colonisation, `L` L-system, `B` boids. `N` generations, `U` mutation, `D`
spread. `?` chooses seeded values; `~?N` is a probability rest.

## 7 · Space and media

```sy
x[room0[6,3,6] sphere[room0[3,1.5,3],.6,sound[drone]] player[room0[3,1.5,5]]]
```

`x[]` is WORLD: rooms, props, bodies, camera, DBAP. `!spk` declares speaker
layouts; `p[o…]` routes raw outputs. Lyrics use `l[text]` and `l_[text]`; Hydra
uses `h[...]`; the full-dome output is `/fulldome`.

## 8 · Form

```sy
;intro
s[110 165 220 330]:n8
;verse
s[cm dm fm7 g7]'arp5l'n4
a[cm dm fm7 g7]'bass'n4
```

`;name` marks a section and advances the relative clock. `!b` sets tempo.
Loop, selection and section audition use the same transport.

## The one rule to remember

When a duration is written, **fit the material inside it**. When it is not,
use the documented default grid. That is why `'n4` turns 5 into a quintuplet,
`'n1` turns a written 6-note order into six attacks, and `'arp5l` alone still
plays sixteenths.

More detail: Help → Time · one model · gates, tuplets and cells; the Library
is ordered from first gestures to full pieces.

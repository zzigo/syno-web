# syNo time model

One page for the rule that governs every written duration. This is the
normative summary; examples are executable and covered by
`tests/time-model.test.ts`.

## The three sources of time

| Source | Written | Meaning |
|---|---|---|
| Phrase total | `s[220 330 440]'n1` | one duration for the whole phrase; cells divide it |
| Cell duration | `s[220 330 440]:n4` | every cell has its own duration |
| Explicit gate | `s[cm]'n4`, `s[cm]:n4` | the gate that an ornament must fill |
| Group gate | `(s220 a330)'n1` | a default duration for every child |
| Section | `;`, `;n4`, `;10` | advances the section origin |

`'` and `:` together are an error. Chord lists use `'` per chord, not for the
whole progression: `s[cm dm fm7 g7]'n4` gives each chord a quarter.

## The gate rule

> **An explicit gate commands; a free gate uses the default grid.**

- With an explicit gate, ornaments **fit** their material inside it:
  - `s[cm]'arp5l'n4` → five attacks, `0.2 s` each;
  - `s[cm]'arp3l'n4` → three attacks, `1/3 s` each;
  - `s[cm]'arp3s021012'n1` → six attacks, one per written order number,
    `4/6 s` each;
  - `s[cm]'up'n4` → five chord tones in the quarter;
  - `s[cm]'alberti'n8` → the Alberti pattern in the eighth.
- Without an explicit gate, the operator keeps its documented default:
  - `s[cm]'arp5l` → sixteenth-note grid, 16 attacks;
  - `s[cm]'arp3s021012` → sixteenth grid, the order cycles.

The number in `'arpN` is therefore context-dependent, and that is the model:

| Context | `N` means |
|---|---|
| explicit gate | number of attacks (written order: its length) |
| free gate | highest chord-tone index (span) |

## Tuplets

An explicit gate divides evenly, so the written number is the tuplet:

```sy
s[cm]'arp5l'n4   # quintuplet: 5 × 0.2 s
s[cm]'arp3l'n4   # triplet:    3 × 1/3 s
s[cm]'arp7l'n4   # septuplet:  7 × 1/7 s
```

No `/N` or `)N` is needed for the global chord arp. The local/note arp
(`s220'1'arp7'/2)3`) is different: it starts from the note's gate and uses
`'/N` for division and `)N` for the count.

## Groups and precedence

```sy
(s220 a330)'n1        # both children get n1
(s220'1 a330)'n1       # the explicit child wins; a330 gets n1
((s220 a330) s440)'n1  # the group default descends into nested groups
(s220 a330)2           # repeat the group twice; no gate change
```

- Child explicit `'` > group `'` > default.
- A single-action group still uses `'` as a timed root-loop period; a
  multi-action group uses it as a shared duration.
- `:n4` and `'n4` both set the per-chord gate.

## What the tests cover

`tests/time-model.test.ts`:

1. `'` phrase total vs `:` per-cell durations; both together is an error.
2. Explicit gate: 5, 3 and 6 attacks with exact durations.
3. Written order length inside `'n1`.
4. No gate: the sixteenth grid is unchanged.
5. Chord arp count vs span, and `:n4` / `'n4` equivalence.
6. Group gate, child precedence and nested descent.
7. Local/note arp keeps its own `'/N` and `)N` grammar.
8. Tempo changes the seconds but not the counted tuplet.

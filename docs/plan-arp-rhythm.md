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

## 2. Grammar (note/sequence context) — parser model implemented

`src/core/arp-note.ts` now parses this grammar and computes the offsets and
step seconds (tests in `tests/arp-note.test.ts`). Wiring it into the sound and
sequence emitters is the next step; the chord arp is untouched.

```
'arp <interval> [ ' <unit> ] [ ) <count> ]
```

- **interval**: signed semitones, `-36…36`, **default `0`**: a single note
  defaults to TAP (the note repeated), not to a fifth. Steps accumulate: step
  *k* is at `k × interval` (0, +7, +14, …). `'arp7` is the fifth ladder;
  `'arp5` the fourths; `'arp-12` octaves down.
- **unit**: after another `'`, the duration of each step. Three forms, all
  accepted: `/N` = the parent gate divided by N (`/2` half, `/3` triplet,
  `/1` the note itself); a written figure (`n4`, `n8`, `b1`); and literal
  seconds (`.25`, milliseconds). Default `/2`.
- **count**: `)N` after the unit, 1–64; default `3`. The parenthesis form is
  chosen because it reads as "this one event, repeated N times"; `*` stays
  reserved for function arguments.
- Defaults law: bare `'arp` = `'arp0'/2)3` — three taps at half the parent.
  `'arp7'/2)3` — fifths at half the parent, three times — is the composer's
  example, written in full.
- Steps extend the score past the parent's gate (echoes, like the impro pod's
  taps), unless the count and unit fit inside it. The exact clip/extension rule
  is open.

Examples:

```
'arp                    # TAP: the note, three times at half the parent
'arp7'/2)3              # fifths: 0 +7 +14, each half the parent gate
'arp5'/2)3              # fourths: 0 +5 +10
'arp-12'/1)2            # octave down, each the parent's length
'arp7'n8)4              # fifths, each an eighth note
'arp7'0.25)4            # fifths, each 250 ms
'arp7l'/2              # loop: up the fifths and back (the l we already have)
'arp[0 7 14 7 0]        # explicit interval list, discrete 12-TET for notes
```

The interval **list** is cheap and wanted: in a note/sequence context it is a
list of discrete 12-TET transpositions from the seed, and `l` then loops it up
and back. In a chord context the numbers stay chord-tone **indices**, never
semitones: the two contexts keep two different kinds of number.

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

## 5. The rhythm-duration problem

The composer's "most annoying" case:

```
s[n4 1 2 3 4]'n1      # n1 is the duration of the whole series, cells divide it
```

Strudel does this in mini-notation: the cycle is divided evenly by default,
`@` elongates one event's weight (`"bd@2 sd"`), `!` repeats an event, `_`
shortens, `[]` subdivides. In syNo `@` is the scalar prefix, `_` is the score
mark and `*` is function arguments, so those spellings are out.

The composer's two candidates were `:4n` and `!4n` after the bracket. Proposal:

**A. `:` after the sequence = the duration of each cell.** (Composer-confirmed
semantics: `s100[n4 1 2 3 4]:n4` means every one of the notes 1, 2, 3 and 4
lasts n4; `]'n1` keeps the total n1 and the cells divide it; `]:n4` ignores the
written total and gives each cell n4.)
```
s[n4 1 2 3 4]:n4       # every cell lasts a quarter note
s[n4 1 2 3 4]:n8       # every cell an eighth
s[n4 1 2 3 4]:[n4 n8 n8 n4 n4]   # a written list, one duration per cell
```
Reads "its duration is"; after a `]` a colon cannot be the FM/vocoder colon, so
the context is unambiguous. The total becomes the sum.

**B. `!` inside a cell = a relative weight (Strudel's `@`).**
```
s[n4 1!2 2 3 4]'n1     # the second cell weighs twice as much; the total stays n1
```
Keeps the written total; the weights divide it proportionally. `!` is free
inside brackets (a message prefix only at score level), and reads as "stronger,
longer".

**Proposal: both, with different jobs.** `:` sets absolute cell durations (the
common case: every cell a figure, or a written list); `!` sets relative weights
inside a sequence whose total is already declared by `'`. `)` stays the
single-event count of `'arp`; `*` stays arguments.

This is the intuitive decision requested; the alternative is `:` only.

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

## 7. Wiring recipe — implemented (2026-12-04)

Status: the sound-level arp and the local per-cell arp are live. The chosen
local spelling is `s[n 1 2 3 4'arp5]:n1` (only the fourth cell) and
`s[n 1 2 3 4?1['arp5']]:n1` (10%, one seeded decision per cell and cycle).
Steps fit inside the cell: an explicit unit is honoured unless count × unit
would exceed the cell, in which case the unit shrinks. The chord arp is
unchanged. The recipe below is kept as the design record.

The pure model is done in `src/core/arp-note.ts` (tested in
`tests/arp-note.test.ts`). To make it sound, touch only these places, in this
order, and run the full suite after each step:

1. **Sound-level `'arp`** (single note), e.g. `s220'1'arp7'/2)3`.
   - In `src/core/parser.ts`, `sound()` already parses the rhythm operator after
     the sound (the `'` branch that builds `rhythmTransforms`). Capture there a
     note-arp: after the apostrophe, if the text starts with `arp`, try
     `parseArpNote` (from `src/core/arp-note.ts`) and store it on the sound AST
     (`result.noteArp`), next to `rhythmTransforms`.
   - In the emitter (`emit`, the `n.kind==='sound'` branch), after the events
     for this sound are appended, if `noteArp` is present and the sound produced
     exactly one event per gate (no chord/sequence), append `count` events:
     `t = base onset + k*unitSeconds`, `freq = seedFreq * 2**(offset/12)`,
     `dur = min(unitSeconds, remaining)`, copying the rest of the event fields
     (volume, pan, wave, effects). Keep the seed event itself for `offset 0`.
   - Tests: bare `'arp` = 3 taps, `'arp7'/2)3` = fifths at gate/2, loop, list,
     `')N`, and a regression that `s[cm gm]'arp5` (chord arp) is unchanged.

2. **Per-cell `'arp`** inside a sequence, e.g. `s[n3 1 2 3 4'arp5]'n1`.
   - In `src/core/sequences.ts`, extend the cell type with `arp?: ArpNoteSpec`
     (`SequenceCell` union) and parse it in `sequence()` where a cell's suffix
     region is read: after the cell value, if the next character is `'` and the
     text starts with `arp`, use `parseArpNote`.
   - The conditional form `4?1['arp5']` reuses the existing conditional cell
     transform list: add `'arp…` to its accepted transformations and store the
     same `ArpNoteSpec` on the cell; the existing seeded probability decides
     whether it applies per step.
   - In emission, where a sequence cell becomes one event, expand that cell only
     (same maths as step 1) and keep the other cells untouched. The sequence
     gate stays the total; echo steps that exceed the cell may either extend
     the next slots (decide then) or be clipped to the cell — the composer's
     question in section 6.
   - Tests: only the fourth cell arpeggiates, the other cells and the total
     duration are unchanged, the conditional fires per seed, and existing
     sequence studies are byte-identical.

3. **Help status**: only after step 2 passes, change the INPUT/MIDI Help section
   wording from "planned" to executable for the arp examples.

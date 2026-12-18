# IR — the data contract

Source: `ir.ts`. It is the only thing front ends and back ends share. Changing it is a
cross-workstream decision: open the change in `docs/WORKSTREAMS.md` → *Contract
changes*, update this page, `ir.ts`, the parser and every back end together.

## Shape

```
Score
├─ meta: ScoreMeta        title, composer, year, for, to, paper, orientation, cover
├─ instruments: Instrument[]   alias + lib + name + lanes[]
├─ systems: System[]
│   ├─ duration (s), tempo?, label?, note?
│   ├─ marks: number[]    times (s)
│   ├─ sync: number[]     times (s)
│   ├─ below: TextNote[]  {t, text, line}
│   └─ items: Item[]      {instrument, lane, shape, t0, t1?, points?, color?, dyn?,
│                          text?, pitch?, head?, accent?, ottava?, line}
└─ diagnostics: {line, message}[]
```

## Units and invariants

| Quantity | Unit | Invariant |
|---|---|---|
| Time `t0`, `t1`, marks, sync, curve `t` | seconds from the system start | `0 ≤ t0 ≤ t1`; values past `duration` are allowed but drawn past the margin (a warning is planned). |
| Curve `v` | 0 (lane top) … 1 (lane bottom) | at least two points, in time order (the renderer does not sort). |
| Lane `height`, `gap` | staff spaces (`SP` = 2.8 mm in the SVG back end) | positive. |
| Pitch | scientific: letter, `#`/`b`/`n`, octave; C4 = middle C | valid for `note`. |
| Colour | CSS colour string | resolved by the parser from names. |
| `line` | 1-based source line | set on every item, system and note, for editor links. |

- An item always names an existing lane of an existing instrument (the parser
  guarantees it). Back ends may assume it.
- Items keep source order. Back ends draw in that order (later on top).
- `diagnostics` never stop the IR from being usable: a score with diagnostics still
  renders whatever parsed.
- Nothing in the IR depends on a font, a page size or a back end. Page size lives in
  `meta.paper` as a name; geometry is the back end's job.

## Planned additions (proposals, not yet in `ir.ts`)

- `Item.glyph?: {source: 'glip' | 'syntactile' | 'smufl'; id: string}`: a symbol placed by its anchor.
- `Item.syn?: string`: a syNo fragment the score shows and syNo plays.
- `System.metric?: {beats: number; meter: string}` and `Item.beats`: metric lanes.
- `Lane.ly?: string`: LilyPond template id for engraving this lane ([BACKENDS](BACKENDS.md#lilypond)).
- `Score.parts`: which instruments make which part.

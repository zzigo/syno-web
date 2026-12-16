# Plan · bracket roles: alternation, repetition and subdivision

> **Superseded 2026-12-16.** Bracket repetition `[ … ]N` was removed. Brackets
> now only group and subdivide; repetition is `( … )N`. To keep a sibling
> repetition inside one subdivided slot, write `[( … )N]`. The plan below
> records the earlier bracket/role split and is kept for history.

Status: **implemented** (2026-12-05). `| … |` alternation, `[ … ]N` subdivision
repetition and `( … )N` sibling repetition are live. The Library migration
replaced 17 `( … )N` groups in 13 files with `[ … ]N`; 512 files were compared
against the previous event streams with zero differences. `( … )` without a
count still groups/subdivides one slot. The nested-mode question is parked
(not a priority).

## Implemented now

```sy
s[110 |220 330| 440]:1     # one alternative per transport cycle
s[bd sd [hh]4]:1           # [ ]N repeats a subdivision inside one slot
```

- `|a b|` chooses `a`, `b`, … by transport cycle (the first when Loop is off).
  It occupies one slot, so the phrase rhythm does not change.
- `[a b]N` is a nested cell whose contents repeat N times inside the slot.
- Syntax highlighting: bars use `syno-alternation`; the `N` after `]` is a number.

## The duplication

Today:

| Spelling | What it does |
|---|---|
| `[a b]` | one cell, subdivided into `a b` |
| `[a b]N` | one cell, subdivided into `a b` repeated N times (new) |
| `(a b)` | one cell, subdivided into `a b` |
| `(a b)N` | one cell, subdivided into `a b` repeated N times |
| top-level `( … )N` | N executions over time |

So `(a b)N` inside a list and `[a b]N` mean the same thing. `( )` is both the
grouping bracket and the repetition bracket.

## Proposed split

| Spelling | Meaning |
|---|---|
| `[a b]` | subdivision cell |
| `[a b]N` | subdivision cell, contents repeated N times |
| `(a b)` | grouping (one subdivision), no count |
| `(a b)N` | **repetition without subdivision**: the contents repeat as siblings, each with its own slot (implemented) |
| top-level `( … )N` | unchanged: N executions over time |

Example:

```sy
s[a (b c)2 d]:1      # a, b, c, b, c, d : six slots (new)
s[a [b c]2 d]:1      # a, (b c b c in one slot), d : three slots
```

## Migration

- Top-level `( … )N`: **unchanged**.
- `( … )N` inside a sequence list: rewrite to `[ … ]N` to preserve the old
  subdivision/timing. A bracket-aware scan finds about 41 textual candidates
  (some are scrub `(0.1)2` lists and top-level definitions); each rewrite must
  be validated by comparing the compiled event stream, as with the earlier
  duration/clef migrations.
- Accept a temporary compatibility switch? No: do the migration in the same
  commit as the semantics flip, with zero event differences on the Library.

## Nested modes with `[ ]`

The desired form:

```sy
s[n 1 2 3 [c cm fm]]:1      # degree list, then a chord list inside
```

Open point: `c` is already the chord clef at the start of a list, and a standalone
`c` is consumed as that clef. So `[c cm fm]` would mean “chord clef + cm + fm”,
not c + cm + fm. Options:

1. Keep the clef rule: write `[c c cm fm]` for C, Cm, Fm.
2. Use an explicit nested marker, e.g. `[c: c cm fm]` or `[c| c cm fm]`.
3. Detect the clef only when the first token is followed by a *different* mode
   token, which makes `[c cm]` ambiguous.

Recommendation: option 1 for the first implementation, documented, and revisit
if it feels wrong.

## Acceptance tests for the flip

```sy
s[a (b c)2 d]:1      # six events, total 6 s
s[a [b c]2 d]:1      # three cells, total 3 s
s[a (b c) d]:1       # grouping only: three cells, total 3 s
s[n 1 2 3 [c cm fm]] # mode switch, once the clef rule is settled
```

Also: the whole Library must compile to the same event streams after the
`( … )N` → `[ … ]N` migration.

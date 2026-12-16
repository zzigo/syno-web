# Plan · legato with quotes, and free brackets for Strudel-style rhythm

Status: **implemented** (2026-12-05): `"…"` legato, `"…"_` minimum glide and
`"…"_1…_9` graded per-transition glides. `(( … ))` and `( … )_` remain aliases.
The sample-URL disambiguation is active (quoted groups with spaces are legato;
a quoted single token stays a sample).

## 1. Proposed legato / portamento spelling

```sy
s[n5 "1 3 5 8"]:n1          # legato: one attack, four pitches inside the slot
s[n5 "1 3 5 8"_]:n1         # portamento mínimo: a tiny glide between each pair
s[n5 "1 3 5 8"_5]:n1        # graded: five ninths of each transition glided
s[n5 "1 3 5 8"_9]:n1        # maximum: the line glides through every note
```

Rules:

- The quoted group always occupies **one slot**. It never expands the phrase
  and never changes the rhythm of the cells before or after it. `:n1` is the
  duration of the group; the notes divide that slot.
- `"…"` is the simple legato: one attack, pitch steps at each inner cell.
- `"…"_` is the minimum portamento (proposed 1/16 of each transition; open).
- `"…"_1` … `"…"_9` grade the portamento from 1/9 to 9/9 of each transition.
- `(( … ))` and `( … )_` stay as aliases during the trial; if the quote form
  wins, they can be deprecated later.
- The old `!sc` continuous mode is separate: it keeps one oscillator through
  the **whole phrase**, while the quote group is a local gesture.

### One open musical decision: sweep or per-transition glide?

Two possible behaviours for `"…"_N`:

- **A — one sweep first→last** (what `( … )_N` does today): intermediate
  pitches are only waypoints of one continuous ramp.
- **B — per-transition portamento** (recommended): every inner note keeps its
  onset and duration; each transition is glided by N/9 of its own span, so the
  intermediate notes are heard and the rhythm is untouched. `_9` is a fully
  connected line through all the written notes.

B is implemented: the glide starts before each onset and reaches the note at
its onset, so the written rhythm is untouched. A remains available through
`( … )_N` during the trial.

## 2. Strudel / Tidal vs syNo

| Strudel | Small example | syNo today | Free-character candidates | Proposal |
|---|---|---|---|---|
| `a b c` sequence | `s("bd sd hh")` | `[a b c]` cells; `'`/`:` durations | — | keep |
| `[ … ]` subdivision | `s("bd [sd cp] hh")` | `[ … ]` nested list | — | keep |
| `< … >` alternation per cycle | `<bd sd cp>` | `<`/`>` are interpolation arrows | `\|a b\|`, `//a b//`, `«a b»` | `\|…\|` for alternation, if we need it |
| `{a, b}` polymeter | `{bd sd, hh cp cp}` | `{ … }` is an output bus | `{{a,b}}`, `//a,b//`, `«a,b»` | `{{a,b}}` reads as parallel layers |
| `(k,n,offset)` Euclid | `bd(3,8)` | `'[3,8]` rhythm transform | — | keep `'[3,8]`; do not reuse `()` |
| `?` / `?0.25` degrade | `hh*8?0.25` | `?` random choice/range; `~?N` probability rest | — | keep `~?N` for silence |
| `\|` random choice | `[bd\|sd]` | `?[a b]` | — | keep `?` |
| `*` / `/` fast/slow | `[bd sd]*2` | `'`/`:` durations, `(…)N` repeats | `^` (taken) | no new char |
| `@` elongation | `bd@3` | `'3` weight suffix | — | keep `'` |
| `!` replication | `bd!3` | `(…)N` | — | keep |
| `,` stack | `[bd, hh]` | `[a,b]` layers | — | keep |

The useful borrowings are **alternation** and **polymeter**; both can be
invented with free pairs instead of copying Strudel's brackets.

## 3. Character inventory

Already used (do not propose): `[ ] ( ) { } < >` `?` `!` `*` `/` `\` `,` `;`
`:` `'` `_` `^` `%` `@` `&` `$` `#` `=` `+` `-` `.` `~` and `"` for sample
URLs/aliases.

Free or semi-free:

| Characters | State | Use |
|---|---|---|
| `""` | sample URLs/aliases only | legato `"1 3 5 8"` after disambiguation |
| `\|` | free (single pipe) | alternation, or fallback legato if quotes collide |
| `\|\|` | the composer reads it as a logic gate | avoid |
| `//` | free | polymeter/layers |
| `\\` | free (single `\` separates statements) | legato/alternation fallback |
| `«»`, `‹›`, `„“` | free Unicode | legato or polymeter on desktop; harder on phone |
| `{{ }}` | free pair | polymeter (parallel layers) |
| `¿ ¡ ¬ ¦ ‖` | free Unicode | reserve for later, not first choice |

## 4. Conflict with sample URLs

`"…"` currently opens a sample URL inside a sequence and an alias at score
level (`s["https://…"]`, `break="https://…"`). Disambiguation proposal:

- quoted content **with spaces or only pitch/time tokens** → legato group;
- quoted content **without spaces and with `/`, `.` or `:`** → sample URL.

A single-note legato is not useful; requiring at least two cells inside the
quotes keeps the rule simple. If this feels fragile, `|…|` is the clean
fallback.

## 5. Acceptance tests for the next round

```sy
!b120
s[n5 "1 3 5 8"]:n1          # 1 event, dur 2 s, 4 points, phrase total 2 s
s[n5 "1 3 5 8"_]:n1         # 1 event, tiny glides, same rhythm
s[n5 "1 3 5 8"_5]:n1        # 1 event, medium glides
s[n5 "1 3 5 8"_9]:n1        # 1 event, fully connected line
s[n5 1 "3 5" 8]:n1          # the cells outside the group do not move
s["https://host/sample.wav"] # the sample URL still parses
```

The parser must reject `"0"`, an empty `""`, and a grade outside `_1…_9` with a
precise message.

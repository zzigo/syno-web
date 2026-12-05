# Sequence modes migration · plan

## Status (2026-12-04) — implemented

The articulated default, the group marks and the duration split are live:

- `( … )_` collapses a group into one frequency sweep; `(( … ))` connects the
  cells with one attack and stepped pitch. Both keep every cell's written
  duration, so the connected group lasts the sum of its cells (`:n1` gives each
  cell n1); a single `( … )` stays a nested group that subdivides one slot. The sweep is
graded `_1`…`_9` (`_9` or bare `_` = the whole group span; `_1` = one ninth).
- `'` gives the whole phrase one duration and divides it between the cells;
  `:` gives every cell its own duration (`:n4`, `:[n4 n8 n8 n4 n4]`), and writing
  both is a precise error. Chord lists keep their per-chord rule.
- `n<octave>` at the start of a list is the degree clef and does not sound;
  bare `n` keeps the default register, and 1–12 are degrees without any clef.
- A per-cell `'arp` and its conditional `?N['arp5']` expand only that cell.
- `!sa` remains a deprecated no-op; `!sc` remains available as the continuous option (not the default). The Library
  and tests were migrated from `'` to `:` (502 files, zero event differences)
  and from `[n1 …]` to `[n 1 …]` so their sound is unchanged.

The original plan follows for the record.

Goal (composer): remove `!sa` / `!sc` from documentation and examples; make the
**articulated** behaviour the default; keep `!sx` (ixi-lang positional rhythm).
`!sc`'s glide is not kept: it will return later as a portamento mark on a group.

## Measured scope (2026-12-04, tree at commit fbe68de)

- `!sa`: 52 Library files, 15 test files, 14 Help mentions.
- `!sc`: 15 Library files, 8 test files, 6 Help mentions.
- Flipping the parser default and deleting `!sc` breaks **30 tests** across:
  sequence modes, continuous pitch cells, per-cell effects/volume/gate, lyrics
  carrier/vocoder, palette mode replacement, migration suites (Cancion
  integrada, Soft machines, Hajdu realization, autocode 09..14), `@variables`
  time positions and library preset compilation.

## Why it is not a one-line flip

The tests do not just test the flag: they encode the *continuous* semantics
(one native oscillator, one envelope, stepped per-cell ramps, sweep durations,
sample sequences not merged, etc.). Removing the default means re-expressing
those expectations under articulated-by-default, or deleting the obsolete cases.
The 15 `!sc` scores become articulated (accepted by the composer: it is fine to
lose the glide now and decide later which pieces need portamento).

## Steps (separate, ordered commits)

1. Parser: default `articulated`; `!sa` accepted as a deprecated no-op (old
   shared snapshots must not error); `!sc` removed with a precise message
   ("lists articulate by default; portamento will be a mark on a group"); `!sx`
   unchanged.
2. Tests: rewrite/remove the 30 cases listed above; add new expectations for the
   new default (cells articulate; per-cell effects stay stepped; sample
   sequences unchanged; lyrics carrier unchanged).
3. Library: strip `!sa` (no audio change) and `!sc` (becomes articulated); record
   which scores lose their glide so portamento can be re-added by hand.
4. Docs/Help/README: remove both modes; state "lists articulate by default;
   `!sx` is positional"; portamento documented only when the group mark exists.
5. Deploy both targets and record the deployment.

## Delivered after the modes migration

- Portamento `( … )_`, legato `(( … ))`, per-cell durations `]:n4`, the phrase
  total `]'n1`, and the local `'arp`/`?N['arp5']`. The exact spellings and
  acceptance tests are in the README/Help and `tests/sequence-marks.test.ts`
  plus `tests/local-arp.test.ts`.

# Plan · time model, one page and the learning path

Status: the time model, the one-page overview, the Library display order and
the Help chapter regroup are implemented. Growth is early (chapter 4) as the
aesthetic/core lineage from Apomixis; Space & media (chapter 8) is a full
first-class chapter, not a residue. The two finished World films moved to
Pieces.

## Done

- `docs/13-time-model.md` — normative time summary.
- `tests/time-model.test.ts` — gate, tuplets, arp count/span, `'` vs `:`,
  groups, local/note arp and tempo.
- Help sections `syNo in one page` (chapter 1) and
  `Time · one model · gates, tuplets and cells` (chapter 3).
- `docs/11-syNo-in-one-page.md`.
- `library/00-start/One-page.syn` and the `Start here` category, first in the
  Library.
- `scripts/sync-library.mjs` now sorts categories by complexity:
  Start here → sequences/rhythm → chords/harmony → synthesis → effects/buses →
  growth/randomness → autocode/control → tunings → input/lyrics → spatial/WORLD
  → visuals → simulation → pieces → advanced.

## Why a display order, not a folder rename

The Library already has stable paths and provenance attached to them. Moving
255 files would churn Git history and break external references for a purely
pedagogical ordering. `CATEGORY_ORDER` in `scripts/sync-library.mjs` reorders
the visible categories; physical folders stay put. If a folder is ever renamed,
it is a separate migration with redirects.

## Proposed Help chapters

The present 11 chapters mix different kinds of knowledge: chapter 1 contains
both first gestures and the performance environment; chapter 3 mixes envelopes
with rhythm; chapter 9 mixes speech, space, agents and diagnostics.

| New | Chapter | Contents |
|---:|---|---|
| 1 | Start here | one page, first sound, play/shortcuts, context Help |
| 2 | Sound & envelope | atoms, controls, ADSR, FM/filter basics |
| 3 | Time | `'` vs `:`, gate rule, tuplets, arp count/span, groups, sections |
| 4 | Growth, randomness & agents | G/A/S/H/R/K/L/B, stochastic, mutation, agents |
| 5 | Pitch & tuning | degrees, notes, roots, tunings |
| 6 | Harmony & arp | chord lists, voicing, arp orders, bass |
| 7 | Timbre & effects | filters, effects, buses, feedback |
| 8 | Space & media | WORLD, spatial, lyrics, Hydra, input/MIDI, dome |
| 9 | Reference | commands, shortcuts, diagnostics, performance environment |

### Section moves

- Chapter 1: keep `syNo in one page`, `Play the text`, context Help and the
  first-sound material; move the performance-environment sections (update modes,
  hot edits, monitoring, PLAY controls) to chapter 9.
- Chapter 3: move envelope/ADSR material to chapter 2; keep durations, gates,
  sequences, groups, sections, loops and the time model.
- Chapter 5: keep chord lists, voicing and arp orders; the time model links to
  it rather than duplicating it.
- Chapter 4: current 8 (growth) plus current 6 (stochastic), control functions
  and the agent/autocode sections from current 9. This is deliberately early:
  growth is the project's aesthetic and grammatical origin, not an appendix.
- Chapter 6: current 5 (harmony) stays; current 7 (effects) becomes 7.
- Chapter 7: current 7 (filters, effects, buses, feedback) stays together.
- Chapter 8: current 10 (WORLD), spatial output, lyrics/speech, visuals/Hydra,
  capture and input/MIDI from current 9/11. WORLD and the dome are first-class
  here, not attenuated: they are how the core sound is fed back through new
  worlds.
- Chapter 9: performance environment, shortcuts, diagnostics and reference
  material moved out of the old chapter 1.

## Implementation notes

- `helpSections` and `helpChapters` currently duplicate every section. Before
  moving sections, derive `helpChapters` from `helpSections` (one source of
  truth) or regenerate it mechanically. This prevents drift and halves the
  edit surface.
- Stable section titles matter: context Help and search target titles. Keep
  titles unless a rename is intentional; update `contextCommandAt` targets when
  a section is renamed.
- Run `npm run docs` after reordering; the README appendix follows
  `helpSections`.
- Tests: existing Help/search/context tests plus a new check that every
  `helpSections` entry appears in exactly one `helpChapters` chapter.

## Order

1. Time model + tests (done).
2. One page + Library Start here (done).
3. Library category order (done).
4. Help chapter/section regroup (done: 9 chapters; `helpChapters` derived from
   the same section data, one source of truth).
5. Finished World films moved to Pieces (`Kunstfigur · a small film`,
   `LATENSAL · a film`); World keeps the technical studies and the live pieces.
6. Optional physical folder renames (only if a real need appears).

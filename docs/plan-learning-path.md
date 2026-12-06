# Plan · time model, one page and the learning path

Status: the time model, the one-page overview and the Library display order are
implemented. The Help chapter regroup below is the next change and needs a
decision because it moves existing sections.

## Done

- `docs/TIME.md` — normative time summary.
- `tests/time-model.test.ts` — gate, tuplets, arp count/span, `'` vs `:`,
  groups, local/note arp and tempo.
- Help sections `syNo in one page` (chapter 1) and
  `Time · one model · gates, tuplets and cells` (chapter 3).
- `docs/syNo-in-one-page.md`.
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
| 4 | Pitch & tuning | degrees, notes, roots, tunings |
| 5 | Harmony & arp | chord lists, voicing, arp orders, bass |
| 6 | Timbre & effects | filters, effects, buses, feedback |
| 7 | Growth, randomness & agents | G/A/S/H/R/K/L/B, stochastic, mutation, agents |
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
- Chapter 6: current chapter 6 (stochastic) moves into 7; chapter 7 (effects)
  becomes 6.
- Chapter 7: current chapter 8 (growth) plus stochastic, mutation and the agent
  sections from current 9.
- Chapter 8: current 10 (WORLD), spatial output, lyrics/speech and input/MIDI
  from current 9/11, Hydra and dome.
- Chapter 9: diagnostics, reference tables, shortcuts and performance
  environment.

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
4. Help chapter/section regroup (next, after approval).
5. Optional physical folder renames (only if a real need appears).

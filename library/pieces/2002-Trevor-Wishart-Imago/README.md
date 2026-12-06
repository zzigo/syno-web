# Imago (2002) — Trevor Wishart · syNo study folder

Research folder for a syNo study after Trevor Wishart's *Imago* (2002, fixed
media, 25 min 36 s). It is a study, not a transcription.

## The work

- *Imago* derives all its material from a single 0.2 s source, the clink of two
  glasses, so that the evolution of the material is audible
  ([Durham Research Online](https://dro.dur.ac.uk/4403)).
- The clink gradually alludes to birdsong, a junkyard gamelan, the ocean and
  the human voice without abandoning its source
  ([UYMP](https://uymp.co.uk/publications/trevor-wishart-imago)).
- Made with Wishart's own transformation software, available through the
  Composers' Desktop Project; the source sound came from Jonty Harrison's
  *...et ainsi de suite...* (1992) (UYMP).
- Premiere: Weimar, 6 June 2002; duration 25 min 36 s
  ([IRCAM](https://brahms.ircam.fr/en/work/imago-2)).

## Why it matters for syNo

*Imago* is a genome and its organism. It is the test piece for the proposed
waveset operator `W` (layer 6 of the SuperCollider Book catalogue): wavesets as
genes, Wishart's transforms (de Campo 2011, table 16.1, p. 493) as mutations,
N U D as evolution.

## Contents

| Path | Meaning |
| --- | --- |
| `tools/wavesets.py` | Reference prototype of every `W` operation (numpy, offline) |
| `tools/run-experiments.py` | Renders the experiments and `manifest.json` |
| `EXPERIMENTS.md` | Table of experiments, proposed notation, checks |
| `PROVENANCE.md` | Source sound, extraction, rights |
| `FORM-AND-PROVISIONAL-SCORE.md` | Form map from Wishart 2012, CDP processes, provisional score |
| `Imago-genome.syn` | Library entry; plays `/samples/glass.wav`, published |
| `Imago-paragraph-1.syn` | Library entry; paragraph 1 condensed (31 s) with the current syntax |
| `Imago-stretches.syn` | Library entry; Paulstretch recipes from the chapter on `@v = /samples` |
| `Imago-listening-room.syn`, `Imago-Wishart-examples.syn` | Local listening rooms, not in the library (audio in `output/`) |
| `REFERENCES.bib` | Bibliography |

Audio (source fragment, candidates, renders) lives in `output/imago-2002/`,
which is git-ignored. No audio is stored or published from this folder.

## Status

- Done: clink extracted and measured; waveset prototype with identity test;
  23 experiments rendered (14 single transforms, 4 allusion sketches, 1 lineage).
- Next: listening session; ordering of the allusions from the recording; then a
  provisional complete score in proposed `W` notation; then the browser
  implementation (AudioWorklet) tested against `tools/wavesets.py`.
- Not registered in `scripts/sync-library.mjs`: `W` does not compile yet.

# Imago 2002 — waveset experiments

Status: first pass, 2026-12-06. Rendered offline by `tools/run-experiments.py`
with the numpy prototype `tools/wavesets.py`, seed 3181. The notation column is
the proposed `W` syntax; it is not executable in syNo yet.

Genome: `output/imago-2002/clink-0.2s.wav` — 348 wavesets,
0.2 s, mean waveset 0.5747 ms.
Renders: `output/imago-2002/experiments/` (git-ignored; regenerate with the command below).

```sh
python3 library/pieces/2002-Trevor-Wishart-Imago/tools/run-experiments.py \
  output/imago-2002/clink-0.2s.wav output/imago-2002/experiments
```

| Id | Experiment | Proposed notation | s | What it does |
| --- | --- | --- | --- | --- |
| E01-identity | Genome intact | `W(vasos)` | 0.2 | Analysis and resynthesis are exact (identity test). |
| E02-tandem-x8 | Tandem duplication | `W(vasos)8` | 1.6 | Each waveset repeated 8 times: pitch beads, 1.6 s. |
| E03-tandem-genes | Duplication of genes D=12 | `W3D(vasos)8` | 1.6 | Groups of 12 wavesets repeated: grain loops instead of beads. |
| E04-deletion | Deletion 50 % | `W(vasos)4~?5` | 0.8 | Half of the genes silent, time kept. |
| E05-reversal | Reversal of genes | `W<(vasos)4` | 0.8 | Genes of 8 wavesets reversed, then stretched. |
| E06-inside-out | Inside-out half cycles | `W-(vasos)4` | 0.8 | Interpretation of Wishart inversion: each half-cycle turned inside out. |
| E07-translocation | Shuffle of neighbouring genes | `W?(vasos)4` | 0.8 | Genes of 6 permuted within windows of 4. |
| E08-substitute-s | Substitution by s | `W(vasos):s6` | 1.2 | Form replaced, zero-crossing rhythm and amplitude kept (de Campo, p. 493). |
| E08-substitute-t | Substitution by t | `W(vasos):t6` | 1.2 | Form replaced, zero-crossing rhythm and amplitude kept (de Campo, p. 493). |
| E08-substitute-q | Substitution by q | `W(vasos):q6` | 1.2 | Form replaced, zero-crossing rhythm and amplitude kept (de Campo, p. 493). |
| E09-polyploidy | Harmonic distortion 1 2 3 | `W(vasos)[1 2 3]6` | 1.2 | Copies at 2x and 3x speed summed inside every waveset. |
| E10-selection | Keep one gene in three | `W(vasos)/3` | 0.933 | Bottleneck: a third of the genome survives, stretched x12. |
| E11-average-50 | Regression to the mean 50 % | `W(vasos)%506` | 1.2 | Lengths and shapes pulled to the gene mean (D=8). |
| E11-average-100 | Regression to the mean 100 % | `W(vasos)%1006` | 1.202 | Lengths and shapes pulled to the gene mean (D=8). |
| E12-pressure | Power distortion | `W(vasos)k3` | 1.2 | Exponent 0.3: the waveform is squared off, gaining partials. |
| E13-gradual | Interpolated stretching | `W(vasos)12>` | 2.399 | Twelve crossfaded steps between neighbouring wavesets. |
| E14-tuned-PEL | Periods snapped to uPEL | `W(vasos)uPELo110 8` | 1.568 | Each waveset resampled to the nearest degree of the syNo preset. |
| E14-tuned-SLD | Periods snapped to uSLD | `W(vasos)uSLDo110 8` | 1.616 | Each waveset resampled to the nearest degree of the syNo preset. |
| E20-sketch-birds | Sketch: birdsong | `W234(vasos)/2o1.5 3uDOR~?4` | 1.85 | Selection, upward transposition, Dorian snapping and dense deletion: chirps. |
| E21-sketch-sea | Sketch: sea | `W456(vasos)?%80~?3` | 5.804 | Shuffle, averaging and deletion in eight drifting layers: noise mass. |
| E22-sketch-voice | Sketch: voice | `W(vasos)o0.12:a2 f:s0.2` | 3.335 | Saw substitution two octaves down; three moving resonators glide /a/ to /i/. |
| E23-sketch-gamelan | Sketch: gamelan | `W345(vasos)[1 2 3]uPEL k2` | 7.752 | Polyploidy, pelog snapping and three registers: glass as metallophone. |
| E30-lineage | Lineage: 10 generations | `W(10,0.25,6)(vasos)2` | 57.448 | Each generation doubles its genes and mutates a quarter of them at random; output becomes the next genome. |

## Checks done

- Identity: concatenating the analysed wavesets restores the source sample by
  sample (`E01`).
- Tandem duplication keeps pitch: a 1 s sine at 220 Hz repeated x3 lasts 3 s and
  its spectral peak stays at 220 Hz.
- Spectrogram overview (`output/imago-2002/experiments/overview.png`): birds,
  sea, gamelan and lineage are clearly differentiated; the lineage grows denser
  generation by generation.

## Not yet judged by ear

These renders were checked as spectrograms only. The voice sketch (`E22`) is the
weakest: its formant motion is faint and needs another approach (vocoder carrier
or stronger resonators). Listening decides which experiments enter the score.

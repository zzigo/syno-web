# Provenance — Imago 2002 study

## Source sound

- File supplied by the composer: `02 ... Et Ainsi De Suite ... (1992).aif`
  (Jonty Harrison, *...et ainsi de suite...*, 1992), 19:27, 44.1 kHz, 16-bit stereo.
- Wishart took his *Imago* source from this piece (UYMP). Which clink he used is
  not documented; the fragment below is our choice, not a claim of identity.

## Extraction (2026-12-06)

1. Decoded to mono 48 kHz; onset detection by spectral flux (1024/256 STFT).
2. Candidates kept when isolated (≥ 8 dB above the preceding 200 ms), bright
   (centroid > 1.5 kHz) and loud enough (peak > −35 dBFS): 101 candidates.
3. Ten best by an isolation/brightness/tonality score were extracted to
   `output/imago-2002/candidates/` with a spectrogram contact sheet.
4. Chosen: candidate 04 at 38.683 s — a single strike whose partials keep
   ringing, unlike candidates 02/03/06/08 (rattles of repeated strikes).
5. Fragment: 38.676 s + 0.200 s, 2 ms fade in, 20 ms fade out, 48 kHz float:
   `output/imago-2002/clink-0.2s.wav`.

## Measurements of the fragment

| Partial (Hz) | Level (dB re strongest) | Note |
| --- | --- | --- |
| 1765.1 | −7.7 | beating pair: two glasses slightly detuned |
| 1779.8 | −4.9 | |
| 1864.0 | 0.0 | strongest partial |
| 3120.1 | −20.7 | |
| 3365.5 | −24.6 | |
| 87–142 | ≈ −19 | low room rumble, kept in the genome |

348 wavesets in 0.2 s; mean waveset 0.57 ms (≈ 1.7 kHz). Peak −8.9 dBFS.

## Rights

The fragment is a 0.2 s excerpt of a commercially published recording, used
for private study. It stays in the git-ignored `output/` folder and must not be
committed, bundled into `public/`, or deployed. A public version of the study
needs either the composer's permission or a self-recorded pair of glasses.

## Update 2026-12-06: Wishart's own clink

The composer's folder `Trevor Wishart` (Desktop) holds the sound examples of
Wishart, *Sound Composition* (2012). Disc 2, example 1 (`001_im_clink.wav`) is the
*Imago* source itself: active for 0.089 s, mono (L/R correlation 0.99999999).
Its partials (1762, 1861, 3120, 3356 Hz) match the fragment above (1765, 1864,
3120, 3365 Hz): the same glasses. A normalised cross-correlation against the
Harrison file peaks at 0.66 (6.30 s), so the exact occurrence was not found;
Wishart's copy may come from a different master or be processed. From now on the
genome is `output/imago-2002/clink-wishart-0.089s.wav` (223 wavesets, mean
0.40 ms). The 41 *Imago* examples are copied to
`output/imago-2002/wishart-examples/` for local study only.

## Update 2026-12-06: one public sample

Decision of the composer: a single neutral sample is published with syNo,
`public/samples/vidrio.wav` (0.089 s, 48 kHz 16-bit, no metadata), declared in
`public/samples/strudel.json`. Everything else — the Harrison file, the 41
Wishart examples, candidates and renders — stays local in `output/imago-2002/`.
The two listening rooms (`Imago-sala-de-escucha.syn`, `Imago-ejemplos-Wishart.syn`)
are not registered in the library; open them locally with Import or by dragging
the file into the editor. Only `Imago-genoma.syn` is published.

# Jean-Claude Risset · Mutations (1969)

Byscores and studies after Risset, not reconstructions.

Sources:

- **M5Live**, Music V live, by zzigo: <https://github.com/zzigo/m5live>
  The JCR513 score is `server/musicV/scores/cat513.txt`. Victor Lazzarini
  restored `IOS` as an interpolating oscillator from Risset's archive
  (*Fonds Risset*, PRISM).
- **Risset's Mutations**, a contemporary Praat study by Shai Cohen:
  <https://mashav.com/sha/praat/scripts/Risset's_Mutations.html>
  It documents the odd-polynomial, second-harmonic and seventh-Chebyshev
  mutation modes and explicitly states that it is *not* a reconstruction.
- **Sound Art Zone**, Jean-Claude Risset · *Mutations* (1969):
  <https://soundart.zone/jean-claude-risset-mutations-1969/>
- The IRCAM report *Hauteur et timbre des sons* (Rapport IRCAM 11) was
  referenced in the conversation but the PDF was not present at the given path.

These `.syn` files use the table carrier `T[harmonics](f0)` (IOS-like) and
`T[…](f0)::[...]` (table-modulated PM). They preserve the idea of a fixed
fundamental whose harmonic weights evolve; they are not transcriptions of the
tape part. `06-Risset-spectral-grating.syn` uses the onset prefix on table
carriers (`0.18T[1](220)'4`) to enter harmonics 180 ms apart, then in reverse.

**Levels and JCR513 timing.** The pieces use `v0>9>0` arches so each entry is
audible without a static low level. In JCR513 the original ten notes start at
`t = 0` with different phase offsets; syNo has no per-event phase control, so
the byscore enters them at 0–9 s with 2 s gates. Alternate entries use `o`/`::`;
the rest use plain table FM. That keeps the simultaneous shifter/phase worklets
and the phase-coherent sum under the browser's real-time budget.

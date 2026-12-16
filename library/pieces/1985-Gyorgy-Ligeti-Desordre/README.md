# Desordre pour piano

This syNo study follows Kunze's modal-step/talea model. It is an algorithmic study, not a complete transcription of Ligeti's score.

## Register correction, 2026-12-16

The original study emitted one held foreground note and rising passing eighths for each walk cell. Moving every modal origin up one octave was an incorrect repair: it also moved the passing material and still omitted the accented octave pair.

The opening printed in Figure 1 of [Callender, Complementary Collections in Ligeti's Désordre](https://cliftoncallender.com/img/pdfs/CallenderMCM2017.pdf) has right-hand B3+B4 and left-hand D#3+D#4, with C4/D4 and F#3/G#3 as the first passing notes. Kunze's octave enhancement similarly retains lower origins and emits a second sustained note at +12 semitones. The earlier monophonic foreground demonstration's B4/D#4 must not be mistaken for the origins of that fuller texture.

`rh` and `lh` each group the original walk/eighth-note layer with a parallel, explicitly written upper-octave layer. The upper layer uses existing pitched-sample note lists and per-note beat durations. Keeping both layers inside the same hand preserves their shared Score staff. All voices use `pno_`, inherit `pno=pno*r5`, and appear in Score. The upper lists must be kept in sync if the walk notes or talea are edited; the runtime adds no hidden doubling.

Verification: 2128 existing notes retained and 699 upper sustained notes added, for 2827 events. Every upper note matches its lower accent's onset and duration. Passing notes remain undoubled. The cycle remains 126.66666666666663 seconds at quarter=252. Regression tests verify opening pitches, the first passing eighth in each hand, all sustained octave pairs and complete Score coverage.

Remaining approximation: the passing layer uses deterministic rising steps, rather than the printed figurations or Kunze's random background; the later evolving foreground chord voicings are not transcribed. This version keeps octave doubling across the study. Accurate final-section voicings require a separate score comparison.

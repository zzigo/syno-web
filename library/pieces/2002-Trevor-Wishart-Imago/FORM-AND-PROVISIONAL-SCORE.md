# Imago — form map and provisional score

Status: provisional, 2026-12-06. Built from Wishart's own account, *Sound
Composition* (2012), chapter 11 "Imago", pp. 100–113, and the durations of its 41
sound examples (disc 2). The complete recording has not been analysed yet:
positions marked ≈ are estimates, only three time landmarks are stated by the
composer.

## What Wishart states

- Source: a single clink of two whisky glasses from Harrison's *...et ainsi de
  suite...*, under 1/10 s (example 1: 0.089 s, mono). The piece began as a
  one-minute birthday piece for Harrison (p. 101).
- A riposte to a composer friend who could not follow the logic of sound
  composition: musical logic as clear as a fugue's unfolding (p. 101).
- Precomposition: systematic exploration of the source; a simple motif — the
  clink rapidly repeated, rising (example 2) (pp. 101–102).
- Form: paragraphs, not always separated; gradual metamorphosis of the source
  leading to meta-events — waves, human voice, a "scrapyard gamelan"; large-scale
  repetitions as structural markers (p. 102).
- Landmarks: soft vibraphone-like bells at c. 7:13, "repeated" at c. 16:25
  (p. 102); recapitulation of the grand Fugu at c. 22:50 (p. 112). Total 25:36.

## Form map

| Time | Section | Content (Wishart) | Examples | Proposed syNo / W |
| --- | --- | --- | --- | --- |
| 0:00 | P1·1 exposition | clink, repetitions, rising motif; flat, no reverb | 4 | `W(glass)` · motif = `(W(glass)'0.09)5` rising by transposition |
| ≈0:15 | P1·2 | slower, rise-then-fall, stable pitches, circling in space | 8 | motif + `p:s0.25` circling (layer 1) |
| ≈0:30 | P1·3 | accelerando so fast it becomes a rising pitch; reverb | 9 | `'0.1>0.002` contraction · `r4` |
| ≈0:45 | P1·4 | repeated note spreading in pitch and space; spectral sequence pitch→harmony by inbetweening of waveset distortions; first Fugu | 10, 11, 13–16 | `W(glass)8:s` + `%0>100` inbetweening · fugu = `W<(glass)` then `W(glass)` |
| ≈1:30 | P1·5 cauldron | new attack-resonance spectra; the dipper (to drum and back), anacrusis of the whole piece | 12, 17, 18 | `W(glass):q` sequence · `W(glass)[1 2 3]` |
| ≈2:05 | P1·6 birds | tail slides in pitch → bird allusion; flock; smearing; two decelerating impulse streams filtered until plucked | 19, 20 | E20 sketch · `W(glass)~?6` flock · resonators `j` (layer 5) |
| ≈2:55 | P2 | click from waveset distortion; marble circling; fluttering tails (zigzag reading); pulse variants | 21–23 | `W?(glass)` zigzag · `p:s0.5` |
| ≈5:00 | gamelan emergence | click looping → funny gamelan → machine riff; later riff first | 24, 25 | `W(glass)uPEL[1 2 4]` · riff = `(W(glass)'0.05)16` |
| 7:13 | bells | very slow, soft vibraphone-like bells | 6, 7 | freeze (pending) · `W(glass)32` beads + stack `[1 2 4]` |
| ≈8:30 | middle | smudged dipper and gamelan behind the foreground; dipper comes into focus → machine riff | 26, 27 | blur (pending) · `%100>0` as un-smudging |
| ≈10:00 | gamelan apotheosis | octave-stacked gongs, pairs with slight delay, odd scale, layers in tempo ratios of 2 | 28–30 | E23 sketch · custom `u[…]` between tempered and equal · `d0.03` doubling |
| ≈12:00 | oracle | stretched clink → noise band; noise rises between waveset-distorted events; deep bell; shudder into reverberant abyss; vowel metamorphosis, different vowels L/R | 31–34 | `W(glass)64%100` noise band · `v:n1p:n1` shudder · vowels: lyric vocoder `l[...]:` or formant resonators |
| 16:25 | bells return | the bells "repeated" | 6, 7 | recall of 7:13 |
| ≈17:00 | fugu & sea | time contraction, gritty; falling sequence merging; extended fugu; bubbling; hyperactive texture; sea; fugu apotheosis widening to stereo | 35–40 | `W(glass)/3` contraction · E21 sketch · fugu stack `[1 2 4 8]` |
| ≈21:00 | coda | references to the cauldron | 17 | recall |
| 22:50 | grand Fugu recap | at the peak the texture drops; glide, tremolo, pure noise rising and circling "to the heavens" | 41 | fugu + `p:s0.3` + transpose up |
| ≈24:00 | recap & cadence | varied recapitulation of the opening phrase; final cadence | 4 | `W(glass)` · motif |
| 25:36 | end | | | |

## CDP processes named in the chapter and their syNo counterparts

| CDP process (Wishart) | What it does | syNo / W status |
| --- | --- | --- |
| zigzag | random back-and-forth reading of the tail | scrub steps with speeds `[0.6:1 0.4:-1 0.7:1]`; `W?` shuffle approximates |
| spectral freeze | sustain one spectral window | `!stretch=paul` with source ≈ 0.043 s: `s[@v glass:0[0~140'6]]` (inharmonic, start) or `[0.5~140'6]` (pitched, end); see `Imago-stretches.syn` |
| Radical: stack | transposed copies with synchronised attacks | parallel lines with `p~f:s` at the same onset (`:0.5`, `:1`, `:2`) |
| Mix inbetween | weighted mixes between two sounds | `%` and `>` interpolation |
| Distort: replace | waveset substitution (e.g. sinusoid) | `W(...):s` — implemented in the prototype |
| fugu (reverse + splice) | time-reversed copy spliced before the original | two calls: `W<(glass)` then `W(glass)` |
| varibank filters | pitched filter banks on noise impulses | resonators `j` (layer 5) |
| spectral blur | averaging spectral windows | pending; `%` is its time-domain cousin |
| shudder | time-randomised tremolo spread in stereo | `v:n1` plus `p:n1` (layer 1) |
| vowel filters | time-varying formant filters, text-driven | lyric vocoder or formant resonators |
| time contraction by mix | event entries moved closer | sequence step paths `'0.1>0.002` |

## Provisional score (proposed syntax, not executable)

```
!t[Imago · provisional study]
glass="clink-wishart-0.089s.wav"
motif=((W(glass)'0.09)5o1>1.5)
;p1
W(glass)'1 motif
;p1b
motif'0.2p:s0.25
;p1c
(W(glass)'0.1>0.002)24r4
;p1d
W(glass)8:s%0>100'12 W<(glass)'2 W(glass)'2
;cauldron
W(glass):q[1 2 3]'30 dipper=(W(glass)%0>100>0'3) dipper
;birds
W234(glass)/2o1.5 3uDOR~?4'50
;p2
W?(glass)p:s0.5'120
;gamelan
(W(glass)'0.05)16 W(glass)uPEL[1 2 4]'100
;bells
W(glass)32[1 2 4]v2r6'80
;middle
dipper%100>0'90
;apotheosis
W345(glass)uPEL[1 2 4]d0.03k2'120
;oracle
W(glass)64%100v:n1p:n1'90
;bells2
W(glass)32[1 2 4]v2r6'40
;sea
W456(glass)/3?%80~?3'180 W<(glass)[1 2 4 8]'30
;coda
W(glass):q'60
;fugu
W<(glass)[1 2 4 8]p:s0.3o1>4'70
;final
W(glass)'1 motif
```

The durations add up to about 25 minutes. They and the order of the middle
sections will be corrected against the full recording.

## Update: stretch in syNo (2026-12-06)

`!stretch=paul` and `!stretch=wsola` with scrub steps `pos~factor'hold` cover the
stretch family of the chapter: progressive stretch (example 5), spectral freeze
for the bells (example 6), attack-preserving stretch (attack at speed 1, tail
stretched), and stretch to a noise band (example 31). Limits on a 0.089 s genome:
Paulstretch shrinks its window when the source (hold/factor, clipped to the rest
of the file) is under 2048 samples, so freezes late in the clink lose resolution;
WSOLA copies without stretching when the source is under its 40 ms window.
`!stretch` sets the default; `p~pF` / `p~wF` choose Paulstretch or WSOLA for one
scrub step, so a freeze and a moderate stretch can share a voice.

## Paragraph 1 with the current syntax (2026-12-06)

`Imago-paragraph-1.syn` writes the six phrases with what syNo already has: scrub
speeds `p:s` transpose the clink (the rising motif is `0:1 0:1.06 0:1.12 …`),
`p~pF` freezes bells, `p:-1` reverses for the fugu, holds that shrink
geometrically turn the accelerando into pitch (phrase 3), pan paths make the motif
circle. It lasts 31 s against Wishart's 173 s: a condensed study, not a timing
match. Gaps it exposes, in order of musical weight:

1. Transposing a stretched step — done: `p~f:s` (e.g. `0~p140:2'6`), so frozen
   bells stack at octaves with synchronised attacks (CDP stack) in phrase 5.
2. Glissando inside a step — done: `p:s>e` linear, `p:s^e` exponential; the bird
   tail now slides (`0.35:1^1.9'0.3`) in phrase 6.
3. Randomness inside a scrub list — done: `?[a:b]` / `?[a b c]` for position,
   hold, stretch factor, speed and glide end, drawn per event and loop; every bird
   of the phrase 6 flock now differs.
4. Waveset inbetweening (`W … %`): the pitch-to-harmony sequence is a mix of
   transposed copies, not a waveset morph.

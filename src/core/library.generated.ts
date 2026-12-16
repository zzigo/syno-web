// Generated from library/*.syn by scripts/sync-library.mjs.
export const libraryStudies = [
  {
    "name": "01 · White belt · a piano of sound",
    "detail": "One letter sounds / pitch, volume, pan, onset / chance / echo / paths / colours / a melody",
    "file": "00-start/01-White-belt.syn",
    "code": "# WHITE BELT · a piano of sound\n# syNo is played like an instrument. Put the cursor on a line and press\n# alt+enter (or ctrl+alt+enter): that line sounds. Select several lines to play\n# them together. cmd+enter plays the whole page, one section after another;\n# cmd+. stops. \n!t[White belt · a piano of sound]\n;<the c4 of syNo>\n# One letter is a whole instrument: a sine at 440 Hz, average volume, one second.\ns\n;<a number is a pitch>\ns100\n;<letters are knobs>\n# v is volume (0–9), p is pan (−1 left … 1 right): 300 Hz, soft, left speaker.\ns300v.1p-1\n;<a number before is time>\n# The 1 in front delays it: the same sound, one second later.\n1s300v.1p-1\n;<chance>\n# ? draws a frequency, here at second 2. The draw is seeded: same score, same tone,\n# until you change the seed. Chance in syNo is written, not improvised.\n2s?\n;<an echo>\n# d is a delay: one repetition every second.\ns?d1\n;<a line in time>\n# > draws a path across the sound: the echo fades out.\ns?d1v1>0\n;<ping-pong>\n# Paths go anywhere: the echo shortens from 1 to 0.1 s while the sound\n# travels centre → right → centre.\ns?d1>.1p0>1>0\n;<five colours>\n# s sine, t triangle, a saw, q square, n2 pink noise. A space means together.\ns220 t220 a220 q220 n2\n;<duration and shape>\n# ' is duration. e0254 writes an envelope in four digits: attack, decay,\n# sustain, release.\ns220'4e0254\n;<glissando>\ns220>880'4\n;<filter and room>\n# f opens a filter from dark (0) to bright (9); r places it in a room.\na110f2>9'4r5\n;<a melody>\n# Brackets are a sequence; :n8 gives every cell an eighth note at 120 bpm.\ns[220 275 330 440 330 275]:n8\n",
    "category": "Start here"
  },
  {
    "name": "02 · Brown belt · scales, chords, rhythm",
    "detail": "Modes and Bohlen–Pierce / chord arps / euclid and talea / drums / struck body / voice / FM / modulation / chance",
    "file": "00-start/02-Brown-belt.syn",
    "code": "# BROWN BELT · scales, chords, rhythm and listening machines\n# Most languages ask you to choose: notes or frequencies, MIDI or audio, a\n# sequencer or a synthesiser. syNo writes all of them in one line, and every\n# line can still be played on its own (alt+enter).\n!t[Brown belt · scales, chords, rhythm]\n;<degrees in a mode>\n# u chooses a scale, o its root: n 1 3 5 8 are degrees of D Dorian on 110 Hz.\nuDOR o110 s[n 1 3 5 8 7 5 3 1]e0254:n8r2\n;<another tuning>\n# The same melody in Bohlen–Pierce: thirteen steps in a twelfth, no octave.\nuBPJ o110 s[n 1 3 5 8 7 5 3 1]e0254:n8r2\n;<chords and their arpeggio>\n# Chord symbols are pitches too; 'arp5l plays five notes per chord, 'bass its root.\ns[cm7 fm7 bb7 ebmaj7]'arp5l'n4 a[cm7 fm7 bb7 ebmaj7]'bass'n4v2\n;<euclid>\n# '[3,8]: three onsets spread over eight steps.\nuDOR o110 s[n 1 3 5 8]'[3,8]'n8v3\n;<talea>\n# A rhythm written as a picture: X accent, x note, . rest.\nuDOR o110 t[n 1 3 5 8]'[X x . x x .]'n2v3p0.3\n;<drums>\n# Standard drum names need no samples to be declared.\ns[bd ~ sd ~ bd sd ~ hh]:n8v3\n;<a struck body>\n# k is a physical model: a bronze key at 588 Hz, struck once.\nk588'3.2v3r3\n;<it sings>\n# l[...] is a voice. Its pitch follows the sequence after the colon.\nuDOR o110 l[the trees are singing and the forest keeps on growing]:s[n 1 3 5 8 7 5 3 1]v4'n4r4p-0.3>0.3\n;<FM>\n# : after the frequency is FM: the index grows from 0 to 8 and the sine turns metallic.\ns110:s110i0>8'6v3e0\n;<tremolo becomes timbre>\n# : after v moves the volume. Past 20 Hz the pulse is heard as a new pitch.\ns220v3:s0.5^60'12i3'12e0\n;<sometimes>\n# ?3[o+1] raises a cell an octave one time in three; ?2[...] echoes and pans it.\ns[220 330 ~ 440 330 ~ 275 ~]?3[o+1]?2[d.2p-0.7]v3:n8r2\n;<thirty-two grains>\n# ( )32 repeats; every repetition draws its own volume, filter, pan and length.\n(n2v?[.2:.8]f?[2:8]p?e0254'?[.1:.4]~?3)32\n",
    "category": "Start here"
  },
  {
    "name": "03 · Black belt · grows, listens, illudes",
    "detail": "L-system / growth / forest / formulas / Shepard descent / a clink made bell / clink flock / everything moving / feedback / Hydra",
    "file": "00-start/03-Black-belt.syn",
    "code": "# BLACK BELT · notation that grows, listens and illudes\n# Here syNo stops being a score and becomes an instrument that makes instruments:\n# phrases that grow like plants, controls driven by functions, perceptual\n# illusions, a recorded clink turned into a bell, a circuit that feeds itself.\n# Each line still plays alone: it carries its own tuning and samples.\n# cmd+enter plays the whole belt (about two minutes).\n!t[Black belt · grows, listens, illudes]\n;<a rewriting tree>\n# An L-system: every F becomes F[+F]F[-F]F, three times; each branch is a breath of noise.\nbark=(n2v0>0.3>0'0.3f3>7'0.3e0'0.3) L322:F F>F[+F]F[-F]F @F=bark\n;<a phrase that grows>\n# G grows the phrase like a phyllotaxis: 32 nodes, each a variation in pitch and time.\n# Naming it (bloom=) keeps the growth inside the name.\nuJMA o110 bloom=(G N32 U0.08 D1 s110v3e0254'0.32 t220v1e0153'0.16) bloom\n;<a forest>\n# Three growth species, each with its own sound body, share one clearing.\ncanopy=(G N24 U0.06 D0.85 s110:t27.5i0.2>4'0.42v0>0.7>0'0.42e0p-0.7r3h0.3>1'0.42'0.42) roots=(K N24 U0.12 D1.1 n3v0>0.32>0'0.55e0f2>5'0.55p0r2h3>0.4'0.55'0.55) canopy roots\n;<functions instead of notes>\n# [=...] are formulas: $n counts the events, $u runs from 0 to 1 inside each one.\n(s[=220+20sin($n*.3)+15cos($n*.7)]v[=.7sin(pi*$u)]p[=.6sin($n*.2)]e0'.3)40\n;<the endless descent>\n# A Shepard–Risset glissando: six falls of five octaves, each entering 3.33 s after the\n# last, loud in the middle and silent at both ends. The ear follows the fall, never the floor.\nfall=(s3520^55'20v0>0.2>1.5>3>1.5>0.2>0'20e0) fall 3.33fall 6.67fall 10fall 13.33fall 16.67fall\n;<one clink, three bells>\n# 0.089 s of two glasses (Wishart, Imago), frozen 140 times with Paulstretch and\n# transposed an octave down, at pitch, an octave up: a bell made of a clink.\n@v = /samples s[@v glass:0[0~p140:0.5'5]]'5v4r5p-0.5 s[@v glass:0[0~p140'5]]'5v3r5 s[@v glass:0[0~p140:2'5]]'5v2r5p0.5\n;<a flock of clinks>\n# Every repetition reads the glass from a drawn position, at a drawn speed that glides.\n@v = /samples (s[@v glass:0[?[0.3:0.45]:?[0.9:1.12]^?[1.6:2.1]'?[0.15:0.35]]]'0.6v4p?r3~?3)16\n;<everything moves>\n# One sine. Its FM index rises; its volume trembles faster and faster; its filter\n# jumps on a clock that accelerates; it orbits; its room breathes.\ns110:s110i0>8'12v3:s0.5^40'12i3f5:n1:q2^20'12i3p:t0.1r3:s0.2i2'12\n;<a circuit that feeds itself>\n# { } sends a short sound into a feedback loop: g is the gain, f the filter inside.\n{s220v3e0254'0.15}g0.6f8v4'4\n;<accented chance>\n# Drums whose cells are drawn, echoed and transposed by their own probabilities.\ns[bd sn.d.2 hh cb]'[(x [x. ?])2]?4[d0.24p-0.75]?2[o*1.5r5]v3.2\n;<sound and image>\n# h[...] is Hydra: the image reads the same score ($o follows the onsets).\n!vh h[osc(18 .04 1.4).kaleid(5).scale($o*.7+1).color(.8 .4 $o+.3).out()] s[220 330 ~ 440 330 ~ 275 ~]v3e0254:n8r2\n",
    "category": "Start here"
  },
  {
    "name": "01 · Parallel FM",
    "detail": "Two modulators summed into one carrier · analysis",
    "file": "pieces/1977-John-Chowning-Stria/examples/01-Parallel-FM.syn",
    "code": "# 1977-STRIA · STUDY 01 · PARALLEL FM — analytical demonstration\n# A carrier can be frequency-modulated by several independent modulators at\n# once. Their instantaneous deviations are SUMMED into the same carrier\n# frequency: one oscillator graph, not two modulated carriers mixed afterwards.\n!t[Parallel FM · Stria study 01]\n!b60\n#cascade (available before this work): carrier ← 1618\ns1000:s1618i2v2'4\n#parallel (Stria): 1618 and 2618 both modulate 1000\ns1000:[s1618i2 s2618i1]v2'4\n",
    "category": "Pieces",
    "group": "1977 John Chowning Stria",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "02 · Nested FM",
    "detail": "Colon cascades inside a parallel group · five oscillators",
    "file": "pieces/1977-John-Chowning-Stria/examples/02-Nested-FM.syn",
    "code": "# 1977-STRIA · STUDY 02 · NESTED FM — analytical demonstration\n# Colon inside a parallel group keeps cascade semantics: each new operator\n# modulates the frequency of the previous oscillator, not the carrier.\n!t[Nested FM · Stria study 02]\n!b60\n#five oscillators: 1000 ← 1618 ← 618, plus 2618\ns1000:[s1618i2:s618i3 s2618i1]v2'6\n#five oscillators: 1000 ← 1618, and 1000 ← 2618 ← {618, 382}\ns1000:[s1618i2 s2618:[s618i1 s382i2]i1]v2'6\n",
    "category": "Pieces",
    "group": "1977 John Chowning Stria",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "03 · Golden spectrum",
    "detail": "uGOL9 / uGOL18 pseudo-octave · two golden modulators on 550 Hz",
    "file": "pieces/1977-John-Chowning-Stria/examples/03-Golden-Spectrum.syn",
    "code": "# 1977-STRIA · STUDY 03 · GOLDEN SPECTRUM — analytical demonstration\n# uGOL9/uGOL18 divide the golden pseudo-octave phi = (1+sqrt5)/2 into nine\n# or eighteen equal steps. Frequencies are NOT requantized to 12-EDO.\n!t[Golden spectrum · nine and eighteen divisions]\nuGOL9\no1000\ns[n 1 2 3 5 8 9]v1.4'n2\n#compare the finer grid: comment the line above, then uncomment these two\n# uGOL18\n# s[n 1 2 5 10 13 18]v1.4'n2\n#two golden modulators on 550 Hz: 550*phi and 550*phi^2\ns550:[s889.919i1 s1439.919i0.6]v2.5'8r3\n",
    "category": "Pieces",
    "group": "1977 John Chowning Stria",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "04 · GEN time warping",
    "detail": "[func;attack,decay] LINEN pointer and an arbitrary pointer function",
    "file": "pieces/1977-John-Chowning-Stria/examples/04-GEN-Time-Warp.syn",
    "code": "# 1977-STRIA · STUDY 04 · GEN TIME WARPING — analytical demonstration\n# A GEN table has no duration of its own: its shape and the time spent reading\n# it are independent. [name;attack,decay] uses the four-region LINEN pointer of\n# Dahan's reconstruction (0→.25→.5→.75→1); [name;pointer] supplies any pointer.\n!t[GEN time warping · shape and reading time]\nenv=[0:0 .25:.33 .5:1 .75:.33 1:0]\n#linear reading across the whole gate\ns220v3[env]'12.319\n#attack 2.435 s, decay 5.17 s, the rest distributes the middle regions\ns220v3[env;2.435,5.17]'12.319\n#an arbitrary breakpoint pointer: output(t) = env(pointer(t))\npointer=[0:0 .2:.75 .55:.25 1:1]\ns220v3[env;pointer]'12.319\n",
    "category": "Pieces",
    "group": "1977 John Chowning Stria",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "05 · Frequency skew",
    "detail": "One multiplier moves the whole FM graph · contrast with carrier vibrato",
    "file": "pieces/1977-John-Chowning-Stria/examples/05-Frequency-Skew.syn",
    "code": "# 1977-STRIA · STUDY 05 · FREQUENCY SKEW — analytical demonstration\n# S applies ONE multiplier 1 + amount*function(t) to every oscillator of the\n# graph, so the relative FM ratios stay fixed while the whole spectrum moves.\n!t[Frequency skew · the whole graph moves]\nskewf=[0:-.5 .2:.04 .4:.08 .6:.01 1:.03]\n#unskewed reference\ns1000:[s2618i2 s1618i1]v2.2'12\n#skewed: all three frequencies multiplied by 1 + .016*skewf(t)\ns1000:[s2618i2 s1618i1]%.016[skewf]v2.2'12\n#contrast: a path on the carrier alone changes the FM ratio instead\ns1000>1054.9>1000:[s2618i2 s1618i1]v2.2'12\n",
    "category": "Pieces",
    "group": "1977 John Chowning Stria",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "06 · T466-1 reference",
    "detail": "Baudouin Table 3 element · documented mapping · four raw gains",
    "file": "pieces/1977-John-Chowning-Stria/examples/06-T466-Reference.syn",
    "code": "# 1977-STRIA · STUDY 06 · T466-1 — historical reference element\n# The first element of section T466 as published by Olivier Baudouin\n# (CMJ 31(3), 2007, Table 3, p. 80) and reproduced by the first T466 event of\n# Kevin Dahan's 2010 Csound revision (line 435: local begin 0, duration\n# 12.3189 s). Values are the published ones, not a transcription of T0.SCR.\n# Calibration used by tools/import-csound.mjs: v = amp × distance / 100 and\n# r = 9 × reverb; channel gains are raw p[o] values on the 0–9 scale.\n# GEN shapes below are Dahan's effective f2, f3, f4 and f6 tables (f6 is\n# post-normalised by Csound: the printed argument −0.5 is −1 at run time).\n!t[T466-1 · historical reference element]\n!spk[[1 -1 0 -1] [2 1 0 -1] [3 1 0 1] [4 -1 0 1]]\nampf=[0:0 0.25:0.33 0.5:1 0.75:0.33 1:0]\niaf=[0:1 0.127807617:0.543 0.32019043:0.367 0.770812988:0.2037 0.849182129:0.0845 1:0]\nibf=[0:1 0.091552734:0.4 0.152587891:0.2 0.196533203:0.15 0.257568359:0.08 0.333496094:0 1:0]\nskewf=[0:-1 0.199938969:0.08 0.399877937:0.16 0.599816906:0.02 0.999694843:0.06 1:0]\n# Fc 1000 · FmA 2618 · ia 0.256→1.023 · FmB 1618 · ib 0→3.023\n# attack 2.435 · decay 5.17 · skew 0.016 · distance 0.25 · reverb 0.05\n# channels FL .980 / FR .200 / RR 0 / RL 0 → 8.82 / 1.8 / 0 / 0\n# v = 309.224 × 0.25 / 100 = 0.773061\n0s1000:[s2618i0.256>1.023[iaf;2.435,5.17] s1618i0>3.023[ibf;2.435,5.17]]%.016[skewf;2.435,5.17]v0.773061[ampf;2.435,5.17]p[o8.82 1.8 0 0]'12.319r0.45\n",
    "category": "Pieces",
    "group": "1977 John Chowning Stria",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "07 · Quadraphony",
    "detail": "Four independent output gains · historical FL/FR/RR/RL values",
    "file": "pieces/1977-John-Chowning-Stria/examples/07-Quadraphony.syn",
    "code": "# 1977-STRIA · STUDY 07 · QUADRAPHONIC ROUTING — analytical demonstration\n# Four independent output gains, in !spk row order. The historical gains of\n# T466-1 are FL .980, FR .200, RR 0, RL 0; raw p[o ...] gains are 0–9 with\n# 9 = unity, so .980 -> 8.82 and .200 -> 1.8.\n!spk[[1 -1 0 -1] [2 1 0 -1] [3 1 0 1] [4 -1 0 1]]\n!t[Quadraphonic routing · four independent gains]\n!b60\n#front pair\ns1000:[s2618i2 s1618i1]p[o8.82 1.8 0 0]v2'8\n#mirrored to the rear pair\n2.5s1000:[s1618i2 s2618i1]p[o0 0 8.82 1.8]v2'8\n# Delete the !spk line and both p[...] vectors to hear the voices in stereo.\n",
    "category": "Pieces",
    "group": "1977 John Chowning Stria",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "08 · Recursive event",
    "detail": "EVENT2 relationships as an L-system · not the recovered SAIL source",
    "file": "pieces/1977-John-Chowning-Stria/examples/08-Recursive-Event.syn",
    "code": "# 1977-STRIA · STUDY 08 · RECURSIVE EVENT — original analytical study\n# EVENT2's documented behaviour: children inherit the parent onset, contract\n# duration, start from the parent frequency and stay inside one golden\n# pseudo-octave; the recovered MEM files use recursion limits 0 or 1.\n# This is an L-system demonstration of those RELATIONSHIPS, not the recovered\n# SAIL procedure (COMP.SAI and the .MEM files remain missing).\n!vl\n!t[Recursive event · contraction inside one golden pseudo-octave]\ncell=s*:s*i*v*p*e0'*\nL212:F F>F[+F]F @F=cell$depth[1000:1618],$depth[1618:2618],$depth[1:8],$len[.5:3],$x[-.6:.6],$len[.25:1.2]\n",
    "category": "Pieces",
    "group": "1977 John Chowning Stria",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "09 · Historical reverb",
    "detail": "Send structure and section timing · topology not reproduced",
    "file": "pieces/1977-John-Chowning-Stria/examples/09-Historical-Reverb.syn",
    "code": "# 1977-STRIA · STUDY 09 · HISTORICAL REVERB — analysis and approximation\n# The 2010 reference uses three serial all-pass stages, four parallel comb\n# filters and four modulated vdelay output lines, with per-section reverb\n# calls. syNo's reverb is a shared convolution send, so this study reproduces\n# the SEND STRUCTURE (dry distance, four channel gains, one common tail,\n# section-dependent decay) and not the historical topology.\n!spk[[1 -1 0 -1] [2 1 0 -1] [3 1 0 1] [4 -1 0 1]]\n!t[Historical reverb · send structure and section timing]\n#T0 · 9 s room\ns1000:[s2618i2 s1618i1]p[o8.82 1.8 0 0]r5,9v2'6\n#T286 · delayed tails from the lower synthesis rate (documented artifact)\ns1000:[s1618i2 s2618i1]p[o8.82 1.8 0 0]r5,12v2'6\n",
    "category": "Pieces",
    "group": "1977 John Chowning Stria",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "10 · Stereo fallback",
    "detail": "The same two golden modulators without a speaker layout",
    "file": "pieces/1977-John-Chowning-Stria/examples/10-Quadraphony-stereo.syn",
    "code": "# 1977-STRIA · STUDY 10 · STEREO FALLBACK — analytical demonstration\n# The same two golden modulators without !spk: a stereo instrument.\n!t[Stereo fallback · no speaker layout]\ns1000:[s1618i2 s2618i1]p-0.6v2'4\n1s1000:[s2618i2 s1618i1]p0.6v2'4\n",
    "category": "Pieces",
    "group": "1977 John Chowning Stria",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "After I · original syNo study",
    "detail": "Original procedural study / pure sine spectra / 42 s / not a score reconstruction",
    "file": "pieces/1953-1954-Karlheinz-Stockhausen-Elektronische-Studien/After-Studie-I.syn",
    "code": "# AFTER STUDIE I / original procedural miniature / 42 seconds / Loop OFF.\n# Reference: Stockhausen, Studie I (1953), programme note published by IRCAM.\n# Individual sine frequencies, levels, attacks and lifetimes compose each spectrum.\n# This is a new event schedule, NOT a transcription or the original recording.\n# Source/provenance: docs/60-historical-studies.md in the development repository.\n# Every line is one independently shaped pure sine; no FM or borrowed score data.\n\n# SPECTRUM 01 / 3 independent sine components.\n0s211v0'0.12>1.9'1.33>0'0.25e0p0\n0.017s293v0'0.139>1.2'1.1965>0'0.271e0p0\n0.034s419v0'0.158>0.75'1.063>0'0.292e0p0\n\n# SPECTRUM 02 / 4 independent sine components.\n2.3s137v0'0.12>1.2'2.03>0'0.25e0p0\n2.317s349v0'0.139>1.7'1.858>0'0.271e0p0\n2.334s521v0'0.158>0.8'1.686>0'0.292e0p0\n2.351s733v0'0.177>0.5'1.514>0'0.313e0p0\n\n# SPECTRUM 03 / 2 independent sine components.\n6s463v0'0.12>1.9'0.73>0'0.25e0p0\n6.017s619v0'0.139>1.3'0.6295>0'0.271e0p0\n\n# SPECTRUM 04 / 5 independent sine components.\n8s173v0'0.12>1.5'2.83>0'0.25e0p0\n8.017s277v0'0.139>1.1'2.614>0'0.271e0p0\n8.034s443v0'0.158>0.8'2.398>0'0.292e0p0\n8.051s709v0'0.177>0.6'2.182>0'0.313e0p0\n8.068s1133v0'0.196>0.4'1.966>0'0.334e0p0\n\n# SPECTRUM 05 / 3 independent sine components.\n12.5s317v0'0.12>1.7'1.23>0'0.25e0p0\n12.517s503v0'0.139>1.2'1.102>0'0.271e0p0\n12.534s797v0'0.158>0.7'0.974>0'0.292e0p0\n\n# SPECTRUM 06 / 4 independent sine components.\n15s109v0'0.12>1.5'2.33>0'0.25e0p0\n15.017s233v0'0.139>1.2'2.1415>0'0.271e0p0\n15.034s487v0'0.158>0.9'1.953>0'0.292e0p0\n15.051s977v0'0.177>0.6'1.7645>0'0.313e0p0\n\n# SPECTRUM 07 / 6 independent sine components.\n19s223v0'0.12>1.6'2.93>0'0.25e0p0\n19.017s367v0'0.139>1.2'2.7085>0'0.271e0p0\n19.034s601v0'0.158>0.9'2.487>0'0.292e0p0\n19.051s983v0'0.177>0.7'2.2655>0'0.313e0p0\n19.068s1609v0'0.196>0.5'2.044>0'0.334e0p0\n19.085s2633v0'0.215>0.3'1.8225>0'0.355e0p0\n\n# SPECTRUM 08 / 2 independent sine components.\n23.5s569v0'0.12>2'0.44>0'0.24e0p0\n23.517s887v0'0.139>1'0.3902>0'0.2268e0p0\n\n# SPECTRUM 09 / 3 independent sine components.\n26s149v0'0.12>1.6'1.83>0'0.25e0p0\n26.017s383v0'0.139>1.1'1.669>0'0.271e0p0\n26.034s991v0'0.158>0.7'1.508>0'0.292e0p0\n\n# SPECTRUM 10 / 5 independent sine components.\n30s197v0'0.12>1.8'3.23>0'0.25e0p0\n30.017s311v0'0.139>1.3'2.992>0'0.271e0p0\n30.034s491v0'0.158>0.9'2.754>0'0.292e0p0\n30.051s773v0'0.177>0.6'2.516>0'0.313e0p0\n30.068s1217v0'0.196>0.4'2.278>0'0.334e0p0\n\n# SPECTRUM 11 / 4 independent sine components.\n35s421v0'0.12>1.5'1.33>0'0.25e0p0\n35.017s673v0'0.139>1.1'1.1965>0'0.271e0p0\n35.034s1069v0'0.158>0.7'1.063>0'0.292e0p0\n35.051s1699v0'0.177>0.4'0.9295>0'0.313e0p0\n\n# SPECTRUM 12 / 3 independent sine components.\n38s157v0'0.12>1.7'3.63>0'0.25e0p0\n38s397v0'0.139>1.1'3.59>0'0.271e0p0\n38s1003v0'0.158>0.6'3.55>0'0.292e0p0\n\n",
    "category": "Pieces",
    "group": "1953-1954 Karlheinz Stockhausen Elektronische Studien",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "After II · original syNo study",
    "detail": "Five-tone mixtures / hear only the chamber tail / original schedule",
    "file": "pieces/1953-1954-Karlheinz-Stockhausen-Elektronische-Studien/After-Studie-II.syn",
    "code": "# AFTER STUDIE II / five-tone tape apparatus / original procedural miniature.\n# Reference: the instrument-construction research of Antonio de Sousa Dias.\n# https://github.com/asousadias/Stockhausen_ElektronischStudie2_1954\n# This is NOT his score excerpt and NOT a complete reconstruction of Studie II.\n# Frequencies derive independently from 100 * 5^(k/25); five mixture widths.\n# Five 55.5 ms sine slices excite a reverb; every dry slice ends at 277.5 ms.\n# Each output contour remains exactly ZERO through at least 350 ms.\n# Consequently only the chamber tail is heard. Reverb is the material, not decoration.\n# syNo r9 uses its existing synthetic 6.65 s stereo IR, not the historical 10 s chamber.\n# New onsets, envelopes and object order below are composed for this syNo miniature.\n# Loop OFF. Source/provenance: docs/60-historical-studies.md.\n\n# Exact absolute-frequency table: one definition, one-based n positions.\nu[f 100 106.649494 113.741146 121.304357 129.370483 137.972966 147.147471 156.932033 167.36722 178.496293 190.365394 203.02373 216.523781 230.921517 246.27663 262.65278 280.117862 298.744283 318.609267 339.795172 362.389832 386.486923 412.186348 439.594656 468.825477 500 533.247471 568.705731 606.521786 646.852417 689.864831 735.737353 784.660166 836.836098 892.481466 951.826969 1015.11865 1082.6189 1154.60759 1231.38315 1313.2639 1400.58931 1493.72141 1593.04633 1698.97586 1811.94916 1932.43461 2060.93174 2197.97328 2344.12739 2500 2666.23736 2843.52865 3032.60893 3234.26208 3449.32415 3678.68676 3923.30083 4184.18049 4462.40733 4759.13485 5075.59324 5413.09452 5773.03793 6156.91575 6566.31951 7002.94655 7468.60707 7965.23167 8494.87929 9059.7458 9662.17307 10304.6587 10989.8664 11720.6369 12500 13331.1868 14217.6433 15163.0446 16171.3104 17246.6208]\n\nshort=({\n s[n*]v0'0.003>2.4'0.0495>0'0.003e0p0:0.0555\n 0.0555s[n*]v0'0.003>2.4'0.0495>0'0.003e0p0:0.0555\n 0.111s[n*]v0'0.003>2.4'0.0495>0'0.003e0p0:0.0555\n 0.1665s[n*]v0'0.003>2.4'0.0495>0'0.003e0p0:0.0555\n 0.222s[n*]v0'0.003>2.4'0.0495>0'0.003e0p0:0.0555\n}r9v0>0>*>*>0'1.4)\n\nmiddle=({\n s[n*]v0'0.003>2.4'0.0495>0'0.003e0p0:0.0555\n 0.0555s[n*]v0'0.003>2.4'0.0495>0'0.003e0p0:0.0555\n 0.111s[n*]v0'0.003>2.4'0.0495>0'0.003e0p0:0.0555\n 0.1665s[n*]v0'0.003>2.4'0.0495>0'0.003e0p0:0.0555\n 0.222s[n*]v0'0.003>2.4'0.0495>0'0.003e0p0:0.0555\n}r9v0>0>*>*>0'2)\n\nlong=({\n s[n*]v0'0.003>2.4'0.0495>0'0.003e0p0:0.0555\n 0.0555s[n*]v0'0.003>2.4'0.0495>0'0.003e0p0:0.0555\n 0.111s[n*]v0'0.003>2.4'0.0495>0'0.003e0p0:0.0555\n 0.1665s[n*]v0'0.003>2.4'0.0495>0'0.003e0p0:0.0555\n 0.222s[n*]v0'0.003>2.4'0.0495>0'0.003e0p0:0.0555\n}r9v0>0>*>*>0'2.8)\n\n# Five families, two/three widths alternating; every cell has five sine slices.\n# Function arguments: five Hz-table positions, then two output-envelope levels.\n\n# OBJECT 01 / lattice step 9, mixture spacing 1.\nshort10,11,12,13,14,4.8,1.2\n;0.35\n# OBJECT 02 / lattice step 24, mixture spacing 1.\nlong25,26,27,28,29,1.1,4.5\n;0.8\n# OBJECT 03 / lattice step 15, mixture spacing 1.\nmiddle16,17,18,19,20,3.5,0.8\n;0.15\n# OBJECT 04 / lattice step 32, mixture spacing 3.\nshort33,36,39,42,45,1.1,4.5\n;0.55\n# OBJECT 05 / lattice step 20, mixture spacing 3.\nlong21,24,27,30,33,3.5,0.8\n;0.25\n# OBJECT 06 / lattice step 27, mixture spacing 3.\nmiddle28,31,34,37,40,4.8,1.2\n;0.35\n# OBJECT 07 / lattice step 12, mixture spacing 5.\nshort13,18,23,28,33,3.5,0.8\n;0.8\n# OBJECT 08 / lattice step 35, mixture spacing 5.\nlong36,41,46,51,56,4.8,1.2\n;0.15\n# OBJECT 09 / lattice step 22, mixture spacing 5.\nmiddle23,28,33,38,43,1.1,4.5\n;0.55\n# OBJECT 10 / lattice step 17, mixture spacing 2.\nshort18,20,22,24,26,4.8,1.2\n;0.25\n# OBJECT 11 / lattice step 30, mixture spacing 2.\nlong31,33,35,37,39,1.1,4.5\n;0.35\n# OBJECT 12 / lattice step 11, mixture spacing 2.\nmiddle12,14,16,18,20,3.5,0.8\n;0.8\n# OBJECT 13 / lattice step 26, mixture spacing 4.\nshort27,31,35,39,43,1.1,4.5\n;0.15\n# OBJECT 14 / lattice step 18, mixture spacing 4.\nlong19,23,27,31,35,3.5,0.8\n;0.55\n# OBJECT 15 / lattice step 33, mixture spacing 4.\nmiddle34,38,42,46,50,4.8,1.2\n",
    "category": "Pieces",
    "group": "1953-1954 Karlheinz Stockhausen Elektronische Studien",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "Cancion integrada · song architecture",
    "detail": "120 BPM / 80 bars / verse-chorus-solo / chords, voice, lead and electronic layers",
    "file": "pieces/2026-syNo-Cancion-integrada/Cancion-integrada.syn",
    "code": "# CANCION INTEGRADA — song architecture study with daring chromatic harmony in syNo.\n# 120 BPM / 80 bars / 160 seconds (2:40) / Loop OFF.\n# Classical form: INTRO (8b) -> VERSE (16b) -> CHORUS (16b) -> SOLO (16b) -> CHORUS (16b) -> OUTRO (8b).\n# Demonstrates the integration of:\n# 1. CHORDS [c ...]: chromatic, non-functional harmony with 2-hand Alberti arpeggiation (LH octave 3, RH octave 4).\n# 2. VOICE l_[...]: sung melody over the harmony with yellow subtitles (l_) and 16-band vocoder mix (w).\n# 3. LEAD SYNTH (): expressive articulated lines with filter sweeps and modal intervals.\n# 4. DRUMS & BASS: modular rhythm section organized per bar.\n# 5. ELECTRONIC EFFECTS: risers, glitches and feedback chambers in parallel buses.\n# 6. SECTIONS (;): exact temporal advancement across musical scenes.\n!t[Cancion integrada · Song architecture]\n!b120\n\n# ==============================================================================\n# LAYER 1: DRUMS AND PERCUSSION (each pattern fills 1 bar of 4/4 = 2.0s at 120 BPM)\n# ==============================================================================\nkick=(s65>42'0.09v3.8e0093'n4p0)\nsnare=(n[~ 1 ~ 1]v1.1e0082:n4f7p-0.1r1.5)\nhats=(n[1 ~ 1 ~ 1 ~ 1 ~]v0.32e0001:n8f9p0.3r1)\ngroove=(\n kick\n snare\n hats\n)\n\n# ==============================================================================\n# LAYER 2: CHROMATIC BASS LINES (sub/saw filtered synth, 1 bar of 4/4)\n# ==============================================================================\nbassVerse=(a[77.8 ~ 73.4 ~ 68.9 ~ 68.9 ~]v1.2e0162:n8f2.5>5p-0.15)\nbassChorus=(q[77.8 77.8 ~ 55 68.9 68.9 ~ 65.4]v1.1e0162:n8f3>6p-0.1)\n\n# ==============================================================================\n# LAYER 3: CHROMATIC & ALTERED HARMONY (2-hand Alberti piano, 4 chords = 4 bars = 8.0s)\n# ==============================================================================\nintroChords=se1322[c f#4 a2 e6/g# g.#11]v0.8r3'alberti\nverseChords=se1322[c b/d# d.#11 c#4 c#]v0.85r3'alberti\nchorusChords=se1322[c eb7+ a7#11 f#m7/c# c+f#]v0.95r3'alberti\nsoloChords=se1322[c dm7+eb ab7#9#5 bm11 e7b9]v0.9r3'alberti\noutroChords=se1322[c g.#11 d.#11 c#4 c#]v0.75r4'alberti\n\n# ==============================================================================\n# LAYER 4: ELECTRONIC EFFECTS & SOUND DESIGN\n# ==============================================================================\n# 4-bar riser (16 beats = 8.0s) to build anticipation for drops and solos:\nriser=(n1v0'b15>0.6'0>0'b1f2>8'b16e0p-0.6>0.6'b16)\n# High-frequency chirp and microtonal noise glitches (1 bar):\nglitch=(0.75n1v0.55e0011'0.03f8.5p-0.75'0.03 1.85s1200>90'0.06v1.4e0051'0.06p0.6r2)\nglitchTwo=(0.25n1v0.45e0011'0.04f9p0.8'0.04 1.5s1800>110'0.05v1.2e0051'0.05p-0.5r3)\n# Electronic microdelay feedback chamber:\nelectronicChamber=({n2v0.02'0.05e0}g1.02d0.015f6v0.4'b16)\n\n# ==============================================================================\n# LAYER 5: LEAD SOLO SYNTH (melodic statements and fills, 4 bars = 8.0s)\n# ==============================================================================\nsoloLeadA=( o110 a[n 5 8 11 14 17 14 11 8 6 9 12 15 18 15 12 9 7 10 13 16 19 16 13 10 8 11 14 17 20 17 14 11]v0.8e0283:n8f4>8p0.35d0.25r2)\nsoloLeadB=( o110 t[n 11 14 17 20 23 20 17 14 12 15 18 21 24 21 18 15 13 16 19 22 25 22 19 16 14 17 20 23 26 23 20 17]:s110i0.5>2.5v0.75e0193:n8f5>9p-0.35d0.25r3)\nsoloFill=( o110 a[n ~ ~ ~ ~ 14 17 20 23 20 17 14 ~ ~ ~ ~]v0.65e0283:n8f5>8p0.4d0.2r2)\n\n# ==============================================================================\n# LAYER 6: VOICE (English phrases over chord roots, 4 bars per phrase = 8.0s)\n# ==============================================================================\nverseOneA=( l_[The wind brings shadows through the silent air.]:s[185 220 277 370 330 277 220 185]w2>5v3'n2r3)\nverseOneB=( l_[a waking cadence where the waters flare.]:s[208 247 330 392 370 294 247 196]w3>6v3'n2r3)\nverseTwoA=( l_[Our steps are charting every hidden sign,]:s[156 247 294 370 330 294 220 185]w2>5v3'n2r3)\nverseTwoB=( l_[as distance falters on the borderline.]:s[139 220 277 370 330 277 220 139]w4>2v3'n2r3)\n\nchorusOneA=( l_[Sing through the arches, cross the open sky,]:a[311 392 466 587 440 370 330 277]w2>7v3.5'n4r2)\nchorusOneB=( l_[unlock the doorways where the futures lie.]:s[277 370 440 554 523 440 370 262]w3>5v3.5'n4r2)\n\noutroVoiceA=( l_[Now falls the echo in the quiet stone.]:s[196 147 139 123 139 147 139 110]w4>1v3'n2r4)\noutroVoiceB=(l_[Only the light remains alone.]v2'8r4)\n\n# ==============================================================================\n# SECTION ASSEMBLIES (each section lasts its exact number of bars)\n# ==============================================================================\n\n# 01 INTRO (8 bars = 16.0s): harmonic atmosphere, light pulse and glitch spark.\nintro=({\n (introChords)2\n (hats glitch)4\n (soloFill)4\n}f4>8r2)\n\n# 02 VERSE (16 bars = 32.0s): bass enters, vocal narrative unfolds over chromatic motion.\nverse=({\n (verseChords)4\n ((groove bassVerse)16)\n (verseOneA ; verseOneB ; verseTwoA ; verseTwoB)\n}f6r1.5)\n\n# 03 CHORUS (16 bars = 32.0s): harmonic bloom with tritone alterations and vocal call.\nchorus=({\n (chorusChords)4\n ((groove bassChorus)16)\n (chorusOneA ; chorusOneB ; chorusOneA ; chorusOneB)\n (soloFill)8\n}f8r2)\n\n# 04 SOLO (16 bars = 32.0s): lead synth statements across altered dominant chords.\nsolo=({\n (soloChords)4\n ((groove bassVerse)16)\n (soloLeadA ; soloLeadB ; soloLeadA ; soloLeadB)\n (riser ; glitch ; riser ; glitchTwo)\n electronicChamber\n}f7>9r2.5)\n\n# 05 FINAL CHORUS (16 bars = 32.0s): all layers unified in full polyphonic climax.\nchorusfinal=({\n (chorusChords)4\n ((groove bassChorus)16)\n (chorusOneA ; chorusOneB ; chorusOneA ; chorusOneB)\n (soloLeadB ; soloLeadA)\n (glitch)8\n}f8.5r2)\n\n# 06 OUTRO (8 bars = 16.0s): chromatic resolution, falling vocal line and natural decay.\noutro=({\n (outroChords)2\n ((kick hats)8)\n (outroVoiceA ; outroVoiceB)\n}f6>2r4v9'b28>0'b4)\n\n# ==============================================================================\n# MASTER TIMELINE: semicolon (;) advances by section duration.\n# ==============================================================================\nintro ; verse ; chorus ; solo ; chorusfinal ; outro\n",
    "category": "Pieces",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "Complete reconstruction · 383 elements / 949 s",
    "detail": "383 elements · 949 s · four raw outputs · the full piece",
    "file": "pieces/1977-John-Chowning-Stria/Stria-CCRMA.syn",
    "code": "# AUTO-GENERATED by tools/import-csound.mjs — do not edit by hand.\n# Source: /tmp/stria/stria-reference.csd\n# SHA-256: d11c41cf9333ca336e479af26a8e5291e448e3674fefdad151d37859c4f36be8\n# Complete arrangement: 383 instrumental elements, timestamped in seconds.\n# GEN functions and the five vlna variants are defined once; every element\n# names its own onset in absolute seconds (sections overlap, so no ; waits).\n# The musical work is John Chowning's; this is a research reconstruction of\n# Kevin Dahan's Csound realisation (2007/2009/2010). Rights pending;\n# see PROVENANCE.md. Replace the single !spk line to change the output.\n!spk[[1 -1 0 -1] [2 1 0 -1] [3 1 0 1] [4 -1 0 1]]\n!t[Stria · complete reconstruction · 383 elements]\n\n# GEN functions recovered from the Csound f-tables (shape only: syNo fits them to each gate).\ngena=[0:0 0.25:0.33 0.5:1 0.75:0.33 1:0]\ngenb=[0:1 0.128:0.543 0.32:0.367 0.771:0.204 0.849:0.085 1:0]\ngenc=[0:1 0.092:0.4 0.153:0.2 0.197:0.15 0.258:0.08 0.333:0 1:0]\ngend=[0:0.69 0.154:1 0.366:0.71 0.61:0.255 0.692:0.15 1:0]\ngene=[0:-1 0.2:0.08 0.4:0.16 0.6:0.02 1:0.06 1:0]\ngenf=[0:0 0.183:0.35 0.184:0.85 0.189:1 0.368:0.857 0.453:0.44 0.547:0.214 0.689:0.107 1:0]\n\n# vlna: one carrier, two parallel modulators, affine GEN indices, graph skew, four raw gains.\n# Arguments: Fc FmA ia1 ia2 attack decay FmB ib1 ib2 skew amp ch1 ch2 ch3 ch4 gate reverb\nvlaa=s*:[s*i*>*[gena;*,*] s*i*>*[genc;*5,*6]]%*[gene;*5,*6]v*[gena;*5,*6]p[o* * * *]'*r*\nvlab=s*:[s*i*>*[genb;*,*] s*i*>*[genc;*5,*6]]%*[gene;*5,*6]v*[gena;*5,*6]p[o* * * *]'*r*\nvlac=s*:[s*i*>*[gend;*,*] s*i*>*[genc;*5,*6]]%*[gene;*5,*6]v*[gena;*5,*6]p[o* * * *]'*r*\nvlba=s*:[s*i*>*[gena;*,*] s*i*>*[genc;*5,*6]]%*[gene;*5,*6]v*[genf;*5,*6]p[o* * * *]'*r*\nvlbb=s*:[s*i*>*[genb;*,*] s*i*>*[genc;*5,*6]]%*[gene;*5,*6]v*[genf;*5,*6]p[o* * * *]'*r*\n\n# T0 · origin 0 s\n0vlaa2618,4235.924,0.056,0.223,1.385,2.306,4235.924,0,1.023,0.006,0.505,0.742,8.969,0,0,6.924,1.35\n6.11vlaa1306.507,2113.929,0.089,0.355,2.297,3.825,2113.929,0,1.155,0.013,0.875,0,7.161,5.452,0,11.485,1.35\n7.52vlaa1378.261,2230.027,0.086,0.345,3.213,5.35,2230.027,0,1.145,0.012,0.844,0,4.477,7.808,0,16.066,1.35\n9.87vlaa1618.047,2618,0.078,0.313,3.957,6.588,2618,0,1.113,0.01,0.754,0,0,8.263,3.567,19.784,1.35\n19.74vlaa1174.011,1899.55,0.094,0.377,3.779,6.292,1899.55,0,1.177,0.014,0.937,0,0,5.817,6.868,18.895,1.35\n23.5vlaa1238.488,2003.874,0.092,0.366,3.978,6.624,2003.874,0,1.166,0.013,0.905,1.532,0,0,8.869,19.891,1.35\n29.61vlaa1800.656,2913.462,0.073,0.292,3.684,6.133,2913.462,0,1.092,0.009,0.695,6.348,0,0,6.38,18.418,1.35\n31.02vlaa1054.951,1706.911,0.1,0.398,3.923,6.532,1706.911,0,1.198,0.015,0.999,8.945,0,0,0.996,19.617,1.35\n33.37vlaa1453.957,2352.502,0.083,0.334,3.935,6.551,2352.502,0,1.134,0.012,0.814,6.364,6.364,0,0,19.673,1.35\n43.24vlaa2481.703,4015.395,0.058,0.232,2.352,3.916,4015.395,0,1.032,0.006,0.531,0,8.845,1.664,0,11.76,1.35\n47vlaa1618,4235.924,0.078,0.313,3.621,6.029,2617.924,0,1.113,0.01,1.299,6.428,6.299,0,0,18.105,1.35\n56.664vlaa1238.452,3242.269,0.092,0.366,5.296,8.818,2003.816,0,1.166,0.013,0.896,3.756,8.179,0,0,26.481,1.35\n58.894vlaa1173.977,3073.471,0.094,0.377,6.855,11.413,1899.494,0,1.177,0.014,0.67,0,8.203,3.702,0,34.275,1.35\n62.611vlaa2617.924,6853.725,0.056,0.223,8.018,13.35,4235.801,0,1.023,0.006,0.287,0,6.19,6.534,0,40.09,1.35\n62.611vlaa1899.494,4972.876,0.07,0.282,0.774,1.289,3073.382,0,1.082,0.009,1.149,5.874,6.819,0,0,3.872,1.62\n63.643vlaa2003.816,5245.991,0.068,0.272,1.186,1.975,3242.174,0,1.072,0.008,0.632,0.573,8.982,0,0,5.93,1.62\n64.278vlaa1800.604,4713.981,0.073,0.292,1.516,2.525,2913.377,0,1.092,0.009,0.498,0,6.758,5.943,0,7.582,1.62\n65.945vlaa1706.862,4468.564,0.076,0.302,1.666,2.773,2761.702,0,1.102,0.01,0.412,0,2.829,8.544,0,8.328,1.62\n66.183vlaa2352.434,6158.671,0.06,0.242,1.916,3.19,3806.237,0,1.042,0.007,0.265,0,0,7.011,5.643,9.578,1.62\n66.58vlaa2481.631,6496.91,0.058,0.232,2.117,3.524,4015.279,0,1.032,0.006,0.218,0,0,2.663,8.597,10.583,1.62\n67.612vlaa2481.631,6496.91,0.058,0.232,2.185,3.638,4015.279,0,1.032,0.006,0.193,6.1,0,0,6.617,10.924,1.62\n68.248vlaa2352.434,6158.671,0.06,0.242,2.282,3.799,3806.237,0,1.042,0.007,0.182,8.845,1.664,0,0,11.409,1.62\n69.915vlaa1706.862,4468.564,0.076,0.302,2.144,3.57,2761.702,0,1.102,0.01,0.215,5.425,7.181,0,0,10.722,1.62\n78.221vlaa1453.914,3806.348,0.083,0.334,7.576,12.613,2352.434,0,1.134,0.012,0.387,0,6.341,6.387,0,37.878,1.35\n84.168vlaa2113.867,5534.104,0.065,0.262,7.829,13.035,3420.237,0,1.062,0.008,0.251,0,2.916,8.515,0,39.144,1.35\n93.832vlaa2229.962,5838.041,0.063,0.252,7.312,12.175,3608.079,0,1.052,0.007,0.212,0,0,7.509,4.961,36.561,1.35\n96.062vlaa1618,4235.924,0.078,0.313,7.672,12.774,2617.924,0,1.113,0.01,0.246,0,0,4.673,7.692,38.359,1.35\n99.779vlaa1899.494,4972.876,0.07,0.282,7.685,12.796,3073.382,0,1.082,0.009,0.198,3.761,0,0,8.176,38.426,1.35\n115.389vlaa2003.816,5245.991,0.068,0.272,5.353,8.912,3242.174,0,1.072,0.008,0.174,7.181,0,0,5.425,26.764,1.35\n121.336vlaa1000,2618,0.102,0.409,4.533,7.547,1618,0,1.209,0.016,0.261,8.46,3.071,0,0,22.664,1.35\n131vlab1618,4235.924,0.195,0.782,2.387,2.387,618.076,0,2.782,0.01,1.299,8.029,0,0,4.066,7.168,1.35\n136.712vlab1306.469,3420.336,0.222,0.888,3.458,3.458,499.071,0,2.888,0.013,0.866,7.149,5.467,0,0,10.384,1.35\n138.03vlab1378.221,3608.184,0.215,0.861,4.56,4.56,526.481,0,2.861,0.012,0.604,1.158,8.925,0,0,13.693,1.35\n140.227vlab1000,2618,0.256,1.023,5.272,5.272,382,0,3.023,0.016,0.586,0,5.359,7.23,0,15.832,1.35\n140.227vlab1378.221,3608.184,0.215,0.861,0.759,0.759,526.481,0,2.861,0.012,1.454,8.029,0,0,4.066,2.281,1.62\n141.378vlab1306.469,3420.336,0.222,0.888,1.182,1.182,499.071,0,2.888,0.013,0.866,7.149,5.467,0,0,3.549,1.62\n142.085vlab1453.914,3806.348,0.209,0.835,1.515,1.515,555.395,0,2.835,0.012,0.582,1.158,8.925,0,0,4.549,1.62\n143.944vlab1533.765,4015.395,0.202,0.808,1.511,1.511,585.898,0,2.808,0.011,0.445,0,5.359,7.23,0,4.539,1.62\n144.209vlab1112.858,2913.462,0.242,0.969,1.739,1.739,425.112,0,2.969,0.014,0.46,0,0,7.221,5.372,5.223,1.62\n144.652vlab1054.921,2761.783,0.249,0.996,1.882,1.882,402.98,0,2.996,0.015,0.411,3.071,0,0,8.46,5.652,1.62\n145.802vlab1054.921,2761.783,0.249,0.996,1.746,1.746,402.98,0,2.996,0.015,0.363,8.66,0,0,2.45,5.244,1.62\n149.455vlab1453.914,3806.348,0.209,0.835,3.955,3.955,555.395,0,2.835,0.012,0.387,0,0,8.22,3.664,11.877,1.35\n152.97vlab1054.921,2761.783,0.249,0.996,3.541,3.541,402.98,0,2.996,0.015,0.411,0,0,2.45,8.66,10.635,1.35\n158.682vlab1112.858,2913.462,0.242,0.969,2.104,2.104,425.112,0,2.969,0.014,0.352,7.718,0,0,4.63,6.318,1.35\n# T286 · origin 165 s\n165vlba1000,1618,0.102,0.409,0.3,2.752,618,0,2.309,0.016,2.236,6.116,0,0,6.603,5.814,0.45\n165.26vlba807.459,1306.469,0.113,0.452,0.3,3.874,499.01,0,2.448,0.018,1.442,7.16,5.452,0,0,8.057,0.45\n165.32vlba851.806,1378.221,0.11,0.442,0.3,4.756,526.416,0,2.415,0.018,1.014,0,7.097,5.535,0,9.822,0.45\n165.42vlba618.047,1000,0.126,0.506,0.3,5.471,381.953,0,2.606,0.021,0.942,0,0,6.364,6.364,11.252,0.45\n165.84vlba725.573,1173.977,0.118,0.474,0.3,5.925,448.404,0,2.514,0.019,0.731,7.704,0,0,4.653,12.16,0.45\n166vlab473.067,765.422,0.348,1.394,1.214,4.685,180.711,0,3.394,0.025,1.106,0,8.819,1.797,0,9.715,0.45\n173.772vlab687.798,1112.858,0.303,1.211,1.818,5.209,262.739,0,3.211,0.02,0.94,0,6.603,6.116,0,11.496,0.45\n175.565vlab402.961,651.991,0.367,1.47,2.141,9.398,153.931,0,3.47,0.026,1.176,0,2.819,8.547,0,19.044,0.45\n178.554vlab555.369,898.587,0.329,1.316,3.688,12.529,212.151,0,3.316,0.023,1.035,0,0,7.16,5.452,26.639,0.45\n178.554vlab585.871,947.939,0.323,1.29,0.389,0.467,223.803,0,3.29,0.022,1.011,0,8.819,1.797,0,1.168,0.54\n179.574vlab585.871,947.939,0.323,1.29,0.909,1.092,223.803,0,3.29,0.022,1.011,0,6.603,6.116,0,2.731,0.54\n180.201vlab618.047,1000,0.316,1.264,1.49,1.79,236.094,0,3.264,0.021,0.988,0,2.819,8.547,0,4.476,0.54\n181.848vlab851.806,1378.221,0.276,1.104,1.975,2.373,325.39,0,3.104,0.018,0.844,0,0,7.16,5.452,5.931,0.54\n182.083vlab807.459,1306.469,0.283,1.131,2.603,3.127,308.449,0,3.131,0.018,0.868,0,0,3.38,8.341,7.818,0.54\n182.476vlab725.573,1173.977,0.296,1.185,3.223,3.871,277.169,0,3.185,0.019,0.916,5.535,0,0,7.097,9.678,0.54\n183.495vlab765.422,1238.452,0.289,1.158,3.693,4.436,292.391,0,3.158,0.019,0.892,8.657,0,0,2.46,11.089,0.54\n184.123vlab898.587,1453.914,0.269,1.077,4.214,5.061,343.26,0,3.077,0.017,0.821,6.364,6.364,0,0,12.653,0.54\n185.769vlab651.991,1054.921,0.309,1.238,4.362,5.24,249.06,0,3.238,0.021,0.964,0,8.526,2.881,0,13.1,0.54\n191.109vlab807.459,1306.469,0.283,1.131,5.186,13.074,308.449,0,3.131,0.018,0.868,0,0,6.605,6.113,29.757,0.45\n195.891vlab618.047,1000,0.316,1.264,5.166,16.118,236.094,0,3.264,0.021,0.988,0,0,1.249,8.913,34.893,0.45\n203.663vlab947.939,1533.765,0.263,1.05,7.094,15.727,362.113,0,3.05,0.016,0.797,6.538,0,0,6.185,37.029,0.45\n205.457vlab555.369,898.587,0.329,1.316,5.885,19.994,212.151,0,3.316,0.023,1.035,8.526,2.881,0,0,42.51,0.45\n208.446vlab402.961,651.991,0.367,1.47,5.233,22.974,153.931,0,3.47,0.026,1.176,4.888,7.557,0,0,46.554,0.45\n233vlab1112.806,425.059,0.722,1.445,1.131,4.759,687.746,0,3.445,0.026,1.025,7.821,4.453,0,0,9.715,0.36\n240.772vlab765.386,292.355,0.808,1.616,1.037,5.904,473.031,0,3.616,0.03,1.167,5.196,7.349,0,0,11.496,0.36\n242.565vlab725.539,277.135,0.82,1.64,1.654,9.84,448.404,0,3.64,0.031,1.187,0,8.505,2.942,0,19.044,0.36\n245.554vlab999.953,381.953,0.747,1.495,2.889,13.241,618,0,3.495,0.027,1.066,0,5.888,6.807,0,26.639,0.36\n245.554vlab1173.922,448.404,0.71,1.419,0.389,0.467,725.518,0,3.419,0.025,1.004,7.821,4.453,0,0,1.168,0.432\n246.574vlab1238.394,473.031,0.697,1.394,0.909,1.092,765.364,0,3.394,0.025,0.983,5.196,7.349,0,0,2.731,0.432\n247.201vlab999.953,381.953,0.747,1.495,1.49,1.79,618,0,3.495,0.027,1.066,0,8.505,2.942,0,4.476,0.432\n248.848vlab1617.924,618,0.632,1.264,1.975,2.373,999.924,0,3.264,0.021,0.878,0,5.888,6.807,0,5.931,0.432\n249.083vlab1306.408,499.01,0.684,1.368,2.603,3.127,807.398,0,3.368,0.024,0.962,0,0,8.708,2.275,7.818,0.432\n249.476vlab1378.157,526.416,0.671,1.342,3.223,3.871,851.741,0,3.342,0.023,0.941,0,0,5.81,6.873,9.678,0.432\n250.495vlab999.953,381.953,0.747,1.495,3.693,4.436,618,0,3.495,0.027,1.066,3.248,0,0,8.393,11.089,0.432\n251.123vlab1173.922,448.404,0.71,1.419,4.214,5.061,725.518,0,3.419,0.025,1.004,7.557,0,0,4.888,12.653,0.432\n252.769vlab1238.394,473.031,0.697,1.394,4.362,5.24,765.364,0,3.394,0.025,0.983,7.49,4.99,0,0,13.1,0.432\n258.109vlab898.545,343.218,0.772,1.544,3.001,14.995,555.327,0,3.544,0.028,1.106,0,5.198,7.347,0,29.757,0.36\n262.891vlab1533.692,585.826,0.645,1.29,4.996,16.266,947.866,0,3.29,0.022,0.899,0,0,8.121,3.879,34.893,0.36\n270.663vlab1112.806,425.059,0.722,1.445,4.312,18.138,687.746,0,3.445,0.026,1.025,0,0,4.653,7.704,37.029,0.36\n272.457vlab651.96,249.03,0.844,1.687,3.42,22.217,402.93,0,3.687,0.032,1.226,4.99,0,0,7.49,42.51,0.36\n275.446vlab999.953,381.953,0.747,1.495,5.049,23.14,618,0,3.495,0.027,1.066,8.585,0,0,2.701,46.554,0.36\n309vlab180.711,292.391,0.456,1.824,0.324,2.755,292.391,0,3.824,0.036,1.726,6.036,0,0,6.676,5.115,0.27\n313.804vlab171.303,277.169,0.462,1.847,0.724,6.447,277.169,0,3.847,0.036,1.75,8.403,0,0,3.223,11.916,0.27\n314.913vlab382,1000.076,0.374,1.495,2.16,9.901,618.076,0,3.495,0.027,1.37,7.466,5.026,0,0,19.919,0.27\n316.761vlab201.106,325.39,0.445,1.779,1.944,15.105,325.39,0,3.779,0.035,1.677,4.25,7.933,0,0,28.309,0.27\n316.761vlab249.06,402.98,0.422,1.687,0.389,0.467,402.98,0,3.687,0.032,1.577,6.036,0,0,6.676,1.168,0.324\n317.391vlab223.803,362.113,0.433,1.734,0.928,1.114,362.113,0,3.734,0.033,1.627,8.403,0,0,3.223,2.786,0.324\n317.779vlab212.151,343.26,0.439,1.757,1.541,1.851,343.26,0,3.757,0.034,1.652,7.466,5.026,0,0,4.626,0.324\n318.797vlab292.391,765.48,0.404,1.616,2.121,2.548,473.089,0,3.616,0.03,1.5,4.25,7.933,0,0,6.37,0.324\n318.943vlab308.449,807.521,0.398,1.592,2.812,3.378,499.071,0,3.592,0.03,1.474,0,7.696,4.667,0,8.446,0.324\n319.185vlab308.449,807.521,0.398,1.592,3.517,4.225,499.071,0,3.592,0.03,1.474,0,4.142,7.99,0,10.561,0.324\n319.815vlab292.391,765.48,0.404,1.616,4.146,4.98,473.089,0,3.616,0.03,1.5,0,0,7.338,5.211,12.45,0.324\n320.203vlab212.151,343.26,0.439,1.757,4.821,5.791,343.26,0,3.757,0.034,1.652,0,0,2.701,8.585,14.478,0.324\n321.221vlab223.803,362.113,0.433,1.734,5.28,6.342,362.113,0,3.734,0.033,1.627,6.443,0,0,6.284,15.855,0.324\n324.522vlab308.449,807.521,0.398,1.592,3.206,17.469,499.071,0,3.592,0.03,1.474,3.228,8.401,0,0,34.222,0.27\n327.478vlab325.39,851.87,0.392,1.568,4.047,21.116,526.481,0,3.568,0.029,1.449,0,7.025,5.626,0,41.63,0.27\n332.283vlab236.094,382,0.428,1.711,3.668,24.908,382,0,3.711,0.033,1.602,0,2.246,8.715,0,47.402,0.27\n333.391vlab277.169,725.628,0.41,1.64,4.816,28.644,448.459,0,3.64,0.031,1.526,0,0,6.284,6.443,55.436,0.27\n335.239vlab292.391,765.48,0.404,1.616,5.662,32.235,473.089,0,3.616,0.03,1.5,3.051,0,0,8.467,62.761,0.27\n345vlab618,999.924,0.316,1.264,1.557,4.859,381.924,0,3.264,0.021,1.129,8.819,1.797,0,0,10.52,0.45\n352.772vlab499.01,807.398,0.342,1.368,2.279,8.431,308.388,0,3.368,0.024,1.237,6.603,6.116,0,0,17.623,0.45\n354.565vlab526.416,851.741,0.336,1.342,3.307,11.726,325.325,0,3.342,0.023,1.21,2.819,8.547,0,0,24.716,0.45\n357.554vlab381.953,618,0.374,1.495,3.316,15.2,236.047,0,3.495,0.027,1.37,0,7.16,5.452,0,30.58,0.45\n357.554vlab526.416,851.741,0.336,1.342,0.8,0.96,325.325,0,3.342,0.023,1.21,8.819,1.797,0,0,2.401,0.54\n358.574vlab499.01,807.398,0.342,1.368,1.404,1.687,308.388,0,3.368,0.024,1.237,6.603,6.116,0,0,4.217,0.54\n359.201vlab555.327,898.519,0.329,1.316,1.945,2.337,343.192,0,3.316,0.023,1.183,2.819,8.547,0,0,5.841,0.54\n360.848vlab585.826,947.866,0.323,1.29,2.256,2.71,362.04,0,3.29,0.022,1.156,0,7.16,5.452,0,6.774,0.54\n361.083vlab425.059,687.746,0.361,1.445,2.711,3.257,262.687,0,3.445,0.026,1.317,0,3.38,8.341,0,8.142,0.54\n361.476vlab402.93,651.941,0.367,1.47,3.104,3.729,249.011,0,3.47,0.026,1.344,0,0,7.097,5.535,9.321,0.54\n362.495vlab402.93,651.941,0.367,1.47,3.295,3.958,249.011,0,3.47,0.026,1.344,0,0,2.46,8.657,9.895,0.54\n363.123vlab425.059,687.746,0.361,1.445,3.528,4.238,262.687,0,3.445,0.026,1.317,6.364,0,0,6.364,10.595,0.54\n364.769vlab585.826,947.866,0.323,1.29,3.374,4.053,362.04,0,3.29,0.022,1.156,8.526,2.881,0,0,10.133,0.54\n370.109vlab425.059,687.746,0.361,1.445,3.492,14.688,262.687,0,3.445,0.026,1.317,0,6.605,6.113,0,29.985,0.45\n374.891vlab473.031,765.364,0.348,1.394,3.998,15.439,292.333,0,3.394,0.025,1.264,0,1.249,8.913,0,32.011,0.45\n382.663vlab448.404,725.518,0.355,1.419,3.688,14.864,277.114,0,3.419,0.025,1.291,0,0,6.185,6.538,30.576,0.45\n384.457vlab381.953,618,0.374,1.495,3.564,16.337,236.047,0,3.495,0.027,1.37,2.881,0,0,8.526,32.868,0.45\n387.446vlab526.416,851.741,0.336,1.342,4.49,15.919,325.325,0,3.342,0.023,1.21,7.557,0,0,4.888,33.554,0.45\n403vlab1306.408,499.01,0.684,1.368,0.886,3.279,807.398,0,3.368,0.024,1.443,7.349,0,0,5.196,6.853,0.36\n403.52vlab999.953,381.953,0.747,1.495,1.094,5.014,618,0,3.495,0.027,1.599,5.888,6.807,0,0,10.087,0.36\n403.64vlab1533.692,585.826,0.645,1.29,1.829,5.957,947.866,0,3.29,0.022,1.349,0,5.81,6.873,0,12.777,0.36\n403.84vlab898.545,343.218,0.772,1.544,1.514,7.564,555.327,0,3.544,0.028,1.66,0,0,4.888,7.557,15.01,0.36\n404.68vlab651.96,249.03,0.844,1.687,1.313,8.529,402.93,0,3.687,0.032,1.839,8.715,0,0,2.246,16.32,0.36\n405vlab2352.323,898.519,0.539,1.077,1.051,2.431,1453.804,0,3.077,0.017,1.094,6.598,0,0,6.121,5.659,0.36\n406.465vlab2113.768,807.398,0.566,1.131,1.155,2.911,1306.37,0,3.131,0.018,1.158,8.896,1.362,0,0,6.625,0.36\n406.803vlab2229.858,851.741,0.552,1.104,1.361,3.287,1378.117,0,3.104,0.018,1.126,6.132,6.587,0,0,7.563,0.36\n407.366vlab2617.801,999.924,0.512,1.023,1.593,3.382,1617.877,0,3.023,0.016,1.031,0,8.621,2.585,0,8.059,0.36\n407.366vlab2229.858,851.741,0.552,1.104,0.557,0.335,1378.117,0,3.104,0.018,1.126,6.598,0,0,6.121,1.674,0.432\n407.63vlab2113.768,807.398,0.566,1.131,0.685,0.411,1306.37,0,3.131,0.018,1.158,8.896,1.362,0,0,2.057,0.432\n407.793vlab2617.801,999.924,0.512,1.023,0.769,0.462,1617.877,0,3.023,0.016,1.031,6.132,6.587,0,0,2.309,0.432\n408.22vlab1617.924,618,0.632,1.264,0.755,0.453,999.924,0,3.264,0.021,1.317,0,8.621,2.585,0,2.267,0.432\n408.281vlab2003.722,765.364,0.579,1.158,0.809,0.486,1238.358,0,3.158,0.019,1.19,0,5.211,7.338,0,2.428,0.432\n408.382vlab1899.405,725.518,0.592,1.185,0.84,0.504,1173.888,0,3.185,0.019,1.222,0,0,7.62,4.789,2.522,0.432\n408.646vlab2617.801,999.924,0.512,1.023,0.81,0.486,1617.877,0,3.023,0.016,1.031,0,0,2.246,8.715,2.431,0.432\n408.809vlab2229.858,851.741,0.552,1.104,0.8,0.48,1378.117,0,3.104,0.018,1.126,7.135,0,0,5.485,2.402,0.432\n409.732vlab2003.722,765.364,0.579,1.158,1.156,3.042,1238.358,0,3.158,0.019,1.19,0,7.225,5.367,0,6.851,0.36\n410.634vlab1800.519,687.746,0.606,1.211,1.038,2.975,1112.773,0,3.211,0.02,1.253,0,1.452,8.882,0,6.566,0.36\n412.099vlab1706.782,651.941,0.619,1.238,0.856,2.56,1054.841,0,3.238,0.021,1.285,0,0,5.485,7.135,5.594,0.36\n412.437vlab2352.323,898.519,0.539,1.077,1.033,2.391,1453.804,0,3.077,0.017,1.094,5.086,0,0,7.425,5.563,0.36\n# T466 · origin 417 s\n417vlab1000,2618,0.256,1.023,2.435,5.17,1618,0,3.023,0.016,0.773,8.819,1.797,0,0,12.319,0.45\n424.772vlab807.459,2113.929,0.283,1.131,3.656,9.218,1306.469,0,3.131,0.018,0.868,6.603,6.116,0,0,20.981,0.45\n426.565vlab851.806,2230.027,0.276,1.104,5.317,12.843,1378.221,0,3.104,0.018,0.844,2.819,8.547,0,0,29.553,0.45\n429.554vlab618.047,1618.047,0.316,1.264,5.455,17.02,1000,0,3.264,0.021,0.988,0,7.16,5.452,0,36.846,0.45\n429.554vlab851.806,2230.027,0.276,1.104,0.936,1.125,1378.221,0,3.104,0.018,0.844,8.819,1.797,0,0,2.812,0.54\n430.574vlab807.459,2113.929,0.283,1.131,1.66,1.994,1306.469,0,3.131,0.018,0.868,6.603,6.116,0,0,4.984,0.54\n431.201vlab898.587,2352.502,0.269,1.077,2.313,2.778,1453.914,0,3.077,0.017,0.821,2.819,8.547,0,0,6.945,0.54\n432.848vlab947.939,2481.703,0.263,1.05,2.732,3.282,1533.765,0,3.05,0.016,0.797,0,7.16,5.452,0,8.204,0.54\n433.083vlab687.798,1800.656,0.303,1.211,3.293,3.956,1112.858,0,3.211,0.02,0.94,0,3.38,8.341,0,9.89,0.54\n433.476vlab651.991,1706.911,0.309,1.238,3.79,4.553,1054.921,0,3.238,0.021,0.964,0,0,7.097,5.535,11.382,0.54\n434.495vlab651.991,1706.911,0.309,1.238,4.083,4.905,1054.921,0,3.238,0.021,0.964,0,0,2.46,8.657,12.262,0.54\n435.123vlab687.798,1800.656,0.303,1.211,4.417,5.306,1112.858,0,3.211,0.02,0.94,6.364,0,0,6.364,13.264,0.54\n436.769vlab947.939,2481.703,0.263,1.05,4.362,5.24,1533.765,0,3.05,0.016,0.797,8.526,2.881,0,0,13.1,0.54\n442.109vlab687.798,1800.656,0.303,1.211,5.954,17.059,1112.858,0,3.211,0.02,0.94,0,6.605,6.113,0,37.644,0.45\n446.891vlab765.422,2003.874,0.289,1.158,6.926,18.222,1238.452,0,3.158,0.019,0.892,0,1.249,8.913,0,41.036,0.45\n454.663vlab725.573,1899.55,0.296,1.185,6.69,18.37,1173.977,0,3.185,0.019,0.916,0,0,6.185,6.538,40.945,0.45\n456.457vlab618.047,1618.047,0.316,1.264,6.597,20.584,1000,0,3.264,0.021,0.988,2.881,0,0,8.526,44.56,0.45\n459.446vlab851.806,2230.027,0.276,1.104,8.375,20.231,1378.221,0,3.104,0.018,0.844,7.557,0,0,4.888,46.554,0.45\n472vlab2113.929,807.459,0.565,1.131,2.674,6.742,1306.469,0,3.131,0.018,1.158,4.453,0,0,7.821,15.346,0.45\n476.804vlab1618.047,618.047,0.632,1.264,3.742,11.676,1000,0,3.264,0.021,1.317,7.349,0,0,5.196,25.277,0.45\n477.913vlab2481.703,947.939,0.525,1.05,6.61,14.653,1533.765,0,3.05,0.016,1.062,8.505,2.942,0,0,34.501,0.45\n479.761vlab1453.957,555.369,0.658,1.316,5.879,19.972,898.587,0,3.316,0.023,1.38,5.888,6.807,0,0,42.464,0.45\n479.761vlab2230.027,851.806,0.552,1.104,1.166,1.401,1378.221,0,3.104,0.018,1.126,4.453,0,0,7.821,3.503,0.54\n480.391vlab2113.929,807.459,0.565,1.131,1.968,2.364,1306.469,0,3.131,0.018,1.158,7.349,0,0,5.196,5.91,0.54\n480.779vlab1899.55,725.573,0.592,1.185,2.668,3.205,1173.977,0,3.185,0.019,1.221,8.505,2.942,0,0,8.013,0.54\n481.797vlab2003.874,765.422,0.579,1.158,3.182,3.822,1238.452,0,3.158,0.019,1.19,5.888,6.807,0,0,9.554,0.54\n481.943vlab2352.502,898.587,0.539,1.077,3.773,4.532,1453.914,0,3.077,0.017,1.094,0,8.708,2.275,0,11.331,0.54\n482.185vlab1706.911,651.991,0.619,1.238,4.307,5.174,1054.921,0,3.238,0.021,1.285,0,5.81,6.873,0,12.935,0.54\n482.815vlab1800.656,687.798,0.606,1.211,4.701,5.647,1112.858,0,3.211,0.02,1.253,0,0,8.393,3.248,14.117,0.54\n483.203vlab1453.957,555.369,0.658,1.316,5.113,6.142,898.587,0,3.316,0.023,1.38,0,0,4.888,7.557,15.356,0.54\n484.221vlab2352.502,898.587,0.539,1.077,5.28,6.342,1453.914,0,3.077,0.017,1.094,4.99,0,0,7.49,15.855,0.54\n487.522vlab2003.874,765.422,0.579,1.158,7.749,20.388,1238.452,0,3.158,0.019,1.19,5.198,7.347,0,0,45.914,0.45\n490.478vlab1899.55,725.573,0.592,1.185,8.331,22.875,1173.977,0,3.185,0.019,1.221,0,8.121,3.879,0,50.986,0.45\n495.283vlab1618.047,618.047,0.632,1.264,7.958,24.828,1000,0,3.264,0.021,1.317,0,4.653,7.704,0,53.748,0.45\n496.391vlab2230.027,851.806,0.552,1.104,10.578,25.552,1378.221,0,3.104,0.018,1.126,0,0,7.49,4.99,58.799,0.45\n498.239vlab2113.929,807.459,0.565,1.131,10.937,27.574,1306.469,0,3.131,0.018,1.158,0,0,2.701,8.585,62.761,0.45\n506vlab725.573,1899.55,0.296,1.185,1.93,5.3,1173.977,0,3.185,0.019,1.047,0,0,6.676,6.036,11.814,0.45\n508.967vlab851.806,2230.027,0.276,1.104,3.266,7.89,1378.221,0,3.104,0.018,0.965,0,0,3.223,8.403,18.156,0.45\n509.652vlab325.374,851.83,0.392,1.568,2.313,12.071,526.456,0,3.568,0.029,1.449,5.026,0,0,7.466,23.798,0.45\n510.793vlab277.156,725.594,0.41,1.64,2.472,14.705,448.438,0,3.64,0.031,1.526,7.933,0,0,4.25,28.46,0.45\n510.793vlab425.092,1112.89,0.361,1.445,0.898,1.079,687.798,0,3.445,0.026,1.317,0,0,6.676,6.036,2.697,0.54\n511.183vlab402.961,1054.951,0.367,1.47,1.414,1.698,651.991,0,3.47,0.026,1.344,0,0,3.223,8.403,4.245,0.54\n511.422vlab292.377,765.444,0.404,1.616,1.841,2.211,473.067,0,3.616,0.03,1.5,5.026,0,0,7.466,5.527,0.54\n512.051vlab308.435,807.483,0.398,1.592,2.132,2.561,499.048,0,3.592,0.03,1.474,7.933,0,0,4.25,6.404,0.54\n512.141vlab343.244,898.613,0.386,1.544,2.473,2.971,555.369,0,3.544,0.028,1.423,7.696,4.667,0,0,7.427,0.54\n512.291vlab325.374,851.83,0.392,1.568,2.772,3.33,526.456,0,3.568,0.029,1.449,4.142,7.99,0,0,8.325,0.54\n512.68vlab277.156,725.594,0.41,1.64,2.979,3.579,448.438,0,3.64,0.031,1.526,0,7.338,5.211,0,8.947,0.54\n512.92vlab381.982,1000.029,0.374,1.495,3.198,3.841,618.047,0,3.495,0.027,1.37,0,2.701,8.585,0,9.603,0.54\n513.548vlab362.096,947.966,0.38,1.519,3.263,3.92,585.871,0,3.519,0.028,1.396,0,0,6.284,6.443,9.799,0.54\n515.587vlab236.083,381.982,0.428,1.711,2.329,15.814,381.982,0,3.711,0.033,1.602,8.401,0,0,3.228,30.095,0.45\n517.413vlab1000,2618,0.256,1.023,6.486,13.772,1618,0,3.023,0.016,0.883,7.025,5.626,0,0,32.817,0.45\n520.38vlab526.456,1378.261,0.336,1.342,4.559,16.162,851.806,0,3.342,0.023,1.21,2.246,8.715,0,0,34.067,0.45\n521.065vlab618.047,1618.047,0.316,1.264,5.445,16.987,1000,0,3.264,0.021,1.129,0,6.284,6.443,0,36.774,0.45\n522.207vlab236.083,381.982,0.428,1.711,3.002,20.385,381.982,0,3.711,0.033,1.602,0,0,8.467,3.051,38.793,0.45\n527vlbb1378.261,526.456,0.671,1.342,0.977,3.465,851.806,0,6.73,0.023,1.324,0,5.288,7.283,0,7.303,0.45\n528.837vlbb1533.809,585.871,0.645,1.29,1.607,5.232,947.939,0,6.589,0.022,1.264,0,0,8.648,2.493,11.223,0.45\n529.261vlbb473.08,180.703,0.912,1.824,0.931,7.923,292.377,0,7.798,0.036,1.888,0,0,6.256,6.47,14.71,0.45\n529.967vlbb1112.89,425.092,0.722,1.445,2.049,8.617,687.798,0,6.992,0.026,1.441,0,0,1.209,8.918,17.591,0.45\n529.967vlbb1238.488,473.067,0.697,1.394,0.555,0.834,765.422,0,6.864,0.025,1.382,0,5.288,7.283,0,1.667,0.54\n530.208vlbb1174.011,448.438,0.71,1.419,0.874,1.312,725.573,0,6.929,0.025,1.412,0,0,8.648,2.493,2.624,0.54\n530.357vlbb1174.011,448.438,0.71,1.419,1.138,1.708,725.573,0,6.929,0.025,1.412,0,0,6.256,6.47,3.416,0.54\n530.746vlbb1238.488,473.067,0.697,1.394,1.318,1.979,765.422,0,6.864,0.025,1.382,0,0,1.209,8.918,3.958,0.54\n530.802vlbb1706.911,651.991,0.619,1.238,1.529,2.295,1054.921,0,6.44,0.021,1.205,6.195,0,0,6.528,4.59,0.54\n530.894vlbb1618.047,618.047,0.632,1.264,1.713,2.573,1000,0,6.516,0.021,1.235,8.969,0,0,0.743,5.145,0.54\n531.135vlbb1453.957,555.369,0.658,1.316,1.841,2.765,898.587,0,6.66,0.023,1.294,6.103,6.615,0,0,5.529,0.54\n531.284vlbb1533.809,585.871,0.645,1.29,1.976,2.967,947.939,0,6.589,0.022,1.264,0,8.467,3.051,0,5.935,0.54\n531.673vlbb1800.656,687.798,0.606,1.211,2.016,3.028,1112.858,0,6.363,0.02,1.175,0,4.784,7.623,0,6.055,0.54\n532.935vlbb725.594,277.156,0.82,1.64,1.616,9.61,448.438,0,7.438,0.031,1.669,2.487,0,0,8.65,18.598,0.45\n534.065vlbb652.01,249.049,0.844,1.687,1.631,10.598,402.961,0,7.535,0.032,1.724,6.946,0,0,5.723,20.279,0.45\n535.902vlbb2618,1000,0.512,1.023,4.16,8.833,1618,0,5.773,0.016,0.966,8.333,3.4,0,0,21.049,0.45\n536.326vlbb898.613,343.244,0.772,1.544,2.292,11.45,555.369,0,7.227,0.028,1.556,4.784,7.623,0,0,22.721,0.45\n537.033vlbb2113.929,807.459,0.565,1.131,4.177,10.53,1306.469,0,6.121,0.018,1.085,0,7.422,5.09,0,23.967,0.45\n540vlbb262.707,687.766,0.416,1.664,1.108,6.886,100.354,0,7.487,0.032,1.81,3.891,8.116,0,0,13.25,0.45\n542.6vlbb111.674,180.689,0.505,2.02,0.572,7.441,42.66,0,8.126,0.041,2.264,0,8.116,3.89,0,13.336,0.45\n543.2vlbb362.068,947.894,0.38,1.519,1.463,7.003,138.31,0,7.171,0.028,1.629,0,5.885,6.81,0,13.991,0.45\n544.2vlbb325.35,851.766,0.392,1.568,1.36,7.095,124.284,0,7.282,0.029,1.69,0,1.366,8.896,0,13.987,0.45\n544.2vlbb526.416,1378.157,0.336,1.342,0.946,1.137,201.091,0,6.73,0.023,1.412,3.37,8.345,0,0,2.842,0.54\n544.514vlbb381.953,999.953,0.374,1.495,1.01,1.213,145.906,0,7.113,0.027,1.599,0,7.628,4.777,0,3.032,0.54\n544.707vlbb402.93,1054.871,0.367,1.47,1.043,1.253,153.919,0,7.053,0.026,1.568,0,4.747,7.646,0,3.133,0.54\n545.214vlbb325.35,851.766,0.392,1.568,0.962,1.155,124.284,0,7.282,0.029,1.69,0,0,8.115,3.891,2.888,0.54\n545.286vlbb526.416,1378.157,0.336,1.342,0.984,1.182,201.091,0,6.73,0.023,1.412,0,0,5.1,7.415,2.955,0.54\n545.407vlbb425.059,1112.806,0.361,1.445,0.984,1.181,162.373,0,6.992,0.026,1.537,4.006,0,0,8.059,2.954,0.54\n545.721vlbb448.404,1173.922,0.355,1.419,0.915,1.099,171.29,0,6.929,0.025,1.506,7.769,0,0,4.543,2.748,0.54\n545.914vlbb325.35,851.766,0.392,1.568,0.877,1.053,124.284,0,7.282,0.029,1.69,7.422,5.09,0,0,2.633,0.54\n546.421vlbb381.953,999.953,0.374,1.495,0.729,0.876,145.906,0,7.113,0.027,1.599,2.507,8.644,0,0,2.189,0.54\n548.4vlbb153.912,249.03,0.473,1.891,0.613,5.985,58.794,0,7.915,0.038,2.098,0,0,8.979,0.615,10.969,0.45\n550vlbb499.01,1306.408,0.342,1.368,1.284,4.751,190.622,0,6.798,0.024,1.443,0,0,6.666,6.047,9.932,0.45\n552.6vlbb212.125,343.218,0.439,1.757,0.559,4.153,81.032,0,7.672,0.034,1.927,0,0,2.548,8.632,7.822,0.45\n553.2vlbb111.674,180.689,0.505,2.02,0.32,4.162,42.66,0,8.126,0.041,2.264,5.764,0,0,6.912,7.46,0.45\n554.2vlbb262.707,687.766,0.416,1.664,0.557,3.46,100.354,0,7.487,0.032,1.81,8.644,0,0,2.507,6.658,0.45\n558.4vlbb90.173,145.899,0.526,2.103,0.093,1.469,34.446,0,8.251,0.044,2.372,6.635,6.081,0,0,2.6,0.45\n# T610 · origin 560 s\n560vlab90,145.62,0.526,2.104,0.08,1.267,145.62,0,4.104,0.044,2.957,0,8.819,1.797,0,2.242,0.9\n560.106vlab180.343,291.796,0.456,1.825,0.245,2.085,291.796,0,3.825,0.036,1.441,0,6.603,6.116,0,3.871,0.9\n560.13vlab170.954,276.604,0.462,1.848,0.324,2.892,276.604,0,3.848,0.037,1.057,0,2.819,8.547,0,5.344,0.9\n560.171vlab145.62,235.613,0.478,1.913,0.358,3.674,235.613,0,3.913,0.038,0.874,0,0,7.16,5.452,6.706,0.9\n560.342vlab200.697,324.727,0.445,1.78,0.542,4.221,324.727,0,3.78,0.035,0.673,0,0,3.38,8.341,7.909,0.9\n560.408vlab190.248,307.821,0.451,1.803,0.6,4.882,307.821,0,3.803,0.035,0.59,5.535,0,0,7.097,9.104,0.9\n560.514vlab130.852,211.719,0.489,1.957,0.5,5.639,211.719,0,3.957,0.04,0.573,8.657,0,0,2.46,10.212,0.9\n560.538vlab223.347,361.375,0.434,1.735,0.842,5.992,361.375,0,3.735,0.033,0.448,6.364,6.364,0,0,11.341,0.9\n560.579vlab162.054,262.204,0.467,1.87,0.722,6.75,262.204,0,3.87,0.037,0.445,0,8.526,2.881,0,12.421,0.9\n561vlab162.477,262.888,0.467,1.869,0.221,2.059,100.411,0,3.869,0.037,2.279,4.911,7.542,0,0,3.789,0.9\n562.282vlab382.217,1000.644,0.374,1.494,0.67,3.069,236.21,0,3.494,0.027,1.011,0,8.112,3.899,0,6.175,0.9\n562.577vlab223.93,362.318,0.433,1.733,0.626,4.44,138.389,0,3.733,0.033,0.868,0,4.925,7.533,0,8.406,0.9\n563.07vlab201.22,325.575,0.445,1.779,0.708,5.494,124.354,0,3.779,0.035,0.71,0,0,7.808,4.475,10.298,0.9\n565.141vlab1000.615,2619.61,0.256,1.023,2.153,4.569,618.38,0,3.023,0.016,0.313,0,0,3.716,8.197,10.889,0.9\n565.93vlab277.326,726.04,0.41,1.64,1.04,6.186,171.388,0,3.64,0.031,0.467,6.023,0,0,6.687,11.972,0.9\n567.211vlab249.202,403.209,0.422,1.687,0.997,6.476,154.007,0,3.687,0.032,0.427,8.526,2.881,0,0,12.392,0.9\n567.507vlab807.956,2115.228,0.283,1.131,2.352,5.927,499.317,0,3.131,0.018,0.241,4.092,8.016,0,0,13.493,0.9\n568vlab211.719,342.561,0.439,1.758,1.325,1.325,130.842,0,3.758,0.034,2.123,7.012,5.642,0,0,3.979,0.9\n569.465vlab111.461,180.343,0.505,2.02,2.146,2.146,68.883,0,4.02,0.041,1.433,3.137,8.436,0,0,6.444,0.9\n569.803vlab262.204,686.45,0.416,1.665,2.917,2.917,162.042,0,3.665,0.032,0.828,0,7.021,5.63,0,8.759,0.9\n570.366vlab90,145.62,0.526,2.104,3.564,3.564,55.62,0,4.104,0.044,0.862,0,2.24,8.717,0,10.702,0.9\n572.732vlab361.375,946.08,0.38,1.52,3.719,3.719,223.33,0,3.52,0.028,0.495,0,0,6.233,6.492,11.169,0.9\n573.634vlab324.727,850.136,0.392,1.569,4.065,4.065,200.681,0,3.569,0.029,0.444,3.352,0,0,8.352,12.207,0.9\n575.099vlab235.613,381.222,0.428,1.712,4.16,4.16,145.609,0,3.712,0.033,0.434,8.016,0,0,4.092,12.493,0.9\n575.437vlab447.546,1171.675,0.355,1.42,4.517,4.517,276.583,0,3.42,0.025,0.314,6.464,6.262,0,0,13.563,0.9\n581vlab498.873,807.176,0.342,1.368,1.325,1.325,1306.049,0,3.368,0.024,1.589,8.614,2.606,0,0,3.979,0.9\n582.465vlab343.124,555.174,0.386,1.544,2.146,2.146,898.298,0,3.544,0.028,1.05,5.906,6.791,0,0,6.444,0.9\n582.803vlab585.665,947.606,0.323,1.29,2.917,2.917,1533.271,0,3.29,0.022,0.617,0,8.622,2.58,0,8.759,0.9\n583.366vlab424.943,687.557,0.361,1.445,3.564,3.564,1112.5,0,3.445,0.026,0.558,0,5.483,7.137,0,10.702,0.9\n585.732vlab248.961,402.819,0.422,1.688,3.719,3.719,651.781,0,3.688,0.032,0.559,0,0,7.993,4.136,11.169,0.9\n586.634vlab381.848,617.83,0.374,1.495,4.065,4.065,999.678,0,3.495,0.027,0.42,0,0,3.716,8.197,12.207,0.9\n588.099vlab292.275,472.901,0.404,1.617,4.16,4.16,765.175,0,3.617,0.03,0.406,6.262,0,0,6.464,12.493,0.9\n588.437vlab277.059,448.281,0.41,1.64,4.517,4.517,725.339,0,3.64,0.031,0.371,8.175,3.765,0,0,13.563,0.9\n594vlab1000.615,2619.61,0.256,1.023,1.325,1.325,1618.995,0,3.023,0.016,1.135,7.921,0,0,4.272,3.979,0.9\n597.296vlab277.326,726.04,0.41,1.64,1.945,1.945,448.714,0,3.64,0.031,1.126,7.741,4.59,0,0,5.84,0.9\n598.056vlab249.202,403.209,0.422,1.687,2.574,2.574,403.209,0,3.687,0.032,0.841,4.288,7.913,0,0,7.731,0.9\n599.324vlab807.956,2115.228,0.283,1.131,2.998,2.998,1307.272,0,3.131,0.018,0.42,0,7.423,5.089,0,9.004,0.9\n604.648vlab343.455,899.166,0.386,1.544,2.367,2.367,555.711,0,3.544,0.028,0.504,0,2.817,8.548,0,7.108,0.9\n606.676vlab180.814,292.557,0.456,1.824,2.202,2.202,292.557,0,3.824,0.036,0.529,0,0,6.233,6.492,6.613,0.9\n609.972vlab425.353,1113.574,0.361,1.444,1.505,1.505,688.221,0,3.444,0.026,0.357,3.765,0,0,8.175,4.519,0.9\n610.732vlab146,236.228,0.478,1.912,1.421,1.421,236.228,0,3.912,0.038,0.444,8.374,0,0,3.297,4.268,0.9\n612vlab1534.752,586.231,0.645,1.29,0.642,3.211,223.94,0,3.29,0.022,1.214,5.732,0,0,6.938,4.281,1.35\n612.707vlab1379.109,526.78,0.671,1.342,1.087,4.328,201.23,0,3.342,0.023,0.73,8.187,0,0,3.737,6.203,1.35\n612.87vlab1000.644,382.217,0.747,1.494,1.421,5.371,146.007,0,3.494,0.027,0.598,7.702,4.657,0,0,7.827,1.35\n613.141vlab1900.717,726.019,0.592,1.184,1.761,6.097,277.339,0,3.184,0.019,0.363,4.652,7.704,0,0,9.134,1.35\n614.283vlab1707.961,652.391,0.619,1.237,2.388,5.727,249.214,0,3.237,0.021,0.319,0,7.925,4.266,0,9.641,1.35\n614.717vlab807.979,308.625,0.796,1.592,2.838,5.917,117.895,0,3.592,0.03,0.369,0,4.553,7.763,0,10.414,1.35\n615.424vlab2353.948,899.14,0.538,1.077,3.443,5.717,343.471,0,3.077,0.017,0.208,0,0,7.578,4.855,10.816,1.35\n615.587vlab1239.25,473.357,0.697,1.394,3.816,6.013,180.823,0,3.394,0.025,0.252,0,0,3.297,8.374,11.566,1.35\n615.859vlab425.365,162.477,0.934,1.869,4.252,6.139,62.066,0,3.869,0.037,0.321,6.159,0,0,6.563,12.141,1.35\n628vlab725.339,277.059,0.82,1.64,0.597,2.984,105.836,0,3.64,0.031,1.961,2.346,0,0,8.689,3.979,1.35\n629.465vlab851.531,325.26,0.784,1.568,1.182,4.402,124.249,0,3.568,0.029,1.069,6.696,0,0,6.014,6.444,1.35\n629.803vlab2229.244,851.507,0.552,1.104,1.683,5.855,325.276,0,3.104,0.018,0.515,8.697,2.317,0,0,8.759,1.35\n630.366vlab1898.883,725.318,0.592,1.185,2.222,6.901,277.072,0,3.185,0.019,0.444,5.599,7.047,0,0,10.702,1.35\n632.732vlab1377.778,526.271,0.671,1.343,3.209,6.192,201.036,0,3.343,0.023,0.429,0,8.073,3.978,0,11.169,1.35\n633.634vlab1617.479,617.83,0.632,1.264,3.969,6.389,236.011,0,3.264,0.021,0.346,0,3.885,8.118,0,12.207,1.35\n635.099vlab2617.081,999.649,0.512,1.023,4.967,5.955,381.866,0,3.023,0.016,0.239,0,0,6.563,6.159,12.493,1.35\n635.437vlab999.678,381.848,0.747,1.495,5.649,6.327,145.866,0,3.495,0.027,0.334,3.59,0,0,8.253,13.563,1.35\n636vlab1238.547,473.089,0.697,1.394,1.02,5.1,180.72,0,3.394,0.025,2.125,3.129,0,0,8.439,6.8,1.35\n639.38vlab1618.123,618.076,0.632,1.264,2.445,8.044,236.105,0,3.264,0.021,1.09,8.882,1.454,0,0,12.248,1.35\n640.16vlab1055.001,402.98,0.735,1.47,3.817,11.403,153.938,0,3.47,0.026,0.938,0,8.83,1.74,0,17.904,1.35\n641.46vlab1800.741,687.831,0.606,1.211,5.433,13.817,262.751,0,3.211,0.02,0.596,0,0,8.253,3.59,22.832,1.35\n646.92vlab2481.82,947.983,0.525,1.05,8.712,11.271,362.13,0,3.05,0.016,0.423,5.634,0,0,7.019,23.08,1.35\n649vlab2352.323,898.519,0.539,1.077,1.007,5.036,343.234,0,3.077,0.017,1.885,0,0,4.117,8.003,6.715,0.45\n654.372vlab2113.768,807.398,0.566,1.131,0.886,3.728,308.426,0,3.131,0.018,1.146,2.403,0,0,8.673,5.251,0.45\n655.612vlab2229.858,851.741,0.552,1.104,1.445,5.838,325.365,0,3.104,0.018,0.806,5.352,0,0,7.236,8.328,0.45\n657.678vlab2617.801,999.924,0.512,1.023,2.044,7.728,381.971,0,3.023,0.016,0.586,7.225,0,0,5.367,11.26,0.45\n666.355vlab1899.405,725.518,0.592,1.185,2.627,7.513,277.148,0,3.185,0.019,0.581,8.753,0,0,2.094,11.96,0.45\n669.661vlab2003.722,765.364,0.579,1.158,3.207,8.246,292.369,0,3.158,0.019,0.489,7.748,4.579,0,0,13.578,0.45\n675.033vlab1617.924,618,0.632,1.264,3.663,7.922,236.076,0,3.264,0.021,0.478,5.807,6.876,0,0,13.781,0.45\n676.273vlab2617.801,999.924,0.512,1.023,4.229,8.789,381.971,0,3.023,0.016,0.337,2.533,8.636,0,0,15.484,0.45\n678.339vlab2113.768,807.398,0.566,1.131,4.717,9.173,308.426,0,3.131,0.018,0.344,0,7.689,4.677,0,16.506,0.45\n687.017vlab2229.858,851.741,0.552,1.104,4.287,6.305,325.365,0,3.104,0.018,0.307,0,5.462,7.153,0,12.396,0.45\n690.322vlab1617.924,618,0.632,1.264,4.163,5.504,236.076,0,3.264,0.021,0.333,0,0,8.975,0.673,11.193,0.45\n695.694vlab1899.405,725.518,0.592,1.185,3.157,3.512,277.148,0,3.185,0.019,0.288,0,0,7.019,5.634,7.545,0.45\n696.934vlab2003.722,765.364,0.579,1.158,3.039,3.248,292.369,0,3.158,0.019,0.263,0,0,4.12,8.001,7.066,0.45\n# T754G · origin 703 s\n703vlab618,1617.924,0.316,1.264,2.047,4.436,999.924,0,3.264,0.021,2.269,0,0.742,8.969,0,6.825,0.45\n708.46vlab765.364,2003.722,0.289,1.158,1.155,2.338,1238.358,0,3.158,0.019,1.177,0,0,7.161,5.452,3.772,0.45\n709.72vlab725.518,1899.405,0.296,1.185,2.163,4.31,1173.888,0,3.185,0.019,0.874,0,0,4.477,7.808,7.033,0.45\n711.82vlab999.924,2617.801,0.256,1.023,3.303,6.414,1617.877,0,3.023,0.016,0.586,3.567,0,0,8.263,10.66,0.45\n711.82vlab725.518,1899.405,0.296,1.185,0.247,0.535,1173.888,0,3.185,0.019,2.105,0,0,8.819,1.797,0.824,0.54\n712.479vlab765.364,2003.722,0.289,1.158,0.298,0.621,1238.358,0,3.158,0.019,1.177,0,0,6.603,6.116,0.982,0.54\n712.884vlab687.746,1800.519,0.303,1.211,0.553,1.124,1112.773,0,3.211,0.02,0.897,0,0,2.819,8.547,1.808,0.54\n713.949vlab651.941,1706.782,0.309,1.238,0.801,1.531,1054.841,0,3.238,0.021,0.73,5.452,0,0,7.16,2.574,0.54\n714.101vlab898.519,2352.323,0.269,1.077,1.13,2.139,1453.804,0,3.077,0.017,0.52,8.341,0,0,3.38,3.619,0.54\n714.354vlab947.866,2481.514,0.263,1.05,1.478,2.756,1533.648,0,3.05,0.016,0.437,7.097,5.535,0,0,4.712,0.54\n715.013vlab947.866,2481.514,0.263,1.05,1.773,3.18,1533.648,0,3.05,0.016,0.386,2.46,8.657,0,0,5.59,0.54\n715.419vlab898.519,2352.323,0.269,1.077,2.104,3.684,1453.804,0,3.077,0.017,0.357,0,6.364,6.364,0,6.585,0.54\n716.483vlab651.941,1706.782,0.309,1.238,2.241,3.685,1054.841,0,3.238,0.021,0.382,0,0,8.526,2.881,6.887,0.54\n720.64vlab898.519,2352.323,0.269,1.077,3.945,6.864,1453.804,0,3.077,0.017,0.52,3.869,0,0,8.126,12.324,0.45\n724vlab807.398,2113.768,0.283,1.131,4.865,8.121,1306.37,0,3.131,0.018,0.476,7.152,0,0,5.464,15.015,0.45\n729.46vlab851.741,2229.858,0.276,1.104,5.332,8.316,1378.117,0,3.104,0.018,0.409,8.539,2.845,0,0,16.129,0.45\n730.72vlab999.924,2617.801,0.256,1.023,6.34,9.734,1617.877,0,3.023,0.016,0.337,5.761,6.914,0,0,19.089,0.45\n732.82vlab725.518,1899.405,0.296,1.185,7.12,10.65,1173.888,0,3.185,0.019,0.363,0,8.526,2.881,0,21.274,0.45\n741.64vlab765.364,2003.722,0.289,1.158,5.656,7.582,1238.358,0,3.158,0.019,0.325,0,5.425,7.181,0,16.36,0.45\n745vlab999.924,2617.801,0.256,1.023,1.956,1.956,2617.801,0,3.023,0.016,1.284,0,8.574,2.735,0,4.889,0.45\n748.912vlab651.941,1706.782,0.309,1.238,1.641,1.641,1706.782,0,3.238,0.021,0.92,0,6.805,5.89,0,4.19,0.45\n749.814vlab1112.773,2913.24,0.242,0.969,3.08,3.08,2913.24,0,2.969,0.014,0.501,0,4.3,7.906,0,7.903,0.45\n751.319vlab1533.648,4015.09,0.202,0.808,4.726,4.726,4015.09,0,2.808,0.011,0.322,0,0,8.397,3.239,12.224,0.45\n751.319vlab1054.841,2761.573,0.249,0.996,0.209,0.209,2761.573,0,2.996,0.015,1.245,0,8.167,3.781,0,0.522,0.54\n751.736vlab1173.888,3073.238,0.236,0.942,0.435,0.435,3073.238,0,2.942,0.014,0.67,0,5.703,6.962,0,1.101,0.54\n751.993vlab1112.773,2913.24,0.242,0.969,0.809,0.809,2913.24,0,2.969,0.014,0.501,0,0,8.825,1.768,2.063,0.54\n752.668vlab947.866,2481.514,0.263,1.05,1.186,1.186,2481.514,0,3.05,0.016,0.437,0,0,6.341,6.387,3.084,0.54\n752.765vlab1306.37,3420.076,0.222,0.888,1.676,1.676,3420.076,0,2.888,0.013,0.301,0,0,0.598,8.98,4.37,0.54\n752.925vlab1238.358,3242.022,0.229,0.915,2.201,2.201,3242.022,0,2.915,0.013,0.269,6.458,0,0,6.268,5.766,0.54\n753.343vlab1533.648,4015.09,0.202,0.808,2.678,2.678,4015.09,0,2.808,0.011,0.206,8.717,2.24,0,0,7.099,0.54\n753.6vlab947.866,2481.514,0.263,1.05,3.211,3.211,2481.514,0,3.05,0.016,0.251,5.425,7.181,0,0,8.577,0.54\n754.275vlab1173.888,3073.238,0.236,0.942,3.554,3.554,3073.238,0,2.942,0.014,0.201,0,7.85,4.401,0,9.681,0.54\n757.637vlab851.741,2229.858,0.276,1.104,5.859,5.859,2229.858,0,3.104,0.018,0.387,0,0,8.509,2.932,15.68,0.45\n760.044vlab999.924,2617.801,0.256,1.023,7.406,7.406,2617.801,0,3.023,0.016,0.306,0,0,6.38,6.348,20.078,0.45\n763.956vlab725.518,1899.405,0.296,1.185,8.594,8.594,1899.405,0,3.185,0.019,0.321,0,0,2.754,8.568,23.797,0.45\n764.858vlab765.364,2003.722,0.289,1.158,10.394,10.394,2003.722,0,3.158,0.019,0.281,5.193,0,0,7.351,28.923,0.45\n766.363vlab1112.773,2913.24,0.242,0.969,12.059,12.059,2913.24,0,2.969,0.014,0.208,7.934,0,0,4.249,33.829,0.45\n772.681vlab651.941,1706.782,0.309,1.238,11.927,11.927,1706.782,0,3.238,0.021,0.254,7.85,4.401,0,0,34.616,0.45\n775.088vlab898.519,2352.323,0.269,1.077,12.894,12.894,2352.323,0,3.077,0.017,0.2,4.772,7.631,0,0,37.912,0.45\n779vlab1255.754,3287.565,0.227,0.908,2.115,1.923,3287.565,0,2.908,0.013,0.673,7.429,5.08,0,0,6.408,0.45\n784.127vlab1255.754,3287.565,0.227,0.908,1.299,1.181,3287.565,0,2.908,0.013,0.673,3.983,8.071,0,0,3.938,0.45\n785.31vlab1190.378,3116.409,0.234,0.935,2.092,1.902,3116.409,0,2.935,0.014,0.696,0,7.438,5.067,0,6.34,0.45\n787.282vlab863.706,2261.182,0.274,1.097,2.777,2.524,2261.182,0,3.097,0.017,0.838,0,3.323,8.364,0,8.414,0.45\n795.563vlab911.141,2385.368,0.268,1.07,2.228,2.025,2385.368,0,3.07,0.017,0.814,0,0,6.699,6.01,6.751,0.45\n798.718vlab1013.971,2654.575,0.254,1.016,2.107,1.916,2654.575,0,3.016,0.016,0.767,2.283,0,0,8.706,6.386,0.45\n803.845vlab961.182,2516.374,0.261,1.043,1.153,1.048,2516.374,0,3.043,0.016,0.791,7.631,0,0,4.772,3.493,0.45\n805.028vlab818.74,2143.461,0.281,1.124,0.981,0.892,2143.461,0,3.124,0.018,0.862,6.915,5.761,0,0,2.972,0.45\n# END · origin 805 s\n805vlac618,1617.877,0.1,0.85,3.232,1.939,236.065,0,1.35,0.02,1.641,6.907,0,0,5.77,9.697,0.9\n812.757vlac1173.888,3073.148,0.1,0.583,1.65,0.99,448.404,0,1.083,0.02,0.67,7.588,0,0,4.84,4.949,0.9\n814.547vlac999.924,2617.725,0.1,0.648,2.916,1.749,381.953,0,1.148,0.02,0.533,8.578,0,0,2.723,8.747,0.9\n817.531vlac2617.725,6853.005,0.1,0.29,4.194,2.517,999.924,0,0.79,0.02,0.208,7.982,4.158,0,0,12.583,0.9\n822.305vlac1617.877,4235.479,0.1,0.457,5.203,3.122,618,0,0.957,0.02,0.259,5.201,7.345,0,0,15.609,0.9\n834.835vlac1378.117,3607.805,0.1,0.519,4.566,2.74,526.416,0,1.019,0.02,0.251,0,7.433,5.075,0,13.698,0.9\n842.593vlac1899.35,4972.354,0.1,0.398,3.98,2.388,725.518,0,0.898,0.02,0.175,0,0,7.872,4.363,11.94,0.9\n844.383vlac2229.793,5837.428,0.1,0.342,4.363,2.618,851.741,0,0.842,0.02,0.138,6.364,0,0,6.364,13.088,0.9\n847.366vlac851.741,2229.793,0.1,0.715,4.211,2.527,325.35,0,1.215,0.02,0.242,0,7.967,4.187,0,12.634,0.9\n852.14vlac725.518,1899.35,0.1,0.782,4.538,2.723,277.135,0,1.282,0.02,1.522,6.849,0,0,5.839,13.613,0.9\n863.03vlac618,1617.877,0.1,0.85,2.563,1.538,236.065,0,1.35,0.02,0.942,7.412,0,0,5.106,7.689,0.9\n865.543vlac1173.888,3073.148,0.1,0.583,4.571,2.743,448.404,0,1.083,0.02,0.484,8.211,0,0,3.685,13.713,0.9\n869.732vlac999.924,2617.725,0.1,0.648,6.684,4.011,381.953,0,1.148,0.02,0.424,8.715,2.246,0,0,20.053,0.9\n876.433vlac2617.725,6853.005,0.1,0.29,8.552,5.131,999.924,0,0.79,0.02,0.174,7.009,5.646,0,0,25.656,0.9\n876.433vlac1899.35,4972.354,0.1,0.398,0.885,0.531,725.518,0,0.898,0.02,0.831,6.907,0,0,5.77,2.654,0.9\n878.556vlac2003.664,5245.44,0.1,0.379,0.636,0.382,765.364,0,0.879,0.02,0.457,7.588,0,0,4.84,1.908,0.9\n879.365vlac1800.467,4713.486,0.1,0.418,1.117,0.67,687.746,0,0.918,0.02,0.36,8.578,0,0,2.723,3.35,0.9\n879.669vlac1706.732,4468.095,0.1,0.437,1.689,1.014,651.941,0,0.937,0.02,0.298,7.982,4.158,0,0,5.068,0.9\n880.174vlac2352.255,6158.024,0.1,0.325,2.291,1.375,898.519,0,0.825,0.02,0.192,5.201,7.345,0,0,6.874,0.9\n881.488vlac2481.442,6496.228,0.1,0.307,2.773,1.664,947.866,0,0.807,0.02,0.158,0,7.433,5.075,0,8.32,0.9\n883.612vlac2617.725,6853.005,0.1,0.29,3.01,1.806,999.924,0,0.79,0.02,0.133,0,0,7.872,4.363,9.029,0.9\n884.42vlac2113.707,5533.523,0.1,0.361,3.451,2.071,807.398,0,0.861,0.02,0.144,6.364,0,0,6.364,10.353,0.9\n884.724vlac2229.793,5837.428,0.1,0.342,4.017,2.41,851.741,0,0.842,0.02,0.125,0,7.967,4.187,0,12.05,0.9\n894.025vlac2617.725,6853.005,0.1,0.29,8.517,5.11,999.924,0,0.79,0.02,0.15,0,5.87,6.823,0,25.55,0.9\n904.915vlac1617.877,4235.479,0.1,0.457,8.606,5.164,618,0,0.957,0.02,0.198,0,0,7.986,4.15,25.819,0.9\n911.617vlac1899.35,4972.354,0.1,0.398,10.639,6.384,725.518,0,0.898,0.02,0.143,7.967,4.187,0,0,31.918,0.9\n918.318vlac2229.793,5837.428,0.1,0.342,10.227,6.136,851.741,0,0.842,0.02,0.115,0,4.795,7.616,0,30.682,0.9\n",
    "category": "Pieces",
    "group": "1977 John Chowning Stria",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "Confluencias",
    "detail": "Six parts · 4:00 · 3–10 voices · play once",
    "file": "pieces/2026-syNo-Confluencias/Confluencias.syn",
    "code": "# CONFLUENCIAS\n# Six parts / 4:00 plus effect tails / 3-10 principal voices / seed 3181.\n# Play once. Pieces turns LOOP off when loaded.\n# A shared 110 : 165 : 220 cell survives every transformation.\n# I  00:00 Umbral           - a common breath acquires edges.\n# II 00:40 Desdoblamiento   - the same breath branches and changes skin.\n# III01:20 Gravedad         - attraction, restraint and pulse pressure.\n# IV 02:00 Caida            - a descent that cannot find its floor.\n# V  02:40 Garganta         - the room feeds itself; ten voices meet.\n# VI 03:20 Memoria          - the branches remember one pitch.\n# The final L rewrite splits three paired states into six sequential parts.\n# Named expressions scope their growth controls; no state leaks between parts.\n!vc\n\n# A quiet, homorhythmic three-voice inhalation; two attacks, then recur.\nflutter=(\n s220v0.32e0143'0.12 t330v0.25e0143'0.12 s440v0.22e0143'0.12\n 0.38s220v0.32e0143'0.12 0.38t330v0.25e0143'0.12 0.38s440v0.22e0143'0.12\n)\n\n# The tissue is shared, not presented as independent demonstrations.\nleaf=(G N7 U0.08 D1.1\n 4s165v0.85e0154'0.15f5.5\n 10t220v0.75e0154'0.15f5\n)\nrunner=(S N10 U0.12 D1.1\n 17?[s a]165v0.65e0154'0.05f4.8\n 25?[s t]220v0.6e0154'0.05f4.3\n)\nclone=(A N5 U0.18 D0.8\n 31?[s t]?[165:220]v0.65e0154'0.05\n 36t165:s55i0.4>2'0.05v0.65e0154'0.05\n)\napex=(H N8 U0.08 D1\n 3a110v0.5e0154'0.12f3.8\n 9t165:s41.25i1>3'0.12v0.65e0154'0.12\n)\npull=(R N8 U0.12 D1.3\n 16t110v0.65e0154'0.12\n 23s165:t55i0.5>2'0.12v0.6e0154'0.12\n)\nroot=(K N2 U0.08 D1.2\n 30?[s t]82.5v0.7e0154'0.05\n 35s110v0.65e0154'0.05\n)\n\nparta=({\n # I / UMBRAL: three continuous strands; fragile common attacks.\n s110v0'3>0.7'29>0.45'8p-0.55e1395\n t165v0'4>0.55'28>0.4'8p0.55e1395\n s220v0'5>0.45'27>0.35'8p0e1395\n (flutter)4\n 8s110v0.75p-0.65e0254'0.32f6\n 8t110v0.75p0e0254'0.32f6\n 8a110v0.75p0.65e0254'0.32f6\n 20s165v0.75p-0.65e0254'0.32f6\n 20t165v0.75p0e0254'0.32f6\n 20a165v0.75p0.65e0254'0.32f6\n 32s220v0.75p-0.65e0254'0.32f6\n 32t220v0.75p0e0254'0.32f6\n 32a220v0.75p0.65e0254'0.32f6\n}r1.2)\n\npartb=({\n # II / DESDOBLAMIENTO: a moving canon, still tied to the opening cell.\n s110v0.45>0.8'40p-0.65>0.2'40e1395\n t165v0.4>0.7'40p0.6>-0.3'40e1395\n s220:t55i0.2>2'40v0.35>0.65'40p0e1395\n leaf runner clone\n 8s110v0.9p-0.65e0254'0.32f6\n 8t165v0.9p0e0254'0.32f6\n 8a220v0.9p0.65e0254'0.32f6\n 20s165v0.9p-0.65e0254'0.32f6\n 20t220v0.9p0e0254'0.32f6\n 20a330v0.9p0.65e0254'0.32f6\n}d0.31r2.2)\n\npartc=({\n # III / GRAVEDAD: a lower centre and a synchronized closing diaphragm.\n s82.5v0.65>0.85'40p-0.45e1395\n t110v0.55>0.75'40p0.45e1395\n a165v0.35>0.55'40p0e1395f3.5\n apex pull root\n 12n3v0>0.4>0'3p-0.8>0.8'3e0\n {n1v0.008'0.04e0}d0.012g0.86>1.04'32f3.2>2.2'40x0.4v0.6'40\n 38s165v0.8p-0.65e0254'0.32f6\n 38t165v0.8p0e0254'0.32f6\n 38a165v0.8p0.65e0254'0.32f6\n}h6>1.2'40r3.5>1.5'40)\n\npartd=({\n # IV / CAIDA: the branches stretch into octave-related descending layers.\n s55v0.4e1395'40p-0.5\n t110v0.35e1395'40p0.5\n s165v0.3e1395'40p0\n 0s1760^55'20v0>0.134>0.5>1>1.5>1.866>2>1.866>1.5>1>0.5>0.134>0'20p-0.6>0.6'20e0\n 3.33333333s1760^55'20v0>0.134>0.5>1>1.5>1.866>2>1.866>1.5>1>0.5>0.134>0'20p-0.6>0.6'20e0\n 6.66666667s1760^55'20v0>0.134>0.5>1>1.5>1.866>2>1.866>1.5>1>0.5>0.134>0'20p-0.6>0.6'20e0\n 10s1760^55'20v0>0.134>0.5>1>1.5>1.866>2>1.866>1.5>1>0.5>0.134>0'20p-0.6>0.6'20e0\n 13.3333333s1760^55'20v0>0.134>0.5>1>1.5>1.866>2>1.866>1.5>1>0.5>0.134>0'20p-0.6>0.6'20e0\n 16.6666667s1760^55'20v0>0.134>0.5>1>1.5>1.866>2>1.866>1.5>1>0.5>0.134>0'20p-0.6>0.6'20e0\n 37s110v0.7p-0.65e0254'0.4f6\n 37t110v0.7p0e0254'0.4f6\n 37a110v0.7p0.65e0254'0.4f6\n 38.3s165v0.7p-0.65e0254'0.4f6\n 38.3t165v0.7p0e0254'0.4f6\n 38.3a165v0.7p0.65e0254'0.4f6\n}r2)\n\nparte=({\n # V / GARGANTA: resonance takes the foreground; five attacks meet two returns.\n s82.5v0.5>0.8'40p-0.6e1395\n t110v0.45>0.7'40p0.6e1395\n a165v0.35>0.6'40p0e1395f4.2\n {\n  n2v0.025p-1'40e0\n  n1v0.025p1'40e0\n }b165>145'32,660>620'32q0.25,0.2k2.2>4'32g0.72>0.82'32,0.68>0.75'32d0.013,0.029x0.25>0.35'32v0'4>3.6'24>0.6'12\n 8s110v1.85p-0.65e0254'0.8f6\n 8t165v1.85p-0.325e0254'0.8f6\n 8a220v1.85p0e0254'0.8f6\n 8q330v1.85p0.325e0254'0.8f6\n 8s440v1.85p0.65e0254'0.8f6\n 16s165v1.85p-0.65e0254'0.8f6\n 16t220v1.85p-0.325e0254'0.8f6\n 16a330v1.85p0e0254'0.8f6\n 16q440v1.85p0.325e0254'0.8f6\n 16s660v1.85p0.65e0254'0.8f6\n 24s220v1.85p-0.65e0254'0.8f6\n 24t220v1.85p-0.325e0254'0.8f6\n 24a220v1.85p0e0254'0.8f6\n 24q220v1.85p0.325e0254'0.8f6\n 24s220v1.85p0.65e0254'0.8f6\n 32s110v1.85p-0.65e0254'0.8f6\n 32t165v1.85p-0.325e0254'0.8f6\n 32a220v1.85p0e0254'0.8f6\n 32q293.333333v1.85p0.325e0254'0.8f6\n 32s330v1.85p0.65e0254'0.8f6\n}h3>0.1'32r2>6'40)\n\npartf=({\n # VI / MEMORIA: the same three strands finally agree, then disappear.\n s110v0.7'4>0.9'28>0'8p-0.5>0'32e0f5>1'40\n t165^110'32v0.7'4>0.9'28>0'8p0.5>0'32e0f5>1'40\n s220^110'32v0.7'4>0.9'28>0'8p0e0f5>1'40\n 4s110v0.55p-0.65e0254'0.38f6\n 4t165v0.55p0e0254'0.38f6\n 4a220v0.55p0.65e0254'0.38f6\n 16s110v0.55p-0.65e0254'0.38f6\n 16t110v0.55p0e0254'0.38f6\n 16a110v0.55p0.65e0254'0.38f6\n 28s110v0.55p-0.65e0254'0.38f6\n 28t110v0.55p0e0254'0.38f6\n 28a110v0.55p0.65e0254'0.38f6\n}r4>0'40)\n\n# One rewrite: ABC -> AB CD EF. The pairs are opening/branching,\n# pressure/fall, throat/memory. Each binding lasts forty seconds.\nL1:ABC A>AB B>CD C>EF @A=parta @B=partb @C=partc @D=partd @E=parte @F=partf\n",
    "category": "Pieces",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "Corte Cero",
    "detail": "2:00 · 160 BPM · evolving feedback / sub pressure · play once",
    "file": "pieces/2026-syNo-Corte-cero/Corte-cero.syn",
    "code": "# CORTE CERO\n# 2:00 exactly / 160 BPM / 80 bars / seed 3181 / play once.\n# Every source excites a feedback return. No dry oscillator reaches the master.\n# 00:00 ARC: establish the pressure grid.\n# 00:30 FRACTURE: narrow the bands and shear the grid.\n# 01:00 WHITE ROOM: open the noise and cut the reverberated mass.\n# 01:30 BLACKOUT: recover the pulse, overload it, extinguish the output.\n# q is reciprocal Q: smaller values make a narrower, more resonant band.\n# Revision 3: independent post-return choppers, no shared master gate.\n# Revision 2: four independent returns per block; continuously moving controls.\n# Sub fundamentals descend to 26 Hz. All excitation remains inside feedback.\n# Outer h/r order is intentional. Output v stays outside the return gain g.\n# LOOP is disabled by the Pieces preset. Cmd+. or Escape disconnects everything.\n!vc\n\n# One beat = 0.375 seconds. The last tick ends exactly at the beat boundary.\nbeata=(\n s145^43'0.15v0>2.8>0'0.15e0p-0.15>0.15'0.15\n 0.1875n1v0.32p0.7e0031'0.035\n 0.335n1v0.22p-0.7e0031'0.04\n)\nbeatb=(\n q160^39'0.14v0>2.9>0'0.14e0p0.25>-0.25'0.14\n 0.09375n1v0.5p-0.8e0031'0.025\n 0.335n2v0.45p0.8e0031'0.04\n)\nbeatc=(\n n1v1.8p0e0061'0.14\n 0.1875q?[330:3300]v0.75p-0.8e0031'0.035\n 0.335n1v0.9p0.8e0031'0.04\n)\nbeatd=(\n s135^41'0.14v0>3.1>0'0.14e0p-0.2>0.2'0.14\n 0.1875s95^39'0.09v2.2p-0.2e0061\n 0.335n1v0.8p0.6e0031'0.04\n)\n\narc=({\n # ARC: pulse / torn surface / sub pressure / moving sideband.\n {\n  (beata)80\n  n2v0.006>0.02'30p-1>0.4'30e0\n  n1v0.018>0.005'30p1>-0.4'30e0\n }b64^49'30,1800^3400'30q0.7>0.18'30,0.35>0.07'30k2.8>6'30g0.76>1.02'30,0.68>0.94'30d0.0039>0.0081'30,0.0117>0.0043'30x0.12>0.52'30v0>2.8>1.6>3.2>0'30h3.09375>2.86'30\n { n3v0.004>0.012'30p-0.8>0.8'30e0 }d0.006>0.0025'30g1.02>1.28'30f3.8>7.4'30x0.12>0.62'30v0>0.7>0.25>1.2>0'30h0.18>1.2'30\n { s46^29'30v0>0.65>0.35>0.8>0'30p-0.25>0.25'30e0 }d0.024>0.036'30g1.1>1.32'30f1.9>0.9'30x0.05>0.2'30v0>2.1>1.3>2.7>0'30h5.5>2.1'30\n { a660^1540'30v0>0.012>0.003>0.018>0'30p1>-1'30e0 }d0.013>0.004'30g0.94>1.16'30f3>6.3'30x0.7>0.15'30v0>0.6>0.2>1>0'30h1.7>0.08'30\n}r0.8>3.5'30)\n\nfracture=({\n # FRACTURE: pulse / torn surface / sub pressure / moving sideband.\n {\n  (beatb)80\n  n2v0.006>0.02'30p-1>0.4'30e0\n  n1v0.018>0.005'30p1>-0.4'30e0\n }b49^92'30,3400^760'30q0.18>0.025'30,0.07>0.018'30k6>8.8'30g0.88>1.16'30,0.82>1.08'30d0.0081>0.0018'30,0.0043>0.015'30x0.52>0.82'30v0>3.2>1.8>3.6>0'30h2.86>3.6'30\n { n3v0.004>0.012'30p-0.8>0.8'30e0 }d0.0025>0.012'30g1.12>1.43'30f7.4>2.6'30x0.62>0.28'30v0>1.2>0.4>1.5>0'30h1.2>0.12'30\n { s29^55'30v0>0.8>0.25>0.9>0'30p0.25>-0.3'30e0 }d0.036>0.019'30g1.24>1.4'30f0.9>2.5'30x0.2>0.05'30v0>2.7>1.7>3.1>0'30h2.1>6.2'30\n { q1540^330'30v0>0.018>0.004>0.025>0'30p-1>1'30e0 }d0.004>0.018'30g1.04>1.3'30f6.3>3.4'30x0.15>0.8'30v0>1>0.3>1.4>0'30h0.08>2.6'30\n}r3.5>7.5'30)\n\nwhite=({\n # WHITE ROOM: pulse / torn surface / sub pressure / moving sideband.\n {\n  (beatc)80\n  n2v0.006>0.02'30p-1>0.4'30e0\n  n1v0.018>0.005'30p1>-0.4'30e0\n }b92^43.5'30,760^5200'30q0.025>0.65'30,0.018>0.45'30k8.8>5.2'30g1.16>0.92'30,1.08>1.22'30d0.0018>0.0057'30,0.015>0.0029'30x0.82>0.28'30v0>3.6>2>3.9>0'30h3.6>1.1'30\n { n3v0.004>0.012'30p-0.8>0.8'30e0 }d0.012>0.0012'30g1.43>1.16'30f2.6>8.5'30x0.28>0.85'30v0>1.5>0.6>2>0'30h0.12>2.3'30\n { s55^26'30v0>0.9>0.3>1>0'30p-0.3>0.3'30e0 }d0.019>0.039'30g1.4>1.18'30f2.5>1.2'30x0.05>0.3'30v0>3.1>2>3.5>0'30h6.2>3.8'30\n { a330^2640'30v0>0.025>0.006>0.03>0'30p1>-1'30e0 }d0.018>0.003'30g1.3>1.12'30f3.4>7.8'30x0.8>0.25'30v0>1.4>0.5>1.8>0'30h2.6>0.2'30\n}r7.5>9'30)\n\nblackout=({\n # BLACKOUT: pulse / torn surface / sub pressure / moving sideband.\n {\n  (beatd)80\n  n2v0.006>0.02'30p-1>0.4'30e0\n  n1v0.018>0.005'30p1>-0.4'30e0\n }b43.5^110'30,5200^440'30q0.1>0.018'30,0.08>0.012'30k8.2>2.2'30g1.12>0.62'30,1.18>0.65'30d0.0057>0.021'30,0.0029>0.014'30x0.58>0.03'30v0>3.9>2.1>3.4>0'30h1.1>3.09375'30\n { n3v0.004>0.012'30p-0.8>0.8'30e0 }d0.0012>0.024'30g1.3>0.88'30f8.5>0.8'30x0.85>0.04'30v0>2>0.7>1.5>0'30h2.3>0.06'30\n { s26^41'30v0>1>0.4>0.7>0'30p0.3>-0.1'30e0 }d0.039>0.026'30g1.3>0.94'30f1.2>0.5'30x0.3>0.02'30v0>3.5>2.2>2.8>0'30h3.8>7'30\n { t2640^110'30v0>0.03>0.009>0.02>0'30p-1>1'30e0 }d0.003>0.031'30g1.26>0.83'30f7.8>1.1'30x0.25>0.9'30v0>1.8>0.5>1.2>0'30h0.2>1.8'30\n}r6>0.5'30v9'0.01>9'28.49>0'1.5)\n\n# Four contiguous blocks, each twenty bars at 160 BPM.\nL0:ABCD A>A @A=arc @B=fracture @C=white @D=blackout\n",
    "category": "Pieces",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "Desordre pour piano",
    "detail": "1064 eighths · held contour with v · rising eighths under each step · pno",
    "file": "pieces/1985-Gyorgy-Ligeti-Desordre/Desordre.syn",
    "code": "# DESORDRE — György Ligeti, Études pour piano, Book 1, No. 1 (1985).\n# Kunze, An Algorithmic Model (Stanford, 1999): each hand is four lists.\n#   mode          white = [pc 0 2 4 5 7 9 11]    black = [pc 1 3 6 8 10]\n#   steps         the signed number on each attack, measured from the cycle origin\n#   transposition the origin (white>b3, then one white step up per cycle;\n#                 black>d#3, then two black steps down). After 253 left-hand\n#                 attacks the origin jumps +20 mode steps: the keyboard floor.\n#   talea         the ^ count. 0v^3 holds that degree for 3 eighths, accented,\n#                 and the two eighths under it climb the mode.\n# v accents the held note at +40% of the written v (v2 → 2.8). The eighths\n# under it stay at 0.7 of that written v. v%100 would double the accent.\n# X in a talea is still the older 1.7× accent.\n# A step that would fall under 20 Hz sounds up the octaves until it clears.\n# Register: held foreground octaves start B3+B4 / D#3+D#4.\n# Passing eighths start C4 D4 / F#3 G#3; they are not octave-doubled.\n# Each hand writes its held upper octave as a parallel ordinary note list.\n# This is the octave model, with deterministic rising background, not a literal\n# transcription of the printed passing figures or later chord voicings.\n# Opening checked against Fig. 1 in Callender, Complementary Collections:\n# https://cliftoncallender.com/img/pdfs/CallenderMCM2017.pdf\n# Pulse: the patch's whole note is 63, so the quarter is 252. Kunze's whole\n# note is 76 (quarter 304). Change !b252 to hear the paper.\n# Cycles meet at eighths 404, 635, 747 and 1064. Sections cut where both\n# taleas land, and stay under 128 cells.\n# rh = right hand, white keys, pan +0.35. lh = left hand, black keys, pan −0.35.\n!t[Desordre pour piano]\n!b252\npno=pno*r5\n\nwhite = [pc 0 2 4 5 7 9 11]\nblack = [pc 1 3 6 8 10]\n\n;<01 1-120>\nrh=(\npno_[pc\nwhite>b3 0v^3 0v^5 1v^3 0v^5 2v^5 1v^3 -1v^7\n-1v^3 -1v^5 2v^3 1v^5 3v^5 2v^3 -2v^7 2v^3\n2v^5 4v^3 3v^5 5v^5 4v^3 -1v^3 0v^4 3v^5\n2v^3 6v^3 5v^5 white>c4 0v^3 0v^5 1v^3\n]v2p0.35\npno_[n4\nb4'b1.5 b4'b2.5 c5'b1.5 b4'b2.5 d5'b2.5 c5'b1.5 a4'b3.5 a4'b1.5\na4'b2.5 d5'b1.5 c5'b2.5 e5'b2.5 d5'b1.5 g4'b3.5 d5'b1.5 d5'b2.5\nf5'b1.5 e5'b2.5 g5'b2.5 f5'b1.5 a4'b1.5 b4'b2 e5'b2.5 d5'b1.5\na5'b1.5 g5'b2.5 c5'b1.5 c5'b2.5 d5'b1.5\n]v2.8p0.35\n)\nlh=(\npno_[pc\nblack>d#3 0v^3 0v^5 1v^3 0v^5 2v^5 2v^3 0v^8\n1v^3 1v^5 2v^3 1v^5 -2v^5 -2v^3 -1v^8 1v^3\n1v^5 2v^3 2v^5 0v^5 -1v^3 -4v^3 -3v^5 0v^5\n-1v^3 3v^3 2v^5 1v^3 -1v^5\n]v2p-0.35\npno_[n4\nd#4'b1.5 d#4'b2.5 f#4'b1.5 d#4'b2.5 g#4'b2.5 g#4'b1.5 d#4'b4 f#4'b1.5\nf#4'b2.5 g#4'b1.5 f#4'b2.5 a#3'b2.5 a#3'b1.5 c#4'b4 f#4'b1.5 f#4'b2.5\ng#4'b1.5 g#4'b2.5 d#4'b2.5 c#4'b1.5 f#3'b1.5 g#3'b2.5 d#4'b2.5 c#4'b1.5\na#4'b1.5 g#4'b2.5 f#4'b1.5 c#4'b2.5\n]v2.8p-0.35\n)\nrh lh\n\n;<02 121-197>\nrh=(\npno_[pc\nwhite>c4 0v^4 2v^5 1v^3 -1v^8 -1v^3 -1v^5 2v^3\n1v^4 3v^5 2v^3 -2v^8 2v^3 2v^5 4v^3 3v^4\n5v^5 4v^3 -1v^3\n]v2p0.35\npno_[n4\nc5'b2 e5'b2.5 d5'b1.5 b4'b4 b4'b1.5 b4'b2.5 e5'b1.5 d5'b2\nf5'b2.5 e5'b1.5 a4'b4 e5'b1.5 e5'b2.5 g5'b1.5 f5'b2 a5'b2.5\ng5'b1.5 b4'b1.5\n]v2.8p0.35\n)\nlh=(\npno_[pc\nblack>d#3 0v^3 -3v^5 -2v^5 -3v^3 -5v^8 black>a#2 0v^3\n0v^5 1v^3 0v^5 2v^5 2v^3 0v^8 1v^3 1v^5\n2v^3 1v^5 -2v^5\n]v2p-0.35\npno_[n4\nd#4'b1.5 g#3'b2.5 a#3'b2.5 g#3'b1.5 d#3'b4 a#3'b1.5 a#3'b2.5 c#4'b1.5\na#3'b2.5 d#4'b2.5 d#4'b1.5 a#3'b4 c#4'b1.5 c#4'b2.5 d#4'b1.5 c#4'b2.5\nf#3'b2.5\n]v2.8p-0.35\n)\nrh lh\n\n;<03 198-272>\nrh=(\npno_[pc\nwhite>c4 0v^5 3v^5 2v^3 6v^3 5v^4 white>d4 0v^3\n0v^5 1v^3 0v^5 2v^5 1v^3 -1v^7 -1v^3 -1v^5\n2v^3 1v^5 3v^5 2v^3\n]v2p0.35\npno_[n4\nc5'b2.5 f5'b2.5 e5'b1.5 b5'b1.5 a5'b2 d5'b1.5 d5'b2.5 e5'b1.5\nd5'b2.5 f5'b2.5 e5'b1.5 c5'b3.5 c5'b1.5 c5'b2.5 f5'b1.5 e5'b2.5\ng5'b2.5 f5'b1.5\n]v2.8p0.35\n)\nlh=(\npno_[pc\nblack>a#2 -2v^3 -1v^8 1v^3 1v^5 2v^3 2v^5 0v^5\n-1v^3 -4v^3 -3v^5 0v^5 -1v^3 3v^3 2v^5 1v^3\n-1v^5 0v^3 -3v^5\n]v2p-0.35\npno_[n4\nf#3'b1.5 g#3'b4 c#4'b1.5 c#4'b2.5 d#4'b1.5 d#4'b2.5 a#3'b2.5 g#3'b1.5\nc#3'b1.5 d#3'b2.5 a#3'b2.5 g#3'b1.5 f#4'b1.5 d#4'b2.5 c#4'b1.5 g#3'b2.5\na#3'b1.5 d#3'b2.5\n]v2.8p-0.35\n)\nrh lh\n\n;<04 273-392>\nrh=(\npno_[pc\nwhite>d4 -2v^7 2v^3 2v^5 4v^3 3v^5 5v^5 4v^3\n-1v^3 0v^4 3v^5 2v^3 6v^3 5v^5 white>e4 0v^3\n0v^5 1v^3 0v^4 2v^5 1v^2 -1v^7 -1v^2 -1v^4\n2v^2 1v^4 3v^4 2v^2 -2v^5 2v^2 2v^3 4v^2\n3v^3 5v^3 4v^1\n]v2p0.35\npno_[n4\nb4'b3.5 f5'b1.5 f5'b2.5 a5'b1.5 g5'b2.5 b5'b2.5 a5'b1.5 c5'b1.5\nd5'b2 g5'b2.5 f5'b1.5 c6'b1.5 b5'b2.5 e5'b1.5 e5'b2.5 f5'b1.5\ne5'b2 g5'b2.5 f5'b1 d5'b3.5 d5'b1 d5'b2 g5'b1 f5'b2\na5'b2 g5'b1 c5'b2.5 g5'b1 g5'b1.5 b5'b1 a5'b1.5 c6'b1.5\nb5'b0.5\n]v2.8p0.35\n)\nlh=(\npno_[pc\nblack>a#2 -2v^5 -3v^3 -5v^8 black>f#2 0v^3 0v^5 1v^3\n0v^5 2v^5 2v^3 0v^8 1v^3 1v^5 2v^3 1v^5\n-2v^5 -2v^2 -1v^7 1v^3 1v^4 2v^3 2v^4 0v^4\n-1v^2 -4v^2 -3v^4 0v^4 -1v^2 3v^2 2v^3 1v^2\n-1v^3\n]v2p-0.35\npno_[n4\nf#3'b2.5 d#3'b1.5 a#2'b4 f#3'b1.5 f#3'b2.5 g#3'b1.5 f#3'b2.5 a#3'b2.5\na#3'b1.5 f#3'b4 g#3'b1.5 g#3'b2.5 a#3'b1.5 g#3'b2.5 c#3'b2.5 c#3'b1\nd#3'b3.5 g#3'b1.5 g#3'b2 a#3'b1.5 a#3'b2 f#3'b2 d#3'b1 g#2'b1\na#2'b2 f#3'b2 d#3'b1 c#4'b1 a#3'b1.5 g#3'b1 d#3'b1.5\n]v2.8p-0.35\n)\nrh lh\n\n;<05 393-511>\nrh=(\npno_[pc\nwhite>e4 -1v^1 0v^3 3v^3 2v^1 6v^1 5v^3 white>f4\n0v^1 0v^2 1v^1 0v^2 2v^2 1v^1 -1v^3 -1v^1\n-1v^2 2v^1 1v^2 3v^2 2v^1 -2v^3 2v^1 2v^2\n4v^1 3v^2 5v^2 4v^1 -1v^1 0v^2 3v^2 2v^1\n6v^1 5v^2 white>g4 0v^1 0v^2 1v^1 0v^2 2v^2\n1v^1 -1v^3 -1v^1 -1v^2 2v^1 1v^2 3v^2 2v^1\n-2v^3 2v^1 2v^2 4v^1 3v^2 5v^2 4v^1 -1v^1\n0v^2 3v^2 2v^1 6v^1 5v^2 white>a4 0v^1 0v^2\n1v^1 0v^2 2v^2 1v^1 -1v^3 -1v^1 -1v^2 2v^1\n1v^2 3v^2 2v^1 -2v^2\n]v2p0.35\npno_[n4\nd5'b0.5 e5'b1.5 a5'b1.5 g5'b0.5 d6'b0.5 c6'b1.5 f5'b0.5 f5'b1\ng5'b0.5 f5'b1 a5'b1 g5'b0.5 e5'b1.5 e5'b0.5 e5'b1 a5'b0.5\ng5'b1 b5'b1 a5'b0.5 d5'b1.5 a5'b0.5 a5'b1 c6'b0.5 b5'b1\nd6'b1 c6'b0.5 e5'b0.5 f5'b1 b5'b1 a5'b0.5 e6'b0.5 d6'b1\ng5'b0.5 g5'b1 a5'b0.5 g5'b1 b5'b1 a5'b0.5 f5'b1.5 f5'b0.5\nf5'b1 b5'b0.5 a5'b1 c6'b1 b5'b0.5 e5'b1.5 b5'b0.5 b5'b1\nd6'b0.5 c6'b1 e6'b1 d6'b0.5 f5'b0.5 g5'b1 c6'b1 b5'b0.5\nf6'b0.5 e6'b1 a5'b0.5 a5'b1 b5'b0.5 a5'b1 c6'b1 b5'b0.5\ng5'b1.5 g5'b0.5 g5'b1 c6'b0.5 b5'b1 d6'b1 c6'b0.5 f5'b1\n]v2.8p0.35\n)\nlh=(\npno_[pc\nblack>f#2 0v^1 -3v^3 -2v^3 -3v^1 -5v^4 black>c#2 0v^1\n0v^3 1v^1 0v^2 2v^2 2v^1 0v^3 1v^1 1v^2\n2v^1 1v^2 -2v^2 -2v^1 -1v^3 1v^1 1v^2 2v^1\n2v^2 0v^2 -1v^1 -4v^1 -3v^2 0v^2 -1v^1 3v^1\n2v^2 1v^1 -1v^2 0v^1 -3v^2 -2v^2 -3v^1 -5v^3\nblack>g#1 0v^1 0v^3 1v^1 0v^2 2v^2 2v^1 0v^3\n1v^1 1v^2 2v^1 1v^2 -2v^2 -2v^1 -1v^3 1v^1\n1v^2 2v^1 2v^2 0v^2 -1v^1 -4v^1 -3v^2 0v^2\n-1v^1 3v^1 2v^2 1v^1 -1v^2 0v^1 -3v^2 -2v^2\n-3v^1\n]v2p-0.35\npno_[n4\nf#3'b0.5 a#2'b1.5 c#3'b1.5 a#2'b0.5 f#2'b2 c#3'b0.5 c#3'b1.5 d#3'b0.5\nc#3'b1 f#3'b1 f#3'b0.5 c#3'b1.5 d#3'b0.5 d#3'b1 f#3'b0.5 d#3'b1\ng#2'b1 g#2'b0.5 a#2'b1.5 d#3'b0.5 d#3'b1 f#3'b0.5 f#3'b1 c#3'b1\na#2'b0.5 d#2'b0.5 f#2'b1 c#3'b1 a#2'b0.5 g#3'b0.5 f#3'b1 d#3'b0.5\na#2'b1 c#3'b0.5 f#2'b1 g#2'b1 f#2'b0.5 c#2'b1.5 g#2'b0.5 g#2'b1.5\na#2'b0.5 g#2'b1 c#3'b1 c#3'b0.5 g#2'b1.5 a#2'b0.5 a#2'b1 c#3'b0.5\na#2'b1 d#2'b1 d#2'b0.5 f#2'b1.5 a#2'b0.5 a#2'b1 c#3'b0.5 c#3'b1\ng#2'b1 f#2'b0.5 a#1'b0.5 c#2'b1 g#2'b1 f#2'b0.5 d#3'b0.5 c#3'b1\na#2'b0.5 f#2'b1 g#2'b0.5 c#2'b1 d#2'b1 c#2'b0.5\n]v2.8p-0.35\n)\nrh lh\n\n;<06 512-631>\nrh=(\npno_[pc\nwhite>a4 2v^1 2v^2 4v^1 3v^2 5v^2 4v^1 -1v^1\n0v^2 3v^2 2v^1 6v^1 5v^2 white>b4 0v^1 0v^2\n1v^1 0v^2 2v^2 1v^1 -1v^2 -1v^1 -1v^2 2v^1\n1v^2 3v^2 2v^1 -2v^2 2v^1 2v^2 4v^1 3v^2\n5v^2 4v^1 -1v^1 0v^2 3v^2 2v^1 6v^1 5v^2\nwhite>c5 0v^1 0v^2 1v^1 0v^2 2v^2 1v^1 -1v^2\n-1v^1 -1v^2 2v^1 1v^2 3v^1 2v^1 -2v^2 2v^1\n2v^2 4v^1 3v^2 5v^2 4v^1 -1v^1 0v^1 3v^2\n2v^1 6v^1 5v^1 white>d5 0v^1 0v^2 1v^1 0v^1\n2v^1 1v^1 -1v^2 -1v^1 -1v^1 2v^1 1v^1 3v^1\n2v^1 -2v^2 2v^1 2v^1 4v^1 3v^1 5v^1 4v^1\n-1v^1 0v^1\n]v2p0.35\npno_[n4\nc6'b0.5 c6'b1 e6'b0.5 d6'b1 f6'b1 e6'b0.5 g5'b0.5 a5'b1\nd6'b1 c6'b0.5 g6'b0.5 f6'b1 b5'b0.5 b5'b1 c6'b0.5 b5'b1\nd6'b1 c6'b0.5 a5'b1 a5'b0.5 a5'b1 d6'b0.5 c6'b1 e6'b1\nd6'b0.5 g5'b1 d6'b0.5 d6'b1 f6'b0.5 e6'b1 g6'b1 f6'b0.5\na5'b0.5 b5'b1 e6'b1 d6'b0.5 a6'b0.5 g6'b1 c6'b0.5 c6'b1\nd6'b0.5 c6'b1 e6'b1 d6'b0.5 b5'b1 b5'b0.5 b5'b1 e6'b0.5\nd6'b1 f6'b0.5 e6'b0.5 a5'b1 e6'b0.5 e6'b1 g6'b0.5 f6'b1\na6'b1 g6'b0.5 b5'b0.5 c6'b0.5 f6'b1 e6'b0.5 b6'b0.5 a6'b0.5\nd6'b0.5 d6'b1 e6'b0.5 d6'b0.5 f6'b0.5 e6'b0.5 c6'b1 c6'b0.5\nc6'b0.5 f6'b0.5 e6'b0.5 g6'b0.5 f6'b0.5 b5'b1 f6'b0.5 f6'b0.5\na6'b0.5 g6'b0.5 b6'b0.5 a6'b0.5 c6'b0.5 d6'b0.5\n]v2.8p0.35\n)\nlh=(\npno_[pc\nblack>g#1 -5v^2 black>d#1 0v^1 0v^2 1v^1 0v^2 2v^2\n2v^1 0v^2 1v^1 1v^2 2v^1 1v^2 -2v^2 -2v^1\n-1v^2 1v^1 1v^2 2v^1 2v^2 0v^2 -1v^1 -4v^1\n-3v^2 0v^2 -1v^1 3v^1 2v^2 1v^1 -1v^2 0v^1\n-3v^2 -2v^2 -3v^1 -5v^2 black>a#0 0v^1 0v^2 1v^1\n0v^2 2v^2 2v^1 0v^2 1v^1 1v^2 2v^1 1v^2\n-2v^2 -2v^1 -1v^2 1v^1 1v^2 2v^1 2v^2 0v^2\n-1v^1 -4v^1 -3v^2 0v^1 -1v^1 3v^1 2v^2 1v^1\n-1v^1 0v^1 -3v^1 -2v^1 -3v^1 -5v^2 black>f#0 0v^1\n0v^1 1v^1 0v^1 2v^1 2v^1 0v^2 1v^1 1v^1\n2v^1 1v^1 -2v^1 -2v^1 -1v^2 1v^1 1v^1 2v^1\n2v^1\n]v2p-0.35\npno_[n4\ng#1'b1 d#2'b0.5 d#2'b1 f#2'b0.5 d#2'b1 g#2'b1 g#2'b0.5 d#2'b1\nf#2'b0.5 f#2'b1 g#2'b0.5 f#2'b1 a#1'b1 a#1'b0.5 c#2'b1 f#2'b0.5\nf#2'b1 g#2'b0.5 g#2'b1 d#2'b1 c#2'b0.5 f#1'b0.5 g#1'b1 d#2'b1\nc#2'b0.5 a#2'b0.5 g#2'b1 f#2'b0.5 c#2'b1 d#2'b0.5 g#1'b1 a#1'b1\ng#1'b0.5 d#2'b1 a#1'b0.5 a#1'b1 c#2'b0.5 a#1'b1 d#2'b1 d#2'b0.5\na#1'b1 c#2'b0.5 c#2'b1 d#2'b0.5 c#2'b1 f#1'b1 f#1'b0.5 g#1'b1\nc#2'b0.5 c#2'b1 d#2'b0.5 d#2'b1 a#1'b1 g#1'b0.5 c#2'b0.5 d#2'b1\na#1'b0.5 g#1'b0.5 f#2'b0.5 d#2'b1 c#2'b0.5 g#1'b0.5 a#1'b0.5 d#2'b0.5\nf#1'b0.5 d#2'b0.5 a#1'b1 f#1'b0.5 f#1'b0.5 g#1'b0.5 f#1'b0.5 a#1'b0.5\na#1'b0.5 f#1'b1 g#1'b0.5 g#1'b0.5 a#1'b0.5 g#1'b0.5 c#2'b0.5 c#2'b0.5\nd#2'b1 g#1'b0.5 g#1'b0.5 a#1'b0.5 a#1'b0.5\n]v2.8p-0.35\n)\nrh lh\n\n;<07 632-750>\nrh=(\npno_[pc\nwhite>d5 3v^1 2v^1 6v^1 5v^1 white>e5 0v^3 0v^5\n1v^3 0v^5 2v^5 1v^3 -1v^8 -1v^3 -1v^5 2v^3\n1v^5 3v^5 2v^3 -2v^8 2v^3 2v^5 4v^3 3v^5\n5v^5 4v^3 -1v^3 0v^5 3v^5 2v^3 6v^3 5v^5\nwhite>f5 0v^3\n]v2p0.35\npno_[n4\ng6'b0.5 f6'b0.5 c7'b0.5 b6'b0.5 e6'b1.5 e6'b2.5 f6'b1.5 e6'b2.5\ng6'b2.5 f6'b1.5 d6'b4 d6'b1.5 d6'b2.5 g6'b1.5 f6'b2.5 a6'b2.5\ng6'b1.5 c6'b4 g6'b1.5 g6'b2.5 b6'b1.5 a6'b2.5 c7'b2.5 b6'b1.5\nd6'b1.5 e6'b2.5 a6'b2.5 g6'b1.5 d7'b1.5 c7'b2.5 f6'b1.5\n]v2.8p0.35\n)\nlh=(\npno_[pc\nblack>f#0 0v^1 -1v^1 -4v^1 -3v^1 black>c#4 0v^5 0v^3\n1v^3 0v^5 2v^3 2v^5 0v^3 1v^5 1v^5 2v^3\n1v^8 -2v^3 -2v^5 -1v^3 1v^5 1v^5 2v^3 2v^8\n0v^3 -1v^5 -4v^3 -3v^5 0v^5 -1v^3 3v^8 black>g#3\n0v^3\n]v2p-0.35\npno_[n4\nf#1'b0.5 d#2'b0.5 g#1'b0.5 a#1'b0.5 c#5'b2.5 c#5'b1.5 d#5'b1.5 c#5'b2.5\nf#5'b1.5 f#5'b2.5 c#5'b1.5 d#5'b2.5 d#5'b2.5 f#5'b1.5 d#5'b4 g#4'b1.5\ng#4'b2.5 a#4'b1.5 d#5'b2.5 d#5'b2.5 f#5'b1.5 f#5'b4 c#5'b1.5 a#4'b2.5\nd#4'b1.5 f#4'b2.5 c#5'b2.5 a#4'b1.5 g#5'b4 g#4'b1.5\n]v2.8p-0.35\n)\nrh lh\n\n;<08 751-854>\nrh=(\npno_[pc\nwhite>f5 0v^5 1v^3 0v^5 2v^5 1v^3 -1v^8 -1v^3\n-1v^5 2v^3 1v^5 3v^5 2v^3 -2v^8 2v^3 2v^5\n4v^3 3v^5 5v^5 4v^3 -1v^3 0v^5 3v^5 2v^3\n6v^3\n]v2p0.35\npno_[n4\nf6'b2.5 g6'b1.5 f6'b2.5 a6'b2.5 g6'b1.5 e6'b4 e6'b1.5 e6'b2.5\na6'b1.5 g6'b2.5 b6'b2.5 a6'b1.5 d6'b4 a6'b1.5 a6'b2.5 c7'b1.5\nb6'b2.5 d7'b2.5 c7'b1.5 e6'b1.5 f6'b2.5 b6'b2.5 a6'b1.5 e7'b1.5\n]v2.8p0.35\n)\nlh=(\npno_[pc\nblack>g#3 0v^5 1v^3 0v^5 2v^5 2v^3 0v^3 1v^5\n1v^6 2v^3 1v^3 -2v^5 -2v^3 -1v^5 1v^3 1v^6\n2v^5 2v^3 0v^8 -1v^3 -4v^6 -3v^3 0v^5 -1v^5\n3v^3\n]v2p-0.35\npno_[n4\ng#4'b2.5 a#4'b1.5 g#4'b2.5 c#5'b2.5 c#5'b1.5 g#4'b1.5 a#4'b2.5 a#4'b3\nc#5'b1.5 a#4'b1.5 d#4'b2.5 d#4'b1.5 f#4'b2.5 a#4'b1.5 a#4'b3 c#5'b2.5\nc#5'b1.5 g#4'b4 f#4'b1.5 a#3'b3 c#4'b1.5 g#4'b2.5 f#4'b2.5 d#5'b1.5\n]v2.8p-0.35\n)\nrh lh\n\n;<09 855-971>\nrh=(\npno_[pc\nwhite>f5 5v^5 white>g5 0v^3 0v^5 1v^3 0v^5 2v^5\n1v^3 -1v^8 -1v^3 -1v^5 2v^3 1v^5 3v^5 2v^3\n-2v^8 2v^3 2v^5 4v^3 3v^5 5v^5 4v^3 -1v^3\n0v^5 3v^5 2v^3 6v^3 5v^5\n]v2p0.35\npno_[n4\nd7'b2.5 g6'b1.5 g6'b2.5 a6'b1.5 g6'b2.5 b6'b2.5 a6'b1.5 f6'b4\nf6'b1.5 f6'b2.5 b6'b1.5 a6'b2.5 c7'b2.5 b6'b1.5 e6'b4 b6'b1.5\nb6'b2.5 d7'b1.5 c7'b2.5 e7'b2.5 d7'b1.5 f6'b1.5 g6'b2.5 c7'b2.5\nb6'b1.5 f7'b1.5 e7'b2.5\n]v2.8p0.35\n)\nlh=(\npno_[pc\nblack>g#3 2v^9 1v^3 -1v^5 0v^3 -3v^5 -2v^6 -3v^3\n-5v^8 black>d#3 0v^3 0v^5 1v^3 0v^6 2v^5 2v^3\n0v^3 1v^5 1v^6 2v^3 1v^3 -2v^5 -2v^3 -1v^5\n1v^3 1v^6 2v^5 2v^3\n]v2p-0.35\npno_[n4\nc#5'b4.5 a#4'b1.5 f#4'b2.5 g#4'b1.5 c#4'b2.5 d#4'b3 c#4'b1.5 g#3'b4\nd#4'b1.5 d#4'b2.5 f#4'b1.5 d#4'b3 g#4'b2.5 g#4'b1.5 d#4'b1.5 f#4'b2.5\nf#4'b3 g#4'b1.5 f#4'b1.5 a#3'b2.5 a#3'b1.5 c#4'b2.5 f#4'b1.5 f#4'b3\ng#4'b2.5 g#4'b1.5\n]v2.8p-0.35\n)\nrh lh\n\n;<10 972-1064>\nrh=(\npno_[pc\nwhite>a5 0v^3 0v^5 1v^3 0v^5 2v^5 1v^3 -1v^8\n-1v^3 -1v^5 2v^3 1v^5 3v^5 2v^3 -2v^8 2v^3\n2v^5 4v^3 3v^5 5v^5 4v^8\n]v2p0.35\npno_[n4\na6'b1.5 a6'b2.5 b6'b1.5 a6'b2.5 c7'b2.5 b6'b1.5 g6'b4 g6'b1.5\ng6'b2.5 c7'b1.5 b6'b2.5 d7'b2.5 c7'b1.5 f6'b4 c7'b1.5 c7'b2.5\ne7'b1.5 d7'b2.5 f7'b2.5 e7'b4\n]v2.8p0.35\n)\nlh=(\npno_[pc\nblack>d#3 0v^9 -1v^3 -4v^7 -3v^3 0v^8 -1v^9 3v^3\n2v^13 1v^3 -1v^11 0v^3 -3v^21\n]v2p-0.35\npno_[n4\nd#4'b4.5 c#4'b1.5 f#3'b3.5 g#3'b1.5 d#4'b4 c#4'b4.5 a#4'b1.5 g#4'b6.5\nf#4'b1.5 c#4'b5.5 d#4'b1.5 g#3'b10.5\n]v2.8p-0.35\n)\nrh lh\n",
    "category": "Pieces",
    "group": "1985 Gyorgy Ligeti Desordre",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "II · Hajdu realization (approximate)",
    "detail": "380 mixture events / 1,900 sinusoids / shared chamber / ~2:56",
    "file": "pieces/1953-1954-Karlheinz-Stockhausen-Elektronische-Studien/Studie-II-Hajdu.syn",
    "code": "# KARLHEINZ STOCKHAUSEN / STUDIE II (1954)\n# syNo realization of the 380-event score data in Georg Hajdu's Max example.\n# Source: Max 9 / Examples / synths / very-special-guest / stockhausen-studie-II.maxpat.\n# Real-time version: Georg Hajdu. Assistance: Les Stuck, Sven Bey, Thorsten Floth,\n# Catrin Groth, Ulrike Luttmann. Special thanks: Werner Funk.\n# Score copyright: 1954 Stockhausen Verlag. The supplied Max example states Used with permission.\n# That credit is retained; score data are NOT relicensed under syNo's 0BSD code license.\n# No Max UI, image assets, or Max DSP source are bundled.\n# See docs/61-hajdu-studie-ii.md for the translation and its sonic differences.\n# Exact row order, roots, mixture types, dB endpoints and rounded-ms timing are retained.\n# syNo uses e0090 edge fades, standard equal-power panning and convolution r4;\n# it does NOT contain yafr2, nor claim sample-identical sound to Max.\n# One common r4v3 output chain; the two After Studies remain separate pieces.\n# Loop OFF. Each line below is one mixture, independent from the next onset.\n# ma / mb / mc / md / me = mixture spacing 1 / 2 / 3 / 4 / 5.\n# Call arguments: root Hz, first linear intensity, last linear intensity, gate seconds.\n# * opens the next argument; *2 reuses argument 2; apostrophe * takes gate from an argument.\n\n!vt\n\n# One reusable relative lattice; each mixture supplies its own root.\nu[0 111.45254855 222.90509711 334.35764566 445.81019422 557.26274277 668.71529133 780.16783988 891.62038844 1003.072937 1114.5254855 1225.9780341 1337.4305827 1448.8831312 1560.3356798 1671.7882283 1783.2407769 1894.6933254 2006.145874 2117.5984225 2229.0509711]:5/1\n\n# MIXTURE 1 / f[j] = root * 5^(j*1/25), j=0..4.\nma=(\n o*\n s[n 1]v*>*e0090:*p-1\n s[n 2]v*2>*3e0090:*4p-1\n s[n 3]v*2>*3e0090:*4p-1\n s[n 4]v*2>*3e0090:*4p-1\n s[n 5]v*2>*3e0090:*4p-1\n)\n\n# MIXTURE 2 / f[j] = root * 5^(j*2/25), j=0..4.\nmb=(\n o*\n s[n 1]v*>*e0090:*p-0.5\n s[n 3]v*2>*3e0090:*4p-0.5\n s[n 5]v*2>*3e0090:*4p-0.5\n s[n 7]v*2>*3e0090:*4p-0.5\n s[n 9]v*2>*3e0090:*4p-0.5\n)\n\n# MIXTURE 3 / f[j] = root * 5^(j*3/25), j=0..4.\nmc=(\n o*\n s[n 1]v*>*e0090:*p0\n s[n 4]v*2>*3e0090:*4p0\n s[n 7]v*2>*3e0090:*4p0\n s[n10]v*2>*3e0090:*4p0\n s[n13]v*2>*3e0090:*4p0\n)\n\n# MIXTURE 4 / f[j] = root * 5^(j*4/25), j=0..4.\nmd=(\n o*\n s[n 1]v*>*e0090:*p0.5\n s[n 5]v*2>*3e0090:*4p0.5\n s[n 9]v*2>*3e0090:*4p0.5\n s[n13]v*2>*3e0090:*4p0.5\n s[n17]v*2>*3e0090:*4p0.5\n)\n\n# MIXTURE 5 / f[j] = root * 5^(j*5/25), j=0..4.\nme=(\n o*\n s[n 1]v*>*e0090:*p1\n s[n 6]v*2>*3e0090:*4p1\n s[n11]v*2>*3e0090:*4p1\n s[n16]v*2>*3e0090:*4p1\n s[n21]v*2>*3e0090:*4p1\n)\n\n# SCORE / onset prefix is in seconds; gates can overlap the next event.\n{\n 0me690,1.4264038732,0.09,1.562\n 0.869mb690,0.09,0.31933205031,0.676\n 1.545mb1010,0.50610719267,0.45106851026,0.769\n 1.562me1310,0.09,1.0098166089,0.932\n 2.314mb785,0.45106851026,0.09,0.634\n 2.948mb1150,0.09,0.31933205031,0.769\n 5.588mc231,1.7957360835,0.45106851026,0.459\n 6.047mc280,0.45106851026,0.28460498942,0.404\n 6.451mc190,0.28460498942,0.09,0.354\n 6.805mc340,0.09,1.1330328706,0.594\n 7.399mc190,1.1330328706,0.09,0.459\n 10.461ma569,0.56786161003,0.31933205031,0.312\n 10.773ma607,0.31933205031,0.09,0.43\n 11.203ma533,0.09,0.71489541125,0.803\n 11.425md736,0.50610719267,0.09,0.43\n 12.018mc1230,0.3582964535,0.09,0.522\n 12.54mc690,0.09,0.71489541125,0.933\n 13.473me362,0.71489541125,1.7957360835,0.82\n 14.293me952,2.5365446381,0.9,0.558\n 14.851me500,0.9,0.09,0.634\n 15.398mb412,0.50610719267,0.09,0.226\n 15.828ma231,0.09,0.28460498942,0.257\n 16.085ma246,0.9,0.28460498942,0.154\n 16.239ma217,0.28460498942,0.50610719267,0.333\n 16.572ma190,0.50610719267,0.09,0.43\n 17.568md1400,0.50610719267,0.09,1.287\n 18.855md647,0.09,0.63715120595,1.562\n 20.417md837,0.71489541125,0.09,1.463\n 21.88md500,0.09,0.56786161003,1.206\n 23.076md1080,0.80212584432,0.09,1.373\n 24.449md319,0.09,0.71489541125,0.43\n 24.879md533,1.0098166089,0.09,0.594\n 25.039mc440,0.09,1.4264038732,0.333\n 25.372mc362,2.8460498942,0.28460498942,0.354\n 25.726mc647,0.28460498942,0.09,0.43\n 28.195me1310,0.09,4.5106851026,0.274\n 28.469me952,5.6786161003,3.582964535,0.594\n 29.063me1810,3.582964535,1.4264038732,0.404\n 29.467me690,1.4264038732,0.09,0.333\n 30.597mb263,0.50610719267,0.09,0.875\n 31.472mb299,0.09,0.40201523294,0.874\n 32.346mb440,0.40201523294,0.09,1.13\n 33.35ma690,0.09,0.71489541125,1.719\n 33.476mb340,0.50610719267,0.31933205031,0.404\n 33.662mb500,0.9,0.50610719267,0.432\n 33.88mb386,0.31933205031,0.09,0.522\n 34.094mb647,0.50610719267,0.09,0.293\n 35.682me690,2.2606977884,0.09,0.875\n 36.114mc469,0.31933205031,0.09,1.133\n 37.247mc319,0.09,0.28460498942,0.82\n 37.331md1490,0.09,0.71489541125,0.213\n 37.544md893,3.1933205031,1.2712837902,0.354\n 37.898md1930,1.2712837902,0.09,0.594\n 38.067mc263,0.40201523294,0.28460498942,1.131\n 38.748ma386,0.09,0.45106851026,0.676\n 39.198mc386,0.28460498942,0.09,0.432\n 39.424ma412,0.63715120595,0.3582964535,0.555\n 39.979ma440,0.3582964535,0.09,0.822\n 40.801ma469,0.09,0.31933205031,0.459\n 41.26ma362,0.9,0.09,0.379\n 42.373ma299,0.09,0.56786161003,0.555\n 42.928ma340,0.9,0.09,0.522\n 44.868mc893,0.56786161003,0.09,0.379\n 45.095me952,5.0610719267,0.09,0.119\n 45.214me690,0.09,1.600451469,0.432\n 45.646me2500,1.600451469,0.09,0.312\n 45.958me952,0.09,0.9,0.43\n 46.388me690,9,0.09,0.164\n 47.023md785,1.0098166089,0.09,0.875\n 47.898md607,0.80212584432,0.09,0.676\n 48.574md785,0.09,0.50610719267,0.995\n 49.569md607,1.0098166089,0.09,1.131\n 50.338mb319,0.09,0.31933205031,0.722\n 51.06mb217,0.45106851026,0.09,0.875\n 51.935mb190,0.40201523294,0.09,1.06\n 52.095ma1310,1.2712837902,0.40201523294,0.428\n 52.095ma1400,0.80212584432,0.09,0.74\n 52.095ma1590,3.1933205031,1.2712837902,0.241\n 53.264mc1080,0.09,1.2712837902,0.378\n 53.264mc736,0.09,1.600451469,1.012\n 53.264mc893,0.09,1.4264038732,1.304\n 53.264mc607,0.09,1.2712837902,1.958\n 53.264mc500,0.09,1.600451469,2.449\n 54.642mc1010,0.09,0.45106851026,0.614\n 54.869mb362,0.28460498942,0.09,0.654\n 54.995mb607,1.600451469,0.09,0.528\n 55.242mb412,0.9,0.09,0.281\n 55.396mb469,0.50610719267,0.09,0.127\n 56.065me2500,0.09,0.63715120595,0.738\n 56.469me1310,0.09,0.50610719267,0.333\n 57.519mb785,2.8460498942,1.4264038732,0.293\n 57.519mb690,2.0148490247,0.80212584432,0.724\n 57.519mb1150,1.0098166089,0.31933205031,1.102\n 57.519mb1010,1.4264038732,0.22606977884,1.36\n 57.519mb893,0.71489541125,0.09,1.693\n 60.144mb1310,0.09,1.2712837902,0.824\n 60.635mb2340,0.71489541125,1.600451469,0.333\n 60.833mc1400,0.9,0.09,0.601\n 61.008mc647,0.50610719267,0.09,0.427\n 61.207mc837,0.28460498942,0.09,0.227\n 62.361md500,0.09,0.40201523294,0.112\n 62.673ma1150,0.09,3.1933205031,0.594\n 62.673ma1230,0.09,5.0610719267,1.026\n 62.673ma1080,0.09,3.582964535,1.828\n 62.673ma952,0.09,4.5106851026,2.15\n 63.336mb1150,0.50610719267,0.09,0.182\n 63.768me1310,0.09,0.71489541125,1.875\n 64.147me690,0.1600451469,0.80212584432,1.496\n 64.501mb3680,0.09,0.31933205031,0.808\n 64.7md1700,0.09,0.9,0.609\n 64.898me1810,0.09,0.50610719267,0.411\n 65.155md2840,0.09,0.31933205031,0.154\n 65.453mb837,0.09,1.7957360835,0.227\n 65.453mb500,0.09,0.45106851026,0.539\n 65.855ma386,2.5365446381,0.09,2.625\n 66.413ma362,5.0610719267,0.09,2.067\n 66.872ma412,4.0201523294,0.09,1.608\n 67.396ma386,2.0148490247,0.09,1.084\n 67.886ma469,3.1933205031,0.09,0.594\n 69.477me690,0.09,0.40201523294,1.814\n 70.071me500,0.25365446381,0.63715120595,1.219\n 70.53me1810,0.40201523294,0.80212584432,0.76\n 70.886me1310,0.40201523294,0.50610719267,0.404\n 71.218mb1700,2.8460498942,0.09,0.769\n 72.038ma785,0.50610719267,0.22606977884,0.227\n 72.038ma893,2.8460498942,0.09,0.362\n 72.495mc952,0.09,0.3582964535,1.046\n 72.67mc2060,0.09,0.9,0.871\n 72.927mc1230,0.09,0.3582964535,0.614\n 73.071mc2670,0.09,0.3582964535,0.47\n 73.328mc1230,0.09,0.56786161003,0.213\n 74.391mc553,0.09,1.1330328706,0.164\n 74.391mc362,0.09,1.600451469,0.282\n 74.391mc647,0.09,0.56786161003,0.714\n 74.849md362,0.63715120595,0.09,1.125\n 75.483md607,0.71489541125,0.09,0.491\n 75.656mb1490,0.31933205031,0.28460498942,0.257\n 75.656mc837,1.0098166089,0.40201523294,0.55\n 75.656mc1490,1.600451469,0.28460498942,0.862\n 75.656mc1230,1.0098166089,0.09,1.104\n 78.29me1310,0.09,1.600451469,0.681\n 78.454me1810,0.1600451469,0.50610719267,0.517\n 78.68me4760,0.45106851026,0.9,0.291\n 78.767me2500,0.56786161003,0.9,0.205\n 78.886me3450,0.71489541125,0.9,0.085\n 79.303mb1400,0.09,1.7957360835,1.037\n 79.659mb1590,0.09,1.0098166089,0.681\n 79.881mb1230,0.09,2.0148490247,0.45\n 79.881ma500,0.09,3.1933205031,0.432\n 80.108md1010,0.56786161003,0.09,0.241\n 80.401md178,1.600451469,0.09,0.432\n 80.658md319,0.71489541125,0.09,0.354\n 80.899md100,1.2712837902,0.09,0.199\n 81.173md569,0.31933205031,0.09,0.293\n 81.485ma412,1.1330328706,0.09,0.119\n 81.615ma893,3.1933205031,0.09,0.164\n 81.712mb412,1.600451469,0.09,0.127\n 82.186mb263,0.50610719267,0.09,0.135\n 82.519mb1010,5.0610719267,0.09,0.164\n 82.793me952,3.582964535,0.09,0.112\n 82.957mc1010,2.8460498942,0.09,0.594\n 83.29mc2840,1.2712837902,0.09,0.459\n 83.583mc607,0.3582964535,0.09,0.404\n 83.827mc362,1.4264038732,0.09,0.522\n 84.259mc231,1.2712837902,0.09,0.312\n 84.394mc1080,2.8460498942,0.09,0.432\n 84.558mc386,0.71489541125,0.09,0.118\n 84.65mb736,0.31933205031,0.09,0.213\n 85.029mb190,0.80212584432,0.09,0.241\n 85.362mb299,5.0610719267,0.09,0.312\n 85.766mb469,2.0148490247,0.09,0.211\n 86.196mb1150,0.63715120595,0.09,0.186\n 86.552me1810,0.45106851026,0.09,0.491\n 86.696me500,0.3582964535,0.09,0.404\n 86.885mc362,0.56786161003,0.09,0.215\n 87.195ma217,0.50610719267,0.09,0.089\n 87.343ma319,0.9,0.09,0.058\n 87.57ma147,2.8460498942,0.09,0.098\n 87.724ma469,9,0.09,0.164\n 87.922me362,0.40201523294,0.09,0.404\n 88.276me690,0.45106851026,0.09,0.378\n 88.8me1310,0.9,0.09,0.432\n 89.259me2500,1.0098166089,0.09,0.356\n 89.853ma362,0.3582964535,0.09,0.144\n 90.028ma785,3.582964535,0.09,0.257\n 90.34ma1700,2.0148490247,0.63715120595,0.213\n 90.553mc1230,0.63715120595,0.09,0.105\n 90.739mc440,1.7957360835,0.09,0.08\n 90.952mc263,2.8460498942,0.09,0.227\n 91.127mc2060,1.0098166089,0.09,0.175\n 91.325mc736,0.3582964535,0.09,0.227\n 91.552md138,1.600451469,0.09,0.112\n 91.885md785,0.56786161003,0.09,0.127\n 92.039mb280,0.50610719267,0.09,0.164\n 92.126mb1400,2.2606977884,0.09,0.332\n 92.302mb893,4.0201523294,0.09,0.432\n 92.406ma647,0.56786161003,0.09,0.459\n 92.865ma203,1.1330328706,0.09,0.491\n 93.389ma138,2.2606977884,0.09,0.594\n 93.983ma440,4.5106851026,0.09,0.524\n 94.473ma299,9,0.09,0.524\n 94.997me190,0.9,0.09,0.227\n 95.29me1310,2.0148490247,0.09,0.154\n 95.722me362,0.31933205031,0.09,0.198\n 95.963md837,2.0148490247,0.09,0.087\n 96.089md469,0.63715120595,0.09,0.226\n 96.186md2670,0.3582964535,0.09,0.164\n 96.315md1490,1.600451469,0.09,0.293\n 96.459mc190,0.9,0.09,0.118\n 96.551ma952,9,0.09,0.421\n 96.715md190,0.40201523294,0.09,0.356\n 96.869md607,0.40201523294,0.09,0.274\n 96.973md1080,0.80212584432,0.09,0.459\n 97.159me690,9,0.09,0.046\n 97.323me1310,2.8460498942,0.09,0.062\n 97.473me362,0.9,0.09,0.164\n 97.599me4760,5.0610719267,0.09,0.106\n 97.73me2500,9,0.09,0.079\n 97.865mb340,0.63715120595,0.09,0.154\n 98.177mb138,1.7957360835,0.09,0.186\n 98.451mb553,0.3582964535,0.09,0.126\n 98.692mb837,1.0098166089,0.09,0.105\n 98.878mc167,0.45106851026,0.09,0.274\n 99.152mc280,2.8460498942,0.09,0.312\n 99.611mb412,0.09,2.5365446381,0.164\n 99.923md1010,0.56786161003,0.09,0.512\n 99.923md569,0.50610719267,0.09,0.274\n 99.923md340,0.28460498942,0.09,0.828\n 101.616me138,0.09,0.45106851026,2.86\n 102.25me263,0.17957360835,0.56786161003,2.226\n 103.019me500,0.40201523294,1.0098166089,1.457\n 103.358mc1700,0.71489541125,0.09,0.786\n 103.543me1810,0.71489541125,1.2712837902,0.933\n 103.79mc2840,0.80212584432,0.09,0.354\n 104.895ma952,3.1933205031,0.40201523294,1.795\n 104.895ma607,4.0201523294,1.0098166089,1.161\n 104.895ma412,6.3715120595,1.7957360835,0.869\n 104.895ma280,9,5.0610719267,0.379\n 104.895ma190,1.7957360835,0.09,2.615\n 106.798mb299,0.09,0.9,0.257\n 106.798mb190,0.09,0.80212584432,0.402\n 107.725mc1080,0.50610719267,0.09,1.564\n 107.725mc647,2.2606977884,1.1330328706,0.432\n 107.725mc386,1.0098166089,0.40201523294,0.744\n 108.424ma1700,2.2606977884,0.09,1.364\n 108.424ma1150,1.600451469,0.09,1.768\n 108.424ma553,5.6786161003,0.09,0.55\n 108.424ma362,4.0201523294,0.09,1.009\n 110.782md837,0.09,0.45106851026,5.182\n 111.844md500,0.14264038732,0.50610719267,4.121\n 112.977md2840,0.3582964535,0.9,2.988\n 113.972md263,0.63715120595,1.1330328706,1.993\n 114.905md1490,1.0098166089,1.600451469,1.06\n 115.915me190,5.0610719267,0.09,0.154\n 116.142mb2200,0.09,4.0201523294,0.846\n 116.142mb893,0.09,1.7957360835,2.073\n 116.142mb569,0.09,2.2606977884,1.551\n 116.988mc100,0.45106851026,0.09,2.097\n 117.262mc469,0.80212584432,0.09,1.823\n 117.856mc785,1.1330328706,0.09,1.228\n 118.26mc299,1.7957360835,0.09,0.824\n 118.751mc167,3.1933205031,0.09,0.333\n 119.649md2060,0.9,0.31933205031,0.744\n 119.649md1080,0.63715120595,0.22606977884,0.862\n 119.649md362,1.0098166089,0.63715120595,0.312\n 119.649md190,0.56786161003,0.09,1.175\n 120.722me500,0.09,0.45106851026,1.378\n 121.394ma299,9,0.09,0.274\n 121.542me3450,0.31933205031,0.45106851026,0.558\n 121.988mb837,0.09,2.0148490247,0.883\n 121.988mb533,0.09,3.582964535,0.665\n 121.988mb340,0.09,1.2712837902,1.301\n 121.988mb217,0.09,5.0610719267,0.306\n 121.988mb138,0.09,1.0098166089,1.667\n 125.582ma469,9,0.09,0.43\n 125.582ma138,5.6786161003,0.09,1.563\n 125.968md1150,0.80212584432,0.09,0.677\n 126.132mc263,0.31933205031,0.09,0.726\n 126.244mc1230,0.40201523294,0.09,0.614\n 126.43mc736,0.71489541125,0.09,0.428\n 126.616mc1930,0.9,0.09,0.241\n 127.608me362,0.09,0.31933205031,1.545\n 128.067me190,0.20148490247,0.50610719267,1.085\n 128.558me1310,0.45106851026,0.9,0.594\n 129.897mb607,0.09,1.1330328706,2.176\n 129.897mb386,0.09,3.1933205031,0.634\n 129.897mb246,0.09,1.7957360835,1.454\n 129.897mb157,0.09,0.9,2.852\n 133.211ma263,1.600451469,0.09,1.14\n 133.565ma386,3.1933205031,0.09,0.786\n 133.919ma1230,4.5106851026,0.09,0.432\n 134.351me952,1.600451469,0.09,0.085\n 134.351me2500,1.0098166089,0.09,0.205\n 134.351me362,0.71489541125,0.09,0.369\n 134.351me4760,0.45106851026,0.09,0.681\n 134.351me690,0.31933205031,0.09,0.908\n 135.729md1400,0.40201523294,0.31933205031,0.213\n 135.729md785,0.31933205031,0.09,0.672\n 136.082mb412,0.09,2.8460498942,0.875\n 136.514mc190,0.71489541125,0.09,0.293\n 137.441mc280,1.1330328706,0.09,0.135\n 137.698mc340,1.2712837902,0.09,0.092\n 139.26mc213,1.600451469,0.09,0.199\n 139.664me1310,0.45106851026,0.09,1.164\n 140.096ma533,1.4264038732,0.09,0.459\n 140.096ma785,1.1330328706,0.09,0.717\n 140.488md1080,0.09,0.45106851026,1.577\n 142.065md1930,0.40201523294,0.28460498942,0.404\n 142.469md190,0.28460498942,0.09,0.257\n 142.726md607,0.09,0.31933205031,0.995\n 143.721md340,0.3582964535,0.09,0.634\n 144.17mb386,0.09,0.80212584432,0.727\n 144.257mb157,0.09,1.1330328706,0.64\n 144.303mb100,0.09,1.7957360835,0.594\n 144.542me1810,0.3582964535,0.09,1.547\n 145.058me263,0.9,0.09,1.031\n 145.878me138,3.582964535,0.09,0.211\n 146.592mb386,0.50610719267,0.09,0.154\n 146.673mb340,0.28460498942,0.09,0.055\n 146.985mc469,0.09,3.1933205031,0.634\n 146.985mc280,0.09,0.71489541125,1.766\n 146.985mc785,0.09,0.31933205031,1.878\n 146.985mc167,0.09,1.1330328706,2.077\n 146.985mc100,0.09,0.56786161003,2.433\n 148.57ma440,5.6786161003,1.1330328706,0.432\n 149.002ma362,1.1330328706,0.09,0.118\n 149.12ma386,0.09,0.56786161003,1.562\n 149.581md1150,1.600451469,0.09,0.404\n 149.808ma299,3.1933205031,2.5365446381,0.076\n 149.808ma203,2.2606977884,1.0098166089,0.432\n 149.808ma647,2.0148490247,0.63715120595,0.644\n 149.808ma440,1.2712837902,0.12712837902,1.239\n 149.808ma138,5.6786161003,0.09,1.366\n 150.682ma469,2.2606977884,0.09,0.227\n 151.977mc569,1.1330328706,0.09,0.581\n 152.039md263,0.09,0.80212584432,0.135\n 152.174md837,1.600451469,0.50610719267,0.075\n 152.249md1490,0.50610719267,2.8460498942,0.257\n 152.594mb569,0.09,0.28460498942,2.333\n 152.78mb893,0.11330328706,0.31933205031,2.147\n 153.073mb362,0.10098166089,0.40201523294,1.854\n 154.206mb2200,0.31933205031,0.45106851026,0.722\n 155.094me362,0.09,0.3582964535,0.333\n 155.427me263,1.4264038732,0.09,0.722\n 156.93md138,0.09,0.71489541125,0.594\n 156.93md785,0.09,0.63715120595,0.759\n 157.497ma440,1.600451469,0.56786161003,0.072\n 157.584mb412,0.56786161003,0.09,0.379\n 157.917mb469,0.80212584432,0.09,0.82\n 158.977mb362,2.0148490247,0.09,0.181\n 160.539mb533,0.63715120595,0.09,0.558\n 161.261mb607,5.0610719267,0.09,0.378\n 161.752me690,0.09,0.80212584432,0.594\n 162.346me190,3.1933205031,0.80212584432,0.105\n 162.451me362,0.80212584432,0.45106851026,0.186\n 162.637me2500,0.45106851026,2.0148490247,0.059\n 163.071mc500,0.71489541125,0.09,0.933\n 164.004mc893,0.09,2.8460498942,1.562\n 164.172mb217,0.09,5.0610719267,0.274\n 164.336md319,1.7957360835,0.09,1.707\n 164.629md569,2.5365446381,0.09,1.415\n 164.733md1010,4.0201523294,0.09,1.311\n 165.224md100,5.0610719267,0.09,0.82\n 165.567mc1080,4.0201523294,0.09,0.333\n 166.029me690,2.8460498942,2.5365446381,0.227\n 166.256me500,2.5365446381,2.0148490247,0.033\n 166.289me1310,2.0148490247,1.1330328706,0.118\n 166.407me952,1.1330328706,0.80212584432,0.062\n 166.469me1810,0.80212584432,0.09,0.432\n 167.179mc440,0.09,0.31933205031,0.594\n 167.734mc569,0.3582964535,0.09,0.241\n 167.773mc263,0.63715120595,0.09,0.241\n 168.533mc469,1.1330328706,0.09,0.356\n 169.466mc386,9,0.09,0.722\n 171.028ma121,4.0201523294,0.28460498942,0.82\n 171.848ma138,0.28460498942,3.1933205031,0.43\n 172.278ma100,5.0610719267,0.09,1.562\n 173.84ma129,0.09,3.582964535,0.594\n 174.434ma107,4.5106851026,0.09,1.093\n 174.434ma107,4.5106851026,0.09,1.093\n}r4v3\n",
    "category": "Pieces",
    "group": "1953-1954 Karlheinz Stockhausen Elektronische Studien",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "Imago · genome",
    "detail": "0.089 s of glass / 223 wavesets / the material of the whole piece",
    "file": "pieces/2002-Trevor-Wishart-Imago/Imago-genome.syn",
    "code": "!t[Imago 2002 · genome]\n# Study after Trevor Wishart, Imago (2002): the whole piece grows from the clink of two glasses.\n# The genome: 0.089 s; partials 1762 and 1861 Hz, 3120 and 3356 Hz; 223 wavesets.\n# Proposed: W(glass) will analyse these wavesets and let them evolve.\n\n(s[\"/samples/glass.wav\"]v9'0.6)4\n;\n# two clinks overlapping at 0.3 s: the start of a texture\ns[\"/samples/glass.wav\"]v9'1 0.3s[\"/samples/glass.wav\"]v7'1\n",
    "category": "Pieces",
    "group": "2002 Trevor Wishart Imago",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "Imago · paragraph 1",
    "detail": "Six phrases in current syntax / motif, circling, accelerando, fugu, cauldron, birds",
    "file": "pieces/2002-Trevor-Wishart-Imago/Imago-paragraph-1.syn",
    "code": "!t[Imago 2002 · paragraph 1]\n# Study of Imago's paragraph 1 with current syNo syntax (Wishart, Sound Composition,\n# ch. 11, pp. 101–108). Scrub speed p:s transposes, p~f stretches, pan paths circle.\n# p~f:s stretches and transposes in one step; p:s^e glides the speed (exponential glissando).\n# ?[...] inside a scrub step draws per event and loop. Still missing: W (wavesets).\n!stretch=paul\n@v = /samples\n!sa\n\n;<phrase 1>\n# the clink, its repetition and the rising motif; flat, no reverberation\ns[@v glass:0[0'0.5]]'0.5v5\n;\ns[@v glass:0[0'0.25 0'0.25]]'0.5v5\n;\ns[@v glass:0[0:1'0.08 0:1.06'0.08 0:1.12'0.08 0:1.19'0.08 0:1.26'0.6]]'1v5\n\n;<phrase 2>\n# slower, rising then falling on stable pitches, circling in space\ns[@v glass:0[0'0.6]]'0.6v5\n;\ns[@v glass:0[0:1'0.3 0:1.12'0.3 0:1.26'0.3 0:1.12'0.3 0:1'0.3 0:0.94'0.8]]'2.3v5p-1>1>-1>1'2.3r1\n\n;<phrase 3>\n# an accelerando so fast it becomes pitch; reverberation at the end\ns[@v glass:0[0'0.6]]'0.6v5\n;\ns[@v glass:0[0:1'0.1200 0:1'0.1032 0:1'0.0888 0:1'0.0763 0:1'0.0656 0:1'0.0565 0:1'0.0485 0:1'0.0418 0:1'0.0359 0:1'0.0309 0:1'0.0266 0:1'0.0228 0:1'0.0196 0:1'0.0169 0:1'0.0145 0:1'0.0125 0:1'0.0107 0:1'0.0092 0:1'0.0079 0:1'0.0068 0:1'0.0059 0:1'0.0051 0:1'0.0043 0:1'0.4]]'1.6v5r6\n\n;<phrase 4>\n# the motif, then a repeated note that spreads in register and space\ns[@v glass:0[0:1'0.08 0:1.06'0.08 0:1.12'0.08 0:1.19'0.08 0:1.26'0.6]]'1v5p-0.5\n;\ns[@v glass:0[0:0.980'0.09 0:1.040'0.09 0:0.940'0.09 0:1.080'0.09 0:0.900'0.09 0:1.120'0.09 0:0.860'0.09 0:1.160'0.09 0:0.820'0.09 0:1.200'0.09 0:0.780'0.09 0:1.240'0.09 0:0.740'0.09 0:1.280'0.09 0:0.700'0.09 0:1.320'0.09 0:0.660'0.09 0:1.360'0.09 0:0.620'0.09 0:1.400'0.09 0:0.580'0.09 0:1.440'0.09 0:0.540'0.09 0:1.480'0.09 0:0.500'0.09 0:1.520'0.09 0:0.460'0.09 0:1.560'0.09 0:0.420'0.09 0:1.600'0.09 0:0.380'0.09 0:1.640'0.09]]'2.9v4p0>-1>1>-0.8>0.8'2.9r2\n;\n# from one pitch to a harmony: fifth and octave enter on the same resonance (a mix, not yet W)\ns[@v glass:0[0~p70'3]]'3v4r3\n0.5s[@v glass:0[0~p70:1.5'2.5]]'2.5v0>3'2.5r3\n1s[@v glass:0[0~p70:2'2]]'2v0>2.5'2r3\n;\n# fugu: the reversed clink spliced onto the original\ns[@v glass:0[0:-1'0.09 0:1'0.09]]'0.18v5r4\n\n;<phrase 5 · cauldron>\n# bells: freezes stacked in octaves with synchronised attacks (Wishart's stack)\ns[@v glass:0[0~p140:0.5'4]]'4v4r5p-0.4\ns[@v glass:0[0~p140'4]]'4v3r5\ns[@v glass:0[0~p140:2'4]]'4v2r5p0.4\n1s[@v glass:0[0.5~p140:0.5'4]]'4v3r5p0.6\n;\n# the dipper: towards a drum and back, the anacrusis of the whole piece\ns[@v glass:0[0:1'0.12 0:0.7'0.12 0:0.5'0.12 0:0.35'0.12 0:0.25'0.12 0:0.35'0.12 0:0.5'0.12 0:0.7'0.12 0:1'0.12]]'1.1v5r2\n\n;<phrase 6 · birds>\n# the tail slides upwards (exponential glissando) and gathers into a flock;\n# every bird draws its own pitch, glide and timing (seeded ?[...] inside the scrub)\n(s[@v glass:0[0:?[0.94:1.08]'0.03 ?[0.3:0.45]:?[0.9:1.12]^?[1.6:2.1]'?[0.15:0.35] 0.5:?[1.5:2]^?[1.3:1.7]'?[0.08:0.2]]]'0.6v4p?r3~?3)12\n;\n# two streams of impulses decelerating until they sound plucked\ns[@v glass:0[0:1'0.040 0:1'0.047 0:1'0.056 0:1'0.066 0:1'0.078 0:1'0.092 0:1'0.108 0:1'0.127 0:1'0.150 0:1'0.177 0:1'0.209 0:1'0.247 0:1'0.292 0:1'0.344 0:1'0.406 0:1'0.479]]'2.6v4p-0.7f6r3\ns[@v glass:0[0:1'0.040 0:1'0.047 0:1'0.056 0:1'0.066 0:1'0.078 0:1'0.092 0:1'0.108 0:1'0.127 0:1'0.150 0:1'0.177 0:1'0.209 0:1'0.247 0:1'0.292 0:1'0.344 0:1'0.406 0:1'0.479]]'2.6v4p0.7f7r3\n",
    "category": "Pieces",
    "group": "2002 Trevor Wishart Imago",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "Imago · spectral",
    "detail": "glass genome through X: freeze, blur, stack, scatter and a bus freeze ramp",
    "file": "pieces/2002-Trevor-Wishart-Imago/Imago-spectral.syn",
    "code": "# IMAGO 2002 · SPECTRAL — the glass genome through the new X processor.\n# Freeze holds the clink; blur smears the sea; stack and scatter diffuse the metal.\n# A bus X0>9 opens the freeze slowly instead of switching it on.\n!t[Imago 2002 · spectral]\n@v = /samples\n!sa\n;<clink>\ns[@v glass:0]'0.5v6\n;<freeze>\ns[@v glass:0]'4v6X9\n;<blur>\n0.5s[@v glass:0]'4v5X9,0>6\n;<stack>\n1s[@v glass:0[0~p140:0.5'3]]'3v5X8,2,0>4\n;<scatter>\n1.5s[@v glass:0]'3v4X9,0,0,0,0>8\n;<bus freeze>\n{2.5s[@v glass:0]'3v4}X0>9\n",
    "category": "Pieces",
    "group": "2002 Trevor Wishart Imago",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "Imago · stretches",
    "detail": "Paulstretch on the genome / progressive, bells, attack and tail, noise band",
    "file": "pieces/2002-Trevor-Wishart-Imago/Imago-stretches.syn",
    "code": "!t[Imago 2002 · stretches]\n# Wishart's stretches (Sound Composition, ch. 11). Global !stretch=paul;\n# ~w chooses WSOLA for a single step.\n# The genome lasts 0.089 s. Each step's source is hold/factor: around 0.043 s\n# Paulstretch uses its full window (2048 samples); shorter sources shrink the\n# window and blur the spectrum.\n!stretch=paul\n@v = /samples\n;<progressive stretch>\n# example 5: the inharmonic attack appears as the factor grows\ns[@v glass:0[0~2'0.18 0~6'0.6 0~20'2 0~60'5.3]]'8.2v4\n;<inharmonic bell>\n# freeze near the start: inharmonic spectrum (factor = 6 s / 0.043 s)\ns[@v glass:0[0~140'6]]'6.5v4r4p-0.3\n;<pitched bell>\n# freeze near the end: pitched spectrum\ns[@v glass:0[0.5~140'6]]'6.5v4r4p0.3\n;<attack and tail>\n# keep the attack (10 ms at speed 1) and stretch only the tail\ns[@v glass:0[0:1'0.01 0.12~100'5]]'5.5v4r3\n;<freeze and return>\n# a grain frozen with Paulstretch, then the same clink barely stretched with WSOLA\ns[@v glass:0[0~p140'6 0~w2'0.18]]'6.5v4r3\n;<noise band>\n# example 31: the whole clink x200; the attack dissolves into coloured noise\ns[@v glass:0[0~200'18]]'18v3r5\n",
    "category": "Pieces",
    "group": "2002 Trevor Wishart Imago",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "JCR513 · endless glissandi",
    "detail": "After Risset cat513: 10 IOS components + high layer",
    "file": "pieces/1969-Jean-Claude-Risset-Mutations/04-JCR513-Endless-glissandi.syn",
    "code": "# JCR513 · Endless glissandi with 3 IOs\n# After the Music V score in M5Live (cat513.txt), not a reconstruction.\n# IOS is Lazzarini's interpolating oscillator; syNo has no IOS carrier,\n# so this byscore uses table-modulated PM. The original ten notes start at\n# t=0 with phase offsets; syNo has no per-event phase, so the entries are\n# staggered. Each entry fades in and out (v0>9>0), so the overlap reads as an\n# endless glissando rather than a block. That also keeps the phase-coherent sum\n# and the 255-tap shifters under the browser's real-time budget.\n!t[Risset · JCR513 · endless glissandi]\n!b60\n;cluster\n0s850>3900:[T[1 .5 .25](170)*1]'2v0>9>0\n1s852>3910:[T[1 .5 .25](172)o2*1]'2v0>9>0\n2s854>3920::[T[1 .5 .25](174)*1]'2v0>9>0\n3s856>3930:[T[1 .5 .25](176)o4*1]'2v0>9>0\n4s858>3940::[T[1 .5 .25](178)*1]'2v0>9>0\n5s860>3950:[T[1 .5 .25](180)o6*1]'2v0>9>0\n6s862>3960::[T[1 .5 .25](182)*1]'2v0>9>0\n7s864>3970:[T[1 .5 .25](184)o8*1]'2v0>9>0\n8s866>3980::[T[1 .5 .25](186)*1]'2v0>9>0\n9s868>3990:[T[1 .5 .25](188)o10*1]'2v0>9>0\n# third IOS layer: high cross-modulated\n4s1700>7800:[T[1 .5 .25](340)*1]'4v0>9>0\n",
    "category": "Pieces",
    "group": "1969 Jean-Claude Risset Mutations",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "Kunstfigur · a small film",
    "detail": "Six theatrical scenes as sections / cam[] shots as staged listening / z pulse and x distortion",
    "file": "pieces/2026-syNo-Kunstfigur-film/Kunstfigur-film.syn",
    "code": "# WORLD 12 — Kunstfigur: a small film in six scenes / Loop ON / 98 s\n#\n# The three figures of study 11 (kunstfigur01, shipped with the Library) walk,\n# turn and are filmed. Each ;section of the pit is a scene; the cam[] camera\n# is also the listener while playing, so every figure is heard from where it\n# stands and from where the camera is.\n#\n#   traum 0–14 · akkorde 14–38 · diskret 38–54 · maschine 54–74\n#   triade 74–84 · schluss 84–98 (close-up, voice only)\n#\n# WALKING · path[roomN[x,y,z]'s …]: a waypoint, then the seconds to walk to the\n#   next; the last walks back to the first. Repeat a waypoint to stand still.\n#   The figure faces its way; shots are framed from its own front.\n# CLIPS · clip[step*rate's …,rate,fade]; *0 holds a pose. Walking clips use\n#   the same seconds as the path.\n# CAMERA · cam[kind[target,a,b]'s …]: wide close zoom track orbit low side top.\n#   Navigating frees the camera; C or R returns to the film.\n# VOICE · l_[…] voice-off with subtitles (English only for now).\n# SOUND · z<base>[pulses]j y ~ i: pulse-driven phase modulation; x<drive>,<curve>,<tone>,<tight>,<bias>,<mix>.\n#   @gust and @puff are time variables for the wind.\n# VIEW · view[onset letter value or a>b 'seconds …] processes the whole image:\n#   v light (fades) · f blur · x contrast · s saturation · c hue · i invert · h strobe\n#   · k colorize (a tint turned by c) · d disruption (displacement glitch).\n# CREDITS · credits[scroll'pause,seconds per line …] run after the film; role, name lines;\n#   caption, logo-<name> rows use the shared logo registry.\n# Every timeline sums to 98 s.\n\n!b120\n\n# ---- yellow\npm=k$(82.41),12,$(0.1),t'0.09x8,5,5,6,3r2v5.5\nop=k$(82.41),12,$(0.22),t'0.55x7,5,6,4,2r5v5.5\nld=k$(82.41),12,$(0.25),t'0.26x9,5,7,3,2r7v6d0.18\npcE=(pm82.41 pm123.47 pm164.81)\npcG=(pm98 pm146.83 pm196)\npcA=(pm110 pm164.81 pm220)\npcD=(pm73.42 pm110 pm146.83)\ngalE=(0pcE 0.09pcE 0.19pcE)\ngalG=(0pcG 0.09pcG 0.19pcG)\ngalA=(0pcA 0.09pcA 0.19pcA)\ngalD=(0pcD 0.09pcD 0.19pcD)\nrunA=(0ld329.63 0.09ld392 0.19ld440 0.28ld493.88)\nrunB=(0ld587.33 0.09ld659.25 0.19ld783.99 0.28ld880)\nrunC=(0ld880 0.09ld987.77 0.19ld659.25 0.28ld587.33)\nrunD=(0ld987.77 0.09ld880 0.19ld783.99 0.28ld659.25)\nrunE=(0ld659.25 0.09ld783.99 0.19ld987.77 0.28ld1318.51)\nbend=(0ld146.83 0.05ld164.81 0.12ld164.81)\nriff=((galE)4 ; (galG)2 ; (galA)2 ; (galE)4 ; (galD)2 ; (galA)2)\nlead=(0(bend)2 0.6(runA)2 1.74(runB)2 2.88(runC)2 4.02(runD)2 5.16(runE)2 6.3(0ld1318.51 0.09ld659.25 0.19ld1318.51 0.28ld659.25)2)\ndive=(a1318.51^82.41'1.4x9,6,6,2,7r8v5)\n# 4.48 + 7.38 + 1.4 + 4.48 + 2.26 = 20 s exactly\nguitar=(riff ; lead ; dive ; riff ; op82.41'2.26r8)\ndiscrete=((s[n4 c d f g a +c]:n4?3[o+1a f1800r4]?2[.]v4.5p-.25e0142r3 t[m [(60 62 65 67 69)2]]:n.5?4[o-1d0.34p0.65]?2[~]v4e0132r2)4)\ngelbv=(;38 discrete ; guitar ; z[4 4.005]j70y~1000~i.7'10v.14)\n\n# ---- pink\ndream=(t[cm9 ab7+ fm9 g7+9]'pad'3.5v.5r6f[a o u]p-.3 s[n2 c eb g bb]:n1?3[o+1d.5]v.6e0264r6 z65.4[.3 .31]j35y5~mi.6'14v.05r6)\nchords=((s[c/d fm7 bb7+ eb6]'[x . X _]?4[o+1r6]?3[f[a o u]]v1p-.15)3 ((t[cm9 ab7+ fm9 g7+9]'pad'2v.7r4p.2)?4[o-1fh380h4])3 (s[n2 d f bb eb]:n1?3[o+1d.5]v.9e0264)3)\nclosing=(l[I am the figure.]v5'4r6 ; l[You are the space.]v5'4r6 ; l[Between us, the dance.]v5'4r6)\nrosav=(dream ; chords ;36 z[4 4.005]j60y~1000~i.7'10v.14 ; closing)\n\n# ---- black\ndrums=(s[bd sn cb hh]:n16?3[:a110w8r5]?4[o*0.5d0.022p0.7]?2[~]v2.3x5,6,5,7,2)\nfracture=(a[55 82.5 110 146.8]'[(x [x. ?])2]:s27.5i2?4[:q192.5i12d0.014p-0.8]?3[fb1500,14h8]v1.3)\nguide=({n1v0.03'0.02e0}d0.013g0.95f6x0.4v1'1.8)\nelectro=((drums)40 (fracture)5 (guide)10 z41.2[.25 .27 8]j20y.12~ni2>6'20v.06x8,5,4,6,3)\nschwarzv=(;54 electro ; z[4 4.005]j50y~1000~i.7'10v.14)\n\n# ---- wind: random gusts, a whistling air, full delay and reverb (frontal, the oneiric opening only)\n@gust= 7\n@puff= 1.4\ngust=(((n2v0>.3>0'@gustfb400>1500>500,2d.37r8p-.7>.7)?2[~]?3[fb1800>3400>900,4d.61r9])2)\nair=n1v.05>0'14fh2500d.5r9\nwhistle=((n[1 ~ 1 1 ~]:@puff?3[fb2200,24d.29]?2[~]v.12r9p.6>-.6)2)\nwind=(gust air whistle)\n\n# ---- the stage\nx[\n  hear[16,2]\n  room0[6,4,6] room1[6,4,6] room2[6,4,6]\n  place[room1[8,0,0]] place[room2[16,0,0]]\n  link[room0,room1,1.5] link[room1,room2,1.5]\n\n  # pink: stand 8 · to the corner 6 · the square 4×6 · stand 36 · to centre 4+1 · stand 19\n  asset[kunstfigur01,room1[3,1,3],2,name[rosa],sound[rosav],\n    path[room1[3,1,3]'8 room1[3,1,3]'6 room1[1.5,1,1.5]'6 room1[4.5,1,1.5]'6\n         room1[4.5,1,4.5]'6 room1[1.5,1,4.5]'6 room1[1.5,1,1.5]'36\n         room1[1.5,1,1.5]'4 room1[3,1,2.6]'1 room1[3,1,3]'19],\n    clip[atem*0'8 marsch*.5'6 marsch*.5'24 atem*.4'16 geste*.5'20 marsch'10 kopf'14,1,.4]]\n\n  # yellow: stand 36 · to its mark 2 · zigzag 4×4 · to the front 2 · solo 18 · walk to pink 4+4 · stand\n  asset[kunstfigur01,room0[3,1,3],2,name[gelb],sound[gelbv],\n    path[room0[3,1,3]'36 room0[3,1,3]'2 room0[1,1,1]'4 room0[5,1,2]'4 room0[1,1,3]'4\n         room0[5,1,4]'4 room0[1,1,5]'2 room0[3,1,4.6]'18 room0[3,1,4.6]'4\n         room0[5.8,1,3]'4 room1[1.8,1,3]'15.5 room1[1.8,1,3]'.5],\n    clip[atem*0'36 marsch'2 marsch*1.5'16 marsch'2 kreisel*1.5'18 marsch'10 atem*0'14,1,.2]]\n\n  # black: stand 53 · to the circle 1 · circle 8×2.5 · walk to pink 4+4 · stand\n  asset[kunstfigur01,room2[3,1,3],2,name[schwarz],sound[schwarzv],\n    path[room2[3,1,3]'53 room2[3,1,3]'1 room2[4.5,1,3]'2.5 room2[4.06,1,4.06]'2.5\n         room2[3,1,4.5]'2.5 room2[1.94,1,4.06]'2.5 room2[1.5,1,3]'2.5 room2[1.94,1,1.94]'2.5\n         room2[3,1,1.5]'2.5 room2[4.06,1,1.94]'2.5 room2[4.5,1,3]'4\n         room2[.3,1,3]'4 room1[4.2,1,3]'15.5 room1[4.2,1,3]'.5],\n    clip[atem*0'53 marsch'1 kreisel*.75'20 marsch'10 atem*0'14,1,.3]]\n\n  # Raumlineatur: the floor marks pink walks and yellow crosses\n  sphere[room1[1.5,.05,1.5],.08] sphere[room1[4.5,.05,1.5],.08]\n  sphere[room1[4.5,.05,4.5],.08] sphere[room1[1.5,.05,4.5],.08]\n  sphere[room0[1,.05,1],.08] sphere[room0[5,.05,2],.08] sphere[room0[1,.05,3],.08]\n  sphere[room0[5,.05,4],.08] sphere[room0[1,.05,5],.08]\n\n  cam[\n    # traum 14 · long takes\n    top[room1,10]'5 zoom[rosa,8,2.5]'5 track[rosa,2,2]'4\n    # akkorde 24 · continuous, she walks, we walk beside her\n    track[rosa,2.2,2.5]'6 orbit[rosa,3,.5]'6 low[rosa,1.8]'6 wide[rosa,5,1]'6\n    # diskret 16 · quick cuts\n    close[gelb]'2 side[gelb,2.5]'2 track[gelb,2,1]'2 low[gelb]'2 close[gelb]'1 top[gelb,4]'3 wide[gelb,4]'4\n    # maschine 20 · montage between black and yellow\n    wide[schwarz,4,1]'2 close[gelb]'1 orbit[schwarz,2.5,1]'3 low[gelb,1.2]'2 close[schwarz]'1\n    side[gelb,2]'2 top[schwarz,4]'2 close[gelb]'1 orbit[gelb,2,1]'3 zoom[schwarz,6,1]'3\n    # triade 10 · they converge\n    track[schwarz,2.5,3]'4 track[gelb,2.5,3]'4 wide[rosa,7,1]'2\n    # schluss 14 · one close-up, the head in loop\n    close[rosa]'14\n  ]\n  view[\n    v0>1'4 s.25>1'14 f4>0'6\n    34k.8 34c200 48k0 48c0\n    38x1.3\n    54x1.6 54c0>40'20 54d.8>0'1.5 70h8 70d.5 72h0 72d0\n    74i1>0'.6 74x1 74c0\n    84f3>0'2 84s1>0'4\n    94v1>0'4\n  ]\n  credits[scroll'1,1.2\n    Kunstfigur\n    a small film in six scenes\n\n    Figures, kunstfigur01\n    Camera, eight kinds of shot\n    Light, view[]\n    Voice, l_ in English\n    Machine music, z and x\n\n    with the support of, logo-<syno>\n  ]\n  player[room0[3,1.6,5.6]]\n]\n\n# ---- the pit: frontal voice-off; its ;marks name the scenes\npit=(\n;traum\nz32.7[.2 .21]j8y3~mi.5'14v.03 2l_[In the beginning, the stage was a cube of air.]v3'4r3 8.5l_[Then the figure remembered how to walk.]v3'3.5r3\n;akkorde\nz49[.25]j6y4~i.3'24v.03 4l_[Square, diagonal, circle: the floor is a score.]v3'4.5r3 15l_[She does not dance. She measures.]v3'3.5r3\n;diskret\nz130.8[1 1.01]j40y.3~i1'16v.03 2l_[The yellow one counts its steps, and loses count.]v3'4r2\n;maschine\nz55[8 8.03 12]j30y.12~ni2>6'20v.03x8,5,4,5 13l_[Faster than the hand. Slower than the eye.]:a[110 165 220 165]w6v3'.9r3\n;triade\nz[.5 .51]j20y~2000~i.5'10v.02 5l_[Three bodies. One machine.]v3'3r3\n;schluss\ns30v0'14\n)\npit\nwind\n",
    "category": "Pieces",
    "loop": true,
    "seed": 3181
  },
  {
    "name": "LATENSAL · a film",
    "detail": "two minutes: English and Norwegian, terrain outside and a hall inside, @varda @godard @tarkovsky cameras, diegetic and extra-diegetic music, blackouts, one second of silence, title plate and credits",
    "file": "pieces/2026-syNo-Latensal/Latensal.syn",
    "code": "# WORLD 29 — LATENSAL, a film / Loop OFF / 2 min + credits\n#\n# Two figures, two languages: Ada speaks English, Sølvi Norwegian. The land\n# outside (EXT. ALIASMARK) is a terrain[] written as a phrase; the hall inside\n# (INT. LATENSAL) is a room where every echo arrives late; it is not linked\n# to the land, so its sounds stay inside (unconnected rooms are silent).\n#\n# FORM (seconds)\n#   0–6     title plate · credits[title…] over black, the first drone under it\n#   6–20    I   @varda      travellings over the land at dusk · voice over\n#   20      blackout\n#   21.5–50 II  @godard     jump cuts in the hall · a radio phases (diegetic),\n#                           FM grains through a delay (extra-diegetic)\n#   50      blackout\n#   51.5–78 III @tarkovsky  two long takes · a singing stone (diegetic) and two\n#                           polytonal bands (extra-diegetic) · drone scene\n#   78–79   one second of silence: a travelling and the voice over, nothing else\n#   79–100  IV  @godard → @varda   the stones fall from their plinth and roll\n#                           down the slope (foley) · irregular pulse, a twelve-\n#                           tone row on glass (extra-diegetic)\n#   100     blackout\n#   101–120 V   a long pull-back, the last drone fades with the image\n#   then    credits[scroll…]: characters, locations, music, camera, logos\n#\n# DIEGETIC sounds sit on entities (sound[], foley[], voxel scan[], speech);\n# DBAP places them and the camera hears them. EXTRA-DIEGETIC music is written at\n# score level: it does not belong to any place. The camera styles are the\n# director's presets written by hand: @varda travels, @godard jump-cuts,\n# @tarkovsky holds.\n#\n# Voices: !tts say (macOS, fast). Delete the line to render them with Kokoro.\n!tts say\n\n# ---------------------------------------------------------------- the land\naliasmark=(s24v4p.15 s70:s20i3v1.6p-.55 s190v.5p.8x2 n2v.6f1)\n# the sky's own soundscapes are silenced: every sound of this film is written\nsunset=(s20v0'1)\nsunshine=(s20v0'1)\nnight=(s20v0'1)\n\n# ---------------------------------------------------------------- voices (diegetic: on the figures)\nada_v=(11l_[@:en The ground is humming again.]v5'2.5r6\n  22l_[@:en You moved the walls.]v5'2r5 26.5l_[@:en Late?]v5'1r5\n  31l_[@:en/whisper Then we are early.]v6'2r5 38l_[@:en Play it again.]v5'1.8r5\n  44l_[@:en/shout Stop!]v5'1r4\n  68l_[@:en It is the slope. It plays us as we climb.]v5'3.5r6\n  84l_[@:en They remember the slope.]v5'2.2r6 92l_[@:en/whisper Come inside before it is late.]v6'2.6r6)\nsolvi_v=(15.5l_[@:nb Det er ikke bakken. Det er oss.]v5'3r6\n  24l_[@:nb Nei. Veggene kommer for sent.]v5'2.4r5 27.5l_[@:nb Alt her inne kommer for sent. Til og med ekkoet.]v5'3.4r5\n  40l_[@:nb Hør.]v5'1r5 46.5l_[@:nb/calm Vi går ut.]v5'1.6r5\n  62l_[@:nb Hører du den? Bakken synger lavere nå.]v5'3.4r6\n  81l_[@:nb/joy Der! Steinene!]v5'1.5r6 88l_[@:nb Alt husker skråningen.]v5'2.2r6 95l_[@:nb Det er allerede sent.]v5'2.2r6)\n\n# ---------------------------------------------------------------- voice over (extra-diegetic: no place)\nvoiceover=(6.5l_[@george:gb Every land here was a sound first.]v4'3r6\n  34l_[@george:gb In the Latensal, every sound is answered twice.]v4'3r6\n  55l_[@george:gb Outside, the hills are written in hertz. One cycle to the kilometre.]v4'4.5r6\n  72.6l_[@george:gb And then, for one second, nothing arrived late.]v4'3.4r1\n  78.1l_[@george:gb Listen.]v5'.8r3\n  104l_[@george:gb The land kept the recording. We were only its playback.]v4'4r6)\n\n# ---------------------------------------------------------------- diegetic music\n# a radio in the hall: two cells of different lengths phase against each other\nradio=(21.5(s392'.12v.4e0151 .25s494'.12v.3e0151 .5s587'.12v.3e0151 .75s440'.12v.3e0151)31\n  21.5(t196'.12v.3e0151 .3t247'.12v.25e0151 .6t294'.12v.25e0151)30)\n# a melody in the hall, laid down as glass cells (voxel seq[]) and played back by a scanning plane\ncanto=(s330'.5 .5s392'.5 1s440'1 2s392'.5 2.5s330'.5 3s294'1 4s330'.5 4.5s262'.5 5s294'1)\n# a stone that sings over the hill, only during the long takes and the end\nstein=(51.5({z55[2 2.03]j40y~800~mi3'25.6v.3}d.03>.3'25.6g.95f5x.4v2.4'25.6)\n  101({z55[1.7 2.6]j30y~600~mi2'18v.3}d.05>.4'18g.97f4>2'18x.4v2.2>0'18))\n\n# ---------------------------------------------------------------- extra-diegetic music\n# I · a feedback bloom under the title and the travellings\nbloom=({z48[2.2 3.1]j55y~700~mi4'20v.35}d.03>.6>.05'20g1f5>3'20x.4v3'20)\n# II · FM grains through a delay that opens (transitional echoes)\ngrains=({(s?[300:900]:s?[75:300]i8v.2e0151'.22~?4)127}d.06>.6'28r2v2.6)\n# III · two resonant bands a tritone apart (polytonal), ending before the silence\nbands=({n1v.012'26e0 n2v.008'26e0}b120>180,302>151q.08,.1k3g.8,.76d.012,.029x.3v2.2'26\n  {n1v.012'26e0 n2v.008'26e0}b170>254,427>214q.08,.1k3g.8,.76d.012,.029x.3v1.8'26)\n# IV · an irregular pulse (two trains at a golden ratio) and a twelve-tone row on glass\npulse=({z110[5 8.09]j-100>400y.3~mi3'21v.35}d.1>.4'21r2v3)\nrow=(s261.6'.9v.35e0152r3 1s246.9'.9v.3e0152r3 2s370'.9v.3e0152r3 3s311.1'.9v.3e0152r3\n  4s392'.9v.3e0152r3 5s466.2'.9v.3e0152r3 6s329.6'.9v.3e0152r3 7s277.2'.9v.3e0152r3\n  8s440'.9v.3e0152r3 9s293.7'.9v.3e0152r3 10s349.2'.9v.3e0152r3 11s415.3'1.6v.3e0152r3)\n# V · the last drone, fading with the image\nlast=({z41[1.7 2.6]j60y~900~mi3'19v.35}d.04>.5'19g1.01f4>2'19x.4v3>0'19)\n\nvoiceover bloom 21.5grains 51.5bands 79pulse 86row 101last\n\nx[\n  hear[30,3]\n  env[daytime[.72,.79]'120]\n  room0[100,30,100]\n  terrain[room0,aliasmark,base[6],island[.5],material[earth],name[aliasmark]]\n  room1[12,5,10] place[room1[200,0,0]]\n  voxel[room1,.5,seq[canto,.5],material[glass],scale[0 2 4 7 9],root[131],scan[x'6],name[canto]]\n  sphere[room1[6,2.5,5],.2,name[glas],foley[glass,.4],move[v[.9,.5,-.6],g[0],bounce[1]]]\n  cube[room1[10.5,.4,1.5],.5,name[radio],sound[radio]]\n  # a stone plinth floating over the hill, two stones on it; at 80 s they are pushed\n  voxel[room0,1,box[62,12,52,64,12,53],material[stone],name[sokkel]]\n  sphere[room0[62.5,13.15,52.5],.3,name[piedra],foley[stone],move[friction[.06],push[80[-2.6,.6,-1.6]]]]\n  sphere[room0[63.6,13.125,53.4],.25,name[guijarro],foley[stone,.7],move[friction[.06],push[80.4[-1.8,.9,-2.4]]]]\n  sphere[room0[58,15,47],.7,name[stein],sound[stein]]\n  asset[kunstfigur01,room0[40,1,62],2,name[ada],sound[ada_v],\n    path[room0[40,1,62]'20 room0[50,1,54]'.5 room1[3,1,5]'1 room1[3,1,5]'6 room1[5,1,4]'14 room1[7,1,6]'8.5 room1[8,1,3]'.5\n      room0[47,1,50]'1 room0[47,1,50]'26.5 room0[58,1,44]'1 room0[60,1,42]'21 room0[56,1,36]'19.99 room0[52,1,30]'.01],\n    clip[marsch'20 kopf'1.5 sprechen'3 kopf'3 sprechen'2 kopf'4 sprechen'2 geste'5 kopf'5 sprechen'2 kopf'3.5 marsch'26.5 marsch'1 sprechen'3 marsch'18 atem'20.5,1,.4]]\n  asset[spiralfigur01,room0[56,1,58],2,name[solvi],sound[solvi_v],\n    path[room0[56,1,58]'20 room0[54,1,56]'.5 room1[9,1,6]'1 room1[9,1,6]'27.5 room1[8,1,7]'1 room1[7,1,7]'.5\n      room0[60,1,46]'1 room0[60,1,46]'26.5 room0[64,1,48]'1 room0[62,1,44]'21 room0[58,1,40]'19.99 room0[57,1,38]'.01],\n    clip[kreisel'15 sprechen'3 kopf'4 sprechen'3 sprechen'3 kopf'9 sprechen'2 geste'5 kopf'7 marsch'10 sprechen'4 marsch'15 sprechen'2 kopf'5 sprechen'3 marsch'10 atem'20,1,.4]]\n  player[room0[50,12,90]]\n  view[20v0'.4 21.5v1'.3 21.5x1.35'.2 50v0'.4 50x1'.1 51.5v1'.3 51.5s.45'1 78s1'.5 100v0'.2 101v1'.4 108v1>0'12]\n  cam[\n    wide[room0,40,10]'6 track[ada,4,2]'4 follow[ada,3,1.2]'3.5 orbit[solvi,4,.3]'3\n    track[solvi,3,2]'3.5 close[ada]'1.5 close[ada]'1.04 close[ada]'1.11 top[room1,6]'0.82\n    close[solvi]'0.83 close[solvi]'1.57 low[ada,1.75]'0.78 top[room1,6]'0.97\n    close[solvi]'0.8 top[room1,6]'1.6 low[ada,1.53]'1.6 close[ada]'0.95 close[ada]'1.01\n    top[room1,6]'1.24 close[solvi]'1.03 top[room1,6]'0.84 side[solvi,1.68]'1.33\n    close[ada]'1.39 low[solvi,1.91]'1.31 side[solvi,1.97]'1.13 low[solvi,1.68]'1.58\n    close[ada]'1.46 side[ada,2.02]'0.82 top[room1,6]'1.54 close[solvi]'1.01\n    low[solvi,1.6]'0.74 wide[room0,30,8]'1.5 orbit[solvi,5,.08]'13.5 track[ada,5,2.5]'13\n    track[ada,2.5,1.4]'1 follow[piedra,2,.8]'1.16 low[solvi,1.77]'1.52 close[solvi]'1.52\n    follow[piedra,2,.8]'0.92 close[ada]'1.18 side[ada,1.71]'0.83 close[ada]'1.23\n    low[ada,2.08]'1.29 close[solvi]'1.35 track[ada,3,1.8]'3.5 orbit[solvi,3.5,.35]'3\n    follow[ada,3,1]'3.5 close[solvi]'1 zoom[ada,4,30]'19\n  ]\n  credits[title'.5,2.6\n    LATENSAL\n\n    a film in syNo\n    with Ada and Sølvi\n  ]\n  credits[scroll'1,1.3\n    LATENSAL\n\n    Ada Rill, kunstfigur01 · speaks English\n    Sølvi Haug, spiralfigur01 · speaks Norwegian\n    The voice over, one who arrives late\n\n    Locations\n    EXT. ALIASMARK, a heightfield folded by FM, one hertz to the kilometre\n    INT. LATENSAL, a hall where every echo is answered twice\n    EXT. KVANTSOKKEL, a floating plinth of quantised stone\n    INT. GLASSKANON, a melody laid down as cells of glass\n\n    Diegetic music, a phasing radio · a singing stone · a glass canon · stone foley\n    Extra-diegetic music, feedback bloom · FM grains · polytonal bands · irregular pulse · twelve-tone row\n    Camera, @varda · @godard · @tarkovsky\n\n    written in, logo-<syno>\n  ]\n]\n",
    "category": "Pieces",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "Linaje · one cell, a swarm, a family",
    "detail": "72 s · cell → 24-node swarm @pov>mj_ ^[f r] → five forms → resonator coda · loop off",
    "file": "pieces/2026-syNo-Linaje/Linaje.syn",
    "code": "# LINAJE — a single cell is exposed, grows into a swarm, returns as a family of\n# forms and ends in the resonator. One timbre, inherited and transformed.\n!t[Linaje]\n!vc\ncell=s$'$:s$1i4f6j[110 164.8:0.6:4 220:0.4:2],0.6r3v3e0255\nbright=cell[f7 '6]\ndark=cell[f1 r5 d0.3 p0.7 '9]\nglass=cell[f5 d0.04 p-0.3 '4]\nfifth=bright[t7]\n;cell\ncell110,8\n;swarm\nG613@pov>mj_,0.45,0.2^[f r] (\n  s[=110*2^(1.5*$born)]v1.2f[=2+5*$born]j[220 607 1189],0.7'0.9e1354r[=1+3*$born]\n  M45(s?[200:1200]'[=clip(.03-.02*$z,.006,.03)]eG)j[220 1189],0.6'0.8v0.7e0r[=1+3*$born]\n)\n;family\n0bright110,6\n3dark82.5,7\n6glass165,4\n9fifth110,6\n12dark55,9\n;coda\ncell55,12\n",
    "category": "Pieces",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "Mutations · mode 1 · odd harmonics",
    "detail": "Table carrier: harmonics 1, 3, 5 grow from a fixed fundamental",
    "file": "pieces/1969-Jean-Claude-Risset-Mutations/01-Mutations-mode-1.syn",
    "code": "# Mutations · mode 1 · odd harmonics\n# After the odd-polynomial mode described in the Praat study:\n# P(s) = -0.3s + 2s^3 - 0.7s^5, so only harmonics 1, 3, 5 appear.\n# The table carrier keeps f0 fixed while its harmonic weights move.\n!t[Risset · Mutations · mode 1 · odd harmonics]\n!b60\n#low\nT[1 0 .333 0 .2](110)'12v0>9>0p-0.45\n#high\nT[1 0 .333 0 .2](165)'12v0>9>0p0.35\n#answer\nT[1>.2 0>.1 .333>.5 0>.1 .2>.7](220)'12v0>9>0p0\n",
    "category": "Pieces",
    "group": "1969 Jean-Claude Risset Mutations",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "Mutations · mode 2 · second harmonic",
    "detail": "Fundamental plus second harmonic, three fixed fundamentals",
    "file": "pieces/1969-Jean-Claude-Risset-Mutations/02-Mutations-mode-2.syn",
    "code": "# Mutations · mode 2 · fundamental + second harmonic\n# P(s) = 0.5s + 0.5(2s^2 - 1): the second harmonic grows while the\n# fundamental remains. Three overlapping fixed fundamentals.\n!t[Risset · Mutations · mode 2 · second harmonic]\n!b60\n#low\nT[1>.5 0>.5](110)'10v0>9>0p-0.4\n#middle\nT[1>.5 0>.5](165)'10v0>9>0p0.4\n#high\nT[1>.5 0>.5](220)'10v0>9>0p0\n",
    "category": "Pieces",
    "group": "1969 Jean-Claude Risset Mutations",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "Mutations · mode 3 · seventh harmonic",
    "detail": "T7 Chebyshev table carrier, low/high/shimmer",
    "file": "pieces/1969-Jean-Claude-Risset-Mutations/03-Mutations-mode-3.syn",
    "code": "# Mutations · mode 3 · seventh Chebyshev\n# P(s) = T7(s); at full mutation the sine becomes the seventh harmonic.\n# The table carrier moves from a pure fundamental to a seventh-heavy body.\n!t[Risset · Mutations · mode 3 · seventh harmonic]\n!b60\n#low\nT[1>.05 0>0 0>0 0>0 0>0 0>0 0>.95](110)'12v0>9>0p-0.35\n#high\nT[1>.05 0>0 0>0 0>0 0>0 0>0 0>.95](330)'12v0>9>0p0.35\n#shimmer\nT[1>.05 0>0 0>0 0>0 0>0 0>0 0>.95](660)'12v0>9>0p0\n",
    "category": "Pieces",
    "group": "1969 Jean-Claude Risset Mutations",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "Oneiric · full yaxu breaks",
    "detail": "2:00 · 32 clean-breaks · vaporwave irregular euclid · just-intonation drift · vocoder · play once",
    "file": "pieces/2026-syNo-Oneiric-yaxu/Oneiric-yaxu.syn",
    "code": "# ONEIRIC OPEN FORM — full yaxu / clean-breaks\n# ~90% sampled breaks, vaporwave haze, irregular euclidean meters, just-intonation\n# pads whose root drifts each section (twisted harmony). Some breaks are VOCODED:\n# s[...]:s82.5 feeds the break into a tuned carrier (break = modulator) for a\n# pitched rhythmic drone. One sung vocoder voice too. Play once: Loop OFF.\n!b72\nuJMA o110\n@y = yaxu/clean-breaks\n;haze\n{\n(s[@y think ~ amen ~ funkydrummer ~ do]'[5 8]'0.5v4f4>7h2>4p-0.3>0.3)3\n(s[@y impeach ~ apache ~ sesame]'[2 5]'1v3p0.4>-0.4)2\n(s[n 1 5 8 12]:4v2e3558)2\n}r7d0.33\n;drift\no146.667\n{\n(s[@y amen think apache king around riffin kool neworleans]'[7 12]'0.4v4h3>5p-0.4>0.4)3\n(s[@y sport rill swat hitormiss action hotline]:t110w5'[3 8]'0.6v2.5p0.5>-0.5)3\n(s[n 1 3 6 10 13]:3.2v2e3558)2\n}r8d0.4\n;bloom\no137.5\n{\nl[dream inside the machine]:s[n 1 3 5 8]:n2r4w7v3\n(s[@y funkydrummer think amen boogiewoogie delight groove sneakin squib ripple mechanicalman]'[9 16]'0.35v4h3>6p-0.5>0.5)3\n(s[@y hungup newday movement eeloil useme fireeater]:s82.5w5'[5 9]'0.7v2.5p-0.3>0.3)2\n(s[@y sesame mechanicalman neworleans hotline action hitormiss fireeater]:s110w4:0.5v2.5p0.4>-0.4)2\n(s[n 2 5 9 12 16]:3.6v2e3558)2\n}r7d0.45\n;dissolve\no110\n{\n(s[@y think ~ ~ ~ amen ~ marymary ~]:1.5v3h1)2\ns[@y riffin ~ ~ sneakin ~ ~ squib]:s55w6:3v2.5r9\nt220v0>2.5>0'10e0\n}r9d0.5\n",
    "category": "Pieces",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "Perceptual growth · three-minute dome study",
    "detail": "180 seconds / six linked scenes / advanced growth excitations and native perceptual fields / shared controls, direct audio sends and smooth fades",
    "file": "pieces/2026-syNo-Perceptual-growth/Perceptual-growth.syn",
    "code": "!t[Perceptual growth · a three-minute study]\nspk5.1\n# Original audiovisual study / 180 seconds / seed 3181 / Loop off.\n# Six thirty-second audio sections; visual themes overlap through shared raised-cosine envelopes.\n# R surrounds S when rotating a complete symmetric ensemble.\n# Compiler-bound visual templates follow growth without an external cue rebuild.\n# Visual marks follow written excitation level and envelope, not measured output loudness or every grain.\n# Camera movement never changes the audio master.\nmasterenv=[0:0 0.0018519:0.0042776 0.0037037:0.0170371 0.0055556:0.0380602 0.0074074:0.0669873 0.0092593:0.1033233 0.0111111:0.1464466 0.012963:0.1956193 0.0148148:0.25 0.0166667:0.3086583 0.0185185:0.3705905 0.0203704:0.4347369 0.0222222:0.5 0.0240741:0.5652631 0.0259259:0.6294095 0.0277778:0.6913417 0.0296296:0.75 0.0314815:0.8043807 0.0333333:0.8535534 0.0351852:0.8966767 0.037037:0.9330127 0.0388889:0.9619398 0.0407407:0.9829629 0.0425926:0.9957224 0.0444444:1 0.9555556:1 0.9574074:0.9957224 0.9592593:0.9829629 0.9611111:0.9619398 0.962963:0.9330127 0.9648148:0.8966767 0.9666667:0.8535534 0.9685185:0.8043807 0.9703704:0.75 0.9722222:0.6913417 0.9740741:0.6294095 0.9759259:0.5652631 0.9777778:0.5 0.9796296:0.4347369 0.9814815:0.3705905 0.9833333:0.3086583 0.9851852:0.25 0.987037:0.1956193 0.9888889:0.1464466 0.9907407:0.1033233 0.9925926:0.0669873 0.9944444:0.0380602 0.9962963:0.0170371 0.9981481:0.0042776 1:0]\nmaster=[=masterenv($t/180)]\nfirstenv=[0:0 0.0018519:0.0042776 0.0037037:0.0170371 0.0055556:0.0380602 0.0074074:0.0669873 0.0092593:0.1033233 0.0111111:0.1464466 0.012963:0.1956193 0.0148148:0.25 0.0166667:0.3086583 0.0185185:0.3705905 0.0203704:0.4347369 0.0222222:0.5 0.0240741:0.5652631 0.0259259:0.6294095 0.0277778:0.6913417 0.0296296:0.75 0.0314815:0.8043807 0.0333333:0.8535534 0.0351852:0.8966767 0.037037:0.9330127 0.0388889:0.9619398 0.0407407:0.9829629 0.0425926:0.9957224 0.0444444:1 0.1444444:1 0.1462963:0.9957224 0.1481481:0.9829629 0.15:0.9619398 0.1518519:0.9330127 0.1537037:0.8966767 0.1555556:0.8535534 0.1574074:0.8043807 0.1592593:0.75 0.1611111:0.6913417 0.162963:0.6294095 0.1648148:0.5652631 0.1666667:0.5 0.1685185:0.4347369 0.1703704:0.3705905 0.1722222:0.3086583 0.1740741:0.25 0.1759259:0.1956193 0.1777778:0.1464466 0.1796296:0.1033233 0.1814815:0.0669873 0.1833333:0.0380602 0.1851852:0.0170371 0.187037:0.0042776 0.1888889:0 1:0]\nfirst=[=firstenv($t/180)]\nsecondenv=[0:0 0.1444444:0 0.1462963:0.0042776 0.1481481:0.0170371 0.15:0.0380602 0.1518519:0.0669873 0.1537037:0.1033233 0.1555556:0.1464466 0.1574074:0.1956193 0.1592593:0.25 0.1611111:0.3086583 0.162963:0.3705905 0.1648148:0.4347369 0.1666667:0.5 0.1685185:0.5652631 0.1703704:0.6294095 0.1722222:0.6913417 0.1740741:0.75 0.1759259:0.8043807 0.1777778:0.8535534 0.1796296:0.8966767 0.1814815:0.9330127 0.1833333:0.9619398 0.1851852:0.9829629 0.187037:0.9957224 0.1888889:1 0.3111111:1 0.312963:0.9957224 0.3148148:0.9829629 0.3166667:0.9619398 0.3185185:0.9330127 0.3203704:0.8966767 0.3222222:0.8535534 0.3240741:0.8043807 0.3259259:0.75 0.3277778:0.6913417 0.3296296:0.6294095 0.3314815:0.5652631 0.3333333:0.5 0.3351852:0.4347369 0.337037:0.3705905 0.3388889:0.3086583 0.3407407:0.25 0.3425926:0.1956193 0.3444444:0.1464466 0.3462963:0.1033233 0.3481481:0.0669873 0.35:0.0380602 0.3518519:0.0170371 0.3537037:0.0042776 0.3555556:0 1:0]\nsecond=[=secondenv($t/180)]\nthirdenv=[0:0 0.3111111:0 0.312963:0.0042776 0.3148148:0.0170371 0.3166667:0.0380602 0.3185185:0.0669873 0.3203704:0.1033233 0.3222222:0.1464466 0.3240741:0.1956193 0.3259259:0.25 0.3277778:0.3086583 0.3296296:0.3705905 0.3314815:0.4347369 0.3333333:0.5 0.3351852:0.5652631 0.337037:0.6294095 0.3388889:0.6913417 0.3407407:0.75 0.3425926:0.8043807 0.3444444:0.8535534 0.3462963:0.8966767 0.3481481:0.9330127 0.35:0.9619398 0.3518519:0.9829629 0.3537037:0.9957224 0.3555556:1 0.4777778:1 0.4796296:0.9957224 0.4814815:0.9829629 0.4833333:0.9619398 0.4851852:0.9330127 0.487037:0.8966767 0.4888889:0.8535534 0.4907407:0.8043807 0.4925926:0.75 0.4944444:0.6913417 0.4962963:0.6294095 0.4981481:0.5652631 0.5:0.5 0.5018519:0.4347369 0.5037037:0.3705905 0.5055556:0.3086583 0.5074074:0.25 0.5092593:0.1956193 0.5111111:0.1464466 0.512963:0.1033233 0.5148148:0.0669873 0.5166667:0.0380602 0.5185185:0.0170371 0.5203704:0.0042776 0.5222222:0 1:0]\nthird=[=thirdenv($t/180)]\nfourthenv=[0:0 0.4777778:0 0.4796296:0.0042776 0.4814815:0.0170371 0.4833333:0.0380602 0.4851852:0.0669873 0.487037:0.1033233 0.4888889:0.1464466 0.4907407:0.1956193 0.4925926:0.25 0.4944444:0.3086583 0.4962963:0.3705905 0.4981481:0.4347369 0.5:0.5 0.5018519:0.5652631 0.5037037:0.6294095 0.5055556:0.6913417 0.5074074:0.75 0.5092593:0.8043807 0.5111111:0.8535534 0.512963:0.8966767 0.5148148:0.9330127 0.5166667:0.9619398 0.5185185:0.9829629 0.5203704:0.9957224 0.5222222:1 0.5666667:1 0.5685185:0.9957224 0.5703704:0.9829629 0.5722222:0.9619398 0.5740741:0.9330127 0.5759259:0.8966767 0.5777778:0.8535534 0.5796296:0.8043807 0.5814815:0.75 0.5833333:0.6913417 0.5851852:0.6294095 0.587037:0.5652631 0.5888889:0.5 0.5907407:0.4347369 0.5925926:0.3705905 0.5944444:0.3086583 0.5962963:0.25 0.5981481:0.1956193 0.6:0.1464466 0.6018519:0.1033233 0.6037037:0.0669873 0.6055556:0.0380602 0.6074074:0.0170371 0.6092593:0.0042776 0.6111111:0 1:0]\nfourth=[=fourthenv($t/180)]\nfifthenv=[0:0 0.6444444:0 0.6462963:0.0042776 0.6481481:0.0170371 0.65:0.0380602 0.6518519:0.0669873 0.6537037:0.1033233 0.6555556:0.1464466 0.6574074:0.1956193 0.6592593:0.25 0.6611111:0.3086583 0.662963:0.3705905 0.6648148:0.4347369 0.6666667:0.5 0.6685185:0.5652631 0.6703704:0.6294095 0.6722222:0.6913417 0.6740741:0.75 0.6759259:0.8043807 0.6777778:0.8535534 0.6796296:0.8966767 0.6814815:0.9330127 0.6833333:0.9619398 0.6851852:0.9829629 0.687037:0.9957224 0.6888889:1 0.7666667:1 0.7685185:0.9957224 0.7703704:0.9829629 0.7722222:0.9619398 0.7740741:0.9330127 0.7759259:0.8966767 0.7777778:0.8535534 0.7796296:0.8043807 0.7814815:0.75 0.7833333:0.6913417 0.7851852:0.6294095 0.787037:0.5652631 0.7888889:0.5 0.7907407:0.4347369 0.7925926:0.3705905 0.7944444:0.3086583 0.7962963:0.25 0.7981481:0.1956193 0.8:0.1464466 0.8018519:0.1033233 0.8037037:0.0669873 0.8055556:0.0380602 0.8074074:0.0170371 0.8092593:0.0042776 0.8111111:0 1:0]\nfifth=[=fifthenv($t/180)]\nlastenv=[0:0 0.8111111:0 0.812963:0.0042776 0.8148148:0.0170371 0.8166667:0.0380602 0.8185185:0.0669873 0.8203704:0.1033233 0.8222222:0.1464466 0.8240741:0.1956193 0.8259259:0.25 0.8277778:0.3086583 0.8296296:0.3705905 0.8314815:0.4347369 0.8333333:0.5 0.8351852:0.5652631 0.837037:0.6294095 0.8388889:0.6913417 0.8407407:0.75 0.8425926:0.8043807 0.8444444:0.8535534 0.8462963:0.8966767 0.8481481:0.9330127 0.85:0.9619398 0.8518519:0.9829629 0.8537037:0.9957224 0.8555556:1 0.9555556:1 0.9574074:0.9957224 0.9592593:0.9829629 0.9611111:0.9619398 0.962963:0.9330127 0.9648148:0.8966767 0.9666667:0.8535534 0.9685185:0.8043807 0.9703704:0.75 0.9722222:0.6913417 0.9740741:0.6294095 0.9759259:0.5652631 0.9777778:0.5 0.9796296:0.4347369 0.9814815:0.3705905 0.9833333:0.3086583 0.9851852:0.25 0.987037:0.1956193 0.9888889:0.1464466 0.9907407:0.1033233 0.9925926:0.0669873 0.9944444:0.0380602 0.9962963:0.0170371 0.9981481:0.0042776 1:0]\nlast=[=lastenv($t/180)]\nbreath=[=.5+.5*sin(tau*.1*$t)]\nswell=[=.5-.5*cos(tau*.0625*$t)]\nfoundation=[=clip(first+second+third+last,0,1)]\nphase=[=tau*(.06*$t+.12*sin(tau*.025*$t))]\ndepth=[=.4+2*second+4*third+5*last*swell]\nextent=[=max(.00001,($x*$x+$z*$z)^.5)]\nradius=[=.28+.48*min(1,extent)]\n# The field generator itself also sounds, at 55 / 13.2 Hz; no pitch remapping.\nv[\n b2,2v[=master*(.2+2.8*clip(fourth+fifth,0,1))]'180\n s!55p[phase]:s13.2p[=-.5*phase]i[depth]v[=1.4*foundation*master*(.65+.35*breath)]'180\n p.009v[=.8*master]'180\n]\n# 0–34: a sparse symmetric seed, breathing with its sonic counterpart.\nv[\n O[=first*master](R[=7*$t](S6(p[=.014+.012*breath]x[=.28+.12*breath]v[=3+3*breath]'34)))\n]\n# 26–64: phase interference, reflection and signed coordinate displacement.\nv[\n 26O[=.65*second*master](\n  (s12p[phase]v6'38)D(M90(s12p[=phase+.15+1.2*breath]v6'38))W[=.045*breath](n3v9'38)\n )\n]\n# 56–94: four rates share an eight-second return. No invented indexed glyph.\nv[\n 56O[=third*master](\n  R[=-90+45*$t](p.022x.24v[=2+3*breath]'38)\n  R[=-90+90*$t](p.022x.39v[=2+3*breath]'38)\n  R[=-90+135*$t](p.022x.54v[=2+3*breath]'38)\n  R[=-90+180*$t](p.022x.69v[=2+3*breath]'38)\n )\n]\n# 86–110: moving adaptor. Its contrast reaches zero smoothly; 110–116 is uniform except fixation.\nv[\n 86(s12p[=tau*.18*$t]v6'24)O[=fourth*master]\n]\n# 116–146: identical opaque target values on different surrounds; a pattern approaches visibility above them.\nv[\n 116O[=fifth*master](\n  b.7,.6x-.45y-.25v1.5'30 b.7,.6x.45y-.25v7.5'30\n  (b.16,.16x-.45y-.25v4.5'30)O1\n  (b.16,.16x.45y-.25v4.5'30)O1\n )\n 124O[=fifth*master](\n  (s12p1.5707963268v9'22)K(b.7,.35x-.45y.48v9'22)O.12\n  (s12p1.5707963268v9'22)K(b.7,.35x.45y.48v9'22)O[=.06+.06*sin(tau*.1*$t)]\n )\n]\n# 146–180: the field and organism coalesce; point radius and PM depth share swell.\nv[\n 146O[=last*master](\n  R[=7*$t](S12(p[=.012+.025*swell]x[=.4+.25*swell]v[=3+3*breath]'34))\n  (s18p[phase]v4'34)K(R[=5*$t](S4(b.12,1.6v9'34)))O[=.35*swell]\n  p[=.1+.8*swell]v[=.35*swell]'34\n )\n]\n# Growth bodies reuse the advanced studies' density/grain/body routes and explicit 5.1 positions.\nseed=(s110:s27.5i[=.5+2*breath]f[=800+1800*breath]v[=3.25*first*(.65+.35*$energy)]'1.4e1454p[x [=$x] [=$y] [=$z]])\ncloud=(M?24(s?[160:960]v.7'0.035eG)j[180 420 900],.5'1.4v[=4*second]e0p[x [=$x] [=$y] [=$z]])\nclone=(s165:s41.25i[=2+3*third]v[=4*third]'1.2e1454p[x [=$x] [=$y] [=$z]])\nadaptor=(n2'0.2e0v[=1.5*fourth]j[196 311:0.6 467:0.4],1.5p[x [=$x] [=$y] [=$z]])\nstriker=(q20'0.18e0v[=.9*fifth]j[220 330:0.6 495:0.4],1.2p[x [=$x] [=$y] [=$z]])\nflock=(M?36(s?[140:1120]v.7'0.035eG)j[220 607:0.6 1189:0.4],.6'1.6v[=3.5*last]e0p[x [=$x] [=$y] [=$z]])\nseedgrowth=(G(4,0.15,1)@t_f (seed v[p[=.018+.012*$gen]x[=radius*$x/extent]y[=radius*$z/extent]v9]))\ncloudgrowth=(G(4,0.2,1)@mwj (cloud v[b.025,.055x[=radius*$x/extent]y[=radius*$z/extent]v9]))\nclonegrowth=(A244^0.4@t_f (clone v[p[=.018+.012*$gen]x[=radius*$x/extent]y[=radius*$z/extent]v9]))\nadaptgrowth=(H144@f_j (adaptor v[p[=.018+.012*$gen]x[=radius*$x/extent]y[=radius*$z/extent]v9]))\ncontextgrowth=(K143@j_f (striker v[p[=.018+.012*$gen]x[=.84*$x/extent]y[=.84*$z/extent]v9]))\nflockgrowth=(B(4,5,4,5,5,4)@mwj (flock v[b.025,.055x[=radius*$x/extent]y[=radius*$z/extent]v9]))\n# Local group clocks provide six section marks without cutting the continuous global visual field.\n{\n (\n  ;<Seed and threshold>\n  s20v0'30e0\n  4(seedgrowth)\n  12(seedgrowth)\n  20(seedgrowth)\n  ;<Interference and cloud>\n  s20v0'30e0\n  2(cloudgrowth)\n  11(cloudgrowth)\n  20(cloudgrowth)\n  ;<Differential inheritance>\n  s20v0'30e0\n  1(clonegrowth)\n  7(clonegrowth)\n  13(clonegrowth)\n  19(clonegrowth)\n  25(clonegrowth)\n  ;<Adapt and release>\n  s20v0'30e0\n  adaptgrowth\n  5(adaptgrowth)\n  10(adaptgrowth)\n  ;<Context and visibility>\n  s20v0'30e0\n  4(contextgrowth)\n  10(contextgrowth)\n  16(contextgrowth)\n  ;<Coalescence and coda>\n  s20v0'30e0\n  4(flockgrowth)\n  10(flockgrowth)\n  16(B(4,5,4,5,5,4)@mwj (flock v[b.025,.055x[=radius*$x/extent]y[=radius*$z/extent]v9]))\n )\n}r3,2.5v[=9*master]\n",
    "category": "Pieces",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "Pitch classes · first steps",
    "detail": "[pc 0] / twelve numbers, t and e / octave clef / + - / names / ! < +n / a row from one cell",
    "file": "pieces/1934-Anton-Webern-op-24/00-Pitch-classes-first-steps.syn",
    "code": "# PITCH CLASSES · FIRST STEPS — twelve small steps, one per section.\n# Press Play and read along: each section adds one idea.\n#\n# A pitch class is a note name without its octave, written as a number:\n#\n#   C  C#  D  Eb  E  F  F#  G  Ab  A  Bb  B\n#   0  1   2  3   4  5  6   7  8   9  10  11\n#                                         t   e    (in the compact form, step 4)\n!t[Pitch classes · first steps]\n!b90\n\n;<1 · one pitch class: 0 is C>\ns[pc 0]:n2v3e1355r2\n\n;<2 · all twelve, in order: the chromatic scale>\ns[pc 0 1 2 3 4 5 6 7 8 9 10 11]:n8v3e1355r2\n\n# spaces separate the numbers, so 10 and 11 are never read as 1 0 or 1 1\n;<3 · 10 and 11: B flat and B>\ns[pc 9 10 11]:n4v3e1355r2\n\n# without spaces, every character is one pitch class: then 10 and 11 are\n# written t and e, as in the theory books. The same scale, compact:\n;<4 · compact: 0123456789te>\ns[pc 0123456789te]:n16v3e1355r2\n\n;<5 · the clef sets the octave: pc3 low, pc5 high>\ns[pc3 0 4 7]:n4v3e1355r2\ns[pc5 0 4 7]:n4v2e1355r2\n\n;<6 · + and - move one note up or down an octave>\ns[pc 0 +0 -0 0]:n4v3e1355r2\n\n;<7 · a rest is ~>\ns[pc 0 ~ 7 ~ 0 ~ 7 ~]:n8v3e1355r2\n\n;<8 · give a list a name: it sounds only when it is played>\n# three notes of Webern's Konzert op. 24: B, Bb, D\ncell = [pc 11 10 2]\ns[pc cell]:n4v3e1355r2\n\n;<9 · ! inverts: each interval turned upside down>\ncell = [pc 11 10 2]\ns[pc cell cell!]:n4v3e1355r2\n\n;<10 · < plays it backwards>\ncell = [pc 11 10 2]\ns[pc cell cell<]:n4v3e1355r2\n\n;<11 · +n transposes by n semitones>\ncell = [pc 11 10 2]\ns[pc cell cell+4 cell+8]:n4v3e1355r2\n\n;<12 · four forms of one cell make a twelve-tone row>\n# this is how Webern built the row of op. 24; the next file, REIHE, starts here\ncell = [pc 11 10 2]\ns[pc cell cell<!+7 cell<+6 cell!+1]:n8v3e1355r2\n",
    "category": "Pieces",
    "group": "1934 Anton Webern op. 24",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "Pulse rows · drum-and-bass primer",
    "detail": "170 BPM / instrument rows / intro → groove → breaks → drops → outro",
    "file": "pieces/2026-syNo-Pulse-rows/Pulse-rows.syn",
    "code": "# PULSE ROWS — a small drum-and-bass form, 170 BPM, 48 bars (~68 seconds).\n# One definition = one identifiable instrument. Each drum/bass row spans one 4/4 bar.\n# ~ is a rest cell; 'n16 = sixteenth-note cells; 'n8 = eighth-note cells.\n# Sections below repeat a PARALLEL group, then ; waits for that section to finish.\n# LOOP OFF: hear the complete form once. Alt+Enter auditions a selected row/section.\n# G is a growth generator, not the transport loop. Keep it inside spores' own scope.\n!b170\n\n# INSTRUMENT ROWS — start with kick alone, then add snare / hats / bass.\nkick=(s[55 ~ ~ ~ ~ ~ 55 ~ ~ ~ 48 ~ ~ ~ ~ ~]v3.8e0094:n16p0)\nsnare=(n[~ ~ ~ ~ 1 ~ ~ ~ ~ ~ ~ ~ 1 ~ ~ ~]v1.4e0093:n16f7r1p0.1)\nhats=(n[1 ~ 1 ~ 1 1 1 ~ 1 ~ 1 ~ 1 1 1 ~]v0.35e0001:n16f9p-0.35r1)\nbass=(q[55 ~ 55 82.5 ~ 55 49 ~]v1.1e0252:n8f3>5p-0.1r1)\n\n# A variation: same bar length, different pitches / rhythm / filter opening.\nlowbass=(a[55 55 ~ 49 55 ~ 82.5 55]v1.2e0252:n8f3>6p0.1r1)\n# Quiet burst: <= one bar, once at the start of each shared bar loop.\nspores=(G234@gop(?111v0.45>0.08i2e0254'0.11r2p-0.8>0.8))\n# Breakdown removes BOTH kick and bass; this atmospheric row still lasts one bar.\nair=(t[220 ~ 330 ~ 440 ~ 330 ~]v0.3e1354:n8r5p-0.6>0.6)\n# Build-up: one bar of rolls + a riser lasting sixteen beats / four bars.\nroll=(n[1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1]v0.45e0001:n16f6>8r2p0.2)\nriser=(n1v0'b15>0.7'0>0'b1f2>8'b16e0p-0.5>0.5'b16)\n\n# FORM — instrument names stay on individual rows so you can see each layer.\n# 01 INTRO · 4 bars · minimal percussion.\nintro=((\n kick\n hats\n)4)\n# 02 GROOVE · 8 bars · full breakbeat and bass establish the pulse.\ngroove=((\n kick\n snare\n hats\n bass\n)8)\n# 03 BREAKDOWN · 4 bars · no kick, no bass.\nbreakdown=((\n air\n)4)\n# 04 BUILD-UP · 4 bars · rolls / hats, with one long rising noise voice.\nbuild=(\n (roll hats)4\n riser\n)\n# 05 DROP · 8 bars · drums and bass return; the biological layer decorates them.\ndropone=((\n kick\n snare\n hats\n bass\n spores\n)8)\n# 06 SECOND BREAKDOWN · 4 bars.\nsecondbreak=((\n air\n)4)\n# 07 SECOND BUILD-UP · 4 bars.\nsecondbuild=(\n (roll hats)4\n riser\n)\n# 08 SECOND DROP · 8 bars · change the bass, retain the shared drum grid.\ndroptwo=((\n kick\n snare\n hats\n lowbass\n spores\n)8)\n# 09 OUTRO · 4 bars · remove bass and snare, leave mixable percussion.\noutro=((\n kick\n hats\n)4)\n\n# PLAY THE FORM — standalone calls supply section names; ; advances by their actual duration.\nintro\n;\ngroove\n;\nbreakdown\n;\nbuild\n;\ndropone\n;\nsecondbreak\n;\nsecondbuild\n;\ndroptwo\n;\noutro\n",
    "category": "Pieces",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "Reich · Piano Phase",
    "detail": "Two piano cells · F gradual phase · 600 s full circle",
    "file": "pieces/2026-syNo-Reich-future/Reich-future.syn",
    "code": "# PIECES / Reich · Piano Phase (first section, twelve-note cell) · Loop ON.\n# After Steve Reich, Piano Phase (1967), for two pianos. The twelve-note cell\n# E F# B C# D F# E C# B F# D C# (E Dorian: one-based degrees 1 2 5 6 7 2 1 6 5 2 7 6)\n# loops at 180 BPM (2 s per loop, 300 loops in 600 s); both pianos start together and the second speeds up\n# very slightly, sliding one note ahead at a time until the full circle returns to unison.\n# F reichp 0>-12'600 = gradual phase index in cells: reichp advances 0..12 cells over 600 s\n# (one cell every 50 s), wrapping inside its two-second phrase; negative phase leads.\n# The pitch composite is symmetric half-way (six cells, 300 s); offsets 7..11 repeat 5..1,\n# and 12 is unison again. The original's 8-note and 4-note sections are not included.\n# Both voices use the local piano sample instrument. !f6:48 reichp 1 remains the older\n# discrete rotation; F and !f coexist and add their phase. Timed/gradual score\n# transformations are inspired by ixi lang (Thor Magnusson).\n# Loop ON lets transport time run the 600 s phase process.\n!b180 !sx\nuDOR o329.6275569\nreich=(piano[n 1 2 5 6 7 2 1 6 5 2 7 6]v2e0092:n8p-0.6r5)\nreichp=(piano[n 1 2 5 6 7 2 1 6 5 2 7 6]:n8p0.6r5)\nF reichp 0>-12'600\nreich reichp\n",
    "category": "Pieces",
    "loop": true,
    "seed": 3181
  },
  {
    "name": "REIHE · the row made audible",
    "detail": "Webern op. 24 cell → row → four forms → the 144-note matrix → canon → aggregate / coda with Schoenberg and Berg / every form named where it sounds",
    "file": "pieces/1934-Anton-Webern-op-24/Reihe.syn",
    "code": "# REIHE — a twelve-tone piece in which nothing about the row is hidden.\n#\n# Material: Webern's Konzert op. 24 (1934), whose row grows from one three-note cell,\n# with Schoenberg's Suite op. 25 and Berg's Violin Concerto in the coda. Every form is\n# named where it sounds, every section says what it does, and the name of a row lights\n# while its notes play. Pitch classes: C = 0 … B = 11.\n#\n# THE MATRIX of konzert. Each line is a P form; read it backwards for R. Each column\n# read downwards is an I form. Section IV plays the twelve lines in this order.\n#\n#              order   0  1  2  3  4  5  6  7  8  9 10 11\n#   konzert+0          11 10  2  3  7  6  8  4  5  0  1  9\n#   konzert+1           0 11  3  4  8  7  9  5  6  1  2 10\n#   konzert+9           8  7 11  0  4  3  5  1  2  9 10  6\n#   konzert+8           7  6 10 11  3  2  4  0  1  8  9  5\n#   konzert+4           3  2  6  7 11 10  0  8  9  4  5  1\n#   konzert+5           4  3  7  8  0 11  1  9 10  5  6  2\n#   konzert+3           2  1  5  6 10  9 11  7  8  3  4  0\n#   konzert+7           6  5  9 10  2  1  3 11  0  7  8  4\n#   konzert+6           5  4  8  9  1  0  2 10 11  6  7  3\n#   konzert+11         10  9  1  2  6  5  7  3  4 11  0  8\n#   konzert+10          9  8  0  1  5  4  6  2  3 10 11  7\n#   konzert+2           1  0  4  5  9  8 10  6  7  2  3 11\n!t[Reihe]\n!b84\ntri = [pc 11 10 2]\nkonzert = [pc tri tri<!+7 tri<+6 tri!+1]\nsuite = [pc 4 5 7 1 6 3 8 2 11 0 9 10]\nangel = [pc 7 10 2 6 9 0 4 8 11 1 3 5]\n\n;<I · Grundgestalt: the cell, B Bb D>\ns_[pc5 tri]:n4v3e1355r2\n\n;<II · the cell grows into the row: P, RI+7, R+6, I+1, one timbre each>\ns_[pc5 tri ~ ~ ~ ~ ~ ~ ~ ~ ~]:n8v3e1355p-0.6r2\nt_[pc4 ~ ~ ~ tri<!+7 ~ ~ ~ ~ ~ ~]:n8v3e1355p0.6r2\nk_[pc3 ~ ~ ~ ~ ~ ~ tri<+6 ~ ~ ~],16,0.2,r:n8v4p-0.2\na_[pc6 ~ ~ ~ ~ ~ ~ ~ ~ ~ tri!+1]:n8v2e1355f4p0.3r2\n\n;<III · P, the row>\ns_[pc5 konzert]:n8v3e1355r2\n;<III · R, backwards>\nt_[pc4 konzert<]:n8v3e1355r2\n;<III · I, mirrored around B>\nk_[pc3 konzert!],16,0.2,r:n8v4\n;<III · RI, mirrored and backwards>\na_[pc5 konzert<!]:n8v2e1355f5r2\n\n;<IV · the matrix, read like a page: lines 0–5>\ns[pc5 konzert konzert+1 konzert+9 konzert+8 konzert+4 konzert+5]:n16v2e1355p-0.4r3\n;<IV · the matrix: lines 6–11, 144 notes in all>\nt[pc4 konzert+3 konzert+7 konzert+6 konzert+11 konzert+10 konzert+2]:n16v2e1355p0.4r3\n\n;<V · canon by inversion: I answers P three notes later>\ns_[pc5 konzert]:n8v3e1355p-0.6r2\nk_[pc3 ~ ~ ~ konzert!],16,0.2,r:n8v4p0.6\n\n;<VI · the aggregate: the four cells at once, one voice per cell>\ns[pc5 11 10 2]:n2v2r3\nt[pc4 3 7 6]:n2v2r3\nk[pc3 8 4 5],16,0.2,r:n2v3\na[pc6 0 1 9]:n2v1f4r3\n\n# Schoenberg's row read backwards begins B-A-C-H; Berg's ends in three whole-tone steps.\n;<VII · coda: Schoenberg backwards, Berg forwards>\ns_[pc5 suite<]:n8v2e1355p-0.6r3\nt_[pc3 angel]:n8v2e1355p0.6r3\n;<VIII · all twelve at once, stacked in fourths>\ns[pc4 11, 4, 9, 2, 7, 10, 3, 8, 1, 6, 0, 5]'6v1e1355r4\n",
    "category": "Pieces",
    "group": "1934 Anton Webern op. 24",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "Risset · spectral grating",
    "detail": "Harmonic table carriers entering 180 ms apart, forward and reverse",
    "file": "pieces/1969-Jean-Claude-Risset-Mutations/06-Risset-spectral-grating.syn",
    "code": "# Risset · spectral grating / harmonic delay\n# Each harmonic is a table carrier entering after the previous one, so the\n# partials are spread in time instead of starting as one block. The second\n# group enters in reverse order: a spectral arpeggio forward and backward.\n# This is an onset approximation to Risset's frequency-domain grating; it is\n# not the exact N-copy grating.\n!t[Risset · spectral grating]\n!b60\n# forward · harmonics 1 to 5, 180 ms apart\n0T[1](110)'4v0>9>0p-0.5\n0.18T[1](220)'4v0>9>0p-0.25\n0.36T[1](330)'4v0>9>0p0\n0.54T[1](440)'4v0>9>0p0.25\n0.72T[1](550)'4v0>9>0p0.5\n# reverse · harmonics 5 to 1, starting after the first group\n5T[1](550)'4v0>9>0p0.5\n5.18T[1](440)'4v0>9>0p0.25\n5.36T[1](330)'4v0>9>0p0\n5.54T[1](220)'4v0>9>0p-0.25\n5.72T[1](110)'4v0>9>0p-0.5\n",
    "category": "Pieces",
    "group": "1969 Jean-Claude Risset Mutations",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "Soft machines · lyric song",
    "detail": "2:40 / 144 BPM / psytrance-vaporwave / original lyrics / cinema captions",
    "file": "pieces/2026-syNo-Soft-machines/Soft-machines.syn",
    "code": "# SOFT MACHINES / original lyric song / 144 BPM / 96 bars / 2:40 / Loop OFF.\n# Psytrance pulse, vaporwave harmony, plastic digital debris; an intimate chorus inside the machine.\n# Original speculative-fiction lyrics: future leaks, mineral memory and obsolete consumer dreams.\n# First Play prepares 12 local Kokoro phrases. English af_heart; written text stays local.\n# l_ = sung/recited verse + yellow cinema subtitles. w0 raw voice ... w9 vocoder.\n# Read one instrument per row; ; advances sections by their actual duration.\n!b144\n\n# INSTRUMENTS / each rhythm row spans one 4/4 bar.\nkick=((s74>44'0.08v4e0092'n4p0)4)\nbass=(a[~ 55 55 82.5 ~ 55 49 55]v1.1e0012:n8f2.4>4'0.06p-0.08)\nhats=(n[~ 1 ~ 1 ~ 1 ~ 1]v0.35e0001:n8f8.4p0.45r1)\nsnare=(n[~ 1 ~ 1]v0.65e0012:n4f6.5p-0.2r2)\narp=( uDOR o110 a[n 1 3 5 8 7 5 3 2]v0.32e1354:n8f3>7p0.5d0.208333r2)\n\n# HARMONIC FIELD / two continuous voices / four bars.\npad=(\n  uJMI o110 t[n 1 5 3 8 7 3 5 2]v0.55e1354:n2r5p-0.55\n u31 o110 a[n 1 11 19 31 27 19 11 1]v0.16e1354:n2f3.6r5p0.55\n)\n# Four-bar cells. All clocks share the same written bar grid.\nrhythm=((kick bass hats snare)4)\nveil=((hats arp)4 pad)\nroll=((n[1 1 1 1 1 1 1 1]v0.35e0001:n8f4>8p-0.3>0.3)4)\nriser=(n2v0'b15>0.55'0>0'b1f2>8'b16e0p-0.6>0.6'b16)\n\n# VOICE / each line spans four bars: eight half notes, or sixteen quarter notes.\n# w transitions follow the full verse. Low wet amounts retain intelligible direct voice.\nopening=( l_[Tomorrow is leaking through the ceiling of the mall.]:s[110 165 147 220 196 165 147 110]w1>3v3'n2r3)\nfirst=( l_[We bought a second sunrise from a screen beneath the sea.]:a[110 165 220 247 220 196 165 147]w2>5v3'n2r2)\nsecond=( l_[The escalators carry little futures in their teeth.]:s[147 165 196 220 165 147 110 147]w4>2v3'n2r2)\nthird=( l_[Your face becomes a password that the weather won't forget.]:t[110 147 165 220 247 220 165 147]w2>6v3'n2r3)\nfourth=( l_[I keep a tender copy where the signal used to hurt.]:a[165 196 220 247 220 165 147 110]w5>2v3'n2r2)\nunder=( l_[Beneath the polished floor, the black earth learns our names.]:s[110 123.5 147 165 147 123.5 110 82.5]w1>4v3'n2r4)\nstay=( l_[Stay with me until the advertisements begin to dream.]:t[147 165 220 196 165 147 123.5 110]w2>5v3'n2r4)\nmouth=( l_[Do not wake the city. Let it grow another mouth.]:a[110 147 165 220 247 294 330 440]w2>8v3'n2r3)\n# Two open wet/dry endpoints: hooka2,8 goes from mostly voice to mostly machine.\nhooka=( l_[Let the future enter. Leave a body at the door.]:a[220 220 247 220 165 165 196 220 294 294 247 220 196 165 147 165]w$>$v3.5'n4r2)\nhookb=( l_[We are the soft machines that sing beneath the floor.]:s[165 165 196 220 247 247 220 196 165 147 165 196 220 196 165 110]w$>$v3.5'n4r2)\nclosing=( l_[When the last screen closes, there is still a little light.]:s[220 196 165 147 165 147 123.5 110]w5>0v3'n2r4)\n# A final raw-voice fragment, rather than another synthetic crescendo.\nresidue=(l_[A little light.]v2'6.666666666667r4)\n\n# 01 INTRO / 8 bars / a voice is heard before the whole dance machine arrives.\nintro=({\n (kick hats)8\n (pad)2\n opening\n}f3>7r2)\n\n# 02 VERSE / 16 bars / four lyrics over an increasingly legible groove.\nverse=({\n (rhythm)4\n (pad)4\n (first ; second ; third ; fourth)\n}f5>8r1)\n\n# 03 BREAKDOWN / 8 bars / remove kick and bass; keep a damaged harmonic shelter.\nbreakone=({\n (veil)2\n (under ; stay)\n}f7>3r5p-0.3>0.3)\n\n# 04 BUILD / 8 bars / alternate rising voice and a familiar line, without swallowing consonants.\nbuildone=({\n (roll riser)2\n (pad)2\n (mouth ; stay)\n}f3>8d0.208333r2)\n\n# 05 DROP / 16 bars / the hook returns twice; wet/dry becomes part of the composition.\ndropone=({\n (rhythm arp)4\n (pad)4\n (hooka2,7 ; hookb5,2 ; hooka3,8 ; hookb6,3)\n}f8r2)\n\n# 06 SECOND BREAKDOWN / 8 bars / expose the affection inside the decaying system.\nbreaktwo=({\n (pad)2\n (hats)8\n (fourth ; under)\n}f6>2r5p0.3>-0.3)\n\n# 07 SECOND BUILD / 8 bars / two short-memory returns sit behind the text.\nbuildtwo=({\n (roll riser)2\n (pad)2\n {n2v0.015'0.03e0}g1.04d0.013f5v0.5'b32\n (stay ; mouth)\n}f3>8r3)\n\n# 08 SECOND DROP / 16 bars / same song, a brighter apparatus, more voice on the last answer.\ndroptwo=({\n (rhythm arp)4\n (pad)4\n (hooka2,8 ; hookb7,3 ; hooka4,8 ; hookb6,0)\n}f8>6r3)\n\n# 09 OUTRO / 8 bars / voice returns to its unprocessed body while percussion dissolves.\noutro=({\n (kick hats)8\n (pad)2\n (closing ; residue)\n}f6>2r4v9'b28>0'b4)\n\nintro ; verse ; breakone ; buildone ; dropone ; breaktwo ; buildtwo ; droptwo ; outro\n",
    "category": "Pieces",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "Sturmian constellation · a syNo reading",
    "detail": "Morphism 0→01, 1→0 / eight depths / beat 0.27 s / resonators, not a UGen port",
    "file": "pieces/2007-Julian-Rohrhuber-Sturmian/Sturmian-constellation.syn",
    "code": "# STURMIAN CONSTELLATION\n# A syNo reading of Julian Rohrhuber, November 2007. Not a UGen port.\n#\n# The piece is one morphism, heard at eight depths:\n#   0 → 01,  1 → 0,  axiom 00101.\n# A is the 0: a rest that still occupies the slot. B is the 1: a strike.\n# This morphism never writes 11, so every strike stands alone.\n# Depths are 4 through 11, the patch's i+4. One symbol is one beat.\n# The beat is the patch's dt, 0.27 s, from implied = true.\n#\n# Each strike excites a resonator at f, 1.2f and 1.5f. The ring grows\n# with the channel, (i+1)*0.07 s. 13664 Hz keeps 1.2f only: 1.5f is 20496 Hz.\n# A white band on f is the air around the mode. Pan starts at centre;\n# each later voice samples one 20 s orbit when the previous voice strikes,\n# then glides. The image stays within half the stereo field.\n#\n# Frequencies stay in the order written in the patch. Scramble, MouseX\n# and TChoose are the hand, not the word. Crackle, Dust, AmpCompA and\n# ToggleFF are not operators here. Each word plays once: syNo has no\n# private clock per voice, so the short words finish and 190 Hz remains.\n!t[Sturmian constellation]\n!b222.222\n\norbit=[=sin(tau*0.05*$t)]\ngap=b1)1~\n\n# f * [1, 1.2, 1.5], ring (i+1)*0.07. The noise is the exciter; j rings.\nbell=n1'b1v1.6e0100j[250.2:4 300.24:4 375.3:4],0.07\nwarm=n1'b1v1.6e0100j[300.24:4 360.288:4 450.36:4],0.14\nreed=n1'b1v1.5e0100j[800:4 960:4 1200:4],0.21\nwood=n1'b1v1.5e0100j[884.4:4 1061.28:4 1326.6:4],0.28\nwire=n1'b1v2.2e0100j[9200:5 11040:5 13800:5],0.35\nglass=n1'b1v2.4e0100j[13664:5 16396.8:5],0.42\nhum=n1'b1v1.8e0100j[70:4 84:4 105:4],0.49\nbody=n1'b1v1.7e0100j[190:4 228:4 285:4],0.56\n\n{\nL4:AABAB A>AB B>A @A=gap @B=bell\nn1v0.35:n1i0.3fb250.2,6'b34\n}p0\n{\nL5:AABAB A>AB B>A @A=gap @B=warm\nn1v0.35:n1i0.3fb300.24,6'b55\n}p0:[=lag(hold(orbit, edge(follow($bell,0.01,0.05),0.12,0.03)),0.1)],0.5\n{\nL6:AABAB A>AB B>A @A=gap @B=reed\nn1v0.32:n1i0.3fb800,6'b89\n}p0:[=lag(hold(orbit, edge(follow($warm,0.01,0.05),0.12,0.03)),0.1)],0.5\n{\nL7:AABAB A>AB B>A @A=gap @B=wood\nn1v0.32:n1i0.3fb884.4,6'b144\n}p0:[=lag(hold(orbit, edge(follow($reed,0.01,0.05),0.12,0.03)),0.1)],0.5\n{\nL8:AABAB A>AB B>A @A=gap @B=wire\nn1v0.22:n1i0.25fb9200,6'b233\n}p0:[=lag(hold(orbit, edge(follow($wood,0.01,0.05),0.12,0.03)),0.1)],0.5\n{\nL9:AABAB A>AB B>A @A=gap @B=glass\nn1v0.2:n1i0.22fb13664,8'b377\n}p0:[=lag(hold(orbit, edge(follow($wire,0.01,0.05),0.12,0.03)),0.1)],0.5\n{\nL10:AABAB A>AB B>A @A=gap @B=hum\nn1v0.4:n1i0.3fb70,6'b610\n}p0:[=lag(hold(orbit, edge(follow($glass,0.01,0.05),0.12,0.03)),0.1)],0.5\n{\nL11:AABAB A>AB B>A @A=gap @B=body\nn1v0.38:n1i0.3fb190,6'b987\n}p0:[=lag(hold(orbit, edge(follow($hum,0.01,0.05),0.12,0.03)),0.1)],0.5\n",
    "category": "Pieces",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "Table carrier · IOS-like",
    "detail": "T[harmonics](f0) as a carrier, not a modulator",
    "file": "pieces/1969-Jean-Claude-Risset-Mutations/05-Table-carrier-IOS.syn",
    "code": "# Table carrier · IOS-like\n# T[harmonics](f0) is a carrier, not a modulator. It keeps f0 fixed while\n# the table weights move; normal v/p/r/f/e suffixes still apply.\n!t[Risset · table carrier · IOS-like]\n!b60\n#odd\nT[1 0 .333 0 .2](110)'8v0>9>0p-0.3\n#second\nT[1>.5 0>.5](165)'8v0>9>0p0.3\n#chebyshev-seven\nT[1>.05 0>0 0>0 0>0 0>0 0>0 0>.95](220)'8v0>9>0p0\n",
    "category": "Pieces",
    "group": "1969 Jean-Claude Risset Mutations",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "00 · Scale desk",
    "detail": "All aliases + extended cents / ratios catalog · swap one u line",
    "file": "tunings/00-Scale-desk.syn",
    "code": "# TUNINGS 00 / same growth, different tuning.\n# The default is u31 o110. Uncomment ONE line below it (cmd+/): a later u overrides\n# the earlier one, and the root o110, seed and growth stay the same, so only the\n# tuning changes. Comment it again and uncomment the next one.\n# Position 1 in a marked n list = root; growth Y is quantized to the selected tuning.\n!vc\nu31 o110\n# All currently supported aliases:\n# u12  # 12 EDO\n# u19  # 19 EDO\n# u31  # 31 EDO\n# u53  # 53 EDO\n# uJMA  # just major\n# uJMI  # just minor\n# uPTH  # Pythagorean diatonic\n# uPEN  # just major pentatonic\n# uDOR  # Dorian\n# uMAJ  # major\n# uMIN  # minor\n# uPEL  # Pelog cents from the supplied sketch\n# uSLD  # Slendro cents from the supplied sketch\n# uBPJ  # just Bohlen-Pierce, thirteen degrees in 3/1\n# uHEX  # 1-3-5-7 hexany, six degrees\n# uWCA  # harmonic twelve-degree collection\n# u[81/80]  # syntonic comma pair\n# u[6561/6400]  # two syntonic commas pair\n# u[64/63]  # septimal comma pair\n# u[4096/3969]  # two septimal commas pair\n# u[33/32]  # undecimal pair\n# u[27/26]  # tridecimal pair\n# u[256/255]  # 17-limit pair\n# u[513/512]  # 19-limit pair\n# u[736/729]  # 23-limit pair\n# u[1/1 9/8 81/64 4/3 3/2 27/16 243/128 2/1]  # Pythagorean diatonic\n# u[1/1 9/8 5/4 4/3 3/2 5/3 15/8 2/1]  # just major / Didymus / Ptolemy ditonic\n# u[1/1 9/8 6/5 4/3 3/2 8/5 9/5 2/1]  # just minor\n# u[1/1 9/8 81/64 3/2 27/16 2/1]  # Pythagorean pentatonic\n# u[1/1 9/8 5/4 3/2 5/3 2/1]  # just major pentatonic\n# u[1/1 6/5 4/3 3/2 7/5 2/1]  # minor pentatonic from sketch\n# u[1/1 28/27 32/27 4/3 3/2 14/9 8/5 2/1]  # Archytas from sketch\n# u[1/1 40/39 10/9 4/3 3/2 20/19 5/3 2/1]  # Eratosthenes from sketch\n# u[1/1 20/19 10/9 4/3 3/2 15/14 5/3 2/1]  # Aristoxenus from sketch\n# u[1/1 10/9 5/4 4/3 3/2 5/3 15/8 2/1]  # Ptolemy intense\n# u[1/1 21/20 7/6 4/3 3/2 7/5 7/4 2/1]  # Ptolemy soft\n# u[1/1 28/27 8/7 4/3 3/2 14/9 7/4 2/1]  # Ptolemy tonic\n# u[1/1 12/11 6/5 4/3 3/2 18/11 9/5 2/1]  # Ptolemy equitonal\n# u[1/1 81/80 25/24 16/15 9/8 6/5 5/4 4/3 45/32 3/2 8/5 5/3 9/5 15/8 2/1]  # five-limit chromatic\n# u[1/1 16/15 9/8 6/5 5/4 4/3 45/32 3/2 8/5 5/3 9/5 15/8 2/1]  # Euler twelve-degree\n# u[1/1 7/6 5/4 35/24 5/3 7/4 2/1]  # hexany, normalized unique degrees\n# u[1/1 9/8 6/5 4/3 3/2 5/3 9/5 2/1]  # Harrison from sketch\n# u[1/1 9/8 5/4 11/8 3/2 13/8 7/4 15/8 2/1]  # harmonic collection\n# u[0 120 270 540 670 785 950 1200]  # Pelog from sketch\n# u[0 240 480 720 960 1200]  # Slendro from sketch\n# u[0 90 192 294 390 498 588 696 792 888 996 1092 1200]  # Werckmeister III from sketch\n# u[0 90 193 294 386 498 590 697 792 890 996 1086 1200]  # Kirnberger III from sketch\n# u[0 94 196 294 392 500 592 698 796 894 998 1096 1200]  # Vallotti from sketch\n# u[0 90 196 294 392 498 588 698 792 894 996 1092 1200]  # Young from sketch\n# u[1/1 27/25 25/21 9/7 7/5 75/49 5/3 9/5 49/25 15/7 7/3 63/25 25/9 3/1]  # Bohlen-Pierce, corrected thirteen degrees\n# u[1/1 8/7 4/3 8/5 2/1 8/3 4/1]:8/1  # subharmonic span, explicit 8/1 period\n# Single comma lists produce two degrees including 1/1; the period remains 2/1.\n# Names/cents above reproduce the supplied catalog, not historical edition claims.\nG N16 U0.06 D0.8\ns165v0.8e0254'0.24r2\n",
    "category": "Pitch",
    "group": "Tunings"
  },
  {
    "name": "01 · Diminished departure",
    "detail": "Four fixed voices / chromatic bass / diminished-first schema",
    "file": "chords/vogler/01-Diminished-departure.syn",
    "code": "# VOGLER / diminished departure: an original SATB realization of the schema.\n# A short model beginning at the diminished link: C#dim7/Bb -> A7 ->\n# C#minor/G# -> C#dim7/G -> F#7. No automatic chord revoicing here.\n# Bass falls chromatically: Bb2 A2 Ab2 G2 F#2. Upper lines hold or rise.\n# The two diminished links replace dominant links in the ordinary omnibus.\n# Educational model, not a transcription of the supplied 1802 book.\n!t[Diminished departure]\n!b60\nu12 o55\nlowVogler=(s[n14 13 12 11 10]v0.8e1322p-0.3r2:n1)\ninnerVogler=(t[n23 23 24 26 26]v0.45e1322p0.2r2:n1)\nupperVogler=(s[n29 29 29 29 29]v0.4e1322p-0.1r2:n1)\nheldVogler=(s[n32 32 32 32 32]v0.35e1322p0.3r2:n1)\nlowVogler innerVogler upperVogler heldVogler\n# Bass/tenor/alto/soprano are independent: mute a row to hear its function.\n# Optional chord spelling of the same harmonic path (new d7 = fully diminished):\n# s[c c#d7/bb a7 c#m/g# c#d7/g f#7]v0.7r2\n",
    "category": "Pitch",
    "group": "Vogler"
  },
  {
    "name": "01 · First chord",
    "detail": "One bar / pad default / 60 BPM",
    "file": "chords/01-First-chord.syn",
    "code": "# c selects chord mode; the second c is a C-major chord.\n# No tempo declaration: one 4/4 bar at 60 BPM = four seconds.\n# The default chord is a sustained pad. Add 'alberti for two complementary\n# hands: low/high/middle/high, with a replying hand. Root/fifth may be doubled.\ns[c c]v1r2\n# s[c c f g7 c]v1r2\n# !b100 s[c c f g7 c]v1r2\n",
    "category": "Pitch",
    "group": "Chords"
  },
  {
    "name": "01 · One scale, one growth",
    "detail": "First quantized canopy · compare uJMA / uPTH / u31",
    "file": "tunings/01-One-growth.syn",
    "code": "# TUNINGS 01 / change only the u line, then Play.\n# TRY uJMA / uPTH / uMIN / u31. o110 is the reference root in Hz.\nuJMA o110\nG N12 U0.04 D0.8\ns165v0.8e0254'0.28r2\n",
    "category": "Pitch",
    "group": "Tunings"
  },
  {
    "name": "01 · Remembered fields",
    "detail": "Same chords / different order / seven-note regions vs rapid circulation",
    "file": "chords/macroharmony/01-Remembered-fields.syn",
    "code": "# Original study after Tymoczko, A Geometry of Music, ch.5.1 (pp.154-155).\n# SAME chord inventory and counts; change only the order.\n# Grouped regions retain a seven-note field; alternating them mixes twelve faster.\n!t[Remembered fields]\n!b100\nu12 o220\nnorthRoot = [n 1 5 8]\nnorthFour = [n 6 10 1]\nnorthFive = [n 8 12 3]\nsouthRoot = [n 7 11 2]\nsouthFour = [n 12 4 7]\nsouthFive = [n 2 6 9]\n;grouped\nse1322[c northRoot northFour northFive northRoot northFour northFive southRoot southFour southFive southRoot southFour southFive]v0.8r2'n2\n;alternating\nse1322[c northRoot southRoot northFour southFour northFive southFive northRoot southRoot northFour southFour northFive southFive]v0.8r2'n2\n",
    "category": "Pitch",
    "group": "Macroharmony"
  },
  {
    "name": "01 · The row",
    "detail": "Schoenberg op. 25 / [pc …] pitch classes / P I R RI as suite, suite!, suite<, suite<! / P+6 / B-A-C-H",
    "file": "rows/01-The-row.syn",
    "code": "# (New to pitch classes? Library → Pieces → 1934 Anton Webern op. 24 → first steps.)\n# THE ROW — Schoenberg, Suite for piano op. 25 (1921–23): the first work in which every\n# movement comes from one ordered set of the twelve pitch classes.\n#\n# [pc …] writes pitch classes, Babbitt and Forte's integers: C = 0 … B = 11. Order positions count from 0. The clef sets the octave: pc is C4, pc5 C5.\n#\n#   order   0  1  2  3  4  5  6  7  8  9 10 11\n#   pc      4  5  7  1  6  3  8  2 11  0  9 10\n#   name    E  F  G  Db Gb Eb Ab D  B  C  A  Bb\n#\n# A row is defined once and played by name; while one of its notes sounds, the name\n# lights. After the name: ! inverts, < reverses, +n transposes by n semitones.\n!t[The row]\n!b96\nsuite = [pc 4 5 7 1 6 3 8 2 11 0 9 10]\n;<P · the row as written>\ns_[pc suite]:n8v3e1355r2\n;<I · every interval mirrored around E: E Eb Db G D F C Gb A Ab B Bb>\ns_[pc suite!]:n8v3e1355r2\n;<R · backwards: Bb A C B, B-A-C-H in German letters, then the rest>\ns_[pc suite<]:n8v3e1355r2\n;<RI · mirrored and backwards>\ns_[pc suite<!]:n8v3e1355r2\n;<P and P6 together · the tritone E–Bb>\n# P begins on E and ends on Bb; P6 begins on Bb and ends on E. The Suite uses a single\n# transposition, the tritone, so these two frame the whole work.\ns[pc suite]:n8v3e1355p-0.6r2\nt[pc5 suite+6]:n8v2e1355p0.6r2\n;<the signature alone>\ns_[pc5 10 9 0 11]:n4v3e1355r3\n",
    "category": "Pitch",
    "group": "Pitch classes"
  },
  {
    "name": "02 · Bass and inversions",
    "detail": "Slash bass / non-chord bass / nearby voices",
    "file": "chords/02-Bass-inversions.syn",
    "code": "# / changes the lowest left-hand pitch, without changing the chord quality.\n!b60\nse1322[c c c/e c/g g7/f c/d c]v1r3\n# c/d is a C-major chord above a non-chord D bass.\n# Flats are b after the root; b alone is B natural, bb is B flat.\n# s[c db ab/c bb7 db]v1r2\n",
    "category": "Pitch",
    "group": "Chords"
  },
  {
    "name": "02 · Hear the degrees",
    "detail": "Eight scale degrees, then the same tuning in an apical growth",
    "file": "tunings/02-Degrees-and-space.syn",
    "code": "# TUNINGS 02 / n means a degree only inside a pitch list.\n# First hear the scale, then its quantized distribution on H.\n# TRY uPEN / uHEX / uDOR / u19. Negative degrees are allowed.\n!b100\nuPEN o165\nline=(s[n-4 1 2 3 4 5 6 1]v1e0254:n8)\nbranch=(H N12 U0.08 D1 @pov/dfs 2.4t165v0.8e0254'0.25r2)\nline branch\n",
    "category": "Pitch",
    "group": "Tunings"
  },
  {
    "name": "02 · Omnibus comparison",
    "detail": "Ordinary vs diminished links / identical registers / independent lines",
    "file": "chords/vogler/02-Omnibus-comparison.syn",
    "code": "# SAME four-voice registers: compare the ordinary omnibus and Vogler variant.\n# Original realization transposed from the established schematic comparison.\n# All steps have a descending chromatic bass; upper voices retain common tones.\n!t[Omnibus and diminished links]\n!b60\nu12 o55\n;ordinary\n# C7 -> Em/B -> C7/Bb -> A7 -> C#m/G# -> A7/G -> F#7\ns[n16 15 14 13 12 11 10]v0.75e1322p-0.3r2:n2\nt[n23 23 23 23 24 25 26]v0.4e1322p0.2r2:n2\ns[n26 27 28 29 29 29 29]v0.4e1322p-0.1r2:n2\ns[n32 32 32 32 32 32 32]v0.3e1322p0.3r2:n2\n;vogler\n# Replace C7/Bb and A7/G with C#dim7/Bb and C#dim7/G.\ns[n16 15 14 13 12 11 10]v0.75e1322p-0.3r2:n2\nt[n23 23 23 23 24 26 26]v0.4e1322p0.2r2:n2\ns[n26 27 29 29 29 29 29]v0.4e1322p-0.1r2:n2\ns[n32 32 32 32 32 32 32]v0.3e1322p0.3r2:n2\n# The soprano E4 stays; chromatic exchange passes through the inner voices.\n# Source comparison: Luke Dahn, Omnibus Explorations (after Telesco).\n",
    "category": "Pitch",
    "group": "Vogler"
  },
  {
    "name": "02 · One cell, four forms",
    "detail": "Webern op. 24 / a row built from rows: tri, tri<!+7, tri<+6, tri!+1 / Klangfarben / aggregate",
    "file": "rows/02-Webern-trichords.syn",
    "code": "# ONE CELL, FOUR FORMS — Webern, Konzert op. 24 (1934). The row is derived: a three-note\n# cell (B Bb D: a minor second down, a major third up, set class 3-3 [0 1 4]) is followed\n# by its retrograde inversion, its retrograde and its inversion, each transposed so that\n# the four cells together hold all twelve pitch classes.\n#\n#   tri          11 10 2    B  Bb D\n#   tri<!+7      3 7 6      Eb G  F#\n#   tri<+6       8 4 5      Ab E  F\n#   tri!+1       0 1 9      C  C# A\n#\n# A row may be built from other rows: konzert below is that derivation written out.\n!t[One cell, four forms]\n!b84\ntri = [pc 11 10 2]\nkonzert = [pc tri tri<!+7 tri<+6 tri!+1]\n;<the cell>\ns_[pc5 tri]:n4v3e1355r2\n;<the derived row>\ns_[pc5 konzert]:n8v3e1355r2\n;<Klangfarbenmelodie · one timbre and one register per cell>\ns[pc5 tri ~ ~ ~ ~ ~ ~ ~ ~ ~]:n8v3e1355p-0.6r2\nt[pc4 ~ ~ ~ tri<!+7 ~ ~ ~ ~ ~ ~]:n8v3e1355p0.6r2\nk[pc3 ~ ~ ~ ~ ~ ~ tri<+6 ~ ~ ~],16,0.2,r:n8v4p-0.2\na[pc6 ~ ~ ~ ~ ~ ~ ~ ~ ~ tri!+1]:n8v2e1355f4p0.3r2\n;<the aggregate · the four cells sounding at once, one voice per cell>\ns[pc5 11 10 2]:n2v2r3\nt[pc4 3 7 6]:n2v2r3\nk[pc3 8 4 5],16,0.2,r:n2v3\na[pc6 0 1 9]:n2v1f4r3\n",
    "category": "Pitch",
    "group": "Pitch classes"
  },
  {
    "name": "02 · Six five six",
    "detail": "Whole-tone -> pentatonic -> whole-tone / one reusable pattern",
    "file": "chords/macroharmony/02-Whole-pent-whole.syn",
    "code": "# Original field transition after ch.5.1: six whole-tone classes -> five -> six.\n# Inspired by the macroharmonic discussion of Voiles; not its melody or score.\n!t[Six five six]\n!b90\no220\ncloudLow = [n 1 3 5]\ncloudHigh = [n 2 4 6]\ncloud=(se1322[c cloudLow cloudHigh cloudLow cloudHigh]v0.7r3'n2)\n;whole\nu[0 200 400 600 800 1000 1200]\ncloud\n;pentatonic\nu[0 200 400 700 900 1200]\ncloud\n;wholeagain\nu[0 200 400 600 800 1000 1200]\ncloud\n# In a five-note tuning, n6 is the first degree one period higher.\n# The same definitions are reinterpreted at each use in the current tuning.\n",
    "category": "Pitch",
    "group": "Macroharmony"
  },
  {
    "name": "02 · Tuning root note names",
    "detail": "oC3 / oC4 / oA220 / oEb3 / oF#2 root definitions with uMIN / uMAJ / uDOR",
    "file": "effects/02-Tuning-root-pitches.syn",
    "code": "# TUNING ROOT PITCHES · musical note names for o\n# o accepts explicit note letters, accidentals and octave registers\n# oC3 = 130.81 Hz, oC4 = 261.63 Hz, oA4 = 440 Hz, oA220 = 220 Hz\n# oEb3 = 155.56 Hz, oF#2 = 92.50 Hz, oBb1 = 58.27 Hz\n\n!t[Tuning root note names]\n!b120\n\n# Section 1: C minor with C3 root\nuMIN oC3\nmotifC = (s[n 1 3 4 5 7 8]e0253:n4r3v3)\n\n# Section 2: F# Dorian with F#2 deep bass root\nuDOR oF#2\nmotifFsharp = (t[n 1 4 5 7 1]e0153:n4r4v3)\n\n# Section 3: A Major with concert pitch A4\nuMAJ oA4\nmotifA = (a[n 1 2 3 5 6 8]e0254:n8r2,6v2)\n\nmotifC ; motifFsharp ; motifA\n",
    "category": "Pitch",
    "group": "Tunings"
  },
  {
    "name": "03 · Alberti wheel",
    "detail": "Same harmonic path / redistributed hands / d7",
    "file": "chords/vogler/03-Alberti-wheel.syn",
    "code": "# The same diminished-first model, now redistributed by syNo's two hands.\n# This is a chordal adaptation: Alberti does NOT preserve the SATB lines.\n!t[Alberti wheel]\n!b60\nse1322[c c#d7/bb a7 c#m/g# c#d7/g f#7]v0.75r3'alberti\n# d = diminished triad; d7 = fully diminished seventh (0 3 6 9).\n# m7b5 is half-diminished instead (0 3 6 10): they are not interchangeable.\n# Try the intact ordinary chain for comparison:\n# s[c c7 em/b c7/bb a7 c#m/g# a7/g f#7]v0.7r2\n# A darker FM adaptation, preserving the chord names:\n# t[c c#d7/bb a7 c#m/g# c#d7/g f#7]:s55i0.2>3>0.2v0.5r3\n",
    "category": "Pitch",
    "group": "Vogler"
  },
  {
    "name": "03 · Altered chords",
    "detail": "7 / 7+ / 9- / 5+ / 11+ / 13+ / flats",
    "file": "chords/03-Alterations.syn",
    "code": "# Each symbol lasts one 4/4 bar. Compare one altered tone at a time.\n!b90\ns[c g7 g7+ g9- g5+ g11+ g13+ g.#11]v1r3\n# g7: dominant seventh / g7+: major seventh / g9-: flat ninth.\n# g5+: augmented fifth / g11+: raised eleventh / g13+: raised thirteenth.\n# g.#11 adds #11 to the major triad; g11+ includes dominant extensions.\n# 2 is add2; 4 is sus4; 6 is add6. m selects a minor third.\n# s[c a2 a4 a6 am am7]v1r2\n",
    "category": "Pitch",
    "group": "Chords"
  },
  {
    "name": "03 · Comma drift",
    "detail": "Two clonal populations separated by 81/80",
    "file": "tunings/03-Comma-drift.syn",
    "code": "# TUNINGS 03 / the same major ratios; the second root is raised by 81/80.\n# 220 * 81/80 = 222.75 Hz. Listen for beating, not a new keyboard step.\nleft=(uJMA o220 A N12 U0.03 D0.7 s220v0.7e1354'0.8p-0.6)\nright=(uJMA o222.75 A N12 U0.03 D0.7 s222.75v0.7e1354'0.8p0.6)\nleft right\n",
    "category": "Pitch",
    "group": "Tunings"
  },
  {
    "name": "03 · Gaps and options",
    "detail": "Diatonic / whole-tone / octatonic / hexatonic reservoirs",
    "file": "chords/macroharmony/03-Gaps-and-options.syn",
    "code": "# Original comparison after ch.5.2 (pp.156-158): small gaps and chordal options.\n# The reservoir changes; the performance pattern and timbre stay constant.\n!t[Gaps and options]\n!b100\no220\nfieldLow = [n 1 3 5]\nfieldHigh = [n 2 4 6]\nfield=(te1322[c fieldLow fieldHigh fieldLow fieldHigh]v0.65r2'n2)\n;diatonic\nuMAJ\nfield\n;wholetones\nu[0 200 400 600 800 1000 1200]\nfield\n;octatonic\nu[0 100 300 400 600 700 900 1000 1200]\nfield\n;hexatonic\nu[0 100 400 500 800 900 1200]\nfield\n# Diatonic/whole-tone/octatonic: adjacent gaps <= 2 semitones, including wrap.\n# This hexatonic field has 3-semitone gaps. It offers a different chord vocabulary.\n# These are generic degree collections, not forced major/minor chord labels.\n",
    "category": "Pitch",
    "group": "Macroharmony"
  },
  {
    "name": "03 · The palindrome",
    "detail": "Webern op. 21 / R = P+6 heard in unison / P then R / canon by inversion",
    "file": "rows/03-Palindrome.syn",
    "code": "# THE PALINDROME — Webern, Symphonie op. 21 (1927–28). The second hexachord is the\n# first played backwards a tritone away, so the row read backwards is the row itself,\n# transposed by six semitones: R = P+6. Of the 48 forms of an ordinary row, this one has\n# only 24 distinct ones.\n#\n#   P      9 6 7 8 4 5 | 11 10 2 1 0 3     A F# G Ab E F | B Bb D C# C Eb\n#   R      3 0 1 2 10 11 | 5 4 8 7 6 9\n#   P+6    3 0 1 2 10 11 | 5 4 8 7 6 9     the same twelve notes\n!t[The palindrome]\n!b88\nsymphonie = [pc 9 6 7 8 4 5 11 10 2 1 0 3]\n;<P>\ns_[pc symphonie]:n8v3e1355r2\n;<R and P+6 at once · a unison: there is nothing to tell them apart>\ns[pc symphonie<]:n8v3e1355p-0.7r2\nt[pc symphonie+6]:n8v2e1355p0.7r2\n;<P then R · a mirror in time>\ns_[pc symphonie symphonie<]:n8v3e1355r2\n# the first movement is a double canon by inversion; here a single one\n;<canon by inversion · I enters three notes after P>\ns[pc5 symphonie]:n8v3e1355p-0.5r2\nt[pc4 ~ ~ ~ symphonie!]:n8v3e1355p0.5r2\n",
    "category": "Pitch",
    "group": "Pitch classes"
  },
  {
    "name": "04 · One reservoir three bodies",
    "detail": "Three timbral layers / one Dorian field / independent controls",
    "file": "chords/macroharmony/04-Polyphonic-reservoir.syn",
    "code": "# Original study: independent timbral voices share one macroharmonic reservoir.\n# Chord consistency and macroharmony are different constraints (ch.5.1/5.5).\n!t[One reservoir three bodies]\n!b80\nuDOR o220\nbodyLow = [n 1 3 5]\nbodyHigh = [n 2 4 6]\nbodyEdge = [n 5 7 2]\n# All seven Dorian positions circulate across three layers.\nse1322[c bodyLow bodyHigh bodyEdge bodyLow]v0.6p-0.5r2'n1\nte0254[c bodyHigh bodyEdge bodyLow bodyHigh]v0.35p0.5f3>7>3'n1\nae1354[c bodyEdge bodyLow bodyHigh bodyEdge]:s55i0.1>2>0.1v0.18p0r3'n1\n# Change uDOR to u31 or uJMA: keep the same positions, hear a new reservoir.\n",
    "category": "Pitch",
    "group": "Macroharmony"
  },
  {
    "name": "04 · Three in one",
    "detail": "Trinitarian harmony / 1:3:5 / emerge, fuse, unfold",
    "file": "chords/vogler/04-Three-in-one.syn",
    "code": "# TRINITARIAN HARMONY / original acoustic study, not a historical composition.\n# Three tones emerge from one harmonic source: 55 : 165 : 275 Hz = 1 : 3 : 5.\n# Reduced by octaves, this is A-C#-E: a just major triad.\n# Vogler 1802: three-tone unity (printed p.3); acoustic/register discussion pp.13-14.\n# The term 'trinitarian harmony' is attributed to Vogler by Peter Singer (1847).\n!t[Three in one]\n;emergence\ns55v0>0.8'1e0'12\n4s165v0>0.5'1e0'8\n8s275v0>0.4'1e0'4\n;fusion\n{s55v0.8e0'8 s165v0.5e0'8 s275v0.4e0'8}v0>1>0'8r2\n;unfolding\n# The same just pitch classes return as two Alberti hands.\nuJMA o55\ntriadVogler = [n 1 3 5]\nse1322[c triadVogler triadVogler]v0.8r2'alberti\n# This realizes an acoustic/metaphorical idea. It is not a new harmonic grammar.\n",
    "category": "Pitch",
    "group": "Vogler"
  },
  {
    "name": "04 · Timbral hands",
    "detail": "FM / sustained controls / shared processing",
    "file": "chords/04-Timbral-hands.syn",
    "code": "# Chord notes use the same oscillator, FM and effects as other sound lists.\n# Written time is the whole chord; the default pad holds for that gate.\n!b80\n{se1322[c c7+ a2 f7+ g9-]:s55i0.2>4>0.2v0.7f3>8>3r2'n1}r4\n# Contrast two different timbres and harmonic rates:\n# se1322[c c f g7 c]v0.8p-0.5'n1\n# te0254[c am7 f7+ c7+ g7]v0.3p0.5'n2\n",
    "category": "Pitch",
    "group": "Chords"
  },
  {
    "name": "04 · Triads inside the row",
    "detail": "Berg, Violin Concerto / four triads on open strings / whole tones / the same row as tonal chords",
    "file": "rows/04-Berg-triads.syn",
    "code": "# TRIADS INSIDE THE ROW — Berg, Violin Concerto (1935). Twelve different pitch classes,\n# and yet they chain four triads on the violin's open strings, G D A E, and end with\n# B C# D# F, three whole-tone steps: the opening shape of Bach's chorale \"Es ist genug\".\n#\n#   order   0  1  2  3  4  5  6  7  8  9 10 11\n#   pc      7 10  2  6  9  0  4  8 11  1  3  5\n#           G minor  · D major · A minor · E major · whole tones\n#           0 1 2      2 3 4     4 5 6     6 7 8     8 9 10 11\n!t[Triads inside the row]\n!b72\nangel = [pc 7 10 2 6 9 0 4 8 11 1 3 5]\n;<P · the row as written>\nk_[pc3 angel],16,0.2,r:n8v4\n;<the four triads held · three voices, each triad shares a note with the next>\ns[pc3 7 2 9 4]:n2v2e1355r3\nt[pc3 10 6 0 8]:n2v2e1355r3\ns[pc4 2 9 4 11]:n2v2e1355r3\n;<three whole-tone steps · the chorale's opening shape>\nk_[pc4 11 1 3 5],16,0.2,r:n4v4\n;<the same row heard as tonal harmony: G minor, D, A minor, E>\ns[c gm d am e]v1r3\n",
    "category": "Pitch",
    "group": "Pitch classes"
  },
  {
    "name": "04 · Two scales",
    "detail": "Pythagorean sine / just-major triangle · same root",
    "file": "tunings/04-Two-scales.syn",
    "code": "# TUNINGS 04 / scoped u and o: neither layer overwrites the other.\n# TRY u31 in left or uHEX in right. Same root makes the differences clearer.\nleft=(uPTH o110 G N16 U0.05 D0.9 s165v0.7e0254'0.3p-0.65r2)\nright=(uJMA o110 A N16 U0.08 D0.9 t165v0.6e0254'0.3p0.65r2)\nleft right\n",
    "category": "Pitch",
    "group": "Tunings"
  },
  {
    "name": "05 · Growing penumbra",
    "detail": "Mother / apomictic daughters / phyllotaxis / just tuning",
    "file": "chords/macroharmony/05-Growing-penumbra.syn",
    "code": "# Original study: growth changes the texture while the chord field stays legible.\n# Conceptual link: macroharmony is heard across time, not only as a vertical chord.\n!t[Growing penumbra]\n!b90\nuJMA o220\nseedWarm = [n 1 3 5]\nseedShade = [n 2 4 6]\nseedEdge = [n 5 7 2]\n;mother\nse1322[c seedWarm seedShade seedEdge]v0.7r3'n2\n;daughters\nA034@pof(te1322[c seedWarm seedShade seedEdge]v0.3r3'n2)\n;canopy\n{G034@pof(se1322[c seedEdge seedShade seedWarm]:s55i0.2>2v0.25'n2)}r4\n# Small N keeps the daughters audible beside the harmonic pattern.\n# Named collection tones retain the active tuning, including microtonal intervals.\n",
    "category": "Pitch",
    "group": "Macroharmony"
  },
  {
    "name": "05 · Three scales",
    "detail": "19 EDO / 31 EDO / just minor · G / H / R",
    "file": "tunings/05-Three-scales.syn",
    "code": "# TUNINGS 05 / three roots and three quantizers coexist.\n# TRY u53 for lower, uHEX for middle, uPEL for upper.\nlower=(u19 o55 G N16 U0.04 D0.8 s82.5v0.8e0254'0.42p-0.65r2)\nmiddle=(u31 o110 H N16 U0.09 D0.9 t165v0.6e0254'0.32p0r3)\nupper=(uJMI o220 R N16 U0.12 D1 a220v0.35e0254'0.24f4>7'0.24p0.65r2)\nlower middle upper\n",
    "category": "Pitch",
    "group": "Tunings"
  },
  {
    "name": "06 · Four-scale forest",
    "detail": "Four simultaneous populations · G / A / S / K · s / t / a / q",
    "file": "tunings/06-Four-scales.syn",
    "code": "# TUNINGS 06 / four tuning scopes, four independently growing layers.\n# h is a chopper, not a sound atom. Each layer has its own h speed.\n# TRY uPTH / uJMA / uHEX / uBPJ by replacing one local u expression.\nlow=(uJMA o55 G N16 U0.04 D0.8 s82.5v0.8e0254'0.4h0.2p-0.75r3)\nmid=(uPTH o110 A N16 U0.07 D0.9 t165v0.6e0254'0.32h1.4p-0.25r2)\nhigh=(uHEX o165 S N16 U0.1 D1 a220v0.3e0254'0.26f5h3p0.25r3)\nroot=(uBPJ o55 K N16 U0.08 D0.8 q82.5v0.3e0254'0.36f4h5p0.75r2)\nlow mid high root\n",
    "category": "Pitch",
    "group": "Tunings"
  },
  {
    "name": "07 · Named collections",
    "detail": "chordTym=[n ...] / active tuning / reusable harmony",
    "file": "chords/07-Named-collections.syn",
    "code": "# A collection is data, not a sounding expression. Names can use camelCase.\n# One n selects one-based positions in the ACTIVE u tuning, resolved at use.\nchordTym = [n 2 4 1 4 1 7]\nchordOpen = [n 1 3 5]\nchordGlass = [220 275 330]\n!b60\nuMAJ o220\nse1322[c chordTym chordOpen chordTym chordGlass]v0.8r3\n# Repeated positions stay in the definition; the voicer avoids needless doublings.\n# 0 is NOT a pitch position or a rest. Use 1 for the first degree.\n# Each [c ...] cell remains one bar. Hz collections are octave-arranged too.\n# u31 s[c chordOpen]v0.8r2\n# uJMA s[c chordOpen]v0.8r2\n",
    "category": "Pitch",
    "group": "Chords"
  },
  {
    "name": "07 · Two unequal grids",
    "detail": "Pelog / Slendro cents · nearest eligible branch traversal",
    "file": "tunings/07-Pelog-Slendro.syn",
    "code": "# TUNINGS 07 / these cents are explicit approximations from the sketch.\n# TRY custom cents from 00 Scale desk. Traversal nnb is parent-first nearest.\nair=(uPEL o110 S N18 U0.08 D1 @pov/nnb s165v0.7e0254'0.24r3)\nwood=(uSLD o165 R N18 U0.12 D1 @pof/dfs t220v0.5e0254'0.31r2)\nair wood\n",
    "category": "Pitch",
    "group": "Tunings"
  },
  {
    "name": "08 · Hexany branches",
    "detail": "Six just degrees · apical depth-first / breadth-first dialogue",
    "file": "tunings/08-Hexany.syn",
    "code": "# TUNINGS 08 / six hexany degrees, not twelve equal semitones.\n# uHEX = u[1/1 7/6 5/4 35/24 5/3 7/4 2/1].\n# Compare dfs and bfs without changing the tuning.\nfront=(uHEX o110 H N20 U0.07 D0.8 @pov/dfs s165:t27.5i0.3>3'0.32v0.6e0254'0.32r2)\nback=(uHEX o110 H N20 U0.07 D0.8 @pov/bfs t220v0.5e0254'0.32r3)\nfront back\n",
    "category": "Pitch",
    "group": "Tunings"
  },
  {
    "name": "08 · Suspended alterations",
    "detail": "Two supplied progressions / sus2 bass / minor11 / major9 / #9+#5",
    "file": "chords/08-Suspended-alterations.syn",
    "code": "# Two supplied progressions, translated into syNo's compact chord spelling.\n# One 4/4 bar per chord; the default is a sustained pad.\n!t[Suspended alterations]\n!b60\n;first\n# Csus2/E | Fmin11 | AbMaj9 | G7(#9,#5)\nse1322[c c.2/e fm11 ab7+9 g7#9#5]v0.9r3\n;second\n# E7(#9,#5) | FMaj7 | AbMaj9 | G7(#9,#5)\nse1322[c e7#9#5 f7+ ab7+9 g7#9#5]v0.9r3\n# .2 is sus2: C D G, with NO third; c2 is add2: C D E G.\n# /e sets the bass to E, even though E is outside the Csus2 chord.\n# 7+9 keeps the major seventh and adds the ninth. 9+ still raises the ninth.\n# .#9.#5 combines sharp ninth and augmented fifth over the dominant seventh.\n# Change the timbre/effects while keeping the harmonic identities:\n# t[c c.2/e fm11 ab7+9 g7#9#5]:s55i0.3v0.6r4\n",
    "category": "Pitch",
    "group": "Chords"
  },
  {
    "name": "09 · Beyond the octave",
    "detail": "Bohlen-Pierce versus 3/1 custom ratios · two roots",
    "file": "tunings/09-Tritave.syn",
    "code": "# TUNINGS 09 / the period is 3/1; position 14 in BPJ reaches root * 3.\n# TRY u[1/1 5/4 3/2 7/4]:3/1 in right. Ratios are sorted by cents.\nleft=(uBPJ o55 G N20 U0.06 D0.9 s110v0.7e0254'0.3p-0.6r3)\nright=(u[1/1 9/7 7/5 5/3 7/3]:3/1 o55 R N20 U0.1 D1 t110v0.6e0254'0.3p0.6r3)\nleft right\n",
    "category": "Pitch",
    "group": "Tunings"
  },
  {
    "name": "09 · Random chords and unions",
    "detail": "?/? random chord and bass / ?+? chord union / c+g/e composite collections",
    "file": "chords/09-Random-and-unions.syn",
    "code": "# RANDOM CHORDS & CHORD UNIONS / ?/? and ?+?\n# ? chooses a random root and quality: '', m, .2, 4, 6, 7, 7+, m7, m11, 7+9, d, d7.\n# /? chooses an independent random bass; /eb fixes the bass under random harmony.\n# + combines one to four chords or collections into a single expanded voicing.\n# Each loop draws fresh seeded choices; compilation remains deterministic.\n!t[Random chords and unions]\n!b90\n\n;random_basses\n# Each chord cell draws a random chord over a random bass:\nse1322[c ?/? ?/? ?/? ?/?]v0.9r3\n\n;random_unions\n# ?+? sums two random chords into a rich composite collection:\nse1322[c ?+? ?+?/? ?+? ?+?]v0.85r3\n\n;fixed_and_random\n# Combine fixed harmony with random extensions:\nse1322[c c+g/e dm7+?/? f7++g am+?]v0.9r3\n\n;named_and_random\n# Microtonal or modal collections combine seamlessly with random harmony:\nmyChord = [n 1 3 5 7]\nu31 o220 se1322[c myChord+?/? myChord+g]v0.8r3\n",
    "category": "Pitch",
    "group": "Chords"
  },
  {
    "name": "10 · Pitch and grain",
    "detail": "Harmonic tuning / noise timbre mapped by growth XYZ",
    "file": "tunings/10-Harmonic-noise.syn",
    "code": "# TUNINGS 10 / tuning changes oscillator pitches; it does not pitch-quantize noise.\n# The noise growth uses X filter / Y chopper / Z intensity instead.\nnotes=(uWCA o55 G N20 U0.06 D0.9 s110:t27.5i0.2>5'0.4v0.6e0254'0.4r3)\ngrains=(K N20 U0.1 D0.9 @fhv/bfs n2v0.45e0254'0.3r2)\nnotes grains\n",
    "category": "Pitch",
    "group": "Tunings"
  },
  {
    "name": "11 · Arpeggio orders",
    "detail": "'arp straight / down / looped / written order / obbligato / seeded random",
    "file": "chords/11-Arpeggio.syn",
    "code": "# CHORDS 11 — Arpeggio orders for the talea\n#\n# 'arp reads the chord tones of a chord list from 0 (the lowest note of the\n# voicing) upward and plays them as sixteenth-note attacks across each chord\n# gate, at the written tempo. The letter is the order:\n#   s straight up       0 1 2 3 by default\n#   d straight down     4 3 2 1 0 by default\n#   l looped up–down    0 … N, N−1 … 1\n# A written order after s or d replaces the default: 'arp5s014235.\n# With ? the remaining attacks are seeded random:\n#   'arp5s?   every attack random\n#   'arp5s15? the first fifteen attacks obbligato, the rest random\n# The header envelope viewer shows the current arpeggio as an amber attack\n# train while the cursor sits inside the operator.\n!b100\n\n;straight\n# 0 1 2 3\ns[cm gm fm]'arp5s\n\n;down\n# 4 3 2 1 0\ns[cm gm fm]'arpd\n\n;looped\n# 0 1 2 3 4 5 4 3 2 1\ns[cm gm fm]'arp5l\n\n;custom\n# 0 1 4 2 3 5\ns[cm gm fm]'arp5s014235\n\n;obbligato\n# the first 15 attacks fixed, the rest seeded random\ns[cm gm fm]'arp5s15?\n\n;<looped written order>\n# 0 1 2 3 4 5, then back down: the order itself sizes the span\ns[cm gm fm]'arpl012345\n\n;random\n# all random, same seed every play\ns[cm gm fm]'arp5s?\n\n;slow\n# slower chords make the arpeggio breathe\n!b60\ns[c add9 fm9 g7+]'arp5l\n\n;<bass in sync>\n# repeat the chord list and the gate so both voices move together\n{ s[cm7 gm9 fm13]'arp5?'n1 a[cm7 gm9 fm13]'bass'n1 }r5v9f4>9>4\n",
    "category": "Pitch",
    "group": "Arpeggios"
  },
  {
    "name": "11 · Build a tuning",
    "detail": "User cents in two contrasting growth traversals",
    "file": "tunings/11-Custom-cents.syn",
    "code": "# TUNINGS 11 / edit cents with Alt+arrows. Values are not limited to 0..9.\n# TRY u[0 100 270 540 670 785 950] or u[0 90 386 702 996].\nleft=(u[0 100 270 540 670 785 950] o110 A N16 U0.08 D1 @pov/dfs s165v0.7e0254'0.3p-0.5r2)\nright=(u[0 90 386 702 996] o110 S N16 U0.08 D1 @pov/nnb a165v0.3e0254'0.3f5p0.5r3)\nleft right\n",
    "category": "Pitch",
    "group": "Tunings"
  },
  {
    "name": "12 · Four tuned cells",
    "detail": "Four scales / four pulse lengths / rests / nested tuplets",
    "file": "tunings/12-Polytuned-cells.syn",
    "code": "# TUNINGS 12 / rhythmic polyphony before the final forest.\n# Each expression owns its tuning; all share 96 BPM. LOOP repeats the full combined score.\n# Scale-degree pitches are n values; apostrophe n is a note duration.\n!b96\nbass=(uJMI o55 s[n 1 ~ 5 ~ 1 3 ~ 5]v1e0254:n8p-0.65r2)\nline=(uPTH o110 t[n 1 3 [5 6 7] 8]f3>7'4v0.8e0254:n4p-0.2r3)\nshine=(uHEX o220 a[n 1 3 ~ 5 6 ~]f4>7'4h0.4>3'4v0.35e0254:n8p0.3r2)\ncloud=(uBPJ o110 q[n 1 ~ 4 7 ~ 9]f4v0.3e0254:b1/3p0.7r3)\nbass line shine cloud\n",
    "category": "Pitch",
    "group": "Tunings"
  },
  {
    "name": "13 · Forest with rhythmic undergrowth",
    "detail": "Three quantized growths + three tuned cells · independent timing / FM / noise",
    "file": "tunings/13-Tuned-forest-and-cells.syn",
    "code": "# TUNINGS 13 / six expressions, three growth populations and three cell voices.\n# Growth order supplies another rhythm; it does not consume the sequence grid.\n# Cells repeat through the longer canopy arc instead of ending after 2.4 s.\n# h gates are independent per voice. Replace any local u with a Scale desk option.\n!b100\ncanopy=(u31 o110 G N16 U0.06 D0.8 s165:t27.5i0.2>5'0.32v0.6e0254'0.32r3)\nveins=(uHEX o165 H N16 U0.08 D0.9 @pov/dfs t220v0.5e0254'0.28r2)\nroots=(uBPJ o55 K N16 U0.1 D0.9 q82.5v0.3e0254'0.4f4h2r3)\nbass=(uJMI o55 s[n 1 ~ 5 3 ~ 1 5 ~]v0.8e0254:n8p-0.65r2)\nshards=(uHEX o220 a[n 1 [2 4 6] ~ 5]v0.25e0254:n4f3>7'2.4p0.65r3)\ndust=(n2v[0.2 0 0.1 0]f[3 6 4]h0.2>3'2.88e0:n16)\ncanopy veins roots (bass)5 (shards)5 (dust)7\n",
    "category": "Pitch",
    "group": "Tunings"
  },
  {
    "name": "14 · Four worlds in motion",
    "detail": "Advanced · four tuning systems / four growths / three time-warped cells",
    "file": "tunings/14-Four-worlds.syn",
    "code": "# TUNINGS 14 / advanced study. Start with 04 before editing this one.\n# Four u scopes in growths coexist with three rhythmic cells using those worlds.\n# Single comma / cents alternatives and every alias are in 00 Scale desk.\n# The cell step durations accelerate or slow smoothly across their root cells.\n!b96\ncanopy=(u31 o110 G N20 U0.05 D0.8 s165:t27.5i0.3>6'0.4v0.6e0254'0.4r3)\nbranches=(uHEX o165 H N18 U0.08 D0.9 @pov/dfs t220v0.45e0254'0.32r2)\nroots=(uBPJ o55 K N16 U0.09 D0.9 q82.5v0.25e0254'0.45f3>6'0.45h3r3)\nvines=(uPEL o110 S N18 U0.08 D1 a165v0.25e0254'0.3f5h0.3>2'0.3r3)\nlow=(uBPJ o55 s[n 1 ~ 4 7 ~ 9 4 1]v0.7e0254:n8>n16p-0.7r2)\nbright=(uHEX o220 t[n 1 [3 4 6] 5 ~ 3 1]i0.2>4'2.4:s55v0.4e0254:n16>n4p0.5r3)\ngrain=(u31 o110 a[n 1 6 ~ 12 19 ~]v0.2e0254:n8>n16f3>7'2h0.2>4'2p0.7r3)\ncanopy branches roots vines low bright grain\n",
    "category": "Pitch",
    "group": "Tunings"
  },
  {
    "name": "31 EDO",
    "detail": "Equal divisions · scale-degree sequences",
    "file": "tuning/Equal-divisions.syn",
    "code": "# 31 equal steps per octave; one n marks the list; positions start at 1.\n!b100\nu31 o220\ns[n 1 4 7 10 13 16 19 22]v2e0254:n8\n",
    "category": "Pitch",
    "group": "Tunings"
  },
  {
    "name": "Absolute Hz · one table",
    "detail": "u[f ...] / exact discrete frequencies / indexed voices / growth",
    "file": "tunings/16-Absolute-Hz.syn",
    "code": "# EXACT Hz / discrete table, not cents and not MIDI.\n# Positions refer directly to the written table; o does not transpose an absolute table.\n# + / - still shift an indexed entry by an octave; out-of-table positions are errors.\n# Cents and ratio scales keep their existing repeating-period behavior.\n!b100\nu[f 178.496293 190.365394 217.132941 246.180634 280.133322 319.239317 362.389832]\ns[n 1 2 3 5 7 5 3 2]v1.5e0254:n8p-0.4r2\nt[n 7 5 4 3]v0.7e1354:n4p0.4r3\n# TRY the same table on growth: comment the two sequence rows first.\n# A234 s220v0.7e0254'0.3\n# Reusable table-position, intensity and duration arguments:\n# tone=s[n*]v*e0090'*\n# tone2,1.2,0.4\n# * opens a function argument; *2 reuses argument 2. It is NOT a rhythm multiplier.\n",
    "category": "Pitch",
    "group": "Tunings"
  },
  {
    "name": "Arpeggiator",
    "detail": "!sa · one ADSR per step",
    "file": "sequences/Articulated.syn",
    "code": "# Every step is a separate voice with its own ADSR.\n!b120\ns[110 165 220 330]v2e0254:n8\n",
    "category": "Pitch",
    "group": "Arpeggios"
  },
  {
    "name": "Bohlen–Pierce",
    "detail": "uBPJ · explicit 3:1 period",
    "file": "tuning/Bohlen-pierce.syn",
    "code": "# Non-octave period: 3/1 (1901.955 cents), not 2/1.\n!b100\nuBPJ o110\ns[n 1 3 5 7 9 11 13 14]v2e0254:n8\n",
    "category": "Pitch",
    "group": "Tunings"
  },
  {
    "name": "Chords · Articulations & local FX",
    "detail": "'strum.02 / 'pad / local cd.3r4 modifiers / sequence glissando",
    "file": "Chords-articulations.syn",
    "code": "# CHORDS · ARTICULATIONS & LOCAL FX / pad, strum, local modifiers, glissando / seed 3181\n# 'pad/'block, 'up/'down/'alberti, 'strum.02; local cd.3 delay; sequence glissando 200<300.\n!b96\ns[c f g cd.3r4]'strum.02'4v3\nt[am f c g]'pad'4v1.5\na[100 200<300 250>150]:0.5v2\n",
    "category": "Pitch",
    "group": "Chords"
  },
  {
    "name": "Chords · harmonic growth",
    "detail": "Growth inside a changing chord field / FM / shared return",
    "file": "chords/06-Growth.syn",
    "code": "# Chord field + growth. N is deliberately small; the default chord is a pad.\n# Pitch is snapped back to the current chord tones.\n# The named motif and its effects remain reusable inside shared buses.\n!b100\nbloom=(G034@pof te1322[c c a2 f4 g7]v0.35r2'n2)\n{bloom}r4\n# A local motif with inherited harmonic identity:\n# A034@pof(s[c c g7 c]v0.25r2'n2)\n# Tonal FM carrier, unchanged modulator, pad chord:\n# s[c c7+ db7+ f7+ g9-]:s55i0.2>3>0.2v0.7r3'n1\n",
    "category": "Pitch",
    "group": "Chords"
  },
  {
    "name": "Chords · two hands",
    "detail": "[c ...] / pad default / inversions / altered extensions",
    "file": "chords/05-Progression.syn",
    "code": "# c inside [] selects chord names. The next c is a C-major chord.\n# Default: a sustained pad; add 'alberti for two complementary hands with four\n# alternating attacks per chord. Each hand selects 2–3 notes. Distinct tones\n# first; never double the third. Time is one whole chord, not one attack.\n!b100\nse1322[c f#4 a2 e6/g# g.#11 b/d# d.#11 c#4 c#]v1.2r3'n1\n\n# Try one alternative at a time:\n# s[c c f g7 c]v1r2'n1\n# te1322[c db eb ab bb7 db]v0.8r3'n1\n# s[c g7 g7+ g9- g5+ g11+ g13+]v1r3'2\n# s[c cm f4 g7 cm]v1r2'n1\n# s[c c/d g7/f c/e c]v1r3'n1\n# s[c c ~ f [g7 c]]v1r2'n1\n# f#4 = F-sharp sus4; a2 = A add2; e6/g# = E add6 with G-sharp bass.\n# g.#11 = G triad plus sharp 11; g11+ = dominant 11 with its 11 raised.\n# Chord names use absolute 12-TET pitches; u still controls numeric pitch lists.\n",
    "category": "Pitch",
    "group": "Chords"
  },
  {
    "name": "Custom cents",
    "detail": "u[0 100 200 500 600] · continuous voice",
    "file": "tuning/Custom-cents.syn",
    "code": "# Cents from the root; period defaults to 1200 cents.\n!b90\nu[0 100 200 500 600] o110\ns[n 1 2 3 4 5 4 3 2]f[3 7 5 2]v2e0:n8\n",
    "category": "Pitch",
    "group": "Tunings"
  },
  {
    "name": "Custom period",
    "detail": "Ratio list · explicit tritave",
    "file": "tuning/Custom-period.syn",
    "code": "# Ratios with an explicit tritave period.\n!b110\nu[1/1 5/4 3/2 7/4]:3/1 o110\ns[n 1 2 3 4 5 4 3 2]v2e0:n8\n",
    "category": "Pitch",
    "group": "Tunings"
  },
  {
    "name": "Just major",
    "detail": "uJMA · exact ratios · articulated FM",
    "file": "tuning/Just-major.syn",
    "code": "# Exact 5-limit major; the last degree wraps to the next octave.\n!b108\nuJMA o220\nt[n 1 2 3 4 5 6 7 8]:s55i0.3v2e0254:n8\n",
    "category": "Pitch",
    "group": "Tunings"
  },
  {
    "name": "One n · pitch positions",
    "detail": "One-based positions · nested subdivisions · octave registers",
    "file": "Pitch-positions.syn",
    "code": "# One n marks the WHOLE pitch list. Positions start at 1.\n# Prefixes shift literal octaves: -1 root below, +2 second degree above, --1 two below.\n# On uBPJ, the tuning period stays 3/1, but explicit +/- registers are 2/1 octaves.\n!b100\nuJMA o110\ns[n 1 2 [3 4 5] 6 7 -1 +2 --1]v1e0254:n8\n",
    "category": "Pitch",
    "group": "Tunings"
  },
  {
    "name": "01 · A pulse",
    "detail": "Four identical pitches · hear note durations",
    "file": "rhythm/01-Pulse.syn",
    "code": "# RHYTHM 01 / all four cells have the same pitch and one eighth-note gate.\n# Change !b120, then try n4 / n8 / n16 after the apostrophe.\n!b120\ns[220 220 220 220]v1.5e0254:n8\n",
    "category": "Time",
    "group": "Pulse & meter"
  },
  {
    "name": "01 · Talea isorhythm",
    "detail": "Decoupled color & talea (x X . _) with )N sugar, weights & n4*5 modulor",
    "file": "rhythm/talea/01-Talea-isorhythm.syn",
    "code": "# TALEA · ISORHYTHM / color sequence decoupled from rhythmic talea / seed 3181\n# x hit, X accent, x. staccato, . rest, _ tie, ? random, )N repeat, 'N weight, n4*5 modulor.\n!b120\ns[[(b)3] c)2 a'3)3 d)3 e)2 c'5]'[(x x .)4 x . X _ [x .]]'n4*5v3e0253\nt[n3 c g e b]'[x . X _ x [x x] . _]'4v2e0242\n",
    "category": "Time",
    "group": "Talea"
  },
  {
    "name": "02 · Rests and accents",
    "detail": "A four-beat cell · ~ is silence · aligned intensity accents",
    "file": "rhythm/02-Rests.syn",
    "code": "# RHYTHM 02 / eight eighths = four beats. ~ consumes one step.\n# Remove one ~ or replace it with n4, keeping the eight positions.\n!b120\nuDOR o110\nt[n 1 ~ 5 3 ~ 1 7 ~]v[2 0 1 1 0 2 1 0]e0254:n8\n",
    "category": "Time",
    "group": "Pulse & meter"
  },
  {
    "name": "02 · Voice talea",
    "detail": "l_[hello world] vocoder sliced by '[(x [x .])10]'n.1 with seeded carrier & pan sweep",
    "file": "rhythm/talea/02-Voice-talea.syn",
    "code": "# TALEA · VOICE & SYLLABLES / lyric syllables sliced by an isorhythmic talea / seed 3181\n# Syllables cycle across talea hits; WSOLA stretches each hit without pitch-shifting.\n!b120\nl_[hello world]'[(x . . . [x .])10]'2\n;4 l_[hello world]:s?[100:200]w4'[(x [x .])10]'n.1d.3p-1>1\n",
    "category": "Time",
    "group": "Talea"
  },
  {
    "name": "03 · Clefs, drum FX & cyclic talea",
    "detail": "[c/d dm m60 62 nd5] clefs / sn.d.3 & hhp-1d.3 / X accent & x. staccato / ? random / 'n3 triplet",
    "file": "rhythm/talea/03-Clefs-drums-and-isorhythm.syn",
    "code": "# CLEFS, DRUM FX & CYCLIC TALEA / [n ...] [n4 ...] [m ...] / pad chords / ? random\n# Clefs switch pitch grammar inside [...]: chords (c/d dm c7), MIDI (m60 62), notes (n c4 d4 / n4 c d / nd5).\n# Chords with Talea play intact ('pad default). Drumset accepts dotted sn.d.3 or compact hhp-1d.3.\n!b120\ns[100 200 300]'[(x [x . .])2]v2.2e0142p-0.35\ns[c/d f g]'[x . X _]v1.1r3p0.25\ns[bd sn.d.3 hh.p-1 hhp0.8d0.15]'[X x. ? [x ?]]v3.2\nt[c/d dm m60 62 nd5]'n3v1.4f5r2\n",
    "category": "Time",
    "group": "Talea"
  },
  {
    "name": "03 · Divide a pulse",
    "detail": "Duple / triplet / quintuple subdivisions in one line",
    "file": "rhythm/03-Nested.syn",
    "code": "# RHYTHM 03 / every top-level cell lasts one quarter note.\n# The second divides in two, the third in three, the fourth in five.\n!b90\nuPEN o165\ns[n 1 [2 3] [1 3 4] [5 4 3 2 1]]v1.5e0254:n4\n",
    "category": "Time",
    "group": "Tuplets"
  },
  {
    "name": "04 · Three against four",
    "detail": "Both layers fill the same four beats · exact beat fractions",
    "file": "rhythm/04-Three-against-four.syn",
    "code": "# RHYTHM 04 / three notes each 4/3 beat against four quarter notes.\n# They reunite every four beats; no rounded-second drift.\n!b108\nthree=(uJMA o110 s[n 1 3 5]v1.2e0254:b4/3p-0.6)\nfour=(uJMA o220 t[n 1 5 3 5]v0.8e0254:n4p0.6)\nthree four\n",
    "category": "Time",
    "group": "Pulse & meter"
  },
  {
    "name": "05 · Spatial cells",
    "detail": "Visible spacing as rhythm · ixi-inspired two-row score",
    "file": "rhythm/05-Spatial-cells.syn",
    "code": "# RHYTHM 05 / !sx: one separator is normal; each EXTRA space is a rest.\n# Add one space before 330 and watch/listen to its shifted onset.\n!b120 !sx\nupper=(s[220  330 440   330]v1.2e0254:n8p-0.6)\nlower=(t[110 165  220  165]v0.8e0254:n8p0.6)\nupper lower\n",
    "category": "Time",
    "group": "Spatial"
  },
  {
    "name": "06 · Five against eight",
    "detail": "Five-note pitch list / eight accents · 40-step return",
    "file": "rhythm/06-Polymeter.syn",
    "code": "# RHYTHM 06 / lists on ONE voice share their least common period.\n# 5 pitches and 8 accents = 40 eighth-note steps, not eight steps.\n!b120\nuPEN o110\ns[n 1 2 3 4 5]v[1.5 0.5 0 0.8 1.2 0.4 0 0.8]e0254:n8p-0.4\nlow=(uJMA o55 t[n 1 ~ 5 ~]v0.8e0254:n4p0.5)\n(low)5\n",
    "category": "Time",
    "group": "Pulse & meter"
  },
  {
    "name": "07 · Together / apart",
    "detail": "Three voices share onsets while their notes and timbres diverge",
    "file": "rhythm/07-Homorhythm.syn",
    "code": "# RHYTHM 07 / same cell structure in three voices creates homorhythm.\n# Replace a pitch list with n1 1 1 1 1 1 1 1 for synchronous unison rhythm.\n!b104\nuJMI o110\nlow=(s[n 1 ~ 5 3 1 ~ 5 3]v1e0254:n8p-0.6)\nmid=(t[n 3 ~ 7 5 3 ~ 7 5]v0.8e0254:n8p0)\nhigh=(a[n 5 ~ 8 7 5 ~ 8 7]v0.3e0254:n8f5p0.6)\nlow mid high\n",
    "category": "Time",
    "group": "Pulse & meter"
  },
  {
    "name": "08 · Rhythm inside a sustained sound",
    "detail": "No oscillator retriggers · volume cells / FM / smooth filter",
    "file": "rhythm/08-Continuous-timbre.syn",
    "code": "# RHYTHM 08 / !sc keeps one oscillator through the phrase; v zero makes a rest.\n# Compare without !sc: the same cells retrigger the ADSR per step.\n!b120\n!sc\ns[110 165 220 330]:s27.5i0.2>6'8v[1 0 0.7 0 1.2 0 0.4 0]f2>8'8p-0.8>0.8'8e0:n4\n",
    "category": "Time",
    "group": "Pulse & meter"
  },
  {
    "name": "09 · Time in transition",
    "detail": "Accelerando / ritardando · durations interpolate per cell",
    "file": "rhythm/09-Time-warp.syn",
    "code": "# RHYTHM 09 / apostrophe n8>n32 means the FIRST step is an eighth,\n# the LAST a thirty-second; intermediate root-cell gates interpolate in seconds.\n# Nested tuplets subdivide their own changing parent duration.\n# LOOP returns to the initial speed; no global tempo automation is implied.\n!b96\nuDOR o110\nfast=(s[n 1 3 5 7 8 7 5 3]v1e0254:n8>n32p-0.6)\nslow=(t[n 1 5 [3 4 5] 7 5 3 2 1]v0.7e0254:n32>n8p0.6)\nfast slow\n",
    "category": "Time",
    "group": "Pulse & meter"
  },
  {
    "name": "10 · Cells beneath a canopy",
    "detail": "Two tuned arpeggiators + quantized growth + noise rhythm",
    "file": "rhythm/10-Rhythm-and-growth.syn",
    "code": "# RHYTHM 10 / four independent processes share one patch.\n# A growth supplies its own traversal onsets; a list supplies musical cells.\n!b112\ncanopy=(u31 o110 G N16 U0.08 D0.9 s165v0.5e0254'0.3r3)\nbass=(uJMI o55 s[n 1 ~ 5 3 ~ 1 5 ~]v0.9e0254:n8h0.3p-0.6)\nchord=(uHEX o220 t[n 1 [2 4 6] ~ 5]v0.6e0254:n4f4>7'3p0.6r2)\ndust=(n2v[0.25 0 0.12 0 0.2 0.1 0 0]f[3 6 4 7]e0:n16h0.2>3'1.1)\ncanopy bass chord dust\n",
    "category": "Time",
    "group": "Pulse & meter"
  },
  {
    "name": "11 · Mutable canon",
    "detail": "Three cells · two named future rotators · three tuning systems",
    "file": "rhythm/11-Future-canon.syn",
    "code": "# RHYTHM 11 / LOOP on. Each target rotates at its next phrase boundary.\n# !f4:12 mid 1 shifts mid right; !f6:8 high -1 shifts high left.\n!b120 !sx\nlow=(uJMI o55 s[n 1 ~ 5 3 ~ 1 5 ~]v1e0254:n8p-0.65)\nmid=(uHEX o110 t[n 1 3  5 6  4]v0.7e0254:n8p0r2)\nhigh=(u31 o220 a[n 1  6 12  19 12]v0.3e0254:n8p0.65f5r3)\n!f4:12 mid 1\n!f6:8 high -1\nlow mid high\n",
    "category": "Time",
    "group": "Pulse & meter"
  },
  {
    "name": "12 · Moving matter",
    "detail": "Advanced · five voices / time warps / smooth FM, filter, pan and chop",
    "file": "rhythm/12-Transitional-polyphony.syn",
    "code": "# RHYTHM 12 / first learn 03, 04 and 09. Every line is an independent voice.\n# Articulated cell sweeps run inside each note; continuous sweeps span the whole phrase.\n# The global loop repeats the complete combined span. Fine-edit glide is a UI setting,\n# distinct from the score's explicit ramps. h is a chopper, not a waveform.\n!b100\nbass=( uJMI o55 s[n 1 ~ 5 3 1 ~ 5 ~]v1e0254:n8>n16p-0.7r3)\nmetal=( uHEX o110 t[n 1 3 [4 5 6] 3 ~ 1]:s27.5i0.2>7'4v0.65e0:n16>n4f2>8'4p-0.6>0.6'4r3)\nsparks=( u31 o220 a[n 1 6 ~ 12 19 ~ 24 19]v0.3e0254:n16>n32f3>8'0.2h0.2>3'0.2p0.7r2)\nshadow=( uBPJ o55 q[n 1 4 ~ 7 9 ~]v[0.35 0.2 0 0.3 0.1 0]e0:n8>n4f2>6'6h4>0.3'6p0.6>-0.6'6r3)\ndust=( n2v[0.12 0 0.2 0 0.1 0.15 0 0]f[2 5 3 7]e0:n16>n8h0.1>5'2p-0.7>0.7'2r2)\nbass metal sparks shadow dust\n",
    "category": "Time",
    "group": "Pulse & meter"
  },
  {
    "name": "13 · Euclidean breaks",
    "detail": "E(3, 8) tresillo on synthesized drumset / directional rhythm operators",
    "file": "rhythm/13-Euclidean-breaks.syn",
    "code": "# RHYTHM 13 / Euclidean generator '[k, n] and directional contour transforms.\n# Super-operator s combines synthesized drumsets, layered sound and Euclidean meters:\n# E(3, 8) tresillo on bass drum & snare, paired with steady open hat pulse.\n!b120\ns[bd sd]'[3, 8]'0.5v6\ns[hh oh]:0.25v4\n",
    "category": "Time",
    "group": "Euclid"
  },
  {
    "name": "14 · Strudel layers",
    "detail": "Remote GitHub strudel.json repository samples / parallel polyphonic layer comma",
    "file": "rhythm/14-Strudel-layers.syn",
    "code": "# RHYTHM 14 / Strudel GitHub repositories and parallel layer comma separator.\n# Reads clean-breaks repository manifest (yaxu/clean-breaks) with layer polyphony.\n!b130\ns[yaxu/clean-breaks sport rill kool]'[5, 8]'0.4v5\n{s[bd, cp, [(hh)4]]:0.5v6}r2d0.18\n",
    "category": "Time",
    "group": "Pulse & meter"
  },
  {
    "name": "15 · Soli drumset, bass & pads",
    "detail": "Discriminated drumset stems, [m …] clef bass / per-cell filter sweep 31f9>1 / Cmd+' § soloing",
    "file": "rhythm/15-Soli-drumset.syn",
    "code": "# RHYTHM 15 / Discriminated Drumset, Bass & Pads with SOLI.\n# Press Cmd+' (or Ctrl+') on any line in the editor to toggle § (SOLI).\n# Press Cmd+/ to toggle # (MUTE). Press Cmd+. or Escape to STOP.\n# Press Cmd+L to toggle LOOP.\n# When any voice is marked with §, only § voices sound (soloing drum stems, bass, etc.).\n# Multiple lines can be marked § at the same time to create a custom mix group.\n!b124\n\n# 1. Bass drum (isolated transient with lowpass filter contour)\n{s[[(bd ~ ~ ~ bd ~ bd ~)4]]:8v8}f4\n\n# 2. Snare drum (crisp backbeat through studio reverb)\n{s[[(~ ~ sd ~ ~ ~ sd ~)4]]:8v6}r3\n\n# 3. Hi-hats & open hat (semi-quaver groove with spatial panning and subtle chopper)\n{s[[(hh hh [hh hh] hh hh hh [hh hh] oh)4]]:8v4}p0.35h2r1\n\n# 4. Bassline (warm sawtooth bass groove)\na[\nm 33 ~ 33 [40 33] ~ 33 [38 45] ~\nm 29 ~ 29 [36 29] ~ 29 [34 41] ~\nm 26 ~ 26 [33 26] ~ 26 [31 38] ~\nm 31 ~ 31 [38 30] ~ 31 31f9>1 ~\n]:0.25v5f3e0p-0.2\n\n# 5. Atmospheric chords / pads (lush sustained harmonic bed)\n{se1322[c am7 f7+ dm7 g7]v1.5'2}r6p0.1\n",
    "category": "Time",
    "group": "Pulse & meter"
  },
  {
    "name": "16 · Gradual phase",
    "detail": "F slides a named cell in continuous time · whole cells equal !f rotation",
    "file": "rhythm/16-Gradual-phase.syn",
    "code": "# RHYTHM 16 / F · gradual phase. Loop ON: transport time slides the named phrase.\n# keep repeats steadily; F speeds phase up by one cell every 16 seconds until the\n# four-cell phrase has advanced a full period (64 s). Whole cells equal !f rotation.\n# Timed/gradual score transformations are inspired by ixi lang (Thor Magnusson).\n!b120 !sx\nkeep=(s[110 165 220 165]v1e0254:n8p-0.6)\nphase=(s[110 165 220 165]v0.7e0254:n8p0.6)\nF phase 0>-4'64\nkeep phase\n",
    "category": "Time",
    "group": "Pulse & meter"
  },
  {
    "name": "discrete · the smallest rhythm",
    "detail": "four degrees, one per cell / total vs cells / the reference for every later study",
    "file": "rhythms/01-Discrete.syn",
    "code": "# 01 · DISCRETE — the smallest rhythm is a list of cells\n#\n# Musical: four degrees, one per cell; the phrase duration decides how long the\n# cell lasts, the cells decide which note. Nothing else happens: this is the\n# reference every later study transforms.\n# Engineering: a list is a sequence of slots;  keeps them articulated\n# (today's spelling; the plan makes articulated the default and removes ).\n!b100\ns[n 1 3 5 8]:n4\n",
    "category": "Time",
    "group": "Rhythms"
  },
  {
    "name": "euclidean · evenly spread onsets",
    "detail": "k,n,rotation / the same notes as a distribution / articulation still applies",
    "file": "rhythms/03-Euclidean.syn",
    "code": "# 03 · EUCLIDEAN — the same notes, evenly spread\n#\n# Musical: three onsets in eight positions, later five in eight with a rotation;\n# the pattern is a distribution, not a melody, so the same four notes become a\n# different dance without changing pitch material.\n# Engineering: the rhythm operator already reads k,n[,rotation]; the Euclidean\n# transformation runs before articulation, so accents and staccato still apply\n# to the resulting slots.\n!b100\ns[n 1 3 5 8]'[3,8]'n2\ns[n 1 3 5 8]'[5,8,1]'n2v1.2\n",
    "category": "Time",
    "group": "Rhythms"
  },
  {
    "name": "hyper-speculation · ruin the scale",
    "detail": "euclidean + conditional octaves + growth density + glide / orthogonal layers, seeded",
    "file": "rhythms/07-Hyper-speculation.syn",
    "code": "# 07 · HYPER-SPECULATION — ruin the scale with everything at once\n#\n# Musical: the signature is repeated until it becomes a texture: a Euclidean\n# pulse, a conditional octave, a growth-like density and a slow portamento under\n# it. The motif survives as a memory, not as a melody.\n# Engineering: orthogonal layers compose here — grid (Euclidean), articulation\n# (staccato/accents), conditional randomness (seeded), and continuous glide\n# (a group marked ( … )_). Each layer is independent, so the result\n# is complex but reproducible from the seed.\n!b100\ns[n 1 3 5 8]'[5,8,1]'n8?4[o+1v-1]e0151\ns[n (1 3 5 8)_]'n1?3[o+1]e0253v0.8\nG200(s[n 1 3 5 8]'[x . x .]'n8?2[f6])\n",
    "category": "Time",
    "group": "Rhythms"
  },
  {
    "name": "nested randoms · a local surprise",
    "detail": "?N[…] is conditional on slots / seeded / cannot change how many slots exist",
    "file": "rhythms/06-Nested-randoms.syn",
    "code": "# 06 · NESTED RANDOMS — a random decision inside a pattern\n#\n# Musical: the grid stays, but sometimes an octave or a softer attack appears on\n# a step. The phrase is still the signature; the surprise is local and seeded.\n# Engineering: ?N[…] is a conditional transformation on slots (deterministic per\n# seed and cycle). It is applied after the rhythm is built, so it cannot change\n# how many slots exist — only what they are. New scribes start with a low\n# probability, as here: 3/10 on the talea, 2/10 on the second voice.\n!b100\ns[n 1 3 5 8]'[x . x x]'n2?3[o+1v-1]\ns[n 1 3 5 8]'[x x . x]'n2?2[o-1f6]p0.4\n",
    "category": "Time",
    "group": "Rhythms"
  },
  {
    "name": "Nested tuplets",
    "detail": "Three inside one pulse · note-value durations",
    "file": "sequences/Tuplets.syn",
    "code": "# Four outer quarter-note cells. The second contains an eighth-note triplet.\n!b120\ns[110 [165 220 330] 440 220]v2e0254:n4\n",
    "category": "Time",
    "group": "Tuplets"
  },
  {
    "name": "portamento · one gesture, not four attacks",
    "detail": "!sc today / the line starts and stops / later a portamento mark on the group",
    "file": "rhythms/05-Portamento.syn",
    "code": "# 05 · PORTAMENTO — one gesture instead of four attacks\n#\n# Musical: the same four degrees become one sustained sweep; the phrase is a\n# line, not four notes. The listening question is where the line starts and\n# where it stops, not which degrees it passes through.\n# Engineering: ( … )_ collapses the group into one frequency ramp from its\n# first to its last cell, while the group still occupies its written slot. The\n# mark is notation, not a global mode, so every other phrase stays articulated.\n# The second line adds a short delay and a brighter envelope to the same sweep.\n!b100\ns[n (1 3 5 8)_]:n4v2e0151\ns[n (1 3 5 8)_]:n4v1.5e0253d0.1\n",
    "category": "Time",
    "group": "Rhythms"
  },
  {
    "name": "repetition · repeat and rotate",
    "detail": "(…)N is repetition, not grouping / the pitch list is the memory",
    "file": "rhythms/04-Repetition.syn",
    "code": "# 04 · REPETITION — repeat the phrase, rotate the material\n#\n# Musical: the four notes repeat three times; the repetition is literal at the\n# grid and the pitch list is the memory that keeps it recognisable. Listen for\n# where the repeat begins, not only for the notes.\n# Engineering: (…)N repeats one execution; the parentheses are repetition, not\n# grouping. The same N applies to the internal clock of the loop.\n!b100\n(s[n 1 3 5 8]:n4)3\n(s[n 1 3 5 8]'[x x .]'n4)2v1.2\n",
    "category": "Time",
    "group": "Rhythms"
  },
  {
    "name": "Rhythm · Euclid & masks",
    "detail": "'[5, 8] Bjorklund / '[16] regular grid / '[1 0 1 1 0 1] binary mask",
    "file": "Rhythm-euclid-masks.syn",
    "code": "# RHYTHM · EUCLID & MASKS / Bjorklund distributions and binary gates / seed 3181\n# '[k, n] Euclidean pulses, '[16] regular grid, '[1 0 1 1 0 1] binary mask.\n!b124\ns[bd cb sd]'[5, 8]'2v4\ns[hh oh]'[16]'2v2\ns[cp]'[1 0 1 1 0 1]'2v3\n",
    "category": "Time",
    "group": "Euclid"
  },
  {
    "name": "Sections · ; and relative waits",
    "detail": "Parallel growths / finite repetitions / next section / overlapping tails",
    "file": "Sections.syn",
    "code": "# SECTIONS — ; advances to the longest event end; ;10 adds ten seconds.\n# Without ; expressions start together. Numeric onsets use the current section origin.\n# Reverb and delay tails overlap the following section; Loop OFF auditions this form once.\n# The scoped A and G run together; repeat that complete section three times.\n(\n A543 (\n  s165:s41.25i1.2v0.6e0254'0.2p-0.5\n  0.3t165:s41.25i1.8v0.4e0254'0.2p0.5\n )\n G119 (s120v1'0.2r5)\n)3\n;2\n# Starts two seconds after the repeated growths finish.\n(s110v0.8e0254'0.5 ; t220v0.5e0254'0.5)2\n;\n# Named sections also work: opening ;10 ending\nq55v0>0.4>0'2e0f4r5\n# ;n4 waits a quarter note; ;b2 waits two beats at the current !b tempo.\n",
    "category": "Time",
    "group": "Sections",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "Spatial score",
    "detail": "!sx · spaces as silent steps",
    "file": "sequences/Spatial.syn",
    "code": "# Extra spaces are silent slots. Source spacing is musically significant in !sx.\n!b120 !sx\nupper=(s[440   550 660    880]v2e0254:n8p-0.6)\nlower=(t[110  165    220 165]v1.5e0254:n8p0.6)\nupper lower\n",
    "category": "Time",
    "group": "Spatial"
  },
  {
    "name": "talea · grid independent from notes",
    "detail": "x onset . rest X accent x. staccato / two parallel layers / LCM period",
    "file": "rhythms/02-Talea.syn",
    "code": "# 02 · TALEA — the grid is independent from the notes\n#\n# Musical: the same four notes, but the rhythm is a repeating pattern; rests and\n# accents are part of the grid, not of the pitch list. Exchange the grid and the\n# pitches survive; exchange the pitches and the grid survives.\n# Engineering: two parallel layers, one for cells (degrees) and one for the\n# talea (x onset, . rest, X accent, x. staccato); the LCM of their lengths is the\n# phrase period.\n!b100\ns[n 1 3 5 8]'[x . x x]'n2\ns[n 1 3 5 8]'[X x . x x .]'n2v1.4p0.3\n",
    "category": "Time",
    "group": "Rhythms"
  },
  {
    "name": "Three rooms · named sections",
    "detail": "!t title / ;intro / Cmd brackets / Stocky score / F follow",
    "file": "Named-sections.syn",
    "code": "# Three rooms / named sections, header title, Stocky score, F follow.\n# Play whole piece; Cmd/Ctrl+[ ] queues a section at the next loop.\n# While stopped, section navigation positions the cursor and selects the next Play scope.\n# Whole piece is available in the header section dropdown. F / Alt F follows time.\n!t[Three rooms]\n!vt\n!b120\n;intro\n(s220v1e0254'n4)4\n;chorus\n{(s[330 440 550 660]v2e0254:n8)2}p-1>1r3\n;<last room>\nt110v0>2>0'2e0\n",
    "category": "Time",
    "group": "Sections"
  },
  {
    "name": "01 · One table",
    "detail": "T[harmonics](frequency) · FM : and PM ::",
    "file": "table/01-One-table.syn",
    "code": "# TABLE 01 · one table, FM and PM\n# T[harmonics](frequency) is a one-cycle table. `*` scales the signal.\n# : injects frequency; :: injects phase.\n!t[TABLE 01 · one table]\n!b110\n;fm\ns220:[T[1 .5 .25](110)*200]'4\n;pm\ns220::[T[1 .5 .25](110)*6.3]'4\n",
    "category": "Synthesis",
    "group": "TABLE modulator"
  },
  {
    "name": "02 · Table shifter",
    "detail": "o30 moves every partial · inharmonic up and down",
    "file": "table/02-Table-shifter.syn",
    "code": "# TABLE 02 · the local frequency shifter o\n# Every partial moves by +30 / -30 Hz; the spectrum becomes inharmonic.\n!t[TABLE 02 · shifted table]\n!b110\n;up\ns220:[T[1 .5 .25](110)o30*200]'4\n;down\ns220::[T[1 .5 .25](110)o-30*6.3]'4\n",
    "category": "Synthesis",
    "group": "TABLE modulator"
  },
  {
    "name": "03 · Table sweeps",
    "detail": "Frequency, shifter and scale interpolation over the gate",
    "file": "table/03-Table-sweeps.syn",
    "code": "# TABLE 03 · one-shot sweeps over the gate\n# > linear, < reverse, ^ exponential.\n!t[TABLE 03 · table sweeps]\n!b104\n;frequency\ns220:[T[1 .5 .25](110>20)*200]'6\n;shifter\ns220::[T[1 .5 .25](110)o30>60*6.3]'6\n;scale\ns220:[T[1 .5 .25](110)*200>0]'6\n",
    "category": "Synthesis",
    "group": "TABLE modulator"
  },
  {
    "name": "04 · Table LFOs",
    "detail": "Periodic t/s/a/q LFOs on frequency, shifter and scale",
    "file": "table/04-Table-LFOs.syn",
    "code": "# TABLE 04 · periodic LFOs inside the table\n# t1 = 1 Hz triangle, amplitude 1; t1*10 = amplitude 10; t2 = 2 Hz.\n# Parenthesise an LFO that belongs to o or *.\n!t[TABLE 04 · table LFOs]\n!b100\n;frequency\ns220:[T(100+t1*10)*200]'4\n;shifter\ns220::[T(100)o(30+t2*10)*6.3]'4\n;scale\ns220:[T(100)*(200+t1*80)]'4\n",
    "category": "Synthesis",
    "group": "TABLE modulator"
  },
  {
    "name": "05 · Harmonic morph",
    "detail": "Each harmonic amplitude interpolates across the gate",
    "file": "table/05-Harmonic-morph.syn",
    "code": "# TABLE 05 · harmonic morphing\n# Each amplitude moves from its start to its end across the gate.\n!t[TABLE 05 · harmonic morph]\n!b96\n;morph\ns220:[T[1>.2 .5>.7 .25>.1](110)*200]'6\n;pm\ns220::[T[1>.4 .5>.1 .25>.8](110)o15*6.3]'6\n",
    "category": "Synthesis",
    "group": "TABLE modulator"
  },
  {
    "name": "06 · Table choir",
    "detail": "Three fundamentals, ratios, shifts and morphs",
    "file": "table/06-Table-choir.syn",
    "code": "# TABLE 06 · a small table choir\n# Three tables at different fundamentals, ratios and morphs.\n!t[TABLE 06 · table choir]\n!b100\n;choir\ns110:[T[1 .5 .25](55)*100]'4\ns165::[T[1 .3 .1](82.5)o12*4]'4\ns220:[T[1>.2 .5>.8](110)o30>60*120>0]'4\n",
    "category": "Synthesis",
    "group": "TABLE modulator"
  },
  {
    "name": "07 · Table monster",
    "detail": "Table material left for an agent to grow the form",
    "file": "table/07-Table-monster.syn",
    "code": "# TABLE 07 · table material for an agent\n# The tables are the seed; the agent grows the form around them.\n!t[TABLE 07 · table monster]\n!b96\n!&dev\n;seed\ns110:[T[1 .5 .25](55)o30*120]'2\ns165::[T[1 .3 .1](82.5)*5]'2\ns220:[T[1>.2 .5>.7](110)*180>0]'2\n;grow\n;&[grow a monstrous table section: keep the table colours, add density, a low body and a high answer; change the form and at least two non-formal dimensions]\n",
    "category": "Synthesis",
    "group": "TABLE modulator"
  },
  {
    "name": "08 · Complex table",
    "detail": "PM 6.3 + harmonic morph + o15: the complex one",
    "file": "table/08-Complex-table.syn",
    "code": "# TABLE 08 · the complex one\n# PM at index 6.3, a table that morphs 1>.4, .5>.1, .25>.8, and a +15 Hz\n# frequency shifter: the harmonic body dissolves into inharmonic sidebands.\n# Change one parameter at a time: o15, the morph targets, or i6.3.\n!t[TABLE 08 · complex table]\n!b88\n;complex\ns220::[T[1>.4 .5>.1 .25>.8](110)o15*6.3]'6\n",
    "category": "Synthesis",
    "group": "TABLE modulator"
  },
  {
    "name": "09 · After Risset · JCR513",
    "detail": "10 IOS components and a high cross-mod layer, ported to PM tables",
    "file": "table/09-Risset-JCR513.syn",
    "code": "# After Risset · JCR513 · endless glissandi\n# Source studied: M5Live, server/musicV/scores/cat513.txt,\n# \"ENDLESS GLISSANDI WITH 3 IOS\", tape M1913.\n# Lazzarini restored IOS as an interpolating oscillator (table lookup).\n# syNo has no IOS carrier: T is a table modulator. This study keeps the\n# 10-component phase cluster and the glissando, but renders it as PM with\n# table modulators. The original ten notes start at t=0 with phase offsets;\n# syNo has no per-event phase, so the entries are staggered in time. That also\n# avoids a phase-coherent pile-up of ten shifters and table modulators. The\n# v0>9>0 arch makes each entry emerge and dissolve into the next. Alternate\n# entries use o/::; the rest use plain table FM.\n!t[After Risset · JCR513]\n!b60\n;cluster\n0s850>3900:[T[1 .5 .25](170)*1]'2v0>9>0\n1s852>3910:[T[1 .5 .25](172)o2*1]'2v0>9>0\n2s854>3920::[T[1 .5 .25](174)*1]'2v0>9>0\n3s856>3930:[T[1 .5 .25](176)o4*1]'2v0>9>0\n4s858>3940::[T[1 .5 .25](178)*1]'2v0>9>0\n5s860>3950:[T[1 .5 .25](180)o6*1]'2v0>9>0\n6s862>3960::[T[1 .5 .25](182)*1]'2v0>9>0\n7s864>3970:[T[1 .5 .25](184)o8*1]'2v0>9>0\n8s866>3980::[T[1 .5 .25](186)*1]'2v0>9>0\n9s868>3990:[T[1 .5 .25](188)o10*1]'2v0>9>0\n# third IOS layer: high cross-modulated\n4s1700>7800:[T[1 .5 .25](340)*1]'4v0>9>0\n",
    "category": "Synthesis",
    "group": "TABLE modulator"
  },
  {
    "name": "Continuous timbre",
    "detail": "!sc · living voice · independent parameter lengths",
    "file": "sequences/Continuous.syn",
    "code": "# Continuous timbre: one oscillator survives all pitch/filter/intensity steps.\n# !sc is the continuous option; without it every cell is its own voice.\n# Different list lengths combine over their least common multiple (12 steps here).\n!b100\n!sc\ns[110 165 220 330]f[2 7 4]v[1 2 1.4 2.5]e0:n8\n",
    "category": "Synthesis",
    "group": "Voice modes"
  },
  {
    "name": "Shepard descent",
    "detail": "Six overlapping voices · logarithmic glide",
    "file": "Shepard-continuous.syn",
    "code": "# SHEPARD DESCENT\n# Six octave-spaced sine layers, renewed every 20/6 seconds.\n# ^ = exponential frequency glide; > = linear values.\n# 13 intensity values approximate a raised-cosine window over 20 seconds.\n# LOOP on: starts with preceding voices already in flight, then continues.\n# LOOP off before Play: auditions one isolated 20-second voice.\n!vf\n(\n s3520^55'20v0>0.201>0.75>1.5>2.25>2.799>3>2.799>2.25>1.5>0.75>0.201>0'20p-0.6>0.6'20e0\n)'3.3333333333333335\n",
    "category": "Synthesis"
  },
  {
    "name": "01 · Reverb & roomsize",
    "detail": "Independent wet mix and acoustic decay time / r1,12 cathedral / r8,0.4 chamber",
    "file": "effects/01-Reverb-roomsize.syn",
    "code": "# REVERB & ROOMSIZE · independent mix and acoustic decay time\n# r[amount] or r[mix, seconds] / r[mix seconds]\n# r3 = default proportional room (mix 3, decay 2.45s)\n# r1,12 = subtle wet mix (1), huge cathedral space (12 seconds RT60)\n# r8,0.4 = deep wet mix (8), tiny metal chamber (400 ms decay)\n# r9,16 = massive ambient tail (16 seconds)\n\n!t[Reverb roomsize desk]\n!b120\nuMIN oC3\n\n# Voice 1: short staccato triangle in a massive 12-second cathedral\nsparkle = ((t[n ?[1 3 5 7 8 10 12]]e0100:n8r1,12v2)8)\n\n# Voice 2: warm sine melody in a tight, wet room (0.6s)\nwarmth = ((s[n 1 4 5 7]e0532:n2r7,0.6v3)2)\n\nsparkle ; warmth\n",
    "category": "Timbre",
    "group": "Effects"
  },
  {
    "name": "01 · Struck modes",
    "detail": "j[220 607 1189],4 / a bar / a bell / ring times / dry and wet",
    "file": "resonators/01-Struck-modes.syn",
    "code": "# STRUCK MODES — j[…] is a bank of resonant modes; whatever enters makes them ring.\n# j[220 607 1189],4: three modes in Hz, each falling 60 dB in 4 s (Klank and Ringz,\n# The SuperCollider Book, figs. 1.18, 1.25). A mode can carry its own level and ring:\n# freq:amp:ring. A 3 ms click (n1'0.003) is the classic exciter.\n!t[Struck modes]\n;<three modes>\nn1'0.003v4j[220 607 1189],4\n;<a bar>\n# free-bar ratios 1 : 2.756 : 5.404 : 8.933 on 330 Hz, upper modes shorter\nn1'0.003v4j[330 909:0.6:2 1783:0.4:1 2948:0.25:0.6],3\n;<a bell>\n# minor-third bell: hum, prime, tierce, quint, nominal\nn1'0.004v4j[220:0.6:6 440:1:4 528:0.7:3 660:0.5:2.5 880:0.8:2],6\n;<four strikes, shorter and shorter rings>\nn1'0.003v4j[262 524 785],4 1n1'0.003v4j[262 524 785],1 2n1'0.003v4j[262 524 785],0.3 3n1'0.003v4j[262 524 785],0.08\n;<dry and wet>\n# a third number keeps part of the exciter: here half the noise burst stays audible\nn1'0.2v3j[523 1046 1567],2,0.5\n",
    "category": "Timbre",
    "group": "Resonators"
  },
  {
    "name": "01 · The Gabor grain",
    "detail": "'o20 periods / the pitch threshold / windows eG eH eX eR",
    "file": "microsound/01-Gabor-grain.syn",
    "code": "# THE GABOR GRAIN — duration counted in periods, and four windows.\n# 'o20 makes a gate last twenty periods of its own frequency (Gabor; The SuperCollider\n# Book, ch. 16, fig. 16.1). Twenty periods still sound as a pitch; two sound as a\n# coloured click: the pitch needs time to exist.\n# e takes a window instead of four ADSR digits: eG gauss, eH hann, eX expodec\n# (sharp attack, long decay), eR rexpodec (the reverse). They work on any sound.\n!t[The Gabor grain]\n;<twenty periods>\ns440'o20eG 0.5s440'o20eG 1s440'o20eG\n;<two periods>\ns440'o2eG 0.5s440'o2eG 1s440'o2eG\n;<the threshold>\n# 40, 20, 10, 5, 2 periods: listen for the moment the pitch dissolves\ns880'o40eG 0.4s880'o20eG 0.8s880'o10eG 1.2s880'o5eG 1.6s880'o2eG\n;<four windows on one second>\ns330'1eG 1.2s330'1eH 2.4s330'1eX 3.6s330'1eR\n;<four windows on one grain>\ns1320'o30eG 0.3s1320'o30eH 0.6s1320'o30eX 0.9s1320'o30eR\n",
    "category": "Timbre",
    "group": "Microsound"
  },
  {
    "name": "01 · The genome",
    "detail": "W(s220) restored / ×3 same pitch / /2 / :q point mutation / < retrograde, ! inversion",
    "file": "wavesets/01-The-genome.syn",
    "code": "# THE GENOME — W(…) renders a sound, cuts it into wavesets and plays it back mutated.\n# A waveset runs from one zero crossing to the third: on a sine, one period; on a\n# noise or a voice, a fragment whose length and shape keep changing (de Campo,\n# The SuperCollider Book, ch. 16, p. 491). The waveset is the gene: smaller than a\n# note, larger than a sample. With no mutation the source comes back intact.\n!t[The genome]\n;<the source restored>\nW(s220'1e0)v4\n;<tandem duplication: three times longer, same pitch>\n# repeating each waveset stretches time without transposing (Wishart's \"pitch beads\")\nW(s220'1e0)3v4\n;<bottleneck>\n# keep one gene in two: half as long\nW(t110'2e0)/2v4\n;<point mutation>\n# every waveset becomes a square with the same length and peak: the rhythm of the\n# zero crossings survives, the shape is replaced\nW(a110'2e0):qv3\n;<inversions>\n# < reverses each gene in time (retrograde); ! flips its polarity (inversion, as in\n# m1.n!); together, W<!, a retrograde inversion of every gene\nW<!(t110'2e0)v4\n",
    "category": "Timbre",
    "group": "Wavesets"
  },
  {
    "name": "01 · Time and plot",
    "detail": "1. Define a sample-rate formula. $t is reader time in seconds.",
    "file": "signals/01-Time-and-plot.syn",
    "code": "!t[Signals 01 · a signal and its plot]\n# 1. Define a sample-rate formula. $t is reader time in seconds.\nwave=[=sin(tau*0.5*$t)]\n# 2. Inspect it. A plot name reads a formula; $name reads a waveform.\n!vplot[wave]\n# 3. Hear the same formula modulate volume around centre 3, depth 2.\ns220'8v3:[=wave],2e0\n# The plot observes its own reader. It never sends its output to the speakers.\n# Up to four traces, each with its own scale. Compare the numeric extrema.\n# Select 20 ms / 100 ms for waveforms or 1-8 s for slower processes.\n# !vplot replaces the FOLD view. Its rows share time, with independent scales.\n# F in the PLOT footer controls freezes drawing only. Use the FOLD pod or full FOLD view.\n# !vplot[$roll] reads raw samples; bare !vplot selects existing audio formulas.\n# Ordinary v[=...] is control-rate; v:[=...] is sample-rate audio modulation.\n",
    "category": "Timbre",
    "group": "Signals & arithmetic"
  },
  {
    "name": "01 · Tremolo to timbre",
    "detail": "v3:s4i2 tremolo / full depth / rate crossing 20 Hz / AM sidebands",
    "file": "modulation/01-Tremolo-to-timbre.syn",
    "code": "# TREMOLO TO TIMBRE — `:` after v moves the volume with a signal.\n# v3:s4i2 · centre 3, depth 2: v swings between 1 and 5, four times per second.\n# Without i the depth equals the centre: full amplitude modulation.\n# A sine over 20 Hz no longer sounds as a pulse but as sidebands (Roads, Microsound;\n# The SuperCollider Book, ch. 16): s100v:s300 adds 200 and 400 Hz to the 100 Hz carrier.\n!t[Tremolo to timbre]\n;<tremolo>\ns220v3:s4i2'4e0\n;<full depth>\ns220v:s4'4e0\n;<the threshold>\n# the rate climbs from 0.5 to 60 Hz: pulse, flutter, roughness, then a new pitch\ns220v3:s0.5^60'14i3'14e0\n;<sidebands>\ns100v:s300'3e0\ns100v'3e0\n;<square gate>\n# a square modulator is an on/off gate; a sawtooth a ramp of accents\ns330v3:q6'3e0 s330v3:a6'3e0\n",
    "category": "Timbre",
    "group": "Modulation"
  },
  {
    "name": "02 · Arithmetic and scaling",
    "detail": "+ adds; - subtracts; * multiplies; / divides. Parentheses group operations.",
    "file": "signals/02-Arithmetic-and-scaling.syn",
    "code": "!t[Signals 02 · arithmetic and scaling]\n# + adds; - subtracts; * multiplies; / divides. Parentheses group operations.\nwave=[=sin(tau*0.5*$t)]\npositive=[=(wave+1)/2]\nscaled=[=positive*0.7]\ninverted=[=1-scaled]\n!vplot[wave positive scaled inverted]\n# Map -1..1 into 0..1, reduce its range, then invert it.\ns220'8v0:[=inverted],3e0\n# Here * is multiplication inside [=...]. Outside formulas it remains an argument.\n",
    "category": "Timbre",
    "group": "Signals & arithmetic"
  },
  {
    "name": "02 · Clouds",
    "detail": "M40 synchronous / M?40 asynchronous / density 5→400 / band / suffix shaping",
    "file": "microsound/02-Clouds.syn",
    "code": "# CLOUDS — M<grains per second>(<one grain>).\n# The body inside the parentheses describes one grain; every grain redraws its ?\n# values. M40 spaces grains evenly (synchronous); M?40 spaces them at random\n# (asynchronous, the same mean density). What follows ) shapes the whole cloud:\n# duration, volume, filter, room, pan, and the : modulation of any of them.\n!t[Clouds]\n;<synchronous>\nM40(s?[300:3000]'o20eG)'4v3\n;<asynchronous>\nM?40(s?[300:3000]'o20eG)'4v3\n;<from rhythm to texture>\n# density sweeps from 5 to 400 grains per second in ten seconds\nM?5^400'10(s?[400:2400]'o12eG)v2r2\n;<a narrow band>\nM?200(s?[950:1050]'o30eH)'5v2\n;<a dark cloud that brightens>\nM?120(a?[80:400]'0.04eX)'8v3f1>8r3\n;<orbiting>\nM?80(t?[600:1800]'o16eG)'8v3p:t0.25r4\n;<tendency mask>\n# A bound may travel: ?[300:3000>100] moves the upper bound from 3000 to 100 Hz\n# across the cloud, so the band closes onto 100–300 Hz (Penv masks, ch. 16).\nM40(s?[300:3000>100]'o20eG)'6v0>3r2p?>?\n;<a band that rises and widens>\n# both bounds move, and so does the grain length: short and low, then long and high\nM?100(s?[200>2000:400>4000]'?[0.01>0.1:0.02>0.2]eGp?[-1>1:-0.8>1])'8v3r3\n;<an impulse train that accelerates>\n# { Impulse.ar(XLine.kr(12, 48, 6)) * 0.1 ! 2 }.play — a grain of one sample is an\n# impulse (q20'0.00002e0: a square at phase 0, flat window); M12^48'6 is the XLine.\nM12^48'6(q20'0.00002e0)v5.6\n",
    "category": "Timbre",
    "group": "Microsound"
  },
  {
    "name": "02 · Exciters",
    "detail": "click / breath / pulse train / rain cloud / sweep / held noise",
    "file": "resonators/02-Exciters.syn",
    "code": "# EXCITERS — one resonator, many ways to set it going.\n# The envelope gates the exciter; the resonator keeps ringing after the gate closes.\n!t[Exciters]\n;<a click>\nn1'0.003v4j[196 523 1046 1661],5\n;<a breath>\n# a long noise is a bowed or blown body: the modes sustain\nn2'3v3e1454j[196 523 1046 1661],5\n;<a pulse train>\n# impulses from the z voice: the modes are struck four times per second\nz[4]'4v0.4j[196 523 1046 1661],1\n;<rain>\n# a microsound cloud of 2 ms clicks drums on the modes\nM?40(n1'0.002eX)'5v3j[196 523 1046 1661],2\n;<a sweep>\n# a sine sliding through the bank lights each mode as it passes\ns100^3000'6v2j[196 523 1046 1661],1,0.1\n;<held noise>\n# noise renewed on a 6 Hz clock: rhythmic strikes of different strength\nn1'5v2:n1:q6i2j[196 523 1046 1661],0.6\n",
    "category": "Timbre",
    "group": "Resonators"
  },
  {
    "name": "02 · Filter drift and held noise",
    "detail": "f5:s0.3i2 sweep / f5:n3 drift / f5:n1:q4i3 held steps",
    "file": "modulation/02-Filter-drift-and-held-noise.syn",
    "code": "# FILTER DRIFT AND HELD NOISE — `:` after f moves the cutoff, in f units (0–9).\n# n1 n2 n3 drive it with white, pink or brown noise. n1:q4 holds a new value on\n# each edge of a 4 Hz pulse: the book's LFNoise0, or TRand clocked by Impulse\n# (figs. 1.4, 1.24), written as notation.\n!t[Filter drift and held noise]\n;<slow sweep>\nn2f5:s0.3i2'8v4\n;<brown drift>\nn2f5:n3i2'8v4\n;<held steps>\na110f5:n1:q4i3'8v3\n;<accelerating steps>\n# the clock sweeps from 2 to 24 Hz; the steps fuse into a granular texture\na110f5:n1:q2^24'10i3'10v3\n;<three colours held>\na55f4:n1:q3i3'6v2p-0.6 a82.5f4:n2:q3i3'6v2 a110f4:n3:q3i3'6v2p0.6\n",
    "category": "Timbre",
    "group": "Modulation"
  },
  {
    "name": "02 · Wishart on glass",
    "detail": "table 16.1 on the Imago clink: stretching, omission, shuffle, harmonics, averaging, substitution",
    "file": "wavesets/02-Wishart-on-glass.syn",
    "code": "# WISHART ON GLASS — the transformations of table 16.1 (p. 493) on the 0.089 s clink of\n# Imago (Wishart, 2002). Each line keeps the clink as its genome; only the mutation changes.\n!t[Wishart on glass]\n@v = /samples\n;<waveset stretching>\n# each waveset repeated 8 times: the clink becomes a chain of tiny pitched beads\nW(s[@v glass:0]'0.1)8v4r2\n;<omission>\n# genes of 4 wavesets, 6 in 10 deleted\nW006(s[@v glass:0]'0.1)8~?6v4r2\n;<shuffle>\n# neighbouring genes of 3 trade places\nW002?(s[@v glass:0]'0.1)6v4r2\n;<harmonic distortion>\n# copies at 2× and 3× layered inside every waveset: an octave and a twelfth of grain\nW(s[@v glass:0]'0.1)6[1 2 3]v4r2\n;<averaging>\n# every waveset converges on the mean of its gene of 12: the clink loses its edges\nW006(s[@v glass:0]'0.1)8%80v4r2\n;<substitution>\n# the crossings of the glass, refilled with sine: a ghost of the clink, pitched\nW(s[@v glass:0]'0.1)8:sv4r2\n;<brassage, after the GRM>\n# Jonty Harrison built …et ainsi de suite… (1992) from wine glasses with two GRM\n# operations: ETIR stretched a sound in the time domain; BRAGE cut it into fragments and\n# remounted a section at random (stuttering: cut, repeat, reorder); BRAGGE was a second\n# tool of the same brassage family, whose difference is not publicly documented.\n# Here the same gesture happens at the scale of the waveset: repeat (ETIR's stretch,\n# without transposing), shuffle neighbours and delete some (BRAGE's random montage).\n# Unlike BRAGE, nothing is crossfaded: wavesets join at zero crossings, so the seams are\n# clean but the fragments are tiny; for fragments of tens of milliseconds, scrub the\n# sample with random positions (Library → Advanced → Scrub · glides and chance, flock).\nW003?(s[@v glass:0]'0.1)4~?2v4r2\n\n",
    "category": "Timbre",
    "group": "Wavesets"
  },
  {
    "name": "03 · Glissons",
    "detail": "falling grains / random glides / converging and diverging clouds",
    "file": "microsound/03-Glissons.syn",
    "code": "# GLISSONS — grains that glide. A ramp inside the body spans each grain.\n# s2000^200'0.08 falls from 2000 to 200 Hz in 80 ms; ?…>?… draws both ends.\n!t[Glissons]\n;<falling>\nM?20(s2000^200'0.08eH)'4v3\n;<random glides>\nM?60(s?[200:3000]>?[200:3000]'0.1eH)'6v2r3\n;<converging>\n# every grain ends near 1000 Hz: the cloud contracts onto a pitch\nM?80(s?[200:4000]^?[950:1050]'0.15eG)'6v2r3\n;<diverging>\nM?80(s?[950:1050]^?[200:4000]'0.15eG)'6v2r3\n",
    "category": "Timbre",
    "group": "Microsound"
  },
  {
    "name": "03 · Lineage",
    "detail": "W<N><U><D>: generations per loop, mutation, gene size",
    "file": "wavesets/03-Lineage.syn",
    "code": "# LINEAGE — W<N><U><D>: N generations, U mutation, D gene size.\n# On each loop the previous output becomes the next genome, up to N generations:\n# Lucier's \"I am sitting in a room\", in the waveset domain. U/10 is the chance that a\n# gene suffers one extra mutation, drawn from the same set; D picks 1 2 3 4 5 8 12 16 24 32\n# wavesets per gene. Turn Loop on and listen to the lineage grow. The seed makes it repeatable.\n!t[Lineage]\n@v = /samples\n;<nine generations of a frozen clink>\n# the genome: the clink frozen to 2 s (Paulstretch). Each generation shuffles genes of 8,\n# pulls them 30% toward their mean, and mutates 5 in 10 of them; the length stays 2 s\n!stretch=paul\nW955?(s[@v glass:0[0~p40'2]]'2)%30v4r2\n;<a sine that degrades>\n# omission and mutation only: the length stays, the material erodes generation by generation\nW953(s220'2e0)~?1v3\n",
    "category": "Timbre",
    "group": "Wavesets"
  },
  {
    "name": "03 · Pan, delay, reverb",
    "detail": "p:t0.1 orbit / d0.01:s0.2i0.005 flanger / r3:s0.2i2 breathing",
    "file": "modulation/03-Pan-delay-reverb.syn",
    "code": "# PAN, DELAY, REVERB — the same `:` on the spatial controls.\n# p:t0.1 sweeps the stereo field every ten seconds (depth 1 by default).\n# d0.01:s0.2i0.005 moves a 10 ms delay by ±5 ms: a flanger (ch. 25 of the book).\n# r3:s0.2i2 makes the room breathe between r1 and r5. Pan modulation is stereo;\n# with a !spk layout the speakers keep the written position.\n!t[Pan, delay, reverb]\n;<stereo orbit>\ns220p:t0.1'10v3 s330p:t0.13'10v2\n;<flanger>\nn1d0.01:s0.2i0.005'10v2\n;<vibrato from a delay>\n# a fast, shallow delay sweep bends the pitch\ns440d0.005:s6i0.002'5v3\n;<breathing room>\ns[220 277 330 415]'8v3r3:s0.2i2\n",
    "category": "Timbre",
    "group": "Modulation"
  },
  {
    "name": "03 · Products and powers",
    "detail": "^ is exponentiation inside formulas; outside it remains exponential interpolation.",
    "file": "signals/03-Products-and-powers.syn",
    "code": "!t[Signals 03 · products and powers]\n# ^ is exponentiation inside formulas; outside it remains exponential interpolation.\nwave=[=sin(tau*0.4*$t)]\nother=[=cos(tau*1.5*$t)]\nproduct=[=wave*other]\npower=[=wave^2]\n!vplot[wave other product power]\n# A signed product makes ring modulation; a squared signal stays nonnegative.\ns220'8v0:[=product],3e0\n",
    "category": "Timbre",
    "group": "Signals & arithmetic"
  },
  {
    "name": "03 · Strudel triangle study",
    "detail": "Tidal/Strudel pattern in syNo / uMIN oC3 / 10s roomsize decay",
    "file": "effects/03-Strudel-triangle-study.syn",
    "code": "# STRUDEL PATTERN IN SYNO · declarative to synthetic 1-character\n# Original Strudel pattern:\n#   $: s(\"triangle*4\").decay(0.5).n(irand(12)).scale('C minor').room(1).roomsize(10)\n#\n# syNo equivalent:\n#   uMIN oC3\n#   (t[n ?[1:12]]e0500'0.5r1,10)4\n#\n# t = triangle wave\n# uMIN oC3 = C minor scale at C3 root (130.81 Hz)\n# [n ?[1:12]] = scale degrees 1 to 12 with automatic octave wrapping\n# e0500'0.5 = 500 ms gate with 0.5s decay\n# r1,10 = wet mix 1 with 10-second roomsize acoustic decay\n# ( ... )4 = 4 subdivisions per transport cycle\n\n!t[Strudel triangle study]\n!b120\nuMIN oC3\n\n# Random scale degree lead in 10-second reverb space\nlead = ((t[n ?[1:12]]e0500:n4r1,10v3)4)\n\n# Grounding sub-bass pulse\nbass = (s[n 1 ~ 1 5]e0254:n4v4r2)\n\nlead bass\n",
    "category": "Timbre",
    "group": "Effects"
  },
  {
    "name": "03 · Tuned resonators",
    "detail": "j[n1 3 5] in Dorian and Bohlen–Pierce / chords of resonance / drums through j on a bus",
    "file": "resonators/03-Tuned-resonators.syn",
    "code": "# TUNED RESONATORS — modes as scale degrees, and resonators on a bus.\n# After n the modes are degrees of the tuning in force (u, o), as in a melody.\n!t[Tuned resonators]\n;<a Dorian body>\nuDOR o110 n1'0.003v4j[n1 3 5 8 10],4\n;<a Bohlen-Pierce body>\nuBPJ o110 n1'0.003v4j[n1 3 5 7 9],4\n;<chords of resonance>\n# four bodies struck in turn: each strike is a chord that rings\nuMAJ o130.81 n1'0.003v4j[n1 3 5],3 1n1'0.003v4j[n4 6 8],3 2n1'0.003v4j[n5 7 9],3 3n1'0.003v4j[n1 3 5 8],5\n;<drums through a resonator>\n# j on a {…} bus: the kit rings at 220 and 330 Hz; 0.4 keeps the dry drums\n{s[bd . . bd . . bd . hh hh hh hh . . sd .]:n16}j[220 330 440],1.5,0.4v5\n;<a body that changes every loop>\n# ? draws a mode: 220 Hz stays, the second mode is redrawn each loop (turn Loop on)\n{s[bd . . bd . . sd .]:n16}j[220 ?],1.5,0.4v5\n",
    "category": "Timbre",
    "group": "Resonators"
  },
  {
    "name": "04 · Bus room & delay",
    "detail": "Shared bus / 12s room / tempo-synced eighth-note echo",
    "file": "effects/04-Bus-room-and-delay.syn",
    "code": "# BUS ROOM & DELAY · shared long acoustic chamber with rhythmic echo\n# An output bus {} gathers multiple voices into a shared processing chain.\n# r2,12 creates a 12-second reverberation tail with moderate wet mix (2).\n# dn8 adds an eighth-note delay: 250 ms at !b120; it follows the written tempo.\n# d0.25 would keep a fixed 250 ms interval when !b changes.\n# f6 adds gentle high-frequency damping.\n\n!t[Bus room and delay]\n!b120\nuDOR oA220\n\n# Two contrasting polyphonic voices\ntenor = ((s[n 1 3 5 7]e0154:n4p-0.5v3)2)\nsoprano = ((t[n 8 10 12 10]e0254:n8p0.5v2)4)\n\n# Shared acoustic bus: 12-second cathedral tail + 250ms stereo echo\n{\n  tenor soprano\n}r2,12dn8f6v3\n",
    "category": "Timbre",
    "group": "Effects"
  },
  {
    "name": "04 · Chains",
    "detail": "v3:s4:s0.1 wandering rate / three-level chains / FM index on links",
    "file": "modulation/04-Chains.syn",
    "code": "# CHAINS — each further `:` moves the rate of the source before it.\n# v3:s4:s0.1 is a tremolo whose speed wanders with a 0.1 Hz sine; i on a chained\n# link is an FM index, as on the carrier: deviation = i × that link's rate.\n# The depth of a link comes before the next colon: f5:s2i3:s0.25i6.\n# Chains have no length limit. They may saturate; the output limiter catches it.\n!t[Chains]\n;<wandering tremolo>\ns220v3:s4:s0.1i20'10\n;<three levels>\ns220v3:s4:s0.5i8:a0.05i4'12\n;<wobbling filter>\na55f5:s2i3:s0.25i6'10v3\n;<rough pan>\nn2p:s0.3:s7i3'8v3\n",
    "category": "Timbre",
    "group": "Modulation"
  },
  {
    "name": "04 · Combs",
    "detail": "jc[110] plucked string / strings in a scale / bowed / tuned kit / a cloud of plucks",
    "file": "resonators/04-Combs.syn",
    "code": "# COMBS — jc[…]: each mode is a delay of one period that feeds back on itself,\n# a string in the Karplus–Strong sense: the pitch is the length of the delay.\n# High partials die first. Combs of 110 and 165 Hz meet on a 55 Hz fundamental.\n!t[Combs]\n;<a plucked string>\nn1'0.01v4jc[110],3\n;<three strings, one strike>\nn1'0.01v4jc[110 165 220],4\n;<strings in a scale>\nuDOR o110 n1'0.008v4jc[n1],2 0.5n1'0.008v4jc[n3],2 1n1'0.008v4jc[n5],2 1.5n1'0.008v4jc[n8],3\n;<bowed string>\n# a long, soft noise keeps the comb sounding: a bowed or blown pitch\nn2'4v2e1454jc[82.5],3\n;<a tuned kit>\n{s[bd . . bd . . bd . hh hh hh hh . . sd .]:n16}jc[55 82.5],1,0.5v5\n;<a cloud of plucks>\nM?12(n1'0.008eX)'6v3jc[110 146.8 220],2\n",
    "category": "Timbre",
    "group": "Resonators"
  },
  {
    "name": "04 · Math and limits",
    "detail": "wave=[=sin(tau*0.5*$t)]",
    "file": "signals/04-Math-and-limits.syn",
    "code": "!t[Signals 04 · rectification and bounds]\nwave=[=sin(tau*0.5*$t)]\nrectified=[=abs(wave)]\niconic=[=|wave|] # The iconic alias produces exactly the same values.\nbounded=[=clip(2*rectified-0.5,0,1)]\nlimited=[=min(0.7,max(0.2,rectified))]\n!vplot[wave rectified iconic limited]\n# abs rectifies. min/max choose extrema. clip(value,low,high) bounds a value.\n# pi and tau are constants; tau = 2*pi. sin and cos take radians.\ns220'8v0:[=bounded],3e0\n",
    "category": "Timbre",
    "group": "Signals & arithmetic"
  },
  {
    "name": "04 · Pulsars",
    "detail": "fundamental = density / formant = grain / masking ~? / vowels of trains",
    "file": "microsound/04-Pulsars.syn",
    "code": "# PULSARS — pulsar synthesis (Roads) as a synchronous cloud.\n# The density is the fundamental, the grain frequency the formant, and 'o the\n# pulsaret length in cycles: M110(s880'o4eG) has a 110 Hz pitch with a formant\n# near 880 Hz. ~?N removes grains at random: stochastic masking (ch. 16, figs. 16.16–16.18).\n!t[Pulsars]\n;<one pulsar train>\nM110(s880'o4eG)'3v4\n;<three formants, one pitch>\nM110(s440'o4eG)'2v4 2M110(s880'o4eG)'2v4 4M110(s1760'o4eG)'2v4\n;<the pitch falls, the formant stays>\nM220^55'6(s1320'o3eG)v4\n;<masked>\n# 30% of the pulsarets vanish; the pitch roughens\nM110(s880'o4eG~?3)'4v4\n;<a vowel of three trains>\nM110(s700'o4eG)'5v4 M110(s1200'o4eG)'5v3 M110(s2600'o4eG)'5v2\n;<sub-audio pulsars>\n# under 20 per second the train is a rhythm again\nM8^60'8(s1500'o6eX)v4r3\n",
    "category": "Timbre",
    "group": "Microsound"
  },
  {
    "name": "04 · Voice genomes",
    "detail": "W(name): a drum pattern, a chord, a melody as genomes",
    "file": "wavesets/04-Voice-genomes.syn",
    "code": "# VOICE GENOMES — W(name) renders a named voice of the score and takes it as genome.\n# The instrument feeds on its own sound.\n!t[Voice genomes]\n!b120\n;<a drum pattern, stretched by its wavesets>\nkit=(s[bd . . bd . . sd . hh hh hh hh . . sd .]:n16)\nW(kit)3v4\n;<a chord whose wavesets are shuffled>\npad=(s[cm7]'2v3e0)\nW004?(pad)v4r3\n;<a melody reversed gene by gene>\nline=(uDOR o220 t[n 1 3 5 8 7 5 3 1]:n8v3)\nW<004(line)v4r2\n",
    "category": "Timbre",
    "group": "Wavesets"
  },
  {
    "name": "05 · Chopper partner and crackle",
    "detail": "Closed half plays another sound / talea clock / n4 crackle",
    "file": "effects/05-Chopper-partner-crackle.syn",
    "code": "# CHOPPER PARTNER AND CRACKLE\n# s220h1 still closes to silence.\n# toneh1[air] plays air in the closed half, on the existing h clock.\n# toneh[air'0.25'0.75] uses those seconds as the clock; h stays the fade.\n# n4 is crackle. n4,1.32 sets the chaos (1–2). The map runs for the whole gate.\n\n!t[Chopper partner and crackle]\n!b60\n\ntone=s220v4\nair=n2v2\n\n;half\ntoneh1[air]'4\n;talea\ntoneh[air'0.25'0.75]'4\n;crackle\nn4,1.32v3'4\n",
    "category": "Timbre",
    "group": "Effects"
  },
  {
    "name": "05 · Grain matter",
    "detail": "FM grains / noise rain and sand / a breathing cloud / a cloud reading a voice",
    "file": "microsound/05-Grain-matter.syn",
    "code": "# GRAIN MATTER — FM grains, noise grains, and clouds moved by other signals.\n# The grain body takes one FM modulator; noise grains are n1 white, n2 pink, n3 brown.\n!t[Grain matter]\n;<FM grains>\nM?30(s?[200:800]:s110i4'0.12eH)'6v3r3\n;<rain>\nM?300(n1'0.006eX)'6v2f6r4\n;<sand>\nM?900(n2'0.002eG)'6v2f4>9\n;<a breathing cloud>\n# the cloud's volume trembles at 0.5 Hz and its filter jumps on a held clock\nM?150(t?[300:1500]'o10eG)'10v3:s0.5i2f5:n1:q3i2r3\n;<a cloud reading a voice>\n# a slow bass voice opens and closes the cloud's filter\nbass=(a55v2'10e0) bass M?200(s?[600:3000]'o8eG)'10v2f4:bass,3r3\n",
    "category": "Timbre",
    "group": "Microsound"
  },
  {
    "name": "05 · Lag",
    "detail": "drive=[=clip(8*sin(tau*0.7*$t),-1,1)]",
    "file": "signals/05-Lag.syn",
    "code": "!t[Signals 05 · smoothing]\ndrive=[=clip(8*sin(tau*0.7*$t),-1,1)]\nfast=[=lag(drive,0.02)]\nslow=[=lag(drive,0.2)]\n!vplot[drive fast slow]\n# lag(signal,seconds): one-pole smoothing; zero time bypasses it.\n# The e-folding time reaches about 63% of a step, not its final value.\ns220'8v3:[=slow],2e0\n",
    "category": "Timbre",
    "group": "Signals & arithmetic"
  },
  {
    "name": "05 · Player as modulator",
    "detail": "v:i1 ring modulation / f5:i1,3 filter played by the input",
    "file": "modulation/05-Player-as-modulator.syn",
    "code": "# PLAYER AS MODULATOR — an input channel is a source like any other.\n# v:i1 multiplies the voice by the microphone: ring modulation with whoever plays.\n# f5:i1,2 opens and closes the filter with the input, depth 2 after the comma.\n# Allow the microphone (Inputs in the Library) before Play; without it these stay\n# at their written centre.\n!t[Player as modulator]\n;<ring>\ns440v:i1'12\n;<filter played by the voice>\na110f5:i1,3'12v3\n;<both>\ns220v3:i1,3f4:i1,3'12\n",
    "category": "Timbre",
    "group": "Modulation"
  },
  {
    "name": "06 · Filters",
    "detail": "Call one silent expression containing low and high components.",
    "file": "signals/06-Filters.syn",
    "code": "!t[Signals 06 · low and high frequency]\n# Call one silent expression containing low and high components.\nroll=(s110v0e0'8 s1760v0e0'8)\nlow=[=f($roll,300)]\nlowLong=[=lp($roll,300)]\nhigh=[=fh($roll,300)]\nhighLong=[=hp($roll,300)]\n!vplot[low lowLong high highLong]\n# $roll reads its raw post-envelope/pre-volume waveform, 128 samples late.\n# f/lp and fh/hp are identical one-pole filters with cutoff in literal Hz.\n# Each short/long pair should coincide. These aliases live inside formulas.\nroll s220'8v0:[=low],2e0\n# Select a 20 ms or 100 ms plot span to inspect individual oscillations.\n",
    "category": "Timbre",
    "group": "Signals & arithmetic"
  },
  {
    "name": "06 · FreeVerb",
    "detail": "convolution vs FreeVerb A/B rooms / damp and wet return / SC NRT rooms",
    "file": "effects/06-Freeverb.syn",
    "code": "# FREEVERB ROOMS\n# rMix and rMix,seconds keep the seeded convolution impulse.\n# rMix,room,damp[,return] is stereo FreeVerb (mix 0–9, others 0–1).\n# Sections 3–4 use the subFilterSwitch A/B rooms from the SC NRT freeze\n# (tools/hybrid-systems/verify-subfilter.mjs) — musical rooms, not a null test.\n# Loop OFF. Listen to the tail between attacks.\n\n!t[FreeVerb · rooms]\n\nhit=(s220v2e0092'0.18 t330v2e0092'0.18 a660v1e0092'0.18)\n\n;<convolution>\n{hit}r3.15\n;6\n;<impulse seconds>\n{hit}r3.15,1.5\n;6\n;<FreeVerb A · room .85 damp .30>\n{hit}r3.15,0.85,0.30,0.7\n;6\n;<FreeVerb B · room .90 damp .22>\n{hit}r3.15,0.90,0.22,0.7\n",
    "category": "Timbre",
    "group": "Effects"
  },
  {
    "name": "06 · Voices reading voices",
    "detail": "f5:roll,3 / a silent conductor / a two-voice ring, one block late",
    "file": "modulation/06-Voices-reading-voices.syn",
    "code": "# VOICES READING VOICES — the source after : may be another named voice.\n# f5:roll,2 opens the filter with the waveform of every event of roll, depth 2\n# after the comma. The signal arrives one audio block late (128 samples, 2.7 ms):\n# that delay lets voices read each other in a ring, which Web Audio would\n# otherwise silence, and it becomes part of the sound.\n!t[Voices reading voices]\n;<one reads another>\nroll=(q30v1'8e0) roll s220v3f5:roll,3'8e0\n;<a silent conductor>\n# v0: the conductor is not heard, only read\npulse=(q25v0'6e0) pulse s440v3:pulse,3'6e0\n;<a ring>\n# each voice modulates the other's volume: a two-body ring modulation\naa=(s220v3:bb,3'8e0) bb=(s331v3:aa,3'8e0) aa bb\n",
    "category": "Timbre",
    "group": "Modulation"
  },
  {
    "name": "07 · Amplitude follower",
    "detail": "roll=(n1v0h4e0'8)",
    "file": "signals/07-Amplitude-follower.syn",
    "code": "!t[Signals 07 · amplitude following]\n# Four short grains per second produce actual gaps in the raw source.\nroll=(M4(n1'0.12eX)'8v0e0)\nenvelope=[=follow($roll,0.005,0.08)]\nslow=[=lag(envelope,0.12)]\n!vplot[$roll envelope slow]\n# follow(signal,attack,release) rectifies and follows amplitude.\n# Attack and release are independent e-folding times in seconds.\nroll s220'8v0:[=envelope],3e0\n",
    "category": "Timbre",
    "group": "Signals & arithmetic"
  },
  {
    "name": "07 · Live MIDI",
    "detail": "}r2fm1.b wheel on a bus filter / f5:m1.cc74,2 knob / v3:m1.a,2 pressure",
    "file": "modulation/07-Live-MIDI.syn",
    "code": "# LIVE MIDI — a controller moves any running control, on a sound or a bus.\n# fm1.b: the pitch-bend wheel of channel 1 owns the whole filter range (centre 4.5).\n# f5:m1.b,2: the wheel moves the filter 5 ± 2; at rest it stays where it is written.\n# Sources: m1.b bend, m1.cc74 any CC, m1.a aftertouch, m1.v last velocity, m1.n last note.\n# Values glide in about 10 ms. Choose the device with !mlist and !mdev.\n!t[Live MIDI]\n!b120\n;<the wheel opens the drums>\n{s[bd . . . . . . bd . . bd . . . . bd]:n16 s[hh hh . . hh . hh . hh . hh . hh . hh .]:n16}r2fm1.b\n;<a knob around a written value>\na55'8v3f5:m1.cc74,2r2\n;<pressure as tremolo depth>\ns220'8v3:m1.a,2\n",
    "category": "Timbre",
    "group": "Modulation"
  },
  {
    "name": "07 · Measured delay",
    "detail": "dn1 / dn8 / dn3 / dotted figures / additive meter / buses and ramps",
    "file": "effects/07-Measured-delay.syn",
    "code": "# DELAY MEDIDO · segundos, figuras y metro\n# !b120: un pulso = 0.5 s. d.25 = segundos; dn8 = figura que sigue a !b.\n# dn1=2 s, dn2=1 s, dn4=0.5 s, dn8=0.25 s, dn16=0.125 s.\n# n3/n5/n7 siguen los tuplets de syNo: 3/5/7 partes de UN pulso.\n# Puntillo: dn8. = 0.375 s. Metro: dn8*3+3+2 = 2 s.\n# d sigue usando el mismo eco con retorno 0.38; rango de tiempo 0.001–9 s.\n# Loop OFF. Podés escuchar cada sección por separado desde Navigator.\n\n!t[Delay medido · figuras y metro]\n!b120\n\n;<01 segundos>\ns440v2e0'0.08d.25 ;b4\n\n;<02 corchea>\ns440v2e0'0.08dn8 ;b4\n\n;<03 redonda>\ns330v2e0'0.08dn1 ;b12\n\n;<04 tercio de pulso>\ns550v2e0'0.08dn3 ;b4\n\n;<05 corchea con puntillo>\ns660v2e0'0.08dn8. ;b4\n\n;<06 metro 3+3+2>\ns220v2e0'0.08dn8*3+3+2 ;b12\n\n;<07 bus compartido>\n{s[pc 047]v2e0102:n8}dn4 ;b4\n\n;<08 tiempo de eco en rampa>\ns220v2e0'4dn8>n4 ;b4\n\n# También: bandn8 / ban[pc 047]:n8dn8 / {s440}dn8.\n# La talea de taps d[. . x ...] es una propuesta futura, no está implementada.\n",
    "category": "Timbre",
    "group": "Effects",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "08 · Edges and decay",
    "detail": "wave=[=sin(tau*0.8*$t)]",
    "file": "signals/08-Edges-and-decay.syn",
    "code": "!t[Signals 08 · crossings become releases]\nwave=[=sin(tau*0.8*$t)]\npulse=[=edge(wave,0.5,0)]\nrelease=[=e(pulse,0.08)]\nlongRelease=[=decay(pulse,0.08)]\n!vplot[wave pulse release longRelease]\n# edge(signal,high,low): fire at high; rearm at low. Keep low < high.\n# One sample per crossing. The plot preserves peaks when reducing the data.\n# e(trigger,seconds) = decay(trigger,seconds): reset to 1, then decay exponentially.\n# The two release rows coincide; score eX keeps its existing meaning.\ns220'8v0:[=release],3e0\n",
    "category": "Timbre",
    "group": "Signals & arithmetic"
  },
  {
    "name": "08 · Pulse width",
    "detail": "Half pulse / narrow pulse / continuous width sweep",
    "file": "modulation/08-Pulse-width.syn",
    "code": "!t[Pulse width · three shapes]\n# 1. Compare a half-width pulse with a narrow pulse at the same pitch and level.\n# 2. The final section sweeps the width without re-attacking the oscillator.\n# 3. w is a fraction 0–1 on q; 0 and 1 are silent after DC removal.\n;<Half width>\nq110w.5v2'4e0\n;<Narrow>\nq110w.2v2'4e0\n;<Moving width>\nq110w.1>.9>.1v2'8e0\n",
    "category": "Timbre",
    "group": "Modulation",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "09 · PWM",
    "detail": "Periodic and formula sources / depth / duty cycle",
    "file": "modulation/09-PWM.syn",
    "code": "!t[PWM · periodic and formula control]\n# 1. A .2 Hz sine moves width around .5 with depth .49: .01 to .99.\n# 2. The second section writes the same modulation as an audio formula.\n# 3. Change only the rate or depth. The duty cycle is clamped to 0–1.\n;<Periodic source>\nq110w.5:s.2i.49v2'10e0\n;<Formula source>\nq110w.5:[=sin(tau*.2*$t)],.49v2'10e0\n",
    "category": "Timbre",
    "group": "Modulation",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "09 · Sample and hold",
    "detail": "wave=[=sin(tau*0.37*$t)]",
    "file": "signals/09-Sample-and-hold.syn",
    "code": "!t[Signals 09 · sample and hold]\nwave=[=sin(tau*0.37*$t)]\npulse=[=edge(sin(tau*2*$t),0.5,0)]\nstepped=[=hold(wave,pulse)]\n!vplot[wave pulse stepped]\n# hold(signal,trigger): capture on a positive edge, retain until the next.\n# The initial held value is zero. This works with any waveform, not only noise.\ns220'8v2p0:[=stepped],0.8e0\n",
    "category": "Timbre",
    "group": "Signals & arithmetic"
  },
  {
    "name": "10 · Resonant filter",
    "detail": "Explicit Q / fixed cutoff / shared bus",
    "file": "modulation/10-Resonant-filter.syn",
    "code": "!t[Resonant filter · compare Q]\n# 1. The cutoff stays at 1000 Hz; only resonance changes.\n# 2. The comma sets ordinary Q, not reciprocal Q and not decibels.\n# 3. Compare the sharper emphasis at the same input level.\n;<Q 0.707>\nq110w.35f1000,.707v1'4e0\n;<Q 2>\nq110w.35f1000,2v1'4e0\n;<Q 10>\nq110w.35f1000,10v1'4e0\n;<Shared filter>\n{q110w.35v1'4e0 q165w.35v1'4e0}f1000,4\n",
    "category": "Timbre",
    "group": "Modulation",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "10 · Waiting time",
    "detail": "Increasing phase speed produces progressively shorter waiting intervals.",
    "file": "signals/10-Waiting-time.syn",
    "code": "!t[Signals 10 · elapsed time and intervals]\n# Increasing phase speed produces progressively shorter waiting intervals.\npulse=[=edge(sin(tau*(0.2*$t+0.05*$t^2)),0.5,0)]\nelapsed=[=since(pulse)]\nintervals=[=interval(pulse)]\nenergy=[=clip(intervals,0.1,1)]\n!vplot[pulse elapsed intervals energy]\n# since: seconds since the last trigger, zero before the first.\n# interval: completed interval, held until the next trigger; zero until the second.\ns220'8v0:[=decay(pulse,0.06)*energy],3e0\n",
    "category": "Timbre",
    "group": "Signals & arithmetic"
  },
  {
    "name": "11 · Continuous controls",
    "detail": "Retriggered versus one phrase clock / !sc / phase continuity",
    "file": "modulation/11-Continuous-controls.syn",
    "code": "!t[Continuous controls · one phrase clock]\n# 1. The first section retriggers oscillator and LFOs on each four-second step.\n# 2. !sc merges the eligible second sequence into one twelve-second voice.\n# 3. Pitch still steps; pulse width and cutoff keep their continuous phase.\n# 4. Compare around seconds 4 and 8 within each section.\n;<Retriggered>\n!sa\nq[48 54 64]w.5:s.2i.49f1000,4:s.14i500:4v2e0\n;<Continuous>\n!sc\nq[48 54 64]w.5:s.2i.49f1000,4:s.14i500:4v2e0\n",
    "category": "Timbre",
    "group": "Modulation",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "11 · Coupled pressure",
    "detail": "roll=(n1v0e0'8)",
    "file": "signals/11-Coupled-pressure.syn",
    "code": "!t[Signals 11 · one process, several consequences]\nroll=(n1v0e0'8)\npressure=[=lp($roll,8)]\nslip=[=edge(pressure,0.015,-0.015)]\nrelease=[=decay(slip,0.004)]\nenergy=[=clip(5*interval(slip),0.15,1)]\n!vplot[pressure slip release energy]\n# Condition one raw process, detect crossings, remember waiting time, excite a body.\nroll {n1'8v0:[=release*energy],4e0}j[127 286:0.65:0.15 493:0.4:0.1],0.2,0.05\n# Names reuse recipes. Each destination and each plot trace owns its state.\n",
    "category": "Timbre",
    "group": "Signals & arithmetic"
  },
  {
    "name": "12 · Living threshold",
    "detail": "$drive=[=…] shared instance / cross pulse decay2 settle",
    "file": "signals/12-Living-threshold.syn",
    "code": "!t[Signals 12 · living threshold]\n# One living drive; many readers share its memory. Recipes still expand per reader.\n# cross / pulse / decay2 / settle / step are sample-rate; lag stays e-folding.\n$drive=[=.5+.3sin(tau*.35*$t)+.12n(.07,1)]\n$mode=[=step($drive-.5)]\n$hit=[=pulse(cross($drive,.5),.08)]\n$blend=[=settle(1-$mode,.08+.25*$mode)]\n$duck=[=1-.45decay2($hit,.01,.25)]\n!vplot[$drive $mode $blend $duck]\ns220'12v0:[=$blend*$duck],3e0\ns48f80v0:[=(1-$mode)*$duck],1.5e0'12\n",
    "category": "Timbre",
    "group": "Signals & arithmetic"
  },
  {
    "name": "12 · Pulse-filter study",
    "detail": "Two detuned voices / PWM / resonant exponential cutoff motion",
    "file": "modulation/12-Pulse-filter-study.syn",
    "code": "!t[Pulse-filter study]\n!sc\n# 1. Two continuous voices step every four seconds, separated by .5 Hz.\n# 2. Both share deterministic .2 Hz PWM and .14 Hz filter motion.\n# 3. In the perceptual f scale these centre/depth values give about 100–6000 Hz.\n# 4. The low-pass has Q 10. No comb or random initial phase is included.\n# This is an original native study of the synthesis relationships, not a bit-exact port.\nq[48 54 64]w.5:s.2i.49f4.3657040831,10:s.14i3.0158461055:4v1e0p-.6\nq[48.5 54.5 64.5]w.5:s.2i.49f4.3657040831,10:s.14i3.0158461055:4v1e0p.6\n",
    "category": "Timbre",
    "group": "Modulation",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "13 · Timed comb",
    "detail": "Return period / T60 / feedback polarity / dry versus wet",
    "file": "modulation/13-Timed-comb.syn",
    "code": "!t[Timed comb · hear the returns]\n# 1. A short sine burst makes separate returns easy to hear.\n# 2. dc.2,1 has a 200 ms period and a one-second T60.\n# 3. The next section changes only T60; the final section reverses feedback polarity.\n# 4. dc has no dry path. Compare with ordinary d.2, which keeps the existing echo mix.\n# Explicit waits let each return decay before the next example.\n;<Short return>\ns440'0.03e0v3dc.2,1\n;1.3\n;<Long return>\ns440'0.03e0v3dc.2,3\n;3.3\n;<Alternating polarity>\ns440'0.03e0v3dc.2,-1\n;1.3\n",
    "category": "Timbre",
    "group": "Modulation",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "14 · Exponential pitch",
    "detail": "Semitone sources / additive pitch offsets / audio formulas",
    "file": "modulation/14-Exponential-pitch.syn",
    "code": "!t[Exponential pitch · semitone sources]\n# 1. o: moves frequency exponentially; i is depth in semitones, default 1.\n# 2. Two independent o: sources add their pitch offsets.\n# 3. The formula version is another sample-rate source, not a 100 Hz control curve.\n# 4. Ordinary s220:s55 remains linear FM; s110o220 still sets frequency to 220 Hz.\n;<One slow source>\ns220o:s.2i12'5v2e0\n;<Two sources>\ns220o:s.2i12o:s2i3'5v2e0\n;<Formula source>\ns220o:[=12*sin(tau*.2*$t)+3*sin(tau*2*$t)],1'5v2e0\n",
    "category": "Timbre",
    "group": "Modulation",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "15 · Bubble motion",
    "detail": "Two saw-driven exponential trajectories / stereo / timed comb",
    "file": "modulation/15-Bubble-motion.syn",
    "code": "!t[Bubble motion · two exponential trajectories]\n# 1. Both carriers start at 880 Hz, MIDI note 81.\n# 2. A shared .4 Hz saw trajectory covers two octaves either side of the centre.\n# 3. Independent 8 / 7.23 Hz saw trajectories add three semitones of motion.\n# 4. The final bus has a 200 ms undamped comb, T60 four seconds, no dry signal.\n# Native oscillators, levels and phase conventions remain those of syNo.\n{\n s880o:a.4i24o:a8i3'12v2e0p-1\n s880o:a.4i24o:a7.23i3'12v2e0p1\n}dc.2,4\n# Keep the written transport open for the final comb tail, including dome exports.\n;4.2\n",
    "category": "Timbre",
    "group": "Modulation",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "16 · Pulse, filter and comb",
    "detail": "Continuous pitch steps / PWM / resonant cutoff / stereo return",
    "file": "modulation/16-Pulse-filter-comb.syn",
    "code": "!t[Pulse, resonant filter and timed comb]\n!sc\n# 1. Each frequency lasts four seconds; !sc keeps oscillator and LFO phase running.\n# 2. The channels are separated by .5 Hz, with .2 Hz PWM from .01 to .99.\n# 3. The .14 Hz filter sweep covers about 100–6000 Hz with ordinary Q 10.\n# 4. dc.27,2 gives a 270 ms undamped comb return with T60 two seconds.\n# Phases are deterministic. PWM and filter use syNo's native implementations.\n{\n q[48 54 64]w.5:s.2i.49f4.3657040831,10:s.14i3.0158461055:4v1e0p-1\n q[48.5 54.5 64.5]w.5:s.2i.49f4.3657040831,10:s.14i3.0158461055:4v1e0p1\n}dc.27,2\n;2.27\n",
    "category": "Timbre",
    "group": "Modulation",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "22-mt · classic heavy metal solo",
    "detail": "18-gt steel string through x / gallops and power chords / pentatonic lead / black-metal drum grid after Live Eternal",
    "file": "advanced/08-Metal-solo.syn",
    "code": "# 22-mt · classic heavy metal solo\n#\n# The second half turns to black metal after Live Eternal (Laurens Inauen,\n# live-eternal.ch): BD/SD/HH/RD/CC/TM on a polyphonic sixteen-step bar, a\n# half-time variant with a tom fill, a blast bar, and a melody that indexes the\n# chord tones with the melody_pattern [0 6 5 0 5 6] over four tones.\n#\n# The 18-gt steel string, pushed through the x waveshaper: palm mutes, open\n# power chords, a pentatonic lead with the room and echo a metal solo wants.\n# Distortion x is the amp; the pluck position is the pickup.\n# x<drive>,5,<tone>,<tight>,<bias>: curve 5 is the stacked amp (mid push, two\n# asymmetric stages, scooped cabinet); tight cuts lows before the clipper so the\n# palm mutes stay hard; the dive goes through 6, the asymmetric fuzz.\n#\n#   pm  palm mute: near the bridge (x=0.1), short gate, drive 9\n#   op  open power chord: more body (x=0.22), longer gate, drive 7\n#   ld  lead: mid pluck, drive 9, big reverb and a touch of echo\n!b160\n\npm=k$(82.41),12,$(0.1),t'0.09x8,5,5,6,3r2v5.5\nop=k$(82.41),12,$(0.22),t'0.55x7,5,6,4,2r5v5.5\nld=k$(82.41),12,$(0.25),t'0.26x9,5,7,3,2r7v6d0.18\n\n# Power chords: root, fifth, octave — three strings struck together.\npcE=(pm82.41 pm123.47 pm164.81)\npcG=(pm98 pm146.83 pm196)\npcA=(pm110 pm164.81 pm220)\npcD=(pm73.42 pm110 pm146.83)\npcC=(pm65.41 pm98 pm130.81)\n# The classic gallop: two sixteenths and an eighth, palm muted.\ngalE=(0pcE 0.09pcE 0.19pcE)\ngalG=(0pcG 0.09pcG 0.19pcG)\ngalA=(0pcA 0.09pcA 0.19pcA)\ngalD=(0pcD 0.09pcD 0.19pcD)\ngalC=(0pcC 0.09pcC 0.19pcC)\n# E minor pentatonic runs for the solo (16ths, lead voice).\nrunA=(0ld329.63 0.09ld392 0.19ld440 0.28ld493.88)\nrunB=(0ld587.33 0.09ld659.25 0.19ld783.99 0.28ld880)\nrunC=(0ld880 0.09ld987.77 0.19ld659.25 0.28ld587.33)\nrunD=(0ld987.77 0.09ld880 0.19ld783.99 0.28ld659.25)\nrunE=(0ld659.25 0.09ld783.99 0.19ld987.77 0.28ld1318.51)\n# Two grace notes into a long note: the written approximation of a bend.\nbend=(0ld146.83 0.05ld164.81 0.12ld164.81)\n\n;intro\n(galE)4\n1.12op164.81'1.2\n;riff\n(galE)4\n1.12(galG)2\n1.68(galA)2\n2.24op82.41'1.2\n;verse\n(galE)2\n0.56(galD)2\n1.12(galC)2\n1.68(galE)2\n;chorus\n0(pcE) 0.75(pcE) 1.5(pcC) 2.25(pcG) 3(pcD) 3.75(pcA) 4.5op82.41'1.6\n(galE)4\n;solo\n0(bend)2\n0.6(runA)2\n1.74(runB)2\n2.88(runC)2\n4.02(runD)2\n5.16(runE)2\n6.3(0ld1318.51 0.09ld659.25 0.19ld1318.51 0.28ld659.25)2\n7.0a1318.51^82.41'1.4x9,6,6,2,7r8v5\n8.5ld1318.51'1.6r8\n;outro\n0op82.41'2.4r8\n\n# ── black-metal grid · after Live Eternal (Laurens Inauen, live-eternal.ch) ──\n# BD / SD / HH / RD / CC / TM as a polyphonic 16-step bar, synthesised here\n# (kick = falling sine, the rest = filtered noise), no samples. A talea cell is\n# a 16th at 160 BPM, so 'n1 = 1.5 s = one bar; lines inside a section are\n# parallel, and the last bass note lands on the bar line so sections stay in time.\nbd=s55>41.2'0.11e0121\nsd=n1'0.1e0131fh1500\nhh=n1'0.03e0141fh7000\nrd=n1v2'0.4e0151fb6800,3\ncr=n1'0.7e0193fh3600r4\ntm=s164.81'0.12e0121\n\n;black\n0bd 0cr 0.375hh 0.75sd 0.75hh 1.125hh 1.5bd 1.875hh 2.25sd 2.25hh 2.625hh\n0(pcE) 0.75(pcG) 1.5(pcE) 2.25(pcC)\n0op82.41'0.75 1.5op82.41'0.75 2.25op82.41'0.75\n\n;blast\ns55>41.2'0.11e0121'[x x x x x x x x x x x x x x x x]'n1\nn1'0.03e0141fh7000'[x x x x x x x x x x x x x x x x]'n1\nn1'0.1e0131fh1500'[. . . . x . . . . . . . x . . .]'n1\nn1'0.7e0193fh3600r4'[x . . . . . . . . . . . . . . .]'n1\n\n;half\n0bd 0.375hh 0.75sd 1.125hh 1.5bd 1.875hh 2.25sd 2.625hh\n0rd 0.375rd 0.75rd 1.125rd 1.5rd 1.875rd 2.25rd 2.625rd\n2.625tm 2.71875tm 2.8125tm 2.90625tm\n0op82.41'0.75 0.75op82.41'0.75 1.5op98'0.75 2.25op82.41'0.75\n\n;melody\n# the melody_pattern [0,6,5,0,5,6] over four tones -> 0 2 1 0 1 2, one chord per beat\n# four chords fill one 4/4 bar; the arp fits six attacks (a sextuplet) inside each beat\ns[em9 cmaj7 g6 d]'arp3s021012'n4\na[em9 cmaj7 g6 d]'bass'n4\n",
    "category": "Timbre",
    "group": "Advanced processing",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "After Fracture · three-operator cascade FM",
    "detail": "carrier:mod:sub nested FM / GEN envelopes on both indices / play once",
    "file": "advanced/03-After-Fracture.syn",
    "code": "# AFTER FRACTURE — a three-operator cascade FM study in the spirit of the\n# M5Live / MUSIC V piece. syNo now carries nested FM: s*:s*:s* is\n# carrier <- modulator <- sub-modulator, each colon one deeper operator.\n# The ORIGINAL GEN envelopes drive it (F2 amp, F3 outer index, F4 inner\n# index); frequencies follow the ratio set {1, 1.414, 2.003, 2.718, 4.236}.\n# NOT a literal reconstruction of the PLF score — the gesture and the three\n# nested envelopes are the faithful part. Play once: Loop OFF.\namp=[0:0 5:1 70:.35 350:.22 511:0]\nouter=[0:0 1:1 50:.75 200:.12 511:0]\ninner=[0:0 70:.1 230:1 400:.1 511:0]\n!b96\n# fr: carrier : outer-modulator (index from outer) : inner-sub-modulator\n# (index from inner), amplitude from amp.\n# args: carrier, mod1Hz, outerMag, mod2Hz, innerMag, ampMag, pan, gate\nfr=s$:s$i$[outer]:s$i$[inner]v$[amp]p$'$\n;shards\n0fr110,155.6,9,220.3,4,3,-0.6,2.6\n0.3fr220,311,7,440.7,3.5,2.6,0.4,2.1\n0.55fr165,330.4,12,466.9,3,2.4,0.2,2.8\n0.9fr330,660,6,897.5,2.5,2.2,-0.3,2.2\n1.3fr138.6,277,10,377,4,2.8,0.5,2.4\n;cascade\n0fr110,220.3,8,298.9,6,3,-0.5,3.2\n0.4fr247,494,11,671.6,7,2.6,0.3,2.6\n0.8fr330,466.9,9,897.5,5,2.4,0.5,2.4\n1.2fr185,523,13,785,8,3,-0.2,3\n1.7fr92.5,246.9,7,251.4,6,3.4,0.1,3.4\n;dissolve\n0fr110,155.6,5,299,3,3,-0.4,4\n0.6fr220,297.9,8,598,2.4,3.6,0.4,3.6\n1.3fr73.3,197.1,6,199.3,2,4,0,5\n",
    "category": "Timbre",
    "group": "Advanced processing",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "Common delay",
    "detail": "Seconds or n/b figures · tempo-synced echoes",
    "file": "Common-delay.syn",
    "code": "# COMMON DELAY\n# d3 = three seconds; repeats decay by 0.38 per return.\n# Turn LOOP off before Play to hear the echoes separately.\n# {s200v3'0.2e0}d3r4 applies delay then reverb to a shared bus.\n!vc\ns200v3'0.2e0d3\n\n\n# Musical delays resolve with !b; d3 above stays literal seconds.\n# n3 is the existing three-in-one-beat tuplet; n8. is a dotted eighth.\n!b120\n;measured\ns200v3'0.1e0dn8\n1s300v3'0.1e0dn3\n2s400v3'0.1e0dn8.\n# Shared output: {s200v3'0.1e0}dn4\n",
    "category": "Timbre",
    "group": "Effects"
  },
  {
    "name": "Control paths · through the middle",
    "detail": "Three or more waypoints in frequency, FM, filter, pan, reverb, delay and chopper",
    "file": "Effects-paths.syn",
    "code": "# Continuous control paths: the middle value is a real waypoint, not discarded.\n# Every untimed path below follows the ten-second gate; its middle value lands at 5 s.\n# Input version: i1r5h.1>8f9>1>5p-1>1'10~?1 (requires microphone permission).\n!t[Through the middle]\ns110>330>165:s27.5>55>27.5i1>7>2v0>2>0f9>1>5h.1>8>.3r1>5>2d.1>.4>.2p-1>1>0'10\n# Own total time: s220f9>1>5'6\n# Individual segment times: s220f9>1'3>5'7\n# Reverse written order: s220f9<1<5'10\n# More vertices: s220f9>1>5>3'12\n# Shared bus: {s220'4}r0>8>0f9>1>5\n# Feedback: {n1v0.01'0.1}d.01>.03>.02g.5>1.1>.7f3>8>4v1'6\n# Spatial: spk4 s220p[000>999>444]'10\n",
    "category": "Timbre",
    "group": "Effects"
  },
  {
    "name": "Convolution 00 · the colon mirror",
    "detail": "s440:[repo ir] convolves with a sample IR / cross-synthesis / coexists with FM",
    "file": "effects/convolution/00-Colon-mirror.syn",
    "code": "# CONVOLUTION — the mirror of the colon. Where s440:s100 is FM and\n# s[break]:s82.5 is the vocoder, s440:[repo ir] convolves the voice with a\n# SAMPLE used as impulse response. The : reads by type: a tonal atom on the\n# right is FM/vocoder; a bracketed sample on the right is convolution.\n#   s440'2:[yaxu/clean-breaks amen]   a tone stamped by the amen spectrum\n#   s[kick]:[switchangel/pad swpad]   a kick smeared through a pad (reverb-like)\n# The IR streams from strudel.json like any sample (github:owner/repo too);\n# convolution output is normalized. Convolution and FM can coexist on one\n# voice. Samples load on first play. Loop OFF.\n@br = yaxu/clean-breaks\n@pad = switchangel/pad\n!b96\n;<tone through a break>\ns220'3:[@br amen]v6p-0.3\n;<break through a pad>\ns[@br think]:[@pad swpad:0]:4v5p0.2\n;<FM convolved>\ns110:s277i5'3:[@br sport]v5\n",
    "category": "Timbre",
    "group": "Convolution"
  },
  {
    "name": "Convolution 01 · dry to convolved",
    "detail": "16 s / two buses / glass IR crossfade / dry out, wet in",
    "file": "effects/convolution/01-Dry-to-convolved.syn",
    "code": "# CONVOLUTION 01 · dry bus → convolved bus.\n# Two parallel buses share the phrase; @v glass is the impulse response.\n# The dry bus fades out while the convolved bus fades in over 8 s.\n@v = /samples\n!t[Convolution · dry to wet]\n!b60\nspk5.1\n{ s[220 277 330 392]'16v2e0f4 }v9@0>0@8\n{ s[220 277 330 392]'16v2e0f4 }c[@v glass]v0@0>9@8\n",
    "category": "Timbre",
    "group": "Convolution"
  },
  {
    "name": "Convolution 02 · convolved to dry",
    "detail": "16 s / two buses / glass IR / wet out, dry in",
    "file": "effects/convolution/02-Convolved-to-dry.syn",
    "code": "# CONVOLUTION 02 · convolved → dry.\n# The same phrase returns from the glass convolution while the dry bus takes over.\n@v = /samples\n!t[Convolution · wet to dry]\n!b60\nspk5.1\n{ s[220 277 330 392]'16v2e0f4 }c[@v glass]v9@0>0@8\n{ s[220 277 330 392]'16v2e0f4 }v0@0>9@8\n",
    "category": "Timbre",
    "group": "Convolution"
  },
  {
    "name": "Convolution 03 · filter before IR",
    "detail": "16 s / two filtered buses / glass convolution / crossfade",
    "file": "effects/convolution/03-Filter-before-IR.syn",
    "code": "# CONVOLUTION 03 · two filters, two IRs.\n# Filter before convolution changes the colour of the same glass response.\n@v = /samples\n!t[Convolution · filter crossfade]\n!b60\nspk5.1\n{ s[180 240 300 360]'16v2e0 }f2>8c[@v glass]v9@0>0@8\n{ t[180 240 300 360]'16v2e0 }f9>3c[@v glass]v0@0>9@8\n",
    "category": "Timbre",
    "group": "Convolution"
  },
  {
    "name": "Convolution 04 · cloud to IR",
    "detail": "16 s / M? cloud into glass convolution / dry bass floor",
    "file": "effects/convolution/04-Cloud-to-IR.syn",
    "code": "# CONVOLUTION 04 · cloud → convolution.\n# A microsound cloud smears into the impulse response; a dry bass holds the floor.\n@v = /samples\n!t[Convolution · cloud to IR]\n!b60\nspk5.1\n{ M?24(s?[220:440]'o20p?)'16 }c[@v glass]v0@0>9@12\n{ s[55 82.5 110]'16v2e0f4 }v9@0>0@12\n",
    "category": "Timbre",
    "group": "Convolution"
  },
  {
    "name": "Convolution 05 · two convolved layers",
    "detail": "16 s / two convolved buses / filter and volume crossfade",
    "file": "effects/convolution/05-Two-convolved-layers.syn",
    "code": "# CONVOLUTION 05 · two convolved layers.\n# Both buses are convolved; their filters and volume paths cross without a dry centre.\n@v = /samples\n!t[Convolution · two layers]\n!b60\nspk5.1\n{ s[147 196 294]'16v2e0 }f3>8c[@v glass]v9@0>0@6>9@16\n{ s[220 294 392]'16v2e0 }f8>2c[@v glass]v0@0>9@6>0@16\n",
    "category": "Timbre",
    "group": "Convolution"
  },
  {
    "name": "Effects in order",
    "detail": "Reverb then chopper · chopper then reverb",
    "file": "Effects-chain.syn",
    "code": "# EFFECTS IN ORDER\n# r4h2 chops the reverberated output, including its tail.\n# Swap to h2r8: chops first, then reverberates the cuts.\n!vc\n{{ n1v0.03'0.2e0 }d0.005g1.11f5.8>1x0.35v2'26}r4h2\n",
    "category": "Timbre",
    "group": "Effects"
  },
  {
    "name": "Filters · f / fh / fb + vowels",
    "detail": "low/high/band-pass, 0..9 or Hz, sequenceable / f[a e i o u] formant filter",
    "file": "advanced/06-Filters.syn",
    "code": "# FILTERS — the f family. One concept, three types, plus a vowel bank.\n#   f   low-pass (as before)      fh  high-pass        fb  band-pass\n# A value below 20 is the 0..9 perceptual scale (f0 dark .. f9 open); 20 and\n# above is literal Hz. Inside [ ] the values are discrete cutoff steps across\n# the gate, so you sequence the filter like any other parameter.\n#   s100f[400 800 1600 3200]   a rising low-pass staircase\n#   s100fb1200,6               a narrow band-pass at 1.2 kHz (Q 6)\n# f[a e i o u] is a vowel/formant filter: three bandpasses at the vowel's\n# formants, stamping the vowel onto ANY source (tone, saw, noise, sample).\n!b96\n;<low-pass staircase>\na110f[300 600 1200 2400 4800]:4v6\n;<high-pass sweep, perceptual>\nn2fh2>8'4v5\n;<narrow band-pass>\na220fb1200,6'3v6p-0.3\n;<talking saw — vowels>\na140f[a e i o u]'4v6p0.3\n;<vowels on noise>\nn2f[u o a o u]'4v5\n;<bus filter over several voices>\n{s300\ns450\ns600\ns900}f[300 600 1200 300]'4v5\n;<one vowel colour over a whole chord>\n{a220\na277\na330}f[a o u]'4v5\n",
    "category": "Timbre",
    "group": "Advanced processing",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "Form family · one phrase, five preparations",
    "detail": "one phrase inherited by forms with filter, space, gate and pan overrides; t7/t12 transpose the family, then one form grows into a lineage",
    "file": "advanced/14-Form-family.syn",
    "code": "# FORM FAMILY — one phrase, five preparations. A Form inherits the phrase and\n# writes only its identity: filter, space, delay, articulation, pan. `t7` and\n# `t12` transpose the whole Form, so one phrase becomes a harmonic family.\n# Then one member grows into a lineage that inherits filter and reverb.\n!t[Form family]\n!vc\nphrase=s[110 165 220 165 275 220]'1.6f2r3d0.1e0133\nbright=phrase[f7 r1 p-0.7 '0.25]\ndark=phrase[f1 r7 d0.28 p0.7 '0.9]\nglass=phrase[f5 r5 d0.04 p-0.3]\nfifth=bright[t7]\nhigh=dark[t12]\n;family\n0bright\n0.35dark\n0.7glass\n1.05fifth\n1.4high\n;lineage\nspore=s[220 330 440]'0.5f2r3\nglow=spore[f7 r2]\nG(12,0.12,1)^[f r] glow\n",
    "category": "Timbre",
    "group": "Advanced processing"
  },
  {
    "name": "Form instrument · a parameterized voice",
    "detail": "base=s*'*; bright=base[f7] plays bright220,0.5 at any pitch and gate; t composes",
    "file": "advanced/15-Form-instrument.syn",
    "code": "# FORM INSTRUMENT — a parameterized voice becomes a Form. The child inherits the\n# parameters and the identity; each call supplies pitch and gate, and t transposes.\n# bright220,0.5 is the bright form at 220 Hz for half a second.\n!t[Form instrument]\n!vc\nbase=s$'$f2r3e0133\nbright=base[f7 r1 p-0.7]\ndark=base[f1 r6 d0.25 p0.7]\nfifth=bright[t7]\n;calls\n0bright220,0.5\n0.6bright330,0.25\n1.0dark165,1.2\n2.2fifth220,0.5\n;line\n0bright110,0.4\n0.25dark220,0.4\n0.5bright440,0.2\n0.75fifth330,0.4\n",
    "category": "Timbre",
    "group": "Advanced processing"
  },
  {
    "name": "Forms · inheritance with slot overrides",
    "detail": "child = base[f6 r2] inherits base and overrides only the written slots; base[] is an alias",
    "file": "advanced/13-Forms.syn",
    "code": "# FORMS — a named sound inherits from another and overrides only the slots it writes.\n# base is the mother; bright and dark are forms that change one or two slots. Reverb,\n# delay, envelope and gate come from base. An empty list is a plain alias, base[].\n!t[Forms]\n!vc\nbase=s110f2r3d0.12'1e1354\nbright=base[f7]\ndark=base[f1 d0.2]\nsweep=base[f2>8]\n;base\nbase\n;bright\nbright\n;dark\ndark\n;sweep\nsweep\n",
    "category": "Timbre",
    "group": "Advanced processing"
  },
  {
    "name": "Functions · reusable GEN time tables",
    "detail": "name=[t:v ...] / apply as v4[amp] i8[bite] / MUSIC V GEN recovered",
    "file": "advanced/01-Functions.syn",
    "code": "# FUNCTIONS — reusable time tables (MUSIC V GEN), recovered in syNo\n# A named function name=[time:value ...] is a normalized shape, independent of any\n# duration or magnitude. Apply it to a continuous parameter as param<magnitude>[name]:\n# the shape scales to the magnitude and stretches to the event's gate. One table,\n# many parameters, many events — define once, reuse everywhere.\namp=[0:0 5:1 70:.35 350:.22 511:0]\nswell=[0:0 1:1 2:0]\nbite=[0:0 70:.1 230:1 400:.1 511:0]\n!b84\ns165v4[amp]'3\nt220:s330i8[bite]v4[amp]'3\na110v3[swell]f9[bite]'4r4\n",
    "category": "Timbre",
    "group": "Advanced processing"
  },
  {
    "name": "Inversion · one gesture on any structure",
    "detail": "! flips polarity of a sound, sample, cloud, group or named call; two inversions restore",
    "file": "advanced/12-Inversion.syn",
    "code": "# INVERSION — `!` flips the polarity of a whole voice: the same gesture as `!` on a\n# pitch-class row or on a waveset, applied to the waveform. On a sound, a sample, a\n# cloud, a group or a named call. Two inversions return the written polarity.\n# Two identical tones, one inverted, cancel; detune one and the difference survives.\n!t[Inversion]\n!vc\n;<one voice>\ns110v3'2e0254\n;<two cancel>\n(s110v3'2e0254 s110!v3'2e0254)\n;<detuned survives>\n(s110v3'2e0254 s111!v3'2e0254)\n;<sample and cloud>\ns[sd]!v2'0.5\nM40(s110)!v1.5'2\n",
    "category": "Timbre",
    "group": "Advanced processing"
  },
  {
    "name": "live · seeded black-metal grid",
    "detail": "After Live Eternal / seeded ? choices and ~? ghosts / repeat counts / random chord-tone melody",
    "file": "advanced/09-Live-eternal-generative.syn",
    "code": "# 09 · Live Eternal · generative grid\n#\n# After Live Eternal (Laurens Inauen, live-eternal.ch). The original throws\n# Math.random at a sixteen-step drum grid, permutes riffs and filters note\n# choices through probabilities. Here the same ideas are seeded: one score and\n# one seed give the same performance, and every loop (cycle) draws the next\n# variation. Nothing uses Math.random.\n#\n#   ?[a b c]       seeded choice: kick pitch, volume, chord tones\n#   ?              a seeded random value inside its legal range\n#   ~?N            probability rest (N/10): ghost notes, skipped hits\n#   (block)?[1 2]  seeded repeat count: how long the phrase runs\n#   'arp3s?        the melody picks a random chord tone on every attack\n#\n# Layers are parallel lines: drums, rhythm guitar, chord-tone melody, bass.\n# A talea cell is a sixteenth at 160 BPM, 'n1 = 1.5 s; blocks end on the bar\n# line with a root that holds the last beat (2.25 + 0.75 = 3 s).\n!b160\n\nbd=s?[50 55 65]>41.2'0.11e0121\nsd=n1'0.1e0131fh1500\nhh=n1'0.03e0141fh7000\ncr=n1'0.7e0193fh3600r4\nop=k$(82.41),12,$(0.22),t'0.55x7,5,6,4,2r5v5.5\npcE=(op82.41 op123.47 op164.81)\npcG=(op98 op146.83 op196)\npcC=(op65.41 op98 op130.81)\n# straight bar and its ghost-note sibling; both last exactly two bars\nbar=(0bd 0cr 0.375hh 0.75sd 0.75hh 1.125hh 1.5bd 1.875hh 2.25sd 2.25hh 2.625hh 2.25op82.41'0.75)\nghost=(0bd 0cr 0.375hh~?3 0.75sd 0.75hh 1.125hh~?3 1.5bd 1.875hh~?4 2.25sd 2.25hh~?4 2.625hh 2.25op82.41'0.75)\nriffs=(0(pcE) 0.75(pcG) 1.5(pcE) 2.25(pcC))\n# chord-tone melody and bass: the seeded arpeggio order moves inside each chord\nmel=(s[em9 cmaj7 g6 d]v?[2 3 4]'arp3s?'n1 a[em9 cmaj7 g6 d]'bass'n1)\n\n;live\n(bar)?[1 2]\n(ghost)?[1 2]\n(riffs)?[1 2]\n(mel)?[1 2]\n",
    "category": "Timbre",
    "group": "Advanced processing"
  },
  {
    "name": "Paulstretch · extreme spectral stretch",
    "detail": "!stretch=paul / per-step ~factor / seeded phases",
    "file": "advanced/09-Stretch-paul.syn",
    "code": "# STRETCH · Paulstretch\n# Extreme spectral stretch: magnitude from the source, seeded random phases.\n# Each scrub step has its own factor; 0.3~p24 = a short grain stretched 24×.\n# .w window · .r phase randomization 0–9 · .s stereo spread · .f freeze.\n# All may use ?[...] brackets, so the texture changes per event and loop.\n!stretch=paul\n@pad = switchangel/pad\n!b72\n;<frozen grain>\ns[@pad swpad:0[0.3~p24.w4096.r9.s3'8]]'10v4\n;<moving grain>\ns[@pad swpad:1[0.5~p?[6:12].w?[1024:4096].r?[4:9]'4 0.7~p12.f'4]]'9v3p0.4\n",
    "category": "Timbre",
    "group": "Advanced processing"
  },
  {
    "name": "Per-cell effects · sweeps inside a step",
    "detail": "40f9>1 / 40p-1<1 / 40v3^7 / stepped ramps vs articulated voices / sample cells",
    "file": "sequences/Per-cell-effects.syn",
    "code": "# LOCAL EFFECTS PER CELL — a modifier glued to a note applies to that cell only,\n# and can move across it:\n#   m 40f9        filter 9 for that step\n#   m 40f9>1      filter 9 → 1 across that step\n#   m 40p-1<1     pan 1 → -1   (< reverses, as everywhere)\n#   m 40f9^1      the same exponentially\n#   hh.f9>2       also on a sample or drum cell\n# Articulated, every cell is its own voice, so per-cell delay and reverb work\n# too. A swept cell interpolates inside its own step. A group marked ( … )_ or\n# (( … )) collapses the cells, so it cannot carry different per-cell delays.\n!b104\n;swept-cell\na[m 33 40f9>1 45 40p-1<1]:0.3v4e0\n;long-sweep\na[m 33 40f9>2 45 40f2<9 33]:0.3v3f9e0\n;articulated\n\na[m 33 40f9>1 45 40v3^7d0.05]:0.3v4e0\n;drums\n\ns[bd sdp-1>1 hh.f9>3 bd]:0.25v5\n",
    "category": "Timbre",
    "group": "Effects"
  },
  {
    "name": "PM 01 · pulses and carrier",
    "detail": "z[rates] / one to eight trains / no pulses / stereo pairs",
    "file": "pulse-modulation/01-Pulses.syn",
    "code": "# PULSE MODULATION 01 · pulses and carrier\n#\n# z<Hz>[r1 … r8]: a carrier and one to eight impulse trains (0.01–2000 Hz).\n# One channel per train: two sit hard left/right, more spread equal-power.\n# [] = no pulses. Rates are fixed; write another z instead of a sweep.\n# Loop off: each section is one example, then the next.\n;<one pulse>\nz[4]'3\n;<two trains>\nz[4 4.005]'3\n;<very slow>\nz[0.01]'3\n;<state>\nz[2000]'3\n;<carrier>\nz220[4]'3\n;<four trains>\nz55[1 2 3 4]'3\n;<no pulses>\nz330[]~ni2'2\n",
    "category": "Timbre",
    "group": "Pulse modulation",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "PM 02 · the jump",
    "detail": "j signed ±Hz per pulse / defaults with and without pulses",
    "file": "pulse-modulation/02-Jump.syn",
    "code": "# PULSE MODULATION 02 · j, the jump\n#\n# j<Hz> adds jump × memory to the carrier on every pulse. Signed, −8000…8000.\n# Default 50 when pulses are written, 0 when there are none.\n;<default fifty>\nz[4]'3\n;<explicit>\nz[4]j50'3\n;<steeper>\nz[4]j100'3\n;<gentle>\nz[4]j10'3\n;<falling>\nz[4]j-50'3\n;<no jump>\nz[4]j0'3\n;<negative limit>\nz[4]j-8000'3\n;<jump and memory>\nz[4]j50y1'6\n",
    "category": "Timbre",
    "group": "Pulse modulation",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "PM 03 · the memory",
    "detail": "y T60 seconds / y~ follows the loop / feeds the jump",
    "file": "pulse-modulation/03-Memory.syn",
    "code": "# PULSE MODULATION 03 · y, the memory\n#\n# The memory integrates the pulses (leaky integrator, 60 dB time). y<T60> is a\n# time in seconds, y~<κ> makes T60 = κ·|loop| so the shape follows the gate.\n# Default y1000 (the tweet).\n;<one millisecond>\nz[4]y0.001'3\n;<fifty ms>\nz[4]y0.05'3\n;<one second>\nz[4]y1'3\n;<ten seconds>\nz[4]y10'6\n;<tweet time>\nz[4]y1000'6\n;<follow loop>\nz[4]y~1000'6\n;<short follow>\nz[4]y~50'6\n;<memory and jump>\nz[4]j50y1'6\n",
    "category": "Timbre",
    "group": "Pulse modulation",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "PM 04 · phase and index",
    "detail": "~ self / ~m memory / ~n noise / i rampable",
    "file": "pulse-modulation/04-Phase.syn",
    "code": "# PULSE MODULATION 04 · ~ and i, phase modulation\n#\n# ~ = the loop itself (the tweet), ~m = the memory, ~n = seeded noise.\n# Omitted ~ = no phase modulation. i<index> is 0–20 and rampable.\n;<index one>\nz[4]~i1'3\n;<deeper>\nz[4]~i4'3\n;<no pm>\nz[4]~i0'3\n;<memory source>\nz[4]~mi2'3\n;<noise source>\nz[4]~ni2'3\n;<index sweep>\nz[4]~i0>6'6\n;<phase alone>\nz330[]~ni2'3\n",
    "category": "Timbre",
    "group": "Pulse modulation",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "PM 05 · the reference tweet",
    "detail": "legacy positional vs open commands / same audio",
    "file": "pulse-modulation/05-Reference-tweet.syn",
    "code": "# PULSE MODULATION 05 · the reference experiment\n#\n# The 140-character SuperCollider tweet is ONE configuration of the sentence,\n# not the operator: two pulse trains, a memory that follows the loop, a 50 Hz\n# jump, self phase modulation and x/(1+|x|) inside the loop. Both forms render\n# bit-identically; the open form is the same sound described in commands.\n;<tweet positional>\nz4,4.005,1000,50,1,1,64'6\n;<tweet commands>\nz[4 4.005]j50y~1000~i1'6\n;<short memory>\nz[4 4.005]j50y.4~i1'4\n;<falling jump>\nz[4 4.005]j-50y~1000~i1'4\n",
    "category": "Timbre",
    "group": "Pulse modulation",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "Sample vocoder · break drives a carrier",
    "detail": "s[...]:s110 / break as modulator / w dry-wet / tuned rhythmic drone",
    "file": "advanced/02-Sample-vocoder.syn",
    "code": "# SAMPLE VOCODER — a break drives a tuned carrier\n# s[...]:s220 feeds the sampled break in as the vocoder modulator; the carrier\n# (s/t/a/q at the given Hz) is the voiced bank. The break keeps its natural rate,\n# so you hear its rhythm on a pitched drone. w0..9 blends dry break to fully\n# vocoded (default 9). Works on synth drums offline; point it at a GitHub repo too.\n!b88\n@y = yaxu/clean-breaks\ns[@y amen think funkydrummer apache]:s110w7'[5 8]'0.5v3r5\ns[bd ~ sd ~ bd sd ~ hh]:t82.5w6:0.5v3r4\n",
    "category": "Timbre",
    "group": "Advanced processing"
  },
  {
    "name": "Scrub · glides and chance",
    "detail": "speed glides > ^ / stretch+transpose ~f:s / per-step ~p ~w / seeded ?[...] / local /samples",
    "file": "advanced/11-Scrub-glides-and-chance.syn",
    "code": "# SCRUB · GLIDES AND CHANCE — one 0.089 s clink of two glasses, read like tape.\n# Every part of a scrub step combines: position, :speed (transposes), >/^ glides,\n# ~factor stretch with an optional p (Paulstretch) or w (WSOLA) for that step,\n# 'hold, and seeded ?[...] draws for any of them. Loop OFF.\n!stretch=paul\n@v = /samples\n!b72\n;<transpose and reverse>\n# speed transposes; a negative speed reads backwards\ns[@v glass:0[0:1'0.2 0:1.5'0.2 0:2'0.2 0:-1'0.3]]'0.9v5\n;<glides>\n# >: linear glide of the speed; ^: exponential, even in pitch\ns[@v glass:0[0.3:1>2'0.6 0.3:1^2'0.6 0.3:2^0.5'0.8]]'2v5r2\n;<stacked freezes>\n# ~f:s freezes and transposes; three lines at one onset share their attack\ns[@v glass:0[0~p140:0.5'5]]'5v4r5p-0.5\ns[@v glass:0[0~p140'5]]'5v3r5\ns[@v glass:0[0~p140:2'5]]'5v2r5p0.5\n;<freeze, then WSOLA>\n# p and w choose the algorithm per step\ns[@v glass:0[0~p140'4 0~w2'0.18]]'4.4v4r3\n;<flock>\n# A brassage in the GRM sense (BRAGE: fragment, then remount at random), at the scale of\n# fragments rather than wavesets: each repetition reads its own slice of the clink.\n# every repetition draws its own position, speed, glide and hold\n(s[@v glass:0[?[0.3:0.45]:?[0.9:1.12]^?[1.6:2.1]'?[0.15:0.35]]]'0.6v4p?r3~?3)16\n",
    "category": "Timbre",
    "group": "Advanced processing"
  },
  {
    "name": "Scrub · read a sample like a tape loop",
    "detail": "position list after a sample / hold, speed, repeat / github:owner/repo shorthand",
    "file": "advanced/04-Scrub-tape.syn",
    "code": "# SCRUB — read a sample like a tape loop. A position 0..1 picks where in the\n# file to play from; the scrub list after a sample reuses the sequence grammar:\n#   [(0.1)2 .25'3 (0.7)2 0.8:1.5]\n#   (p)N   repeat position p, N times      (Strudel p!N)\n#   p'd    hold position p for d seconds    (Strudel p@d)\n#   p:s    play from p at speed s           (Strudel <p:s>)\n#   ~      a silent slot\n# Accumulable: (0.8'3:1.5)2 = from 0.8, 3 s, speed 1.5, twice.\n# github:owner/repo is accepted (Strudel shorthand); bare owner/repo too.\n# Samples stream from GitHub strudel.json; first play loads them. Loop OFF.\n@pad = switchangel/pad\n!b96\n;<scrub the pad>\ns[@pad swpad:0[(0.1)2 .25'3 (0.7)2 0.8:1.5]]:8v5\n;<slow sweep>\ns[@pad swpad:1[(0.05'4)1 0.6:0.5 0.85:2]]:8v4p-0.3\n;<reversed feel>\ns[@pad swpad:2[0.9 ~ 0.7 ~ 0.5 ~ 0.3:1.5]]:8v4p0.3\n;<reverse pass>\ns[@pad swpad:0[0.8:-1 0.5:-0.5 0.2:-0.3]]:6v4\n",
    "category": "Timbre",
    "group": "Advanced processing",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "Variables · crossing pans",
    "detail": "Untimed transitions follow each note gate · two clonal growths",
    "file": "Variables-pan.syn",
    "code": "# Untimed pan follows the explicit 0.8-second gate, also inside a named growth.\n# Add '2 after either pan transition to give it an independent two-second sweep.\nleft=(uJMA o220 A N12 U0.03 D0.7 s220v0.7e1354'0.8p-0.6>1)\nright=(uJMA o222.75 A N12 U0.03 D0.7 s222.75v0.7e1354'0.8p0.6>-1)\nleft right\n",
    "category": "Timbre",
    "group": "Effects"
  },
  {
    "name": "vocal · a reduced singing tract",
    "detail": "y[vowels]pitch / glottal source + vowel formant tract / minimal slice before the waveguide",
    "file": "advanced/10-Vocal-tract.syn",
    "code": "# 10 · Vocal tract · y\n#\n# Minimal singing-voice engine: a glottal-flow source (harmonics 1/n^1.6) with a\n# light 5.2 Hz vibrato, shaped by three vowel formant resonances — a reduced\n# vocal tract, not the full waveguide model (Pink Trombone / Chimera). Same atom\n# can host that model later; this slice is deliberately cheap: one oscillator,\n# one LFO, three bandpasses, no worklet.\n#\n#   y[a]220'2       vowels first, then the pitch; a e i o u; default vowel a\n#   y[a e i]220'2   a list glides the formants across the gate\n#   y220'2          vowel a, 220 Hz\n#\n# Loop off: each section is one example. !vg draws the 44 tube sections\n# (glottis to lips) shaped by the vowels at the playhead.\n!vg\n;<one vowel>\ny[a]220'2v3r3\n;<vowel glide>\ny[a e i]220'2v3r2\n;<five vowels>\ny[a e i o u]196'2.5v3r3\n;<low voice>\ny[a o]110'2v3r3\n;<high voice>\ny[i e]440'2v3r2\n;<phrase>\n0y[a]220'0.5 0.5y[e]247'0.5 1y[i]262'0.7 1.7y[o]220'0.6 2.3y[u]196'0.9\n",
    "category": "Timbre",
    "group": "Advanced processing"
  },
  {
    "name": "WSOLA stretch · pitch-preserving",
    "detail": "!stretch=wsola / per-step ~factor / moderate factors",
    "file": "advanced/10-Stretch-wsola.syn",
    "code": "# STRETCH · WSOLA\n# Pitch-preserving overlap-add: moderate factors, clear transients.\n# The source window is output duration / factor.\n!stretch=wsola\n@pad = switchangel/pad\n!b84\n;<stretched fragment>\ns[@pad swpad:0[0.2~3'4 0.6~1.5'2]]'8v4\n;<compressed fragment>\ns[@pad swpad:1[0.7~0.5'2 0.3~2'3]]'7v3p-0.3\n",
    "category": "Timbre",
    "group": "Advanced processing"
  },
  {
    "name": "z · pulse PM and x · distortion",
    "detail": "the SC tweet and the open z voice (j jump, y memory, ~ phase source, i index) / x curves 0–7 with amp, fuzz, octave and cabinet",
    "file": "advanced/07-Feedback-PM.syn",
    "code": "!b96\n\n# z · PULSE-DRIVEN PHASE MODULATION, and x · DISTORTION\n#\n# z opens with a bracket: z<base Hz>[<pulse rates>] and then\n#   j<Hz>    jump: each pulse adds this to the carrier, through the memory\n#   y<s>     memory: leaky integrator with a fixed 60 dB time (y.4)\n#   y~<k>    memory that follows the loop: T60 = k·|output| (the tweet)\n#   ~        phase modulation from the voice's own output (feedback PM)\n#   ~m ~n    phase modulation from the memory / from seeded noise\n#   i        PM index, rampable (i0>6)\n# [] means no pulses. Without ~ there is no PM.\n# The positional form z<rate1>,<rate2>,<decay>,<pitch>,<feedback>,<drive>,<delay>\n# is the SuperCollider tweet; z'10 still plays it, bit for bit.\n\n;tweet\nz'10v4r4\n\n# The same circuit written as the open voice.\n;open\nz[4 4.005]j50y~1000~i1'8v4r4\n\n# A pitched voice: 220 Hz, three pulse trains pull it down 30 Hz each,\n# the memory lets go in 0.4 s, and the memory itself bends the phase.\n;pulled\nz220[4 6 9]j-30y.4~mi0>3'8v4r3\n\n# No pulses: one carrier, phase-modulated by its own output; the index opens.\n;feedback\nz110[]~i0>4'8v4r2\n\n# Noise in the phase: a breathy, unstable sine.\n;noise\nz330[]~ni.5>3'6v3r4\n\n# x · drive 0–9, curve 0–7: 0 soft, 1 tanh, 2 clip, 3 fold, 4 wrap,\n# 5 amp, 6 fuzz, 7 octave. Extended: x<drive>,<curve>,<tone>,<tight>,<bias>,<mix>.\n;distortion\ns220'2v4\n;0.1\ns220'2v4x6\n;0.1\ns220'2v4x6,2\n\n# Curve 5 is a stacked amp with a cabinet: tone opens the top, tight cuts the\n# lows before the clipper, bias makes it asymmetric. 6 fuzz, 7 an octave up.\n;amp\na110'2v4x8,5\n;0.1\na110'2v4x8,5,8,6,4\n;0.1\na110'2v4x9,6,5,2,7\n;0.1\na110'2v4x7,7,6\n",
    "category": "Timbre",
    "group": "Advanced processing",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "Bronze key · free–free bar modes",
    "detail": "k588 / inharmonic modes 1 : 2.757 : 5.404 : 8.933 / strike position removes even modes",
    "file": "physics/01-Bronze-key.syn",
    "code": "# PHYSICS 01 — a bronze key, heard as a STRUCK BODY, not as a tone.\n#\n# A free–free bar is inharmonic: its modes sit at\n#   1 : 2.7565 : 5.4039 : 8.9330 : 13.3443 : 18.6379   times f0\n# (the squared ratios of the beam constants 4.730 / 7.853 / 10.996 / 14.137 /\n# 17.279 / 20.420). No octave, no fifth: a metallic cluster, not a note.\n#\n# THE DISCRETE VERSION — exactly this physics, with no modal voice at all:\n# one sine per mode, each with its own exponential T60 (^ is the exponential\n# direction) and its own strike weight from the same table:\n#   {s588v0.76^0.001'3.2e0\n#    s1621v0.83^0.001'2.09e0\n#    s3177v0.61^0.001'1.57e0\n#    s5253v0.22^0.001'1.28e0\n#    s7846v0.17^0.001'1.08e0\n#    s10959v0.41^0.001'0.94e0}\n# That is the honest fallback: the modal voice is not required to make the\n# sound, only to make it writable. The voice adds a 3 ms contact transient.\n#\n# STRIKE POSITION is physics, not a tone control: a mode with a node where the\n# body is hit cannot sound. At x = 0.5 every even mode vanishes.\n# Gate = ring: the fundamental's T60 equals the written duration.\n!b90\n;edge-strike\nk588'3.2v3r3\n;centre-strike\nk588,6,0.5'3.2v3r3\n;three-keys\nk[n 1]:1.6v2.8r4\n0.5k[n 3]:1.3v2.4r4\n1k[n 5]:1.1v2r4\n",
    "category": "Physical models",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "Key chorale · a piece",
    "detail": "just keys, rattle, pad and bass / four sections / Loop off",
    "file": "physics/04-Key-chorale.syn",
    "code": "# MUSIC 04 — a chorale for struck keys.\n# Everything here is already in the language: the modal voice k, a rattle of\n# impacts, a sustained pad, a bass and reverb. No sample, no external asset.\n# Just intonation on A = 220 Hz, so the bell spectra beat gently against the pad.\n# Loop OFF: the coda is the end.\n#\n# THE DISCRETE VERSION of one bar of the pad (no modal voice needed):\n#   {s220v0'2>0.55'8>0'2e0 s275v0'2>0.5'8>0'2e0 s330v0'2>0.45'8>0'2e0}\n# and of one key strike:\n#   {s220v0.74^0.001'2.6e0 s606v0.81^0.001'1.7e0 s1189v0.59^0.001'1.28e0}\n!b66\n!t[Key chorale]\nuJMA o220\n\n# A soft hand-rattle: wood keys, short, quiet.\njingle=(0k294,w'0.5v1.4 0.07k370,w'0.45v1.2 0.13k330,w'0.4v1.1 0.2k294,w'0.5v1.5)\n# The full bronze shake for the chorus.\nshake=(0k466'1.1v2.6 0.05k554'1v2.4 0.1k622'0.9v2.2 0.15k466'1v2.3 0.19k740'0.8v2 0.24k622'0.9v2.2)\n# Sustained pad chord (root, 5/4, 3/2) with a slow swell.\npad=({s220v0'2>0.55'8>0'2e0\n      s275v0'2>0.5'8>0'2e0\n      s330v0'2>0.45'8>0'2e0}r7)\n# Bass: one long root, then the fifth underneath.\nbass=(s110v0'1.5>1.1'10>0'1.5e0r4\n      0.2s82.5v0'1.5>0.7'8>0'1.5e0r4)\n# One melodic phrase; the second one repeats it.\nmelody=(0k[n 5]:1.4v2.6r4\n        1.2k[n 6]:1.3v2.4r4\n        2.4k[n 5]:1.2v2.4r4\n        3.6k[n 3]:1.4v2.2r4\n        4.8k[n 5]:1.4v2.6r4\n        6k[n 8]:1.3v2.4r4\n        7.2k[n 6]:1.2v2.4r4\n        8.4k[n 5]:1.5v2.2r4\n        10.8{0k[n 5]:2v2.6r5\n             0.3k[n 8]:1.8v2.2r5\n             0.6k[n 10]:1.6v2r5})\n# High glass keys for the chorus.\nglass=({s440'3v0.5r7\n        s550'3v0.45r7\n        s660'3v0.4r7})\n\n;intro\nk[n 1]:3.4v2.8r8\n1.6k[n 5]:2.8v2.2r8\n3.2k[n 3]:2.4v2r8\n4.8k[n 8]:2.2v1.8r8\n\n;verse\n(pad)2\n(bass)2\n(jingle)2\n(melody)2\n\n;chorus\n(shake)3\n1.5(shake)3\n3(shake)3\n(glass)4\n0k[n 5]:2v2.8r5\n1.8k[n 8]:1.8v2.6r5\n3.6k[n 6]:1.8v2.4r5\n5.4k[n 10]:1.8v2.4r5\n7.2{0k[n 5]:2.4v2.8r6\n     0.4k[n 8]:2.2v2.6r6\n     0.8k[n 10]:2v2.4r6\n     1.2k[n 12]:1.8v2.2r6}\n\n;coda\nk[n 1]:4v3r9\n0.5{0k[n 5]:3.6v2r8\n     0.12k[n 8]:3.2v1.8r8}\n",
    "category": "Physical models",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "Key rattle · the seven parameters",
    "detail": "f0 · modes · material · strike · ring · velocity · density / a sonaja of impacts",
    "file": "physics/02-Key-rattle.syn",
    "code": "# PHYSICS 02 — the sonaja: bronze keys shaken on a ring.\n#\n# The rattle is not a waveform and not a parameter: it is an IMPACT STREAM.\n# Each impact excites one key; the rings overlap into shimmer. Impact times are\n# written, so the same score and seed always produce the same shake.\n#\n# THE SEVEN PARAMETERS OF THE INSTRUMENT, all used below:\n#   1  f0        key length / pitch        k466 / k554 / k622 / k740\n#   2  modes     partials that ring        k466,5\n#   3  material  bronze b / steel s / glass g / wood w      k466,5,b\n#   4  strike    where the key is hit      k466,5,0.22\n#   5  ring      T60 of the fundamental    '0.9   (the gate; higher modes shorter)\n#   6  velocity  how hard it is hit        v2.4\n#   7  density   impacts per second        the written shake: 8 impacts in 0.36 s\n#\n# THE DISCRETE EQUIVALENT of one impact at 466 Hz, five modes, struck at 22%,\n# ring 0.9 s, velocity 3:\n#   {s466v0.76^0.001'0.9e0\n#    s1285v0.83^0.001'0.59e0\n#    s2518v0.61^0.001'0.44e0\n#    s4163v0.22^0.001'0.36e0\n#    s6221v0.17^0.001'0.30e0}\n# A rattle is that block repeated at every impact time — which is why the\n# instrument earns a voice: 8 impacts × 5 modes = 40 oscillators per shake.\n!b104\nkeyA=(k466,5,0.22,b'1.1v3)\nkeyB=(k554,5,0.22,b'1.0v2.7)\nkeyC=(k622,5,0.22,b'0.9v2.4)\nkeyD=(k740,5,0.22,b'0.8v2.2)\nshake=(0keyA 0.045keyB 0.09keyC 0.13keyA 0.165keyD 0.2keyC 0.235keyB 0.265keyA)\n;single\nk466,5,0.22,b'1.6v3r5\n;shakes\n(shake)2\n0.72(shake)2\n1.44(shake)2\n;density\n(shake)4\n",
    "category": "Physical models",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "Materials · bronze steel glass wood",
    "detail": "one geometry, four dampings / the same key as clang, ring, bell and knock",
    "file": "physics/03-Materials.syn",
    "code": "# PHYSICS 03 — one geometry, four materials.\n# The bar ratios are the same for every material: a bronze key and a steel key\n# of the same length have the same modes. What changes is DAMPING — how fast\n# each mode radiates its energy away — and how many modes survive before the\n# body turns into a click.\n#   bronze  T60 falls gently with mode number, six modes\n#   steel   falls even more gently: it rings on\n#   glass   nearly free modes, five, very long\n#   wood    falls fast, three modes, a knock\n#\n# THE DISCRETE VERSION of the first bar (bronze, 3 s, five modes):\n#   {s588v0.74^0.001'3e0 s1621v0.81^0.001'1.96e0 s3177v0.59^0.001'1.48e0\n#    s5253v0.21^0.001'1.2e0 s7846v0.17^0.001'1.01e0}\n# Change the exponents' decay times and you have the steel version; delete the\n# top two lines and shorten the decays and you have wood.\n!b84\n;bronze\nk588,6'3v3r3\n;steel\nk588,6,s'3v3r3\n;glass\nk588,g'3v3r3\n;wood\nk588,w'1.2v3r2\n;strike-positions\nk588,6,0.2'2.4v2.8r3\nk588,6,0.5'2.4v2.8r3\nk588,6,0.33'2.4v2.8r3\n",
    "category": "Physical models",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "Sonaja study · a piece",
    "detail": "the key rack as a drum kit / wood drums, bronze bells, glass shimmer / five sections",
    "file": "physics/05-Sonaja-study.syn",
    "code": "# MUSIC 05 — sonaja study: the key rack as a drum kit.\n# The same body, read at different lengths and velocities, becomes four roles:\n#   wood at 110 Hz is a low drum (short ring, no pitch),\n#   wood at 294 is a shaker,\n#   bronze at 466-740 are the bells,\n#   glass at 880 and up is the high shimmer.\n# A sub sine carries the pulse; delay and reverb glue the impacts.\n# There is no sample anywhere: every sound is a struck body or an oscillator.\n#\n# THE DISCRETE VERSION of the low drum (wood, 110 Hz, 0.15 s):\n#   {s110v0.74^0.001'0.15e0 s303v0.81^0.001'0.05e0 s594v0.59^0.001'0.02e0}\n!b120\n!t[Sonaja study]\nuJMA o110\n\n# Four roles of one family.\ndrum=(0k110,w'0.15v3.6 0.5k110,w'0.14v3.2 1k110,w'0.15v3.4 1.5k110,w'0.13v3)\nbass=(0s55v2.2'0.2e0011 0.5s55v1.8'0.18e0011 1s55v2.1'0.2e0011 1.5s82.5v1.8'0.18e0011)\nshaker=(0k294,w'0.12v1.5 0.25k294,w'0.1v1.2 0.5k294,w'0.12v1.4 0.75k294,w'0.1v1.1\n        1k294,w'0.12v1.5 1.25k294,w'0.1v1.2 1.5k294,w'0.12v1.4 1.75k294,w'0.1v1.1)\nbells=(0.5k466'0.25v2.6r3 1.25k554'0.22v2.4r3 1.75k622'0.25v2.3r3)\nbellsB=(0.5k466'0.3v2.6 1k554'0.25v2.4 1.5k740'0.25v2.3 1.75k622'0.25v2.2)\nhigh=(0k880,g'0.5v1.6r5 0.5k1109,g'0.45v1.4r5 1k1319,g'0.4v1.3r5 1.5k1109,g'0.45v1.4r5)\n# The full shake for the break.\nshake=(0k466'1.1v2.8 0.045k554'1v2.6 0.09k622'0.9v2.4 0.13k466'1v2.5\n       0.165k740'0.8v2.2 0.2k622'0.9v2.4 0.235k554'1v2.3 0.265k466'1.1v2.6)\n# Pad with FM shimmer.\npad=({s220:s110i1.5v0'2>0.6'10>0'2e0r6\n      s275:s137.5i1.2v0'2>0.5'10>0'2e0r6\n      s330:s165i1.4v0'2>0.45'10>0'2e0r6})\n\n;intro\n(drum)2\n(bells)2\n0k110,w'0.15v3.6d0.25r4\n0.5k466'0.8v2.4d0.25r4\n\n;groove\n(drum)4\n(bass)4\n(shaker)4\n(bells)4\n\n;break\n(shake)4\n0.5(shake)4\n(pad)\n\n;climax\n(drum)4\n(bass)4\n(shaker)4\n(bellsB)4\n(high)4\n(pad)\n\n;outro\ndrum\n0.25k110,w'0.15v3.4\n0.5k466'2.4v2.6r7\n1k740'2v2.4r7\n1.5{0k880,g'2v2r7\n     0.1k1109,g'1.8v1.8r7}\n",
    "category": "Physical models",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "18-gt · classical guitar",
    "detail": "physical model · harmonic string modes / pluck position bridge→soundhole / nylon / strummed chords",
    "file": "orchestral/06-plunged/18-gt.syn",
    "code": "# 18-gt · classical guitar\n#\n# A plucked string is a modal body. Its modes are HARMONIC (f0, 2·f0, 3·f0 …)\n# and the pluck excites mode n with |sin(n·π·x)| / n², where x is the pluck\n# position — 0 is the bridge, 1 is the nut. Near the bridge the low partials\n# weaken and the attack turns bright (sul ponticello); near the soundhole it\n# rounds out. Higher modes die as n^-1.35 of the gate, so the written gate is\n# the T60 of the fundamental, exactly as in the webTar guitar model this comes\n# from. `n` is nylon, `t` is steel.\n#\n# The instrument is a sound function: gt<f0>,<pluck position>, then the usual\n# suffix (gate, velocity, reverb, pan …). The 82.41 default is the low E.\ngt=k$(82.41),12,$(0.2),n\n#\n# THE DISCRETE VERSION of one plucked string, with no modal body at all:\n# one sine per mode and one exponential T60 per sine (^ is the exponential\n# direction), e.g. for 82.41 Hz at x = 0.2 with a 3 s gate:\n#   {s82.41v0.42^0.001'3e0 s164.8v0.17^0.001'1.17e0 s247.2v0.08^0.001'0.69e0\n#    s329.6v0.03^0.001'0.48e0 s412.1v0.02^0.001'0.36e0 s494.5v0.01^0.001'0.29e0}\n!b72\n;pluck-position\ngt82.41,0.08'3v4r6\n1.1gt82.41,0.2'3v4r6\n2.2gt82.41,0.5'3v4r6\n;open-strings\n0gt82.41,0.2'3.5v4r5\n0.35gt110,0.2'3.5v3.9r5\n0.7gt146.83,0.2'3.5v3.8r5\n1.05gt196,0.2'3.5v3.7r5\n1.4gt246.94,0.2'3.5v3.6r5\n1.75gt329.63,0.2'3.5v3.6r5\n;strum\nk[c am7 dm7 g7 c],12,0.2,n'strum.03'2v4r5\n;melody\n0gt329.63,0.25'1.4v4r5\n0.7gt392,0.25'1.4v3.8r5\n1.4gt440,0.2'1.4v3.8r5\n2.1gt392,0.2'1.4v3.7r5\n2.8gt329.63,0.2'1.8v3.9r5\n;ponticello\nk[c am7],12,0.06,n'strum.02'2v4r5\n2.5k[c am7],12,0.35,n'strum.02'2v4r5\n",
    "category": "Instruments",
    "group": "06 plunged",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "19-vl · violin",
    "detail": "bow-contact harmonic law / sul ponticello ↔ sul tasto / arco and pizz / marked phrase",
    "file": "orchestral/20-string/19-vl.syn",
    "code": "# 19-vl · violin — one body, two excitations, one contact point\n#\n#   vn   arco: one oscillator carries the bow-contact harmonic law\n#        |sin(n·π·β)| / n, where β is where the bow touches the string\n#        (0 = bridge … 1 = fingerboard), through a small body-resonance bank\n#        (≈280 / 460 / 2800 Hz). The written gate holds the note.\n#   vnp  pizz: the modal plucked string from 18-gt, nylon family.\n#\n# The parameter you actually play is β:\n#   β ≈ 0.06  sul ponticello — bright, metallic\n#   β ≈ 0.20  ordinario\n#   β ≈ 0.42  sul tasto — dark and hollow (0.5 has a node on every even harmonic)\n#\n# THE DISCRETE VERSION of an arco note, with no bowed body at all: a hand-built\n# harmonic series on a sine oscillator, held by an ADSR:\n#   {s196v0.11'2.4e1454 s392v0.10'2.4e1454 s588v0.09'2.4e1454 s784v0.08'2.4e1454}\n#\n# A line whose atom carries _ goes to the Score pod (s_ / vn_ / k_); the rest\n# stay in the event stream only. The marker sits between atom and arguments,\n# exactly like l_ marks a lyric for captions.\nvn=k$(196),16,$(0.2),r\nvnp=k$(196),12,$(0.2),n\n!b72\n;ordinario\nvn196,0.2'2.4v4r4\nvn294,0.2'2.4v3.8r4\nvn392,0.2'2v3.8r4\n;ponticello\nvn196,0.06'2.4v4r4\nvn294,0.06'2.4v3.8r4\n;sul-tasto\nvn196,0.42'2.4v4r4\nvn294,0.42'2.4v3.8r4\n;pizz\n0vnp196,0.2'1.2v4r5\n0.6vnp247,0.2'1.2v3.9r5\n1.2vnp294,0.2'1.2v3.8r5\n;phrase\nvn_196,0.2'1.2v4r4\n0.6vn_220,0.2'1.2v3.9r4\n1.2vn_247,0.2'1.2v3.9r4\n1.8vn_294,0.2'2.4v4r4\n2.4vnp_196,0.2'1.6v4r5\n",
    "category": "Instruments",
    "group": "20 string",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "Bandoneon · sample instrument",
    "detail": "05 free reeds / sample instrument / alias ban / register variabilities / p–mf–f dynamics / unique mechanical sounds",
    "file": "orchestral/05-free-reeds/bandoneon/bandoneon.syn",
    "code": "# BANDONEON · 05 free reeds / sample instrument / alias ban\n# instrument.json is the folder's source of truth; this study shows the syntax.\n!b96\n\n;default\nban\n\n;<alias and target>\nbandoneon\nban220\n\n;<registers, variabilities and dynamics>\nban[n4 c4 a4 f4]'n1\nban.oct[n4 c3 a3 f3]'n1\nban.oct.l[n4 c3 a3 f3]'n1\nban.tro[n4 c4 a4 f4]'n2\nban.trw[n4 c4]'n1\nban.trh[n4 c4]'n1\nban.jmp[n4 c4 a4]'n2\nban.rep[n4 c4 a4]'n2\nban.stacc[n4 c4 a4 f4]'n4\nban.sus[n4 c4 a4 f4]'n1\nban[n4 c4 a4 f4]v3\nban[n4 c4 a4 f4]v5\nban[n4 c4 a4 f4]v6\n\n;<stateful variabilities>\nban[n4 c4.oct a4.sus f4.stacc g4]'n2\n\n;<chords>\nban[c cm fm g7]'n1\n\n;<unique mechanical sounds>\nban.breath\nban.btn.l\nban.btn.r\nban.blow'2\nban.lija\nban.tacon\nban.vomito'3\n\n;<note durations and pitch classes>\n# Per-note durations persist until renewed; numeric values in this mode are seconds.\nban[n4 c6'n8 b4'n16 a4 g4 f#4.stacc'n8 a4.sus'n4 d4'n8 c4]\n# The same sample heads accept pitch classes and a talea clef with mixed time.\nban[pc 0 2 4 7 11]:[n 8 16 16 '1 0.25]\n",
    "category": "Instruments",
    "group": "05 free reeds",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "Choir · sample instrument",
    "detail": "10 vocal / sample instrument / alias cho / stateful vowels / chord articulations / volume dynamics",
    "file": "orchestral/10-vocal/choir/choir.syn",
    "code": "# CHOIR · 10 vocal / sample instrument / alias cho\n# instrument.json is the folder's source of truth; this study shows the syntax.\n!b96\n\n;default\nchoir\n\n;alias\ncho200\n\n;<vowel phrase>\ncho.oh [n c a f]'n1\n\n;<stateful vowels>\ncho[n4 c.ah d.oh f g a.ah]'n2\n\n;<chords with vowel articulation and a flat ninth>\nchoir[c cm fm.oh g.ah a.#9.oh]'n1\n\n;<volume dynamics, with layer selection and gain fallback>\ncho[n c e g]v3\ncho[n c e g]v7\n\n;<wildcard vowels>\ncho.?[n4 c f a]'n2\n",
    "category": "Instruments",
    "group": "10 vocal",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "Fuga y Misterio · Astor Piazzolla",
    "detail": "144 BPM / sujeto completo hasta el contrasujeto / bandoneón / versión completa + comprimida por unidad mínima",
    "file": "orchestral/05-free-reeds/bandoneon/Fuga-y-Misterio.syn",
    "code": "# Fuga y Misterio — Astor Piazzolla\n!b144\n!t[Fuga y Misterio · Astor Piazzolla]\n\n{\nban.breath 0.4ban.lija 1ban.breath'0.5\n;<c1 anacrusa>\nban[n4 b3.stacc]:n8 ;<c2>\nban[pc 43 4.stacc 6.stacc 7.sus 6 7.stacc 9.stacc]:n8 ;<c3>\nban[pc t e ++0 t e ~ +e.stacc]:[n 8 8 16 16 8/3 8 8] ;<c4>\nban[pc ++4'n8 ++2 ++0.stacc +e.stacc t.sus 7 6'n16 4 6'n4] ;<c5>\nban[pc ~ 5676ee +e.stacc)2]:[n 8 16 16 16 16 16 16 4 8] ;<c6>\nban[pc5 +2'n8 +0'n16 e 9'n8 8.stacc'n4 e.sus'n8 -5 -4] ;<c7>\nban[pc 989e ++0 ~ 9e9e]:[n 8 8 16 16 4 8 16 16 16 16] ;<c8>\nban[pc ++0'n8 e'n16 9 7'n8 6.stacc'n4 9.sus'n8 2 0] ;<c9>\nban[pc 7679et e)6]:[n 8 8 16 16 16/3 16 16 16 16 16 16 16] ;<c10>\nban[pc e9764)2]:[n 8 16 16 8 4 8 16 16 16 16] ;\nban[pc t9764)2]:[n 8 16 16 8 4 8 16 16 16 16] ;\nban[pc 97643)2]:[n 8 16 16 8 4 8 16 16 16 16] ;\nban[pc 43467679te]:n16 ;\n}r4\n\n# Versión comprimida — cabecera única, unidad mínima y agrupamientos\n# 'n4 / 'n2 / 'n4. reemplazan solo la nota anterior; después vuelve a :n8.\n# ~~ son dos silencios; [te][ee] son dos subdivisiones consecutivas.\n# 34.stacc equivale a 3 4.stacc.\n;<versión comprimida>\n{ban_[pc[-e.stacc]:n8[4.sus 34.stacc 67.sus 67.stacc 9]:n8[t.sus e[++0 t]e'n4.~+e.stacc]:n8[++4.sus ++2 ++0.stacc +e t.sus 7[64]6]:n8[~[56][76][ee]+e.stacc'n4 +e]:n8[++2.sus[++0 +e]+9 +8.stacc~+e.sus 54]:n8[98[9e]++0~~[9e][9e]]:n8[++0[e9]76.stacc~9.sus 20]:n8[76[79]e~[te][ee][ee]]:n8[e[97]64~e[97][64]]:n8[t[97]64v'n4 t[97][64]]:n8[9[76]43v'n4 9[76][43]]:n8[43467679te]:n16]}r4\n",
    "category": "Instruments",
    "group": "05 free reeds",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "Piano · sample instrument",
    "detail": "04 keyboard / sample instrument / alias pno / pad chords / sample note list",
    "file": "orchestral/04-keyboard/piano/piano.syn",
    "code": "# PIANO · 04 keyboard / sample instrument / alias pno\n# instrument.json is the folder's source of truth; this study shows the syntax.\n!b100\n\n;default\npiano\n\n;alias\npno200\n\n;chords\npno[c c c7+ f g7]\n\n;arpeggio\npno[c c c7+ f g7]'arp5l\n\n;notes\npno[n4 c d e f g a]'n2\n",
    "category": "Instruments",
    "group": "04 keyboard",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "Cinema · yellow lyric subtitles",
    "detail": "l_ / synchronized verse cues / raw-to-vocoder w blend",
    "file": "lyrics/04-Cinema.syn",
    "code": "# CINEMA / l_ adds synchronized yellow subtitles; l keeps the voice without subtitles.\n# One full verse cue per sounding phrase. No inferred word or phoneme alignment.\n# w0 = raw voice; w9 = vocoder; w2>8 traverses the complete verse.\n!b100\nl_[The future enters through a door made of light.]:a[110 165 220 165 147 196 165 110]w2>8v4'n2r3\n;\nl_[And leaves a little music in the walls.]:s[220 196 165 147 165 147 123.5 110]w7>1v4'n2r4\n",
    "category": "Lyrics & voice",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "Gregorian · Kyrie (approximation)",
    "detail": "D dorian chant / y[] vowels, noise consonants, breath / cathedral bus reverb",
    "file": "lyrics/05-Gregorian-Kyrie.syn",
    "code": "# GREGORIAN · KYRIE · a synth approximation\n#\n# A free modal chant in D dorian, not a transcription. Three honest layers:\n#   vowels   y[vowel]pitch — the formant singing voice (Vocal tract study 10)\n#   consonants filtered noise bursts: kb k, rb r, sb s, tb t, mb m, bb b/v\n#   breath    a filtered noise inhale between phrases\n# The cathedral is a shared bus with reverb r8. !vg shows the 44-tube tract\n# following each vowel on the playhead.\n!b60\n!vg\nkb=n1'0.035e0131fh2200v2.2\nrb=n1'0.03e0131fh1400v1.4\nsb=n1'0.05e0131fh6200v1.8\ntb=n1'0.025e0131fh3000v1.8\nmb=n1'0.05e0121fb520,2v1.2\nbb=n1'0.04e0121fb800,2v1.1\nbr=n1'0.4e0121fh900v1.1r6\n\n;kyrie\n{0kb 0.04y[i]146.83'0.55r5 0.62rb 0.66y[i]146.83'0.5 1.24kb 1.28y[e]164.81'0.6 1.9y[e]146.83'0.55 2.55rb 2.59y[e]174.61'0.6 3.2y[i]164.81'0.7 4sb 4.04y[o]146.83'1.7}r8\n\n;christe\n{0br 0.5kb 0.54y[i]174.61'0.55 1.15sb 1.18tb 1.21y[e]164.81'0.5 1.75y[e]146.83'0.55 2.4rb 2.44y[e]174.61'0.6 3.1y[i]164.81'0.7 3.85sb 3.89y[o]146.83'1.9}r8\n\n;kyrie-final\n{0br 0.5kb 0.54y[i]146.83'0.55 1.12rb 1.16y[i]146.83'0.5 1.74kb 1.78y[e]164.81'0.6 2.4y[e]146.83'0.55 3.05rb 3.09y[e]174.61'0.6 3.7y[i]164.81'0.75 4.5sb 4.54y[o]146.83'2.4}r8\n",
    "category": "Lyrics & voice",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "Singing · continuous verse",
    "detail": "One verse across a tuned carrier melody / vocoder",
    "file": "lyrics/02-Singing.syn",
    "code": "# SINGING / one continuous phrase, independent melodic prosody.\n# The text flows once across the full melody; notes do not imply word boundaries.\n# s / t / a / q select harmonic carrier banks. s is a harmonic sine bank.\n# 'n4 is each melodic cell, so eight cells span four seconds at 120 BPM.\n# Effects follow the vocoder; parentheses still create shared effect buses.\n!b120  uDOR o110\nl[the trees are singing and the forest keeps on growing]:s[n 1 3 5 8 7 5 3 1]v4'n4r4p-0.3>0.3\n",
    "category": "Lyrics & voice",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "Voice · first verse",
    "detail": "Local Kokoro / literal text / timed phrase / effects",
    "file": "lyrics/01-Voice.syn",
    "code": "# VOICE / Kokoro af_heart / local English prototype.\n# First Play downloads the local model (~95 MB); the worker renders before transport starts.\n# The whole phrase is fitted to its gate. No text is transmitted; Stop cancels preparation.\n# Omit '4 for a deterministic duration estimated from the word count.\nl[this is a verse of my first song]v4'4r2\n",
    "category": "Lyrics & voice",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "Written prosody · word by word",
    "detail": "Exact word or syllable gates / musical figures / relative waits",
    "file": "lyrics/03-Written-prosody.syn",
    "code": "# WRITTEN PROSODY / manual syllable / word attacks using existing events.\n# ; advances to the next event. A newline alone means parallel music.\n# Tiny gates compress speech by resampling; use longer gates for intelligibility.\n# Each l[] is synthesized separately here, with an exact written onset and gate.\n!b80\nl[this]:a220v4'n8 ;\nl[is]:a247v3'n16 ;\nl[the]:a262v3'n16 ;\nl[first]:a330v4'n4 ;\nl[sy]:a294v4'n8 ;\nl[llable]:a220v3'n4r3\n",
    "category": "Lyrics & voice",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "01 · Talea & drums",
    "detail": "?[o-1] half-speed hi-hats (sometimes) / ?4[d0.24p-0.75] dub throws (sometimesBy)",
    "file": "conditional-randomness/01-Talea-and-drums.syn",
    "code": "# CONDITIONAL RANDOMNESS · 01 TALEA & DRUMS / ?[...] sometimes / ?4[...] sometimesBy\n# ?[o-1] drops hi-hats an octave (0.5x speed) 50% of the time; ?4[...] triggers 40% per hit.\n# Watch each ?[...] block glow in the editor only on the steps where it fires!\n!b124\ns[[(hh)8]]:n8?[o-1]?2[p-0.7d0.12]v1.7p0.25\ns[bd sn.d.2 hh cb]'[(x [x. ?])2]?4[d0.24p-0.75]?2[o*1.5r5]v3.2\nt[n2 d d a g]'[X . x _]?3[o+1a f1100]v1.8e0142\n",
    "category": "Randomness",
    "group": "Conditional randomness"
  },
  {
    "name": "02 · Discrete notes",
    "detail": "[n4 ...] / [n ...] / [m ...] · per-note ?3[o+1a f1800r4] / ?2[.] / ?2[~] probability chains",
    "file": "conditional-randomness/02-Discrete-notes.syn",
    "code": "# CONDITIONAL RANDOMNESS · 02 DISCRETE NOTES / [n4 ...] [n ...] [m ...] + 'n3 triplets\n# Independent per-note probability chains: timbre swap, octave leaps, staccato (.) and rests (~).\n!b116\ns[n4 c d f g a +c]:n4?3[o+1a f1800r4]?2[.]v5.6p-0.25e0142r6\nt[m [(60 62 65 67 69)2]]:n.5?4[o-1d0.34p0.65]?2[~]v5.35r3e0132r6\na[n d2 a2 c3 f2]:n2?3[o+1f1>8h3d.1]v5.1f450r2r6\n",
    "category": "Randomness",
    "group": "Conditional randomness"
  },
  {
    "name": "03 · Harmonic chords",
    "detail": "Intact pad Talea chords ?4[o+1r6,9] + cycle-level (…)?4[o-1fh380h4] (someCyclesBy)",
    "file": "conditional-randomness/03-Harmonic-chords.syn",
    "code": "# CONDITIONAL RANDOMNESS · 03 HARMONIC CHORDS / intact pad Talea + cycle-level (…)?4[...]\n# Simultaneous chord voices share one roll so harmonies transpose and filter as an intact block.\n# Wrapping a progression in (…)?4[...] applies one shared decision per full cycle (someCyclesBy).\n!b96\ns[c/d fm7 bb7+ eb6]'[x . X _]?4[o+1r6,9]?3[f[a o u]]v1.15p-0.15\n(t[cm9 ab7+ fm9 g7+9]'pad'2v0.85r4p0.2)?4[o-1fh380h4]\ns[n2 d f bb eb]:n1?3[o+1d0.5]v1.1e0264\n",
    "category": "Randomness",
    "group": "Conditional randomness"
  },
  {
    "name": "04 · Experimental electronics",
    "detail": "Conditional FM fracture, sample cross-vocoder :a110w8 & Karplus waveguide octave jumps",
    "file": "conditional-randomness/04-Experimental-electronics.syn",
    "code": "# CONDITIONAL RANDOMNESS · 04 EXPERIMENTAL ELECTRONICS / FM fracture, vocoder & waveguide\n# Chained ?N[...] blocks mutate FM topology, cross-vocode drums (:a110w8), inject 14ms comb delays,\n# and transpose a nonlinear Karplus feedback waveguide ({...}d0.013g0.95) by +1 octave on 50% of loops.\n!b132\na[55 82.5 110 146.8]'[(x [x. ?])2]:s27.5i2?4[:q192.5i12d0.014p-0.8]?3[fb1500,14h8]v1.45\ns[bd sn cb hh]:n16?3[:a110w8r5]?4[o*0.5d0.022p0.7]?2[~]v2.3\n({n1v0.03'0.02e0}d0.013g0.95f6x0.4v1.05'1.8)?[o+1]\n",
    "category": "Randomness",
    "group": "Conditional randomness"
  },
  {
    "name": "Mutable timbre",
    "detail": "Seeded choice per node · ?[s a]",
    "file": "Mutable-timbre.syn",
    "code": "# MUTABLE TIMBRE\n# ?165 chooses among s/t/a/q for each generated note.\n# ?[s a]165 restricts choices to sine and sawtooth.\n# Choices renew per loop. Same seed + loop count = same realization.\n# Timbre choice selects an atom; it does not morph waveforms over time.\n!vc\nS N32 U0.08 D1.1\n?[s a]165v3e0254'0.22\n",
    "category": "Randomness"
  },
  {
    "name": "Questions inside cells",
    "detail": "Random pitch / time / chopper · nested rhythm",
    "file": "Questions-in-cells.syn",
    "code": "# Spaces subdivide rhythmic cells. Commas and spaces separate exact alternatives; colons delimit random intervals.\n# Random time is sampled per ROOT cell; children subdivide that sampled duration.\n# Articulated, each event gets its own timbre/envelope; a group marked ( … )_\n# holds one gesture for the phrase.\n!b100\ns[[300 ?] [400 500]]v1e0254:?[0.1:1]p-0.5\n?[300 [400 500]]v0.7e0254:n8p0.5\na[300 [400 500]]h?v0.3e0254:n8f5\n# Other valid forms: s?[300:400]  s[n 1 ? 3 ?[2:5]]  h?[0.1:3]\n",
    "category": "Randomness"
  },
  {
    "name": "Random · exact choices and ranges",
    "detail": "Space = comma / colon = continuous / frequency, time and controls",
    "file": "Random-choices.syn",
    "code": "# EXACT CHOICES / try one active line at a time, Loop ON.\n# Space = comma. Only 100, 200 or 400 Hz, never values between.\ns?[100 200 400]v2e0254'0.3\n# s?[110,880]v2e0254'0.3\n# s?[110:880]v2e0254'0.3    # continuous logarithmic Hz interval\n# s?[110:]v2e0254'0.3       # 110 to default 1760 Hz\n# s?[:880]v2e0254'0.3       # default 55 to 880 Hz\n#  s[300 400 500]v2e0254'?[0.1,1]  # each cell: exactly .1 or 1 second\n# s220v?[1 3 5]p?[-1 0 1]h?[0.1:3]'1\n",
    "category": "Randomness"
  },
  {
    "name": "Random questions",
    "detail": "s? pitch · ?165 atom · ?? both",
    "file": "Random-pitch.syn",
    "code": "# RANDOM QUESTIONS\n# ?165 = random oscillator, fixed pitch; s? = sine, random pitch.\n# ?? = random oscillator and random pitch; renewed each score loop.\n# Frequency choices are log-uniform, 55..1760 Hz unless bounded.\n!vc\ns?[110:880]v2e0254'0.4\n0.5?[s a]?[220:660]v2e0254'0.4\n1??v2e0254'0.4\n",
    "category": "Randomness"
  },
  {
    "name": "Random sweeps",
    "detail": "??>? · random pitch endpoints / pan / gate · chopper",
    "file": "Random-sweeps.syn",
    "code": "# RANDOM SWEEPS / independent timbre, pitch endpoints, pan endpoints and duration.\n# Implicit sweep times follow each newly sampled gate.\n# h.1 also gates the body's visibility in FOLD.\n!vc\n??>?v2e0254p?>?h.1'?[0.3:2]\n\n# Fixed sine, bounded upward sweep and left-to-right pan:\n# s?[110:220]>?[440:880]v2e0254p?[-1:0]>?[0:1]'?[0.5:3]\n# With independent 4-second pan: ??>?p?>?'4v2e0254'?\n",
    "category": "Randomness"
  },
  {
    "name": "Random time",
    "detail": "s? pitch · '? duration · new phrase span per loop",
    "file": "Random-time.syn",
    "code": "# RANDOM TIME / independent random pitch and duration.\n# '? = uniform 0.1–2 seconds, resampled at every loop.\n# Loop length follows the sampled duration, without maximum-length padding.\ns?[110:880]v2e0254'?\n\n# Bounded version: s?[110:880]v2e0254'?[0.05:0.8]\n# Random timbre too: ??v2e0254'?[0.1:1.2]\n# Finite phrase: (s?[110:880]v2e0254'?[0.1:0.8])8\n# Duration changes the note gate; other parameter sweep times stay independent.\n",
    "category": "Randomness"
  },
  {
    "name": "Continuous · threshold memory",
    "detail": "Pink+.3 White / cleanclip / stereo fold / d before g / FreeVerb",
    "file": "hybrid-systems/05-Continuous-threshold.syn",
    "code": "# CONTINUOUS THRESHOLD\n# Living $drive owns one continuous process; recipes would fork state per reader.\n# Excitation: Pink + .3 White (n2/n1 taps), * noiseAmt/.LFNoise2-ish depth.\n# cleanclip = SC parallel clean+hard-clip; s0 hears formulas as audio.\n# Stereo: L = $gl, R = fold(1.6*delay($gl,.011)) — SC dryR path.\n# {…}d.12g.55: predelay → sum → tanh(±4) → one-block return (SC LocalIn style);\n#   LP f, when written, colours the wet after tanh — never softens the loop.\n# FreeVerb wraps glitch + sub. Loop OFF. Open !vsystems while playing.\n\n!t[Continuous · threshold memory]\n\npink=(n2v0e0'24)\nwhite=(n1v0e0'24)\npink\nwhite\n\n$drive=[=.5+.3sin(tau*.35*$t)+.12n(.07,1)]\n$mode=[=step($drive-.5)]\n$hit=[=pulse(cross($drive,.5),.08)]\n$blend=[=settle(1-$mode,.08+.25*$mode)]\n$duck=[=1-.45decay2($hit,.01,.25)]\n$exc=[=($pink+.3*$white)*.7*(.4+.6*(.5+.5*n(.15,2)))]\n$gl=[=cleanclip(bp($exc,700,4)*$blend+bp($exc,3200,1.11)*(1-$blend),$mode)]\n\n!vsystems\n\n{\n  {s0v0:[=$gl],6e0'24}d.12g.55\n  s0p-1v0:[=$gl],5e0'24\n  s0p1v0:[=fold(1.6*delay($gl,.011),-1,1)],5e0'24\n  s48f80v0:[=(1-$mode)*$duck],2.5e0'24\n}r3.15,0.85,0.30,0.7v5\n",
    "category": "Hybrid systems",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "Emergent · delay organisms",
    "detail": "shared climate / three glitch instances / G+H / fold+x / illogical rooms",
    "file": "hybrid-systems/07-Emergent-delay-organisms.syn",
    "code": "# EMERGENT · DELAY ORGANISMS\n# Several syNo instances of the threshold/delay graph share one climate ($sky)\n# and one Pink+.3 White bed, then diverge: different thresholds, BPFs, cleanclip\n# regimes, feed-forward (sum→tanh→block) vs in-loop delay, stereo fold, growth and distortion.\n# The more crossed the routing, the less “logical” the circuit — listen for\n# emergent beating, ducked growth and rooms that refuse to settle.\n# Loop ON (~3.5 min cycle with G/H; Stop anytime). Open !vsystems. Seed 3181.\n\n!t[Emergent · delay organisms]\n!b72\n\npink=(n2v0e0'32)\nwhite=(n1v0e0'32)\npink\nwhite\n\n# One living climate; crossings are weather, not a score.\n$sky=[=.5+.22sin(tau*.09*$t)+.18n(.06,1)]\n$storm=[=pulse(cross($sky,.5),.1)]\n$a=[=step($sky-.4)]\n$b=[=step($sky-.55)]\n$c=[=settle(1-step($sky-.48),.06+.22*step($sky-.48))]\n$exc=[=($pink+.3*$white)*.65*(.35+.65*(.5+.5*n(.13,2)))]\n\n# Three glitch organisms — same bed, incompatible ears.\n$glA=[=cleanclip(bp($exc,620,5)*$c+bp($exc,2800,1.2)*(1-$c),$a)]\n$glB=[=cleanclip(bp($exc,940,3.2)*$c+bp($exc,4200,.85)*(1-$c),$b)]\n$glC=[=fold(1.35*delay(cleanclip(bp($exc,180,1.1)*tanh($exc*1.8),$a),.073),-1,1)]\n\n!vsystems\n\n# Diffuse garden: A predelay+fold, B delay-inside-loop, C long predelay+clip drive.\n{\n  {s0v0:[=$glA],5e0'32}d.09g.64\n  s0p-1v0:[=$glA],4e0'32\n  s0p1v0:[=fold(1.6*delay($glA,.011),-1,1)],4e0'32\n\n  {s0v0:[=$glB],4.5e0'32}g.5d.17\n\n  {s0v0:[=$glC],5e0'32x7,2}d.29g.38\n}r3.4,0.87,0.24,0.6v4\n\n# Growth that only blooms when the sky crosses — short spores, then silence.\nG234@gov(\n  s?[90:360]v0:[=.35+.65*$storm],2.2e0253'0.07p?[-1:1]\n)\n\n# Apical drones: slow, distorted, ducked by organism A (illogical dependence).\nH321(\n  a49:s12.25i1.6>4v0:[=(1-$a)*.85],2e0'32x5,3\n  0.4a73:s18i.8>3v0:[=(1-$a)*.5],1.6e0'32x6,1\n)\n\n# Sub sediment — three regimes argue under the garden.\ns33f55v0:[=(1-$a)*$c],2.2e0'32\ns47f68v0:[=(1-$b)*.75],1.9e0'32\ns58f82v0:[=$b*(1-$c)],1.4e0'32\n\n# A second, quieter room that only hears the folded C organism (misrouted wet).\n{s0v0:[=fold(1.2*delay($glC,.041),-1,1)],3e0'32}r2.8,0.9,0.2,0.55v2.5\n",
    "category": "Hybrid systems",
    "loop": true,
    "seed": 3181
  },
  {
    "name": "Holographic degeneration · Trombini",
    "detail": "parameterDegeneration_Holographic / two banks + degeneration / FM·Dust·Latch / comb+3 allpass / Formlet voice / 28 controls",
    "file": "hybrid-systems/10-Holographic-degeneration.syn",
    "code": "# HOLOGRAPHIC DEGENERATION · Trombini\n# syNo reading of the SuperCollider SynthDef `parameterDegeneration_Holographic`\n# (glitch-systems / 01-unstable-systems / 03-parameter-degeneration / 05). The largest patch\n# of the set: 29 UGen kinds, two parameter banks crossfaded by a threshold regime.\n# SC reference: tools/hybrid-systems/holographic-reference.scd (NRT, 48 s). Same 48 s from syNo:\n#   20–60 Hz 66.5 % (SC) / 66.5 %, 60–200 Hz 31.9 / 29.8 %, L/R corr −.295 / −.273,\n#   centroid 72 / 91 Hz, peak .399 / .060 (= .40 × syNo's .16 headroom).\n# Seed 3181. Loop ON (one living Synth window). !vsystems shows the network.\n# Live: every SynthDef argument that a formula reads is a control. ⌃C console:\n#   degeneration.8 · switchRate.9'n1 · dustRate40 gateRate30 latchDepth1 · Tab completes\n#   or the #> presets at the end (Shift-Enter one line, ⌘↵ a block).\n#   reverbMix/roomSize/damp/amp are bus numbers: edit them in the score.\n#\n# Mapped blocks (SC → syNo):\n#   1 SinOsc.kr(switchRate).range(.2,.8)+LFNoise1(.06).range(±.1) → $parameter\n#     delta/regime/Trig1 → Y950 location $regime, pulse(cross($regime,.5),.08) inside $low;\n#     degeneration math, Lag(lagTime) → $deg (settle = 60 dB Lag)\n#   2–3 src* LFNoise banks vs deg* parameter.range, blended by $deg → mix(n(…)[lo:hi],$parameter[lo:hi],$deg)\n#     (x[lo:hi] is SC's .range: bipolar linlin -1..1 → lo..hi, also on a sum)\n#   4 FM: SinOsc(car + SinOsc(car·paramRatio.range(1,4))·fmIndex·paramIndex.range(.2,4)·car·.5) → $fm\n#   5 Dust.kr → dust (seeded, heights 0..1); Decay2.kr → decay2sc; Latch.kr → hold; LFPulse.kr → step(osc)\n#   6 CombC → comb, 3 × AllpassC → allpass ($ap1 $ap2, third inline in $bus)\n#   7 Saw ±detune + FreqShift(SinOsc 2f) → saw + osc(2f+shift): a shift of a pure sine is\n#     that sine moved by the shift, exactly; CombC(1/f, 4 s) → comb; LFNoise2 env → $droneEnv\n#   8 Formlet bank 700/1200/2600 → the recipe formant($1), three instances\n#   9 Pink+.3 White → BPF 2400 RQ .6 → bp(...,2400,1.667) · noiseAmt\n#   10 sub osc(subFreq·(1+.5D)) → lp 80+60D · env · (1−D) · Decay2(K2A(Trig1)) duck → $low (with 9;\n#      a formula reads at most 8 sources, so noise+sub share one)\n#   11 clean·(1−D·dist·.3) + clip(·(1+D·dist·3),±.9) → inside $img (distAmt 1.2, beyond cleanclip's 0–1)\n#   12 Pan2 + mid/side → $img. In the SynthDef panR = Pan2(x,−pos)[1] equals panL exactly\n#      (sin((1−p)π/4) = cos((1+p)π/4)), so side = 0: the image is mono, moved by\n#      cos((pos+1)π/4)·(1−msRot·msDepth). Stereo comes from the drone and the 11 ms R comb.\n#   13 dryR += DelayC(.011); scopeR fold(1.6·); pre-delay → delay(·,$preDelay) on the wet copies;\n#      FreeVerb2 mix 1 room .96 damp .22, LPF 7500 → r9,0.96,0.22,0.85f7500\n#   14 LeakDC(.995) = .995·(x − one-pole lp) → hp(·,38) on each output (after the R fold; the\n#      wet copies are linear, so before the reverb is the same). Without it the comb's DC gain\n#      (fb≈.996 → ×250) turns each Latch stall into slow drift that drives the limiter.\n#      dry·(1−.55) → v4.05; wet·.55·.85 → v4.95; Limiter .95 → l.152; amp .42 → v3.78\n#\n# Known gaps (not sample-identical):\n#   · fmRatio is an argument the SynthDef never reads: not a control here\n#   · room/damp do not follow D (+.04/−.06 in SC); syNo master compressor follows\n#   · Saw is naive (SC band-limited); CombC/AllpassC interpolate linearly, not cubic\n#   · LPF/BPF/Pink algorithms differ (lp is one-pole); Latch samples at audio, not control rate\n\n!t[Holographic degeneration · Trombini]\n\npink=(n2v0e0'48)\nwhite=(n1v0e0'48)\npink\nwhite\n\n# SynthDef arguments read by formulas: controls (.set keeps every DSP state).\n$switchRate=[=.28]\n$degeneration=[=0]\n$fmCarrier=[=110]\n$fmIndex=[=1.4]\n$dustRate=[=14]\n$latchDepth=[=.85]\n$gateRate=[=18]\n$noiseAmt=[=.28]\n$combFreq=[=220]\n$combDecay=[=3]\n$combMix=[=.5]\n$allpassFreq=[=1200]\n$allpassDecay=[=.8]\n$droneFreq=[=55]\n$droneLevel=[=.35]\n$droneDetune=[=.012]\n$freqShiftL=[=.7]\n$freqShiftR=[=1.3]\n$voiceFreq=[=330]\n$voiceLevel=[=.22]\n$voiceFormletDecay=[=.22]\n$subFreq=[=40]\n$subLevel=[=.22]\n$distAmt=[=1.2]\n$preDelay=[=.07]\n$rotateRate=[=.04]\n$msRotateRate=[=.015]\n$msDepth=[=.85]\n\n# 1 · threshold → one regime location (Y950 = SC's bare .5 threshold, made explicit:\n#     hysteresis ±.01, 80 ms refractory, fixed threshold). D = $deg, the degeneration blend.\n$parameter=[=osc($switchRate)[.2:.8]+.1n(.06,1)]\n$regime=[=Y950($parameter)]\n$deg=[=settle(mix((1-$degeneration)*$degeneration,1,$regime),.08+.3*$regime)]\n\n# 2–3 · each bank pair: mix(independent LFNoise range, degenerated parameter range, D)\n# 4 · FM pair, ratio and index from the blended banks\n$fm=[=osc($fmCarrier+osc($fmCarrier*mix(n(.05,1)[1:3],$parameter[1.2:3],$deg)[1:4])*$fmIndex*mix(n(.09,2)[.2:3],$parameter[.4:3],$deg)[.2:4]*$fmCarrier*.5)]\n\n# 5 · glitch engine: Dust → Decay2 · Latch stall · LFPulse gate\n$trig=[=dust(clip($dustRate*mix(n(.11,1)[.2:2.5],$parameter[.3:2],$deg)[.2:3],.5,60))]\n$glitch=[=mix($fm,hold($fm,$trig),decay2sc($trig,.001,.05)*$latchDepth)*(.1+.9*step(osc(clip($gateRate*mix(n(.13,1)[.5:3],$parameter[.6:2],$deg)[.5:3],.5,60))))]\n\n# 6 · comb + allpass dispersion\n$combSig=[=mix($glitch,comb($glitch,clip(1/($combFreq*mix(n(.04,2)[.5:2],$parameter[.6:1.8],$deg)[.5:2]),.002,.05),$combDecay*n(.08,2)[.5:1.6]*mix(n(.03,2)[.6:1.6],$parameter[.7:1.4],$deg)),$combMix)]\n$ap1=[=allpass($combSig,1/$allpassFreq,$allpassDecay)]\n$ap2=[=allpass($ap1,1/($allpassFreq*1.7),$allpassDecay)]\n\n# 8 · synthetic voice: one formant organism (a recipe; $1 = formant Hz), three instances\npVoice=[=mix(n(.07,1)[.4:2.2],$parameter[.5:2],$deg)]\nformant=[=formlet(.4*saw($voiceFreq*pVoice[.5:2])+.05*$pink,$1*pVoice[.7:1.3],.003,$voiceFormletDecay)]\n$voice=[=(formant(700)+formant(1200)+formant(2600))*.4*n(.05,2)[.2:1]*$voiceLevel]\n\n# 9–11 · noise, sub (ducked on each regime change), parallel saturation\n$low=[=bp($pink+.3*$white,2400,1.667)*$noiseAmt+lp(osc($subFreq*(1+.5*$deg)),80+60*$deg)*n(.06,2)[.5:1]*$subLevel*(1-$deg)*(1-.45*decay2sc(pulse(cross($regime,.5),.08),.01,.25))]\n$bus=[=.4*$ap1+.35*$ap2+.25*allpass($ap2,1/($allpassFreq*2.9),$allpassDecay)+$voice+$low]\n\n# 12 · Pan2 + mid/side (mono in the SynthDef, see header) and 7 · the drone envelope\n$img=[=($bus*(1-$deg*$distAmt*.3)+clip($bus*(1+$deg*$distAmt*3),-.9,.9))*cos(.7854*(osc($rotateRate)+1))*(1-osc($msRotateRate)*$msDepth)]\n$droneEnv=[=n(.03,2)[.4:1]]\n# 7 · one drone organism ($1 detune, $2 harmonic, $3 shift), an L and an R instance,\n#     each computed once and shared by the dry and pre-delayed wet outputs\ndrone=[=comb(.3*saw($droneFreq*(1+$1))+.3*osc($2*$droneFreq+$3),1/$droneFreq,4)*$droneEnv*$droneLevel]\n$droneL=[=drone($droneDetune,2,$freqShiftL)]\n$droneR=[=drone(-$droneDetune,2.01,$freqShiftR)]\n\n!vsystems\n# Curves only: !vplot[$parameter $regime $deg $trig]\n\n# 13–14 · dry L/R and the pre-delayed wet.\n{\n  {\n    s0p±1v0:[=hp(lr($img+$droneL,fold(1.6*(($img+$droneR)+delay($img+$droneR,.011)),-1,1)),38)],9e0'48\n  }v4.05\n  {\n    s0p±1v0:[=hp(delay(lr($img+$droneL,($img+$droneR)+delay($img+$droneR,.011)),$preDelay),38)],9e0'48\n  }r9,0.96,0.22,0.85f7500v4.95\n}l.152v3.78\n\n# Presets: Trombini's .set lines. Shift-Enter one line; ⌘↵ a block.\n# degeneration states\n#> degeneration0\n\n#> degeneration.4\n\n#> degeneration.8\n\n#> degeneration1\n\n# temporal scales\n#> switchRate.9\n\n#> switchRate.08\n\n# glitch density\n#> dustRate40 gateRate30 latchDepth1\n\n#> dustRate4 gateRate6 latchDepth.5\n\n# holographic projection\n#> allpassFreq700 allpassDecay1.2 preDelay.12\n\n#> combFreq440 combDecay6 combMix.7\n\n# drone rotation\n#> droneLevel.55 freqShiftL1.8 freqShiftR.4\n\n#> droneLevel.3 droneFreq66 freqShiftL.3 freqShiftR2.1\n\n# image motion\n#> msRotateRate.09 msDepth1\n\n#> msRotateRate.004 msDepth.6\n\n# ghostly voice\n#> voiceLevel.4 voiceFreq220 voiceFormletDecay.35\n\n# A slow collapse, as syNo writes time: independent → degenerated over two whole notes.\n#> degeneration0>1'n1; switchRate.28>.08'n1\n\n# Back to the SynthDef defaults (2 s glide):\n#> degeneration0'2 switchRate.28'2 dustRate14'2 gateRate18'2 latchDepth.85'2\n#> allpassFreq1200'2 allpassDecay.8'2 preDelay.07'2 combFreq220'2 combDecay3'2 combMix.5'2\n#> droneLevel.35'2 droneFreq55'2 freqShiftL.7'2 freqShiftR1.3'2 msRotateRate.015'2 msDepth.85'2\n#> voiceLevel.22'2 voiceFreq330'2 voiceFormletDecay.22'2\n",
    "category": "Hybrid systems",
    "loop": true,
    "seed": 3181
  },
  {
    "name": "NRT · listening stages",
    "detail": "seed 3181 / $exc+$gl / stereo wet / SC freeze companion",
    "file": "hybrid-systems/06-NRT-listening-stages.syn",
    "code": "# NRT LISTENING STAGES\n# Playable companion to the SC NRT freeze (seed 3181, 48 kHz, block 64):\n# tools/hybrid-systems/subfilter-reference.scd\n# tools/hybrid-systems/verify-subfilter.mjs\n# papers/hybrid-scores/results/2026-12-16-subfilter-nrt.json\n# Stem order: parameter · regimeB · switched · sub · delayMix · wet.\n# Excitation Pink+.3 White; stereo fold on wet. Not sample-identical to SC.\n# Loop OFF. Open !vsystems; audition sections with Cmd/Ctrl+] .\n\n!t[NRT · listening stages]\n\npink=(n2v0e0'8)\nwhite=(n1v0e0'8)\n\n$drive=[=.5+.3sin(tau*.35*$t)+.12n(.07,1)]\n$mode=[=step($drive-.5)]\n$hit=[=pulse(cross($drive,.5),.08)]\n$blend=[=settle(1-$mode,.08+.25*$mode)]\n$duck=[=1-.45decay2($hit,.01,.25)]\n$exc=[=($pink+.3*$white)*.7*(.4+.6*(.5+.5*n(.15,2)))]\n$gl=[=cleanclip(bp($exc,700,4)*$blend+bp($exc,3200,1.11)*(1-$blend),$mode)]\n\n!vsystems\n\n;<parameter>\ns220v0:[=$drive],1.5e0'8\n\n;<regime>\ns110v0:[=1-$mode],1.5e0'8\ns330v0:[=$blend],1.5e0'8\n\n;<switched>\npink\nwhite\ns0v0:[=$gl],6e0'8\n\n;<sub>\ns48f80v0:[=(1-$mode)*$duck],2.5e0'8\n\n;<delay>\npink\nwhite\n{s0v0:[=$gl],6e0'8}d.12g.55\n\n;<wet>\npink\nwhite\n{\n  {s0v0:[=$gl],6e0'8}d.12g.55\n  s0p-1v0:[=$gl],5e0'8\n  s0p1v0:[=fold(1.6*delay($gl,.011),-1,1)],5e0'8\n  s48f80v0:[=(1-$mode)*$duck],2.5e0'8\n}r3.15,0.85,0.30,0.7v5\n",
    "category": "Hybrid systems",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "SubFilterSwitch · Trombini",
    "detail": "unitary SC SynthDef reading / Pink+.3 White / d→tanh→block / FreeVerb / seed 3181",
    "file": "hybrid-systems/08-SubFilterSwitch.syn",
    "code": "# SUBFILTERSWITCH · Trombini\n# Unitary syNo reading of the supplied SuperCollider SynthDef `subFilterSwitch`.\n# SC freeze (same topology, NRT stems): tools/hybrid-systems/subfilter-reference.scd\n#   verify: node tools/hybrid-systems/verify-subfilter.mjs\n#   results: papers/hybrid-scores/results/2026-12-16-subfilter-nrt.json\n# SynthDef defaults used here:\n#   amp.85  subLevel.5  subFreq48  reverbMix.35  room.85  damp.30\n#   distAmt.4  switchRate.35  fbAmt.55  delayTime.12  noiseAmt.7\n# Seed 3181. Loop ON (one living Synth window). Open !vsystems (explicit network), or !vplot for signal rows.\n# Live: the formula arguments are controls ($name=[=n]); .set them while playing from the\n#   console (⌃C: switchRate.12 · subFreq36 · switchRate.12>1'n1 · ~x.set(\\\\distAmt, .7)) or the #>\n#   presets at the end (Shift-Enter one line, ⌘↵ a block). delayTime/fbAmt/room/damp/amp\n#   are circuit/bus numbers: edit them in the score, they glide as hot edits.\n#\n# Mapped blocks (SC → syNo):\n#   SinOsc.kr+LFNoise1 → $parameter\n#   delta/regime/Trig1/Lag → Y950 location $regime, $transition, $blend (settle ≈ Lag −60 dB)\n#   Decay2.ar(K2A(Trig1)) → decay2sc: SC integrates the held 80 ms gate, so\n#     subDuck swings to ≈ −650 after each crossing. That burst IS the sound:\n#     the limiter flattens it and pumps the noise underneath.\n#   SinOsc(Lag(subFreq*(1+.5B),.15)) → osc($subHz) (phase-continuous glide)\n#   Pink+.3 White → $exc; BPF 700/RQ.25 & 3200/RQ.9 → Q 4 / 1.11\n#   switched * LFNoise2 * noiseAmt → $switched (noise after the BPF blend, as in SC)\n#   DelayC+LocalIn.tanh+LocalOut → {…}d.12g.55 (sum→tanh±4→one-block return)\n#   clean+clip (distAmt.4) → cleanclip(...,$regime,.4); .range(a,b) → x[a:b]; crossfade → mix\n#   dryL = sub+glitch; dryR = (sub+DelayC 11 ms)*1.6 folded → sub sits inside the fold\n#   FreeVerb2 (mix 1) room.85 damp.30, return .7 → the send +r9,0.85,0.30,0.7; Pan2 L/R → p±1 + lr\n#   wet LPF 7000 → f7000 on the wet bus only; dry .65 → v5.85, wet .35 → v3.15; Limiter(.95,.01) → l.152 (.95 × syNo .16 scale); amp.85 → v7.7\n#\n# Known gaps (not sample-identical — see papers/hybrid-scores/sc-fidelity-audit.md):\n#   · the delay return is its own voice: not inside cleanclip nor the R fold (SC: both)\n#   · delay/fb stay at SynthDef args (.12/.55); SC also lags them by regimeB\n#   · FreeVerb room/damp stay at A; no LeakDC; syNo master compressor follows\n#   · Pink/BPF/LPF algorithms differ from SC (lp is one-pole, LPF two-pole)\n\n!t[SubFilterSwitch · Trombini]\n\npink=(n2v0e0'48)\nwhite=(n1v0e0'48)\npink\nwhite\n\n# SynthDef arguments read by formulas: controls, so .set keeps every DSP state.\n$switchRate=[=.35]\n$subLevel=[=.5]\n$subFreq=[=48]\n$noiseAmt=[=.7]\n$distAmt=[=.4]\n\n# Control: SinOsc.kr(switchRate).range(0.2,0.8) + LFNoise1.kr(0.07).range(-0.12,0.12)\n$parameter=[=osc($switchRate)[.2:.8]+.12n(.07,1)]\n# One regime, two locations: 0 = A (sub, 700 Hz), 1 = B (3200 Hz, clipped). Y950 is SC's\n# bare threshold .5 made explicit: sensitivity 9 (hysteresis ±.01), plasticity 0 (fixed),\n# 80 ms refractory. Try Y555/Y558 live: the threshold starts to learn from $parameter.\n$regime=[=Y950($parameter)]\n$transition=[=pulse(cross($regime,.5),.08)]\n$blend=[=settle($regime,.08+.25*$regime)]\n$duck=[=1-.45decay2sc($transition,.01,.25)]\n\n# Sub: glide 48→72 Hz in B, LPF 80/140, only in A, × the SC duck burst (subLevel .5)\n$subHz=[=settle($subFreq*(1+.5*$regime),.15)]\n$sub=[=lp(osc($subHz),80+60*$regime)*n(.06,2)[.5:1]*$subLevel*(1-$regime)*$duck]\n\n# Excitation and switched bands (noiseAmt .7 after the BPF crossfade)\n$exc=[=$pink+.3*$white]\n$switched=[=mix(bp($exc,700,4),bp($exc,3200,1.11),$blend)*n(.15,2)[.4:1]*$noiseAmt]\n$gl=[=cleanclip($switched,$regime,$distAmt)]\n\n# Gain staging: syNo voices and circuits output .16 at v9 (house headroom), so the whole\n# mix runs at .16 × SC units: Limiter .95 → l.152. Formulas stay in SC units (fold ±1 is\n# absolute). The delay input is ×6.25 so its tanh sees SC level; v5.4 ≈ delayMix .4–.8.\n$scUnit=[=6.25]\n\n!vsystems\n# To inspect only these four curves instead: !vplot[$parameter $regime $duck $gl]\n\n# One instrument, SC mix: dry*(1-.35) + LPF7000(FreeVerb2 wet)*.35*.7 → Limiter → amp.\n# p±1 is the L/R pair (lr picks each side); }dry+wet is a parallel send of the same body\n# (living signals are shared instances, so the wet copy is identical).\n{\n  {\n    {s0v0:[=$scUnit*$switched],9e0'48}d.12g.55v5.4\n    s0p±1v0:[=lr($sub+$gl,fold(1.6*($sub+delay($gl,.011)),-1,1))],9e0'48\n  }v5.85+r9,0.85,0.30,0.7f7000v3.15\n}l.152v7.7\n\n# Presets from Trombini's .set lines. Shift-Enter runs the line under the cursor; ⌘↵ runs a\n# whole #> block (lines without a blank between them), like an SC ( … ) block.\n# fbAmt/delayTime/density parts are left out: not controls here (see the header).\n#> switchRate.12\n\n#> switchRate.9\n\n#> distAmt.7\n\n#> distAmt.2\n\n#> subFreq36 subLevel.7\n\n#> noiseAmt1\n\n# A timed move, as syNo writes time: from .12 up to .9 over one whole note (n1 = 4 beats at !b), sub falls with it.\n#> switchRate.12>.9'n1; subFreq>36'n1\n\n# Back to the SynthDef defaults, as one block with a 2 s glide:\n#> switchRate.35'2 subLevel.5'2\n#> subFreq48'2 noiseAmt.7'2 distAmt.4'2\n",
    "category": "Hybrid systems",
    "loop": true,
    "seed": 3181
  },
  {
    "name": "Systems · regimes and genealogy",
    "detail": "Read-only FOLD view / states, weights, guards, timeline and Y& records",
    "file": "hybrid-systems/09-Systems-view.syn",
    "code": "# SYSTEMS · inspect the same controller that drives the audio\n# Loop ON. Double rings mark the active regime; outer arcs show the audible blend.\n# ◎ circuit / ∿ x,m,θ / ↦ time / ⋔ genealogy. Footer toggles visual subpanels.\n# Switch to !vc and back while playing: sound and controller continue.\n# Add & after Y550 to invite proposals through your configured agent.\n!vsystems\nY550(s110v1e0'8 | t220v1e0'8)\n",
    "category": "Hybrid systems",
    "loop": true,
    "seed": 3181
  },
  {
    "name": "Y · Context and memory",
    "detail": "two regimes / adaptive threshold / inspectable defaults",
    "file": "hybrid-systems/01-Context-and-memory.syn",
    "code": "# Y: CONTEXT AND MEMORY\n# Two authored regimes, one adaptive controller. Play, then open Event stream.\n# Expand Y to inspect defaults, thresholds and transition ticks.\n# Both sources run; Y crossfades their existing output buses.\n# Loop ON preserves transport history. Fresh Play starts a new history.\n\n!vsystems\nY555(s110v1e0'8 | t220v1e0'8)\n",
    "category": "Hybrid systems",
    "loop": true,
    "seed": 3181
  },
  {
    "name": "Y · Fixed and adaptive",
    "detail": "matched sensitivity and memory / stereo plasticity comparison",
    "file": "hybrid-systems/02-Fixed-and-adaptive.syn",
    "code": "# Y: FIXED AND ADAPTIVE\n# Left: fixed threshold (plasticity 0). Right: adaptive threshold (plasticity 8).\n# Sensitivity and memory match. Inspect both Y windows in Event stream.\n# This is a controller/listening comparison, not an SC-equivalence study.\n\n!vsystems\nY730(s110v1e0'8p-.7 | t220v1e0'8p-.7)\nY738(s110v1e0'8p.7 | t220v1e0'8p.7)\n",
    "category": "Hybrid systems",
    "loop": true,
    "seed": 3181
  },
  {
    "name": "Y& · Protected G/S scaffolds",
    "detail": "Loop on / preserve generated ancestry / accretive layers in the active branch",
    "file": "hybrid-systems/04-Protected-growth.syn",
    "code": "# Y&: PROTECTED GROWTH SCAFFOLDS\n# Loop ON. G and S are authored, immutable mechanisms in their respective regimes.\n# New proposals are accretive audio layers, admitted only in the active branch.\n# Existing generated node IDs, parents and positions must remain identical.\n# The host layer genealogy is inspected separately in Event stream / Export JSON.\n# This does not evolve G/S rules or inherit a particular generator node's genome.\n\n!vsystems\nY550&(\n  G234(s110v1e0'0.1) |\n  S432(t220v1e0'0.1)\n)\n",
    "category": "Hybrid systems",
    "loop": true,
    "seed": 3181
  },
  {
    "name": "Y& · Regime-bound lineage",
    "detail": "Loop on / existing agent / immutable scaffold / admission at transport boundary",
    "file": "hybrid-systems/03-Agentic-lineage.syn",
    "code": "# Y&: REGIME-BOUND ACCRETION\n# Loop ON. Play starts the existing agent; choose an installed model in Agents.\n# The agent appends an audio layer to the active branch. Authored sources stay.\n# Host assigns parent/identity, checks rails and validates again at the next loop.\n# A regime transition during generation or before adoption rejects the proposal.\n# Music continues; the next request uses the current regime.\n# Event stream / Export JSON include the accepted genealogy and rejection log.\n# Y& uses Accumulate even if the global selector says Directed or Development.\n# No new model backend. No automatic sensor input or shared-source SC graph.\n\n!vsystems\nY550&(s110v1e0'1 | t220v1e0'1)\n",
    "category": "Hybrid systems",
    "loop": true,
    "seed": 3181
  },
  {
    "name": "10 · Biomorphic growth in chords",
    "detail": "G phyllotaxis / A apomixis / H apical dominance / S stolon in harmonic fields",
    "file": "chords/10-Biomorphic-growth.syn",
    "code": "# BIOMORPHIC CHORDS — botanical and clonal growth structures in harmonic fields.\n# Demonstrates biological operators G (phyllotaxis), A (apomixis), H (apical dominance)\n# and S (stolon) acting upon chromatic chord attractors in 3D FOLD space.\n# 100 BPM / 16 bars = 38.4s / Loop OFF.\n!t[Biomorphic chords · Botanical growth in harmonic fields]\n!b100\n\n# LAYER 1: PHYLLOTAXIS (G) — golden divergence spiral over chromatic chords.\n# The 3D coordinates distribute in a golden angle; pitch snaps to chord tones.\nspiral=(G132@pof se1322[c f#4 a2 e6/g# g.#11]v0.65r3.5)\n\n# LAYER 2: APOMIXIS (A) — clonal asexual reproduction with mutation.\n# Daughter capsules inherit the polychord motif and disperse across space.\nclones=(A132@pof qe1322[c c+f# eb7+ a7#11]v0.45r2.5)\n\n# LAYER 3: APICAL DOMINANCE (H) — vertical hierarchy over altered harmonies.\n# Dominant stem with subordinated lateral branches.\ncanopy=(H132@pof te1322[c bm11 e7b9 am7 dm7+eb]v0.55r3)\n\n# LAYER 4: STOLON (S) — horizontal rooting and lateral spreading.\nstolonRoot=(S132@pof ae1322[c d.#11 c#4 c# c.2]v0.5r3)\n\n# RHYTHMIC ANCHORS:\ngroundSub=((s55v2.2e0082'n4p0)4)\nspark=(n[~ 1 ~ 1]v0.32e0001:n8f8.5p0.4r1.5)\n\n# SECTION 1: GERMINATION (Phyllotaxis & Apomixis)\ngermination=({\n spiral\n (clones)2\n (groundSub spark)4\n}f5>8.5r3)\n\n# SECTION 2: CANOPY & ROOTS (Apical Dominance & Stolon)\ncanopySection=({\n (canopy)2\n (stolonRoot)2\n (groundSub spark)4\n}f7>4r3.5)\n\ngermination ; canopySection\n",
    "category": "Growth",
    "group": "Operators"
  },
  {
    "name": "A · detached inheritance",
    "detail": "A whole motif inside each maternal/daughter capsule · N/U/D",
    "file": "A-capsule-motif.syn",
    "code": "# A · detached inheritance. N=24, U=3/9, D=0.1+4*2.9/9.\n# One capsule carries the WHOLE two-event motif, including its timing ratios.\n# Try A504 (no environmental stress), A534, then A539 (spore dispersal).\n!t[Detached inheritance]\n!vc\nA534(\ns165:s41.25i1.2>3'0.24v0>0.7>0'0.24e0f5>7'0.24r2\n0.28t220:s55i2>0.5'0.36v0>0.45>0'0.36e0f6>4'0.36r3\n)\n",
    "category": "Growth",
    "group": "Operators"
  },
  {
    "name": "A234 · first compact growth",
    "detail": "Three digits = N/U/D · exact equivalences in comments",
    "file": "A234-starter.syn",
    "code": "# A234 = 4 generations / mutation 3/9 / spread 0.1 + 4*2.9/9.\n# Change one digit at a time: A234 -> A334 -> A344 -> A345.\n# For exact controls: A N4 U0.3333333333 D1.3888888889.\nuJMA o110\nA234\ns165v0.8e0254'0.32r2\n",
    "category": "Growth",
    "group": "Operators"
  },
  {
    "name": "Advanced 01 · Cloud organism",
    "detail": "G + M: every node a grain cloud / @fdr filter, delay, reverb by place",
    "file": "growth/01-Cloud-organism.syn",
    "code": "# CLOUD ORGANISM — every node of a phyllotaxis is a grain cloud.\n# Growth places the clouds; the map @fdr turns each node's place into a sound:\n# X → filter, Y → delay, Z → reverb. Near the base the clouds are dark and dry, at the\n# apex bright and far. The grains themselves are drawn inside each cloud, so no two\n# clouds are the same even with the same written body.\n# What does not grow yet: Y → pitch is inert inside a cloud, because the grain body\n# owns its frequency (the cube labels that route grain body). Use @m, @w or a formula\n# to vary the grains themselves.\n!t[Cloud organism]\n!vc\nG244@fdr (M?40(s?[300:3000]'o20eG)'1.2v2e0)\n",
    "category": "Growth",
    "group": "Advanced studies"
  },
  {
    "name": "Advanced 02 · Murmuration of clouds",
    "detail": "Boids with speed: each bird a cloud, @pof trajectories during the grains",
    "file": "growth/02-Murmuration-of-clouds.syn",
    "code": "# MURMURATION OF CLOUDS — Reynolds' flock, where every bird is a cloud of grains.\n# The fifth Boids digit (speed) makes each agent travel during its sound, so the map\n# @pof becomes a trajectory: pan and filter follow the bird while its grains fall.\n# Separation, alignment and cohesion shape the flock; the cloud keeps its own density.\n!t[Murmuration of clouds]\n!vc\n;<loose · strong separation>\nB95346@pof (M?60(s?[600:4000]'o12eH)'1.5v2e0)\n;<tight · strong cohesion, glissons>\nB90196@pof (M?40(s?[200:2000]>?[200:2000]'0.08eH)'1.5v2e0)\n",
    "category": "Growth",
    "group": "Advanced studies"
  },
  {
    "name": "Advanced 03 · Clonal genomes",
    "detail": "A + W: one glass genome, a population of mutated clones, one per node",
    "file": "growth/03-Clonal-genomes.syn",
    "code": "# CLONAL GENOMES — apomixis reproduces without fertilisation: every offspring is a copy\n# of the mother, changed only by mutation. Here the mother is one clink of glass cut into\n# wavesets; each node of the A organism plays its own copy, and the mutation digit of W\n# (U = 5: half the genes may mutate) draws a different mutation for every node, seeded by\n# the node. One genome, a population of variants.\n@v = /samples\n!t[Clonal genomes]\n!vc\nA543@pvf (W054(s[@v glass:0]'0.1)4'0.6v3)\n",
    "category": "Growth",
    "group": "Advanced studies"
  },
  {
    "name": "Advanced 04 · Stolon lineage",
    "detail": "S + W generations: runners in space, a lineage per loop in time",
    "file": "growth/04-Stolon-lineage.syn",
    "code": "# STOLON LINEAGE — a stolon is a runner: the plant spreads by horizontal shoots, each a\n# clone that roots further away. With Loop on, W's first digit makes the genome evolve\n# one generation per loop (each loop mutates the previous output), so the colony of\n# runners carries a lineage in time while S spreads it in space.\n@v = /samples\n!t[Stolon lineage]\n!vc\nS442@pvr (W933?(s[@v glass:0[0~p40'1]]'1)2~?2v3)\n",
    "category": "Growth",
    "group": "Advanced studies"
  },
  {
    "name": "Advanced 05 · One body, many strikers",
    "detail": "K + j: pulse trains whose rate grows, one modal body",
    "file": "growth/05-One-body-many-strikers.syn",
    "code": "# ONE BODY, MANY STRIKERS — colonisation sends out pulse trains: a square at 20 Hz is a\n# train of steps, twenty strikes per second. The default Y → pitch route transposes each\n# train, so height in the organism becomes striking rate (20–80 per second). Every\n# train excites the same modal body (j[…]: three modes, ring 2.5 s). The resonator itself\n# does not grow: its modes stay where they are written, the colony only plays them.\n!t[One body, many strikers]\n!vc\nK243 (q20'1.5e0j[196 311:0.6 467:0.4:1.5],2.5,0.2v3)\n",
    "category": "Growth",
    "group": "Advanced studies"
  },
  {
    "name": "Advanced 06 · Resonant canopy",
    "detail": "{G …}j[?…]: the whole organism inside a body whose modes change each loop",
    "file": "growth/06-Resonant-canopy.syn",
    "code": "# RESONANT CANOPY — the whole organism sounds inside one body. Growth makes short noise\n# bursts; the bus {…} gathers them and a modal resonator with random modes colours all of\n# them at once, like a forest heard through a hollow trunk. With Loop on, the modes are\n# drawn again each loop: the canopy keeps growing, the trunk keeps changing.\n!t[Resonant canopy]\n!vc\n{G454@pov (n1'0.1e0v3)}j[?[150:400] ?[400:900] ?[900:2200]],3,0.4\n",
    "category": "Growth",
    "group": "Advanced studies"
  },
  {
    "name": "Advanced 07 · Morphogenetic tremolo",
    "detail": "L $depth → audio-rate tremolo, $y → pitch, $len → gate",
    "file": "growth/07-Morphogenetic-tremolo.syn",
    "code": "# MORPHOGENETIC TREMOLO — an L-system passes its geometry into the sound. Each segment\n# calls trem with three values read from its own body: depth in the tree sets the\n# tremolo rate (slow trunk, fast twigs), height sets the pitch, segment length the gate.\n# Inside trem, v:s* is audio-rate modulation of the volume (see Help → Modulation).\n!t[Morphogenetic tremolo]\n!vl\ntrem=s*v3:s*'*e0254\nL322:F F>F[+F]F[-F]F @F=trem$y[110:660],$depth[1:24],$len[0.2:0.9]\n",
    "category": "Growth",
    "group": "Advanced studies"
  },
  {
    "name": "Advanced 08 · Twelve-tone phyllotaxis",
    "detail": "G + [pc] + u12: every node the op. 24 row at its own transposition",
    "file": "growth/08-Twelve-tone-phyllotaxis.syn",
    "code": "# TWELVE-TONE PHYLLOTAXIS — Webern's row of op. 24 grown as a plant. Growth transposes\n# every node continuously (Y → pitch), and u12 snaps the result to twelve-tone equal\n# temperament, so each node plays the row at some transposition: the organism becomes\n# a field of row forms Tn. The pitch classes keep their order; only the level moves.\n# (Pitch classes: Library → Pieces → 1934 Anton Webern op. 24 → first steps.)\n!t[Twelve-tone phyllotaxis]\nu12\ntri = [pc 11 10 2]\nkonzert = [pc tri tri<!+7 tri<+6 tri!+1]\n!vc\nG233 (s[pc3 konzert]:n8v2e1355r2)\n",
    "category": "Growth",
    "group": "Advanced studies"
  },
  {
    "name": "Advanced 09 · Apical brassage",
    "detail": "H + scrub: random slices of glass per node, a brassage over the organism",
    "file": "growth/09-Apical-brassage.syn",
    "code": "# APICAL BRASSAGE — apical dominance: the main shoot grows, side shoots are held back.\n# Each node plays a slice of the same clink of glass, at a random position, length and\n# speed, drawn for that node: a brassage in the GRM sense (BRAGE: fragment, remount at\n# random), spread over the organism. The map @pfd sends X to pan, Y to filter and Z to\n# delay, so the slices near the apex sound brighter and further away.\n@v = /samples\n!t[Apical brassage]\n!vc\nH443@pfd (s[@v glass:0[?[0.2:0.6]:?[0.5:1.5]'?[0.08:0.3]]]'0.3v3e0)\n",
    "category": "Growth",
    "group": "Advanced studies"
  },
  {
    "name": "Advanced 10 · Microsound ecosystem",
    "detail": "forest of four species: clouds, resonant moss, glass clones, a row",
    "file": "growth/10-Microsound-ecosystem.syn",
    "code": "# MICROSOUND ECOSYSTEM — a forest: four species, each with its own growth law and its\n# own technology, started together on one line (Library → Growth → Forest).\n#   grass   phyllotaxis of grain clouds\n#   moss    colonisation of noise bursts inside a modal body\n#   lichen  apomixis of mutated glass genomes\n#   fern    stolons of a twelve-tone row\n@v = /samples\n!t[Microsound ecosystem]\n!vc\ntri = [pc 11 10 2]\nkonzert = [pc tri tri<!+7 tri<+6 tri!+1]\ngrass=(G N12 U0.08 D0.9 @fdr M?30(s?[800:5000]'o16eG)'1v1e0)\nmoss=(K N12 U0.12 D1.1 q20'1e0j[130 207:0.5 329:0.3],2,0.2v2)\nlichen=(A N8 U0.2 D1 @pvf W054(s[@v glass:0]'0.1)3'0.4v2)\nfern=(S N8 U0.08 D0.9 s[pc4 konzert]:n16v1e1355r3)\ngrass moss lichen fern\n",
    "category": "Growth",
    "group": "Advanced studies"
  },
  {
    "name": "Advanced 11 · The hand turns",
    "detail": "@pvf>mjr,0.45,0.2: one organism turns from pan, intensity and filter toward density, resonator and reverb",
    "file": "growth/11-The-hand-turns.syn",
    "code": "# THE HAND TURNS — one organism changes which parameters it grows into.\n# @pvf>mjr routes X, Y and Z to pan, intensity and filter at the base, and\n# crossfades toward density, resonator stretch and reverb at the apex: the trunk\n# moves in space and brightness, the branches thicken and ring. The written\n# fraction sets where the turn happens (0.45 of the birth span), and the last\n# number is the half-width of the crossfade.\n# Each node is a grain cloud inside a modal body; the grains draw their own pitch.\n!t[The hand turns]\n!vc\nG344@pvf>mjr,0.45,0.2 (M?40(s?[220:660]'o14eG)j[180 420 900],0.6'2.4v2e0)\n",
    "category": "Growth",
    "group": "Advanced studies"
  },
  {
    "name": "Advanced 12 · Body axes",
    "detail": "m cloud density, w grain size, j resonator stretch; t symmetric transposition",
    "file": "growth/12-Body-axes.syn",
    "code": "# BODY AXES — the three new microsound routes, one joint each:\n# m cloud density, w grain size, j resonator stretch. Growth no longer places\n# only pan, pitch and intensity: X thickens the cloud, Y lengthens the grain,\n# Z opens the modal body. The second section grows pitch with t, the symmetric\n# transposition that can descend, unlike the default o route.\n!t[Body axes]\n!vc\n;<cloud body>\nG344@mwj (M?30(s?[200:800]eG)j[180 420 900],0.6'2v2e0)\n;<pitch field>\nG233@tpf (s110'0.35)\n",
    "category": "Growth",
    "group": "Advanced studies"
  },
  {
    "name": "Advanced 13 · A field of clouds",
    "detail": "grain body reads its node: $x grain length, $z grain level, one cloud per node",
    "file": "growth/13-A-field-of-clouds.syn",
    "code": "# A FIELD OF CLOUDS — growth places one cloud per node, and each cloud's grain now\n# reads its own node: $z sets the grain level, $x the grain length, $y could set its\n# pitch. The field is heterogeneous without writing a different body per node, which\n# is what the old wall prevented (a grain body could not see the node).\n!t[A field of clouds]\n!vc\nG344@___ (M?40(s?[300:3000]v[=clip(.25+.35*$z,.1,.8)]'[=clip(.008+.025*$x,.004,.05)]eG)'1.6v1.6e0r1.5)\n",
    "category": "Growth",
    "group": "Advanced studies"
  },
  {
    "name": "Advanced 14 · Genealogy",
    "detail": "$gen climbs two octaves, $born shortens the gate, $energy from tropism, $kin from apomixis",
    "file": "growth/14-Genealogy.syn",
    "code": "# GENEALOGY — $gen, $born and $energy are readable inside a growth.\n# The lineage climbs two octaves with its depth, shortens its gate as it is born\n# later, and turns tropism's energy (how close a tip is to the light) into intensity.\n# The second section lets apomixis expose its lineage sectors as $kin.\n!t[Genealogy]\n!vc\n;<lineage>\nR444@___ (s[=110*2^(2*$gen)]v[=clip(.3+2.5*$energy,.2,3)]'[=clip(.9-.5*$born,.35,.9)]e1354r2)\n;<colonies>\nA584@___ (s[=110*2^($kin+.5)]v[=clip(.6+.8*$energy,.3,2.4)]'0.3e1355r3)\n",
    "category": "Growth",
    "group": "Advanced studies"
  },
  {
    "name": "Advanced 15 · Genomes per node",
    "detail": "W inside a growth: each node renders its own waveset genome from $y",
    "file": "growth/15-Genomes-per-node.syn",
    "code": "# GENOMES PER NODE — W inside a growth. The waveset source reads the node's $y, so\n# every node renders a different genome: the organism becomes a population of\n# instruments instead of one instrument placed many times. Generation 2 evolves each\n# genome once per loop; the engine caches each node's genome separately.\n!t[Genomes per node]\n!vc\nG444@___ (W(s[=180+820*(($y+1)/2)]'0.6)2v1.4r2.5)\n",
    "category": "Growth",
    "group": "Advanced studies"
  },
  {
    "name": "Advanced 16 · Inheritance",
    "detail": "G^: children inherit the mother timbre, blend toward their own sound, mutate with U",
    "file": "growth/16-Inheritance.syn",
    "code": "# INHERITANCE — `^` gives a growth a lineage. Every child starts from its mother's\n# timbre and moves halfway toward its own written sound (the default weight 0.5);\n# U mutates what is inherited. The roots keep the written body, and f, r and d drift\n# down the generations. A parameter routed by @ belongs to the map, not to heredity:\n# leave it off the map if the lineage should inherit it.\n!t[Inheritance]\n!vc\nG(12,0.12,1)^0.5 (s[=110*2^(2*$gen)]v[=clip(.5+.6*$energy,.4,2)]f[=1+6*$born]r[=1+4*$gen]'[=clip(1.2-.7*$born,.5,1.2)]e1354)\n",
    "category": "Growth",
    "group": "Advanced studies"
  },
  {
    "name": "Advanced 17 · Clonal inheritance",
    "detail": "A^: clones inherit a waveset genome and its mutation rate; each clone renders its own genome",
    "file": "growth/17-Clonal-inheritance.syn",
    "code": "# CLONAL INHERITANCE — apomixis with heredity. Clones inherit the mother's waveset\n# genome, including her mutation rate, while each clone renders its own genome from\n# $y. The population drifts in matter and in transformation at once; selection is\n# still the ear's.\n!t[Clonal inheritance]\n!vc\nA584^0.6 (W254(s[=180+500*(($y+1)/2)]'0.6)'1.2v1.2r2)\n",
    "category": "Growth",
    "group": "Advanced studies"
  },
  {
    "name": "Advanced 18 · The hand turns · @pov>mfj",
    "detail": "two tissues: pan/pitch/intensity crossfade to density/filter/resonator at 45% of the birth span",
    "file": "growth/18-Hand-turn-pov-to-mfj.syn",
    "code": "# THE HAND TURNS · @pov>mfj — one organism, two tissues. In the first half the cube\n# routes to pan (X), pitch (Y) and intensity (Z): the line drifts and climbs while the\n# cloud stays sparse. Across 45% of the birth span the map crossfades to density (X),\n# filter (Y) and resonator stretch (Z): pan centres, the line hands over to its own\n# written ascent, the filter darkens and the modal body opens, while the cloud thickens\n# from 1 to 400 grains per second (a few hundred here). The tonal layer labels m as\n# \"no cloud\"; the cloud labels o as \"grain body\": each tissue takes the joints it has.\n!t[The hand turns · pov to mfj]\n!vc\nG(12,0.12,1)@pov>mfj,0.45,0.18 (\n  s[=110*2^(1.5*$born)]v3f8j[220 607 1189],0.7'0.9e1354r2\n  M60(s?[200:1200]'[=clip(.03-.02*$z,.006,.03)]eG)j[220 1189],0.6'0.8v2.2e0r2\n)\n",
    "category": "Growth",
    "group": "Advanced studies"
  },
  {
    "name": "Advanced 19 · Slot inheritance",
    "detail": "^[f r]: the child inherits only the named slots; the rest stays written",
    "file": "growth/19-Slot-inheritance.syn",
    "code": "# SLOT INHERITANCE — `^[f r]` inherits only the filter and the reverb from the mother;\n# the delay stays written. The slots left out are not inherited: they are defined by\n# the child. `^[f]` would inherit only the filter; a bare `^` inherits the whole body.\n# A slot the map routes is still owned by the map.\n!t[Slot inheritance]\n!vc\nG(12,0.12,1)^0.6[f r] (s110f[=1+5*$born]r[=1+3*$born]d[=clip(.05+.1*$born,.02,.3)]'1e1354)\n",
    "category": "Growth",
    "group": "Advanced studies"
  },
  {
    "name": "Apical dominance",
    "detail": "H · inhibited lateral buds",
    "file": "H-apical.syn",
    "code": "# APICAL DOMINANCE · leader and lateral buds\n# N 1–128 generations · U 0–1 mutation · D 0.1–3 spread\n!vc\nH N32 U0.1 D1\ns110v3e0254'0.24\n",
    "category": "Growth",
    "group": "Operators"
  },
  {
    "name": "Boids · Reynolds flock",
    "detail": "B · separation / alignment / cohesion in the FOLD cube · compact and full long form",
    "file": "B-boids-flock.syn",
    "code": "# BOIDS — Craig Reynolds' flocking (1987) as a syNo growth generator.\n# A seeded swarm steers by three urges, bounded in the FOLD cube; each agent\n# becomes a voice at its evolved position (x pan, y pitch, z intensity).\n#\n# Short form  B<quantity><separation><alignment><cohesion>[<speed>]  — 1–5 digits 0–9,\n#   default-data rule fills missing digits (so B1 and bare B are valid):\n#   quantity 9 = 90 agents (digit x 10, floored at 10)\n#   separation / alignment / cohesion = the three steering weights\n#   speed = 0 (or omitted) static snapshot; 1–9 dynamic XYZ trajectory mapped via @xyz\n# Long form   B(count, sep, ali, coh[, perception[, maxSpeed]][, <tag><0-9> ...])\n#   full Reynolds set via 2-letter tags: sw aw cw weights, pr perception,\n#   vx max speed, vn min speed, fx force, sr ar cr radii, fv field of view,\n#   tw seek-centre, ow wall-avoid, ww wander, sp dynamic trajectory speed (0–9).\n#\n# Loop OFF: one flock, read once.\n!b96\n;<loose scatter — strong separation, no cohesion>\nB9930 s165v3e0254'0.2\n;<tight murmuration — no separation, strong cohesion>\nB9019 s220v3e0254'0.2\n;<balanced flock, short compact and classic long form>\nB(48,5,4,5,6,7) s110v3e0254'0.25\n;<full Reynolds — wide view, speed floor, drag, centre-seek, wall-shy, wander>\nB(60, sw5, aw4, cw5, pr6, fv7, vx6, vn2, fx4, dg2, tw3, ow5, ww2) s82.5v3e0254'0.3\n;<dynamic trajectory — 5th digit speed 6 into @pof>\nB45456@pof s110v2e0254'0.6\n",
    "category": "Growth",
    "group": "Operators",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "Clonal drift",
    "detail": "A · apomixis",
    "file": "A-apomixis.syn",
    "code": "# CLONAL DRIFT · A / apomixis\n# N 1–128 generations · U 0–1 mutation · D 0.1–3 spread\n!vc\nA N40 U0.18 D1.3\ns110v3e0255'0.28\nt165v2e0144'0.18\n",
    "category": "Growth",
    "group": "Operators"
  },
  {
    "name": "Compact forest · A234 G442 H532",
    "detail": "Three tuning scopes · compact growth controls",
    "file": "Compact-forest.syn",
    "code": "# Three independent compact growths; each expression restores its caller's controls.\n# A234 = N4, U1/3, D1.3889; G442 = N12, U4/9, D0.7444.\n# H532 = N24, U1/3, D0.7444. h lowercase is a chopper.\nclone=(uJMA o110 A234 s165v0.7e0254'0.4r3)\ncanopy=(u31 o110 G442 t165v0.5e0254'0.3h0.5r2)\nbranches=(uHEX o110 H532 a165v0.25e0254'0.24f5h3r3)\nclone canopy branches\n",
    "category": "Growth",
    "group": "Operators"
  },
  {
    "name": "Forest",
    "detail": "Three parallel growths · FM canopy / noise roots / mutable vines · pinch zoom",
    "file": "Forest.syn",
    "code": "# FOREST / three simultaneous, independently scoped growth processes.\n# Their local coordinate systems are packed into separate regions of the cube.\n# Pinch with two fingers to zoom; drag / three-finger touch to orbit.\n!vc\ncanopy=(G N24 U0.06 D0.85 s110:t27.5i0.2>4'0.42v0>0.7>0'0.42e0p-0.7r3h0.3>1'0.42'0.42)\nroots=(K N24 U0.12 D1.1 n3v0>0.32>0'0.55e0f2>5'0.55p0r2h3>0.4'0.55'0.55)\nvines=(S N24 U0.08 D0.9 ?[t a]165v0>0.45>0'0.38e0f6>3'0.38p0.7r4h1.6>4'0.38'0.38)\ncanopy roots vines\n",
    "category": "Growth",
    "group": "Operators"
  },
  {
    "name": "Generator morph · @g",
    "detail": "Ordered harmonic blends · s/t/a/q and all 16 FM pairs",
    "file": "G-generator-morph.syn",
    "code": "# GENERATOR MORPH · g is an XYZ target, on the 0–9 scale\n# s → t → a → q → s:s → s:t → s:a → s:q → … → q:q\n# Adjacent stages blend harmonic components continuously.\n# Without written FM, the modulator follows carrier / 4; i sets its depth.\n# X = generator family, Y = frequency, Z = intensity.\nG453@gov\ns110v3i2e0254'0.65\n# Compare the default map, including Z volume:\n# G453 s110v3e0254'0.65\n# Compare Z as generator family, keeping pan and frequency:\n# R453@pog t110v2i3e1354'0.8\n",
    "category": "Growth",
    "group": "Operators"
  },
  {
    "name": "Golden canopy",
    "detail": "G · phyllotaxis",
    "file": "G-phyllotaxis.syn",
    "code": "# GOLDEN CANOPY · G / phyllotaxis\n# N 1–128 generations · U 0–1 mutation · D 0.1–3 spread\n!vc\nG N32 U0.08 D1\ns110v3e0254'0.32\nt220v1e0153'0.16\n",
    "category": "Growth",
    "group": "Operators"
  },
  {
    "name": "Growth · parenthesized scopes",
    "detail": "G234 and H123 grow only their own material",
    "file": "Growth-scoped.syn",
    "code": "# Each generator applies only to its parentheses; the last voice stays outside growth.\n# G234 = N4 U0.3333 D1.3889. H123 = N2 U0.2222 D1.0667.\nuJMA o110\nG234 (s110v1e0254'0.2p-0.6)\nH123 (t165v0.6e0254'0.3p0.6)\na220v0.1e0254'2\n",
    "category": "Growth",
    "group": "Operators"
  },
  {
    "name": "Growth writing",
    "detail": "Compact and precise controls · XYZ routing · DFS / BFS",
    "file": "Growth-compact.syn",
    "code": "# Compact N/U/D controls coexist with exact and original spellings.\n# A342 = A N8 U0.444444 D0.744444 (N lookup / U digit divided by 9 / D 0.1..3).\n# Precise equivalent construction: A(8,0.444444,0.744444).\n!vc\nuJMA o110\ncanopy=(A342 @pov/dfs s110v2e0254'0.22)\nroots=(K(14,0.08,1.2) @fhi/bfs n2v0.25e0254'0.28)\ncanopy roots\n",
    "category": "Growth",
    "group": "Operators"
  },
  {
    "name": "L · compact",
    "detail": "Three digits · generations / angle / taper",
    "file": "L-compact.syn",
    "code": "# L322 = 3 generations / 25-degree turns / 0.55 branch taper.\n# Exact equivalent: L3:F/25,0.55 ...\n!vl\nbark=n2v0>0.3>0'0.3f3>7'0.3e0'0.3\nL322:F F>F[+F]F[-F]F @F=bark\n",
    "category": "Growth",
    "group": "L systems"
  },
  {
    "name": "L · Correlated morphology",
    "detail": "$order, $depth, $len, $x & deterministic seeded $rand",
    "file": "L-correlated-morphology.syn",
    "code": "# L · CORRELATED MORPHOLOGY / order, depth, coordinates and deterministic seed / seed 3181\n# Correlates global growth order, local branch depth and seeded micro-variation.\n!vl\norgan=s$:s55i$v$p$f$e0252'$\nL335:F F>F[+F][-F]F @F=organ$order[130:520],$depth[0.5:7],$len[0.4:1.8],$x[-0.9:0.9],$rand[3:8],$len[.05:.25]\n",
    "category": "Growth",
    "group": "L systems"
  },
  {
    "name": "L · FM complexity",
    "detail": "Cumulative $path & $depth drive FM modulation",
    "file": "L-fm-complexity.syn",
    "code": "# L · FM COMPLEXITY / cumulative path and depth drive FM modulation / seed 3181\n# Deeper branches increase FM index; cumulative path distance shifts modulator frequency.\n!vl\nfmbranch=s$:s$i$v$p$e0253'$\nL334:F F>F[+F][-F] @F=fmbranch$y[110:440],$path[41:330],$depth[0.5:10],$len[0.4:2],$x[-0.85:0.85],$len[.08:.3]\n",
    "category": "Growth",
    "group": "L systems"
  },
  {
    "name": "L · Leaf",
    "detail": "Bilateral veins · spine and tips · noise / complex timbres · 55°",
    "file": "L-leaf.syn",
    "code": "# L · LEAF / bilateral venation / seed 3181\n# F lengthens a vein; X is a growing tip, bound here to a different timbre.\n# An unbound X is a silent nonterminal in bracketed grammars.\n# The spine and paired veins fork in space AND time; /55 sets the turn angle.\n!vl\nvein=(\n n3v0>0.35>0'0.65f1.8>4'0.65e0r3'0.65\n t82.5:s27.5i0.4>3'0.65v0>0.4>0'0.65e0r3'0.65\n)\ntip=(\n n1v0>0.12>0'0.9f7>3'0.9h0.1>1'0.9e0r4'0.9\n a330:s110i1>7'0.9v0>0.22>0'0.9e0r4'0.9\n)\nL3:X/55 X>F[+X][-X]FX F>FF @F=vein @X=tip\n",
    "category": "Growth",
    "group": "L systems"
  },
  {
    "name": "L · Multi-species",
    "detail": "Trunk F, branch B and leaf C with morphogenetic bindings",
    "file": "L-multi-species.syn",
    "code": "# L · MULTI-SPECIES / trunk, branch and leaf with morphogenetic bindings / seed 3181\n# Three botanical species share parameterized templates modulated by their geometry.\n!vl\ntrunk=s110:s27.5i$v$p$e0243'$\nbranch=t$:s82.5i$v$p$e0242'$\nleaf=n2v0>$>0f$p$e0'$\nL445:F F>F[+B]F[-B]F B>B[+C][-C] C>C @F=trunk$depth[1:4],$len[1:2.4],$x[-0.5:0.5],$len[.1:.22] @B=branch$y[220:660],$depth[0.5:5],$len[0.4:1.4],$x[-0.8:0.8],$len[.06:.16] @C=leaf$len[0.2:0.8],$depth[4:9],$x[-1:1],$len[.03:.08]\n",
    "category": "Growth",
    "group": "L systems"
  },
  {
    "name": "L · Rhythmic contraction",
    "detail": "Taper 0.55 drives geometric & temporal contraction via $len",
    "file": "L-rhythmic-contraction.syn",
    "code": "# L · RHYTHMIC CONTRACTION / geometric taper drives temporal contraction / seed 3181\n# Taper 0.55 shrinks both branch length and event duration toward the tips.\n!vl\nbark=n2v0>$>0f$p$e0'$\nL322:F F>F[+F]F[-F]F @F=bark$len[0.2:1.2],$depth[2:9],$x[-0.9:0.9],$len[.04:.32]\n",
    "category": "Growth",
    "group": "L systems"
  },
  {
    "name": "L · Spatial differentiation",
    "detail": "Canopy $x -> pan / $y -> Hz / $heading -> FM index",
    "file": "L-spatial-differentiation.syn",
    "code": "# L · SPATIAL DIFFERENTIATION / canopy coordinates shape stereo field and pitch / seed 3181\n# Horizontal position pans left-to-right; height raises pitch; heading modulates timbre.\n!vl\ncanopy=t$:s82.5i$p$v$r$e0242'$\nL345:F F>F[+F][-F]F @F=canopy$y[165:990],$heading[0.5:6],$x[-1:1],$len[0.3:1.8],$path[1:5],$len[.07:.24]\n",
    "category": "Growth",
    "group": "L systems"
  },
  {
    "name": "L · Spectral branching",
    "detail": "Morphogenetic $depth -> Hz & filter / $len -> amplitude & gate",
    "file": "L-spectral-branching.syn",
    "code": "# L · SPECTRAL BRANCHING / morphogenetic frequency and filter / seed 3181\n# Depth drives carrier frequency and filter; length scales amplitude and gate.\n!vl\ncell=s$:s55i$v$p$f$e0'$\nL335:F F>F[+F][-F]F @F=cell$depth[110:1320],$depth[1:9],$len[0.4:2.5],$x[-0.8:0.8],$depth[2:8],$len[.06:.28]\n",
    "category": "Growth",
    "group": "L systems"
  },
  {
    "name": "L · Tree",
    "detail": "Bracketed grammar · branching noise and FM · 25°",
    "file": "L-tree.syn",
    "code": "# L · TREE / bracketed Lindenmayer grammar / seed 3181\n# F moves forward and plays bark; + / - turn 25 degrees.\n# [ saves position, direction and musical time; ] restores the fork.\n# Branches grow and sound together. No automatic pitch transposition.\n!vl\nbark=(\n n2v0>0.28>0'0.65f2>6'0.65p-0.4>0.4'0.65e0r2'0.65\n s110:t37i0.2>5'0.65v0>0.42>0'0.65e0r2'0.65\n)\nL3:F/25 F>F[+F]F[-F]F @F=bark\n",
    "category": "Growth",
    "group": "L systems"
  },
  {
    "name": "L-system",
    "detail": "L · rewriting / musical bindings",
    "file": "L-rewriting.syn",
    "code": "# L-SYSTEM · symbolic growth, explicit musical bindings\n# L4 = 4 parallel rewriting generations; default axiom = first rule symbol\n# A > AB > ABA > ABAAB > ABAABABA\n!vf\naa=s220v3e0254'0.2\nbb=t330v2e0153'0.2\nL4 A>AB B>A @A=aa @B=bb\n\n# Optional explicit axiom: L4:AC\n# Parameterized binding: tone=s*v2'0.2 and @A=tone220\n",
    "category": "Growth",
    "group": "L systems"
  },
  {
    "name": "Roots",
    "detail": "K · colonisation",
    "file": "K-colonisation.syn",
    "code": "# ROOTS · K / space colonisation\n# N 1–128 generations · U 0–1 mutation · D 0.1–3 spread\n!vc\nK N48 U0.08 D1.2\ns110v3e0254'0.18\n",
    "category": "Growth",
    "group": "Operators"
  },
  {
    "name": "Sound solids",
    "detail": "Sphere · pyramid · ramp · cube · Perlin noise",
    "file": "Sound-solids.syn",
    "code": "# CUBE · SOUND SOLIDS\n# s sphere / t pyramid / a ramp / q cube / n Perlin-noise body.\n# Choose cube in the Editor to see the solids; points keeps its point layout.\n!vc\ns110v2p-0.9'12e0\nt220v2p-0.45'12e0\na440v2p0'12e0\nq880v2p0.45'12e0\nn2v2p0.9'12e0\n",
    "category": "Growth"
  },
  {
    "name": "Stocky · ramp rooms",
    "detail": "Shared v contours / strong horizontal pinch / implicit section names / detachable FOLD",
    "file": "Stocky-ramps.syn",
    "code": "# STOCKY / two rooms. Space is time; the lower plot composes ALL written v stages.\n# Pinch out strongly expands time; pinch in closes it. + / - also zoom.\n# 0, double-click or the bottom 1:1 control fits the whole score.\n# Drag / horizontal scroll pans time; F follows the current zoomed window.\n# Detach FOLD with its corner arrow or its tab context menu, then Ctrl+F fullscreen.\n!t[Ramp rooms]\n!vt\nintro=({s220v3'10e0 s330v2'10e0}v0>9>0'10)\nchorus=({s440v3'10e0 s660v2'10e0}v0>9'10)\nintro\n;\nchorus\n# Names come from the calls. No ;intro / ;chorus repetition is necessary.\n",
    "category": "Growth"
  },
  {
    "name": "Stolon",
    "detail": "S · runners and ramets",
    "file": "S-stolon.syn",
    "code": "# STOLON · runners and ramets\n# N 1–128 generations · U 0–1 mutation · D 0.1–3 spread\n!vc\nS N32 U0.08 D1.1\nt165v3e0254'0.22\n",
    "category": "Growth",
    "group": "Operators"
  },
  {
    "name": "Tropism",
    "detail": "R · moving attractor",
    "file": "R-tropism.syn",
    "code": "# TROPISM · moving attractor\n# N 1–128 generations · U 0–1 mutation · D 0.1–3 spread\n!vc\nR N48 U0.12 D1.4\nt165v3e0255'0.2\n",
    "category": "Growth",
    "group": "Operators"
  },
  {
    "name": "09 · Development (stages)",
    "detail": "Ontogenetic growth · !&dev · free &[directive](...)",
    "file": "autocode/09-Development-stages.syn",
    "code": "# Development (stages) · DeepSeek BYOA & free & scope\n# Open Agents -> Behavior: Development (stages) + enter API key or !api=sk-...\n# &(...) liberates agentic growth beyond biological growth letters.\n!b112  !&dpsk\n!&dev\nbite=[0:0 0.08:1 0.5:0.35 1:0]\n&[evolve through cascade FM, talea, feedback and macroform](\ns[n c3 g3 d4]'[(x . x . X . _ .)]'n8:s55i4[bite]v0.45p-0.25r2\n0.5t146.83:s73.42i1.8v0.25e0254'1.5p0.35\n)\n",
    "category": "Autocode"
  },
  {
    "name": "10 · Formal macroform (;&)",
    "detail": "Formal branching · !&dev · ;&[directive] and living ;&",
    "file": "autocode/10-Formal-macroform.syn",
    "code": "# Formal macroform · ;& and ;&[directive]\n# Agentic formal boundaries evolve longitudinal sections beyond one fixed loop.\n# !&dev: Play starts formal branching automatically. A macro branch must change\n# the form plus at least one of spectrum, rhythm, organology or space.\n!b108  !&dpsk\n!&dev\n;seed\ns[165 220 247.5 330]v0.45e0254:n4p-0.3r2\nt[82.5 110]v0.35e0254:n2p0.3\n;&[branch into a contrasting metallic FM and sparse feedback bridge; change spectrum and organology]\n;&\n",
    "category": "Autocode"
  },
  {
    "name": "11 · Parametric & time (&)",
    "detail": "In-place loci · !&dev · time '& and parameters f& p& i&",
    "file": "autocode/11-Parametric-time-agent.syn",
    "code": "# Parametric & temporal & loci · '& f& p& i&\n# & operates directly on duration/talea, frequency, filter, pan and FM index.\n# Default fallback values sound immediately while the agent replaces each locus in place.\n!b116  !&dpsk\n!&dev\ns[n a3 c4 e4 g4]'&[polyrhythmic 7/8 talea]v0.45f&[slow vowel formant filter]p&[wide stereo pendulum]r3\na110:s55i&[metallic FM envelope]v0.3e0254'4p0.1\n",
    "category": "Autocode"
  },
  {
    "name": "12 · Lyrics & seed directive",
    "detail": "Lyric realization · !&dev · l_[seed words &[instruction]] with vocoder",
    "file": "autocode/12-Lyrics-seed-directive.syn",
    "code": "# Lyrics + inline &[directive] fine-tuning\n# l_[seed words &[natural language instruction]] speaks initial seed words immediately,\n# then sends the instruction + seed words to the model to realize the full verse.\n!b104  !&dpsk\n!&dev\nl_[shine force life &[write a lyric about the sun with these three first seed-words]]:s[n4 c e g b]w5v0.8'4r3p0\ns[n c2 g2 e3]v0.25f3>6'4e0254:4p-0.4\n",
    "category": "Autocode"
  },
  {
    "name": "13 · Hydra audiovisual (&)",
    "detail": "Audiovisual co-evolution · !&dev · h&[directive][...] + musical scope",
    "file": "autocode/13-Hydra-audiovisual-agent.syn",
    "code": "# Audiovisual co-evolution · !vh + h&[directive][hydra] + &(...)\n# Both musical voices and Hydra shaders evolve together as pure syNo data.\n!b106  !vh !&dpsk\n!&dev\nh&[slow amber spectral feedback trails modulated by onsets][osc(8,0.08,0.6).modulate(noise(3,0.1),$o*0.35).color(1,0.75,0.35).out()]\n&[keep high spatial clarity and sparse FM percussion](\ns[220 330 440]'[(x . X .)]'n4:s110i2.2v0.4p-0.4>0.4r3\n)\n",
    "category": "Autocode"
  },
  {
    "name": "14 · Dynamic section &k:n[...]",
    "detail": "Per-section regimes · !&dev · &0:3[prompt] and &0:2'5[prompt]",
    "file": "autocode/14-Section-dynamic-agents.syn",
    "code": "# Dynamic section agents · &<weight>:<expressions>'<interval>[prompt]\n# Each ;section carries its own agentic regime saved directly in the .syn patch:\n#   &0:3[...]   -> no weight, compose 3 expressions inside this section\n#   &0:2'5[...] -> no weight, compose up to 2 expressions, stepping every 5 seconds\n#   &3[...]     -> weight 3/9 (33 %) with a prompt\n!b112  !&dpsk\n!&dev\n;seccion1\ns100v1.8e0254'2\n;seccion2\n?400'?v1.4 &0:3[add drums and pads to previous event]\n;seccion3\nt[200 300 450]:n4v1.2r3 &0:2'5[add metallic FM counterpoint and sub bass]\n",
    "category": "Autocode"
  },
  {
    "name": "A& · apomixis",
    "detail": "Paired timbral clones · A143&",
    "file": "autocode/02-A-apomixis.syn",
    "code": "# Apomixis · paired timbral clones\n# A143& : geometry N2 U0.4444 D1.0667; no static population expansion.\n# Play starts agentic growth; open Agents to choose model or behavior.\n# Only the parenthesized music is rewritten. Bottom AI shows input/output tokens.\n# Pause / Undo mutation in Agents; Cmd+. stops sound and blocks further adoption.\n!&accu\nA143& (\ns165:s41.25i1.2v0.6e0254'1.2p-0.5\n0.3t165:s41.25i1.8v0.4e0254'1.2p0.5\n)\n",
    "category": "Autocode"
  },
  {
    "name": "A& · rhythmic and timbral births",
    "detail": "Proportional daughter rhythm · probability rests · related new timbres",
    "file": "autocode/08-A-rhythmic-birth.syn",
    "code": "# A& · clonal pulse, dormant gaps and timbral births.\n# AI uses the selected model. The mother remains; daughters acquire a proportional rhythm.\n# ~?2 = 20% silence per loop. Change to ~?5 for 50%, ~?9 for 90%.\n# U controls how often a related new timbre is born; N/U/D may be edited compactly.\n!&accu\n!t[Daughters with intervals of absence]\n!vc\nA543&(\ns165:s41.25i1.2v0>0.8>0'1.2e0f6r3p-0.5\n0.3t165:s41.25i1.8v0>0.5>0'1.2e0f5r3p0.5\n)\n",
    "category": "Autocode"
  },
  {
    "name": "Agentic test · dev form + accu layers",
    "detail": "A 7-second playground: !&dev form region + !&accu per-line layers",
    "file": "autocode/agentic-laws/13-Agentic-test.syn",
    "code": "# Agentic test · form + per-line modes + complexity\n# Play: the agent starts. Watch the FORM ghost in NAVIGATOR and the Agents sparkline.\n# !&dev: the ;& formal region must grow the form AND at least two non-formal\n# dimensions (spectrum, rhythm, organology, space); a plain new section is rejected.\n# !&accu on the last line grows vertical layers instead, without adding time.\n!t[Agentic test · dev form / accu layers]\n!b100\n!&dev\n;seed\ns[165 220 247 330]v0.5e0254'1\n0.5t110v0.35e0254'0.5\n;bed\n0s55v0.25'4\n;develop\n;&[grow the form: keep the cell recognisable and add a second dimension such as FM, talea, feedback or pan]\n;layers\n!&accu 0s&4\n0s82.5v0.45e0254'1 1s110v0.35e0254'1\n",
    "category": "Autocode",
    "group": "The 3 and 8 laws"
  },
  {
    "name": "Autocode · agentic &G",
    "detail": "Opt-in AI region · existing gateway · monitor in Agents",
    "file": "Mutation-agent.syn",
    "code": "# (contents)&G marks an AGENTIC region, never a local fallback.\n# Play starts agentic growth. The agent continues when its pod is closed.\n# Only this region is sent; proposals are compiled before applying.\n# Manual edits during generation discard the stale proposal. Stop/pause cancels adoption.\n!b100\nuJMA o110\n(\ns[n 1 3 5 3]v0.8e0254:n8p-0.5\nt[n 1 2 4 5]v0.5e0254:n8p0.5r2\n)&G\n",
    "category": "Autocode"
  },
  {
    "name": "Autocode · local G",
    "detail": "Visible and reversible cell mutation · open Agents to monitor",
    "file": "Mutation-local.syn",
    "code": "# (contents)G mutates locally while playing. & is reserved for agents.\n# Open Agents to pause, change interval or undo. No AI request is made here.\n# A/S/H/R/K suffixes use their own seeded growth geometry as the mutation driver.\n!b100\nuHEX o110\n(\ns[n 1 2 [3 4 5] 6]v0.8e0254:n8p-0.5r2\nt[n 1 3 5 4]v0.5e0254:n4p0.5r3\n)G\n",
    "category": "Autocode"
  },
  {
    "name": "G& · phyllotaxis",
    "detail": "Interlaced tuned cells · G234&",
    "file": "autocode/01-G-phyllotaxis.syn",
    "code": "# Phyllotaxis · two interlaced tuned cells\n# G234& : geometry N4 U0.3333 D1.3889; no static population expansion.\n# Play starts agentic growth; open Agents to choose model or behavior.\n# Only the parenthesized music is rewritten. Bottom AI shows input/output tokens.\n# Pause / Undo mutation in Agents; Cmd+. stops sound and blocks further adoption.\n!b100\n!&accu\nG234& (\nuJMA o110\ns[n 1 3 5 3]v0.8e0254:n8p-0.5\nt[n 1 2 4 5]v0.5e0254:n8p0.5r2\n)\n",
    "category": "Autocode"
  },
  {
    "name": "Growing organism · keep the past",
    "detail": "Accumulate layers · !&accu · earlier music and loop remain intact",
    "file": "autocode/08-Growing-organism.syn",
    "code": "# ACCUMULATE: Play starts the agent automatically. No enable switch.\n# Agents -> Accumulate (default): Llama writes new layers, not a mutation index.\n# Earlier notes, timbres, effects, IDs and the 1.2-second loop are preserved.\n# Quiet new expressions appear in the editor and enter at the next loop.\n# Close Agents: growth continues. Pause / Stop / Undo explicitly control it.\n# Maximum 12 sound expressions by default; change the limit in Agents.\n!b100\n!&accu\nG234& (\ns[165 220 247.5 330]v0.5e0254:n8p-0.4\n0.3t82.5:s20.625i1.5v0.2e0254'0.9p0.4\n)\n",
    "category": "Autocode"
  },
  {
    "name": "H& · apical dominance",
    "detail": "Low stem and upper FM buds · H433&",
    "file": "autocode/04-H-apical.syn",
    "code": "# Apical dominance · a low stem and upper buds\n# H433& : geometry N12 U0.3333 D1.0667; no static population expansion.\n# Play starts agentic growth; open Agents to choose model or behavior.\n# Only the parenthesized music is rewritten. Bottom AI shows input/output tokens.\n# Pause / Undo mutation in Agents; Cmd+. stops sound and blocks further adoption.\n!&accu\nH433& (\ns82.5v0.8e0254'2p0r2\n0.2t330:s82.5i2v0.25e0254'0.6p-0.7\n0.6a495v0.15f5e0254'0.4p0.7r3\n)\n",
    "category": "Autocode"
  },
  {
    "name": "Host law 1 · keep making music",
    "detail": "The one-second vertical seed: a mass, not a form; repair creates span",
    "file": "autocode/agentic-laws/09-Host-law-1-keep-making-music.syn",
    "code": "# Host law 1 · keep making music\n# The one-second vertical seed: three FM cascades with &3 and a textural\n# ornament group. It is a mass, not a form; the first repair must create span.\n# If a proposal fails, the host corrects, adds a safe related layer, and only\n# then mutates. The music never stops.\n!t[Host law 1 · keep making music]\n!b100\n!&accu\n?400:s200:s100i2.2&3\n?635:s400:s200i2.2&3\n?952:s600:s300i1.4&3\n(t400:s200i2v1.8'0.1p0.3)3 t[400 300 200]'[x . X]'0.2v1.6f5r3 t200:s100i3v1.5'0.2p-0.4\n# With &3 the host adds one 1 s section per mutation until the score has span:\n# 1 s -> 2 s -> 3 s, with ; separators and the original phrase untouched.\n&3[create span before adding another vertical layer]\n",
    "category": "Autocode",
    "group": "The 3 and 8 laws"
  },
  {
    "name": "Host law 2 · human formulas",
    "detail": "Only the delegated slot may move; the phrase is the contract",
    "file": "autocode/agentic-laws/10-Host-law-2-human-formulas.syn",
    "code": "# Host law 2 · compose with the human formulas\n# The phrase is the human formula; only the delegated filter slot may move.\n# A bare vowel returned for the slot is bracketed to [a]; the rest is untouched.\n!t[Host law 2 · human formulas]\n!b100\n!&dev\ns100:s10f4p-1>1v3'4\n5a50:a40i1>9v.8>0'5\ns220f&3[open the filter a little]\n",
    "category": "Autocode",
    "group": "The 3 and 8 laws"
  },
  {
    "name": "Host law 3 · protect growth",
    "detail": "A scoped group is editable and never replaced",
    "file": "autocode/agentic-laws/11-Host-law-3-protect-growth.syn",
    "code": "# Host law 3 · protect the music's growth\n# A scoped group is an editable body, never a replacement. &3 asks for a layer;\n# if the model fails, the safe layer is derived from the group's own parent, and\n# a local mutation is the last resort. Only the performer pauses.\n!t[Host law 3 · protect growth]\n!b100\n!&dev\n&3(\n  s165:s55i2v.6e0254'1.2\n  t330v.4e0254'0.8\n)\n;\ns220v.5e0254'1.5\n",
    "category": "Autocode",
    "group": "The 3 and 8 laws"
  },
  {
    "name": "K& · colonisation",
    "detail": "Sparse cells and noisy attractors · K354&",
    "file": "autocode/06-K-colonisation.syn",
    "code": "# Colonisation · sparse grains and noisy attractors\n# K354& : geometry N8 U0.5556 D1.3889; no static population expansion.\n# Play starts agentic growth; open Agents to choose model or behavior.\n# Only the parenthesized music is rewritten. Bottom AI shows input/output tokens.\n# Pause / Undo mutation in Agents; Cmd+. stops sound and blocks further adoption.\n!b90\n!&accu\nK354& (\ns[220 ~ 330 440 ~]v0.4e0254:n8p-0.6r2\nt[660 440 ~ 880]v0.2f5e0254:n16p0.6\nn2v0.06f6h2e0254'0.4p0r3\n)\n",
    "category": "Autocode"
  },
  {
    "name": "L& · living grammar",
    "detail": "Mutate productions, turns and branches · FM / noise",
    "file": "autocode/07-L-living-grammar.syn",
    "code": "# L&: Directed edits mutates rules; Accumulate preserves them and adds layers.\n# Noise and FM bindings remain musical material, not only pitches.\n# Play starts the agent; bottom AI shows activity even with Agents closed.\n!&accu\n!vl\nL& (\ntrunk=s165:s41.25i2v0.5e0254'0.12\nvein=n2v0.15f4h2'0.08\nL3/25 A>A[+B]A B>BB @A=trunk @B=vein\n)\n",
    "category": "Autocode"
  },
  {
    "name": "Law 1.1 · variation and repetition",
    "detail": "A cell, its variations, and an &3 invitation",
    "file": "autocode/agentic-laws/01-Law-1-1-variation.syn",
    "code": "# Law 1.1 · variation and repetition\n# A four-note cell is stated, varied by register, timbre and articulation, and\n# restated. The cell is the contract; the variations keep it recognisable.\n!t[Law 1.1 · variation and repetition]\n!b100\n!&dev\ncell=(s[220 247 262 294]v1e0'1)\n(cell)4\n;\n(t[330 392]v1e0'1)2\n;\n(a[220 247]v.8e0254'1)2\n;\n(cell)2\n# Agentic invitation: &3 asks for 33% more variation of the same cell.\n&3[keep the cell, vary register, timbre and articulation]\n",
    "category": "Autocode",
    "group": "The 3 and 8 laws"
  },
  {
    "name": "Law 2 · deviation and return",
    "detail": "A A B A: contrast becomes form only when the return is audible",
    "file": "autocode/agentic-laws/02-Law-2-deviation.syn",
    "code": "# Law 2 · deviation and return\n# A A B A. B changes register, rhythm and timbre; A returns as the premise.\n# The deviation is legible only because the return is audible.\n!t[Law 2 · deviation and return]\n!b100\n!&dev\n(s220v1e0'0.5)8\n;\n(t330v1e0'0.25 s392'0.25)8\n;\n(s220v1e0'0.5)8\n# &3 asks for a stronger B and an unmistakable return.\n&3[contrast, then return to the opening cell]\n",
    "category": "Autocode",
    "group": "The 3 and 8 laws"
  },
  {
    "name": "Law 3 · saturation and reset",
    "detail": "Accumulate, saturate, then a new low premise",
    "file": "autocode/agentic-laws/03-Law-3-saturation.syn",
    "code": "# Law 3 · saturation and reset\n# The same premise accumulates: faster, higher, denser; then a low new premise.\n# The reset is not a return; it is a new order after the saturation.\n!t[Law 3 · saturation and reset]\n!b100\n!&dev\n(s220v1e0'0.5)4\n;\n(s330v1e0'0.25)4\n;\n(s440v1e0'0.125)8\n;\n(s110v1e0'1)4\n# &3 asks to prolong the accumulation and make the reset unmistakable.\n&3[accumulate to saturation, then reset on a new low premise]\n",
    "category": "Autocode",
    "group": "The 3 and 8 laws"
  },
  {
    "name": "Law 4 · information and context",
    "detail": "Period / varied motif / noise field: Galanter's middle complexity",
    "file": "autocode/agentic-laws/04-Law-4-information.syn",
    "code": "# Law 4 · Shannon information with context\n# Three regimes: a period (H=0), a varied motif (middle H with memory), and a\n# dense noise field (high H). Galanter's value is the middle, not the maximum.\n!t[Law 4 · information and context]\n!b100\n!&dev\n(s220v1e0'0.25)8\n;\n(s[220 247 262 294]v1e0'0.25)8\n;\n(n2v.4f5'0.125)16\n# &3 asks for middle complexity with a recognisable cell, not more notes.\n&3[keep a middle Shannon complexity with a recognisable cell]\n",
    "category": "Autocode",
    "group": "The 3 and 8 laws"
  },
  {
    "name": "Law 5 · order, entropy, new order",
    "detail": "A plain cell, a dense field, a new plain cell",
    "file": "autocode/agentic-laws/05-Law-5-order-entropy.syn",
    "code": "# Law 5 · order → entropy → new order\n# A plain cell, a dense field, then a new plain cell. The third section is a new\n# order, not a return: the same law with a different premise.\n!t[Law 5 · order, entropy, new order]\n!b100\n!&dev\n(s220v1e0'0.5)8\n;\n(s[220 330 440 550]v1e0'0.125)8\n;\n(t330v1e0'0.5)8\n# &3 asks to open the middle and close on a new order.\n&3[open the middle, close on a new order]\n",
    "category": "Autocode",
    "group": "The 3 and 8 laws"
  },
  {
    "name": "Law 6 · strategic silence",
    "detail": "A one-second gap at a phrase edge, not a fade",
    "file": "autocode/agentic-laws/06-Law-6-silence.syn",
    "code": "# Law 6 · strategic silence\n# A phrase, a one-second gap, a contrasting phrase. The gap is written as a\n# section wait; it is absence of sounding material, not a notated rest inside a\n# continuous texture.\n!t[Law 6 · strategic silence]\n!b100\n!&dev\n(s220v1e0'0.5)8\n;1\n(s330v1e0'0.5)8\n# &3 asks for one strategic silence at the phrase edge, not a fade.\n&3[place one strategic silence at the phrase edge]\n",
    "category": "Autocode",
    "group": "The 3 and 8 laws"
  },
  {
    "name": "Law 7 · articulation and ornament",
    "detail": "Same pitch, staccato then sustained, with one appoggiatura",
    "file": "autocode/agentic-laws/07-Law-7-articulation.syn",
    "code": "# Law 7 · articulation and ornament\n# The same pitch, first staccato, then sustained. A short appoggiatura sits at\n# 0.9 s of the sustained phrase; articulation, not more notes, carries expression.\n!t[Law 7 · articulation and ornament]\n!b100\n!&dev\n(s220v1'0.05)32\n;\n(s220v1e0'1)4\n0.9s247v1'0.05\n# &3 asks for articulation and one ornament, not another layer.\n&3[articulate the same material; add one ornament]\n",
    "category": "Autocode",
    "group": "The 3 and 8 laws"
  },
  {
    "name": "Law 8 · mass and tutti",
    "detail": "Nine voices and a grain cloud: mass, not homophony",
    "file": "autocode/agentic-laws/08-Law-8-mass.syn",
    "code": "# Law 8 · mass/tutti\n# Nine simultaneous voices, then a grain cloud. Both are tuttis: a peak of\n# sounding mass, not necessarily a homorhythmic choir.\n!t[Law 8 · mass and tutti]\n!b100\n!&accu\n(s220v1e0'1 s277v1e0'1 s330v1e0'1 s392v1e0'1 s440v1e0'1 s523v1e0'1 s659v1e0'1 s784v1e0'1 s880v1e0'1)2\n;\nM80(n1v.08e0'0.05)'2\n# &3 asks for mass as a climax, then a release.\n&3[build a mass, then release it]\n",
    "category": "Autocode",
    "group": "The 3 and 8 laws"
  },
  {
    "name": "Major scale → panegyric monster",
    "detail": "A simple 8-second C-major seed that Development must turn into a tutti monster",
    "file": "autocode/agentic-laws/14-Major-to-monster.syn",
    "code": "# Major scale → panegyric monster\n# The seed is only a rising C-major scale, stated twice (8 s). Development must\n# keep the ascent as a motto and turn it into a panegyric: low brass, high\n# answer, feedback, talea, tutti mass. The host rejects a branch that only adds time.\n!t[Major scale → panegyric monster]\n!b96\n!&dev\n;scale\n(0s261.6'0.5 0.5s293.7'0.5 1s329.6'0.5 1.5s349.2'0.5\n 2s392'0.5 2.5s440'0.5 3s493.9'0.5 3.5s523.3'0.5)2\n0s130.8'8v0.15\n;monster\n;&[turn the major scale into a panegyric monster: keep its ascent as a motto, then add low brass FM, a high answer, feedback roar, a talea and a tutti mass; change the form and at least two non-formal dimensions]\n",
    "category": "Autocode",
    "group": "The 3 and 8 laws"
  },
  {
    "name": "Per-line modes · !&dev, !&accu, !&dir",
    "detail": "A mode prefix scopes one line; the next line keeps the patch default",
    "file": "autocode/agentic-laws/12-Per-line-modes.syn",
    "code": "# Per-line agent modes · !&dev, !&accu, !&dir\n# A mode at the start of a line scopes that line only; the next line keeps the\n# patch default. `0s&2` is a free sound at its default 440 with weight 2.\n!t[Per-line modes · dev, accu, dir]\n!b100\n;dev\n!&dev 0s&2\n0s165v.6e0254'1 1s220v.6e0254'1 2s247v.6e0254'1\n;accu\n!&accu 0s&5\n0s110v.6e0254'1 1s165v.6e0254'1 2s220v.6e0254'1\n;dir\n!&dir 0s&3\n0s82.5v.6e0254'1 1s110v.6e0254'1 2s165v.6e0254'1\n",
    "category": "Autocode",
    "group": "The 3 and 8 laws"
  },
  {
    "name": "R& · tropism",
    "detail": "Opposing pan / frequency trajectories · R254&",
    "file": "autocode/05-R-tropism.syn",
    "code": "# Tropism · two long opposing trajectories\n# R254& : geometry N4 U0.5556 D1.3889; no static population expansion.\n# Play starts agentic growth; open Agents to choose model or behavior.\n# Only the parenthesized music is rewritten. Bottom AI shows input/output tokens.\n# Pause / Undo mutation in Agents; Cmd+. stops sound and blocks further adoption.\n!&accu\nR254& (\ns110>220'8v0>0.6>0'8p-1>1'8f2>7'8e0r3\nt330>165'8v0>0.3>0'8p1>-1'8f7>3'8e0r2\n)\n",
    "category": "Autocode"
  },
  {
    "name": "S& · stolon",
    "detail": "Spatial cells, rests and echoes · S342&",
    "file": "autocode/03-S-stolon.syn",
    "code": "# Stolon · spatial cells, rests and echoes\n# S342& : geometry N8 U0.4444 D0.7444; no static population expansion.\n# Play starts agentic growth; open Agents to choose model or behavior.\n# Only the parenthesized music is rewritten. Bottom AI shows input/output tokens.\n# Pause / Undo mutation in Agents; Cmd+. stops sound and blocks further adoption.\n!b100 !sx\n!&accu\nS342& (\nuPTH o110\nt[n 1  3 5 ~  4]v0.5e0254:n8p-0.6d0.3\na[n 1 ~ 4  7 3]v0.3f4e0254:n8p0.6r2\n)\n",
    "category": "Autocode"
  },
  {
    "name": "01 · Independent grains",
    "detail": "Independent random draws / per-event duration / probability rests",
    "file": "control-functions/01-Independent.syn",
    "code": "# Independent random draws: v, f, p and duration do not share a variable.\n!t[Independent grains]\n(n2v?[.2:.8]f?[2:8]p?e0254'?[.1:.4]~?3)32\n",
    "category": "Routing",
    "group": "Control functions"
  },
  {
    "name": "01 · Raw speakers",
    "detail": "One signal per output · explicit IDs · no spatial algorithm",
    "file": "spatial/01-Raw-speakers.syn",
    "code": "# Discrete outputs, no spatial algorithm. 1 -> 2 -> 3 -> 4.\n# !spk rows: speaker ID, X right, Y up, Z depth, metres.\n# p[o1] addresses speaker ID 1. File channels follow !spk row order.\n!t[Four objects]\n!spk[[1 -1 0 -1] [2 1 0 -1] [3 1 0 1] [4 -1 0 1]]\n!vs\ns220v0>1>0'1e0p[o1]\n1s275v0>1>0'1e0p[o2]\n2s330v0>1>0'1e0p[o3]\n3s440v0>1>0'1e0p[o4]\n",
    "category": "Routing",
    "group": "Spatial output",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "02 · Across the wires",
    "detail": "p[o1>2] · raw linear output crossfades",
    "file": "spatial/02-Raw-crossfades.syn",
    "code": "# p[o1>2]: a linear crossfade between two raw outputs.\n# Every other output remains zero. No DBAP, calibration or gain normalization.\n# !spk compact XYZ: digits 0..9 map linearly to -1..1 metres.\n!t[Across the wires]\n!spk[000 900 909 009]\n!vs\ns110>165v0>2>0'8e0p[o1>2]\nt330>220v0>0.8>0'8e0p[o4>3]\n2n2v0>0.4>0'6e0f7>2h0.2>4p[o2>4]\n",
    "category": "Routing",
    "group": "Spatial output",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "02 · One accent, three consequences",
    "detail": "One seeded accent per candidate / correlated gain, filter and pan",
    "file": "control-functions/02-Correlated.syn",
    "code": "# accent is sampled ONCE per candidate, including silent ones.\n# Brightness, gain and stereo side inherit the same value.\n!t[One accent, three consequences]\naccent=[=?]\nvel=[=.2+.6accent]\nbright=[=2+6accent]\nside=[=2accent-1]\n(n2v[vel]f[bright]p[side]e1354'.6~?[.15])24\n",
    "category": "Routing",
    "group": "Control functions"
  },
  {
    "name": "03 · Two slow waves",
    "detail": "Event-index pitch offset / continuous envelope / GEN composition",
    "file": "control-functions/03-Two-waves.syn",
    "code": "# $n counts candidates, not seconds. Here it advances every .3 s.\n!t[Two slow waves]\npitch=[=20sin($n*.3)+15cos($n*.7)]\nshape=[0:0 .15:1 .7:.6 1:0]\n(s[=220+pitch]v[=.7shape($u)]p[=.6sin($n*.2)]e0'.3)40\n",
    "category": "Routing",
    "group": "Control functions"
  },
  {
    "name": "03 · XYZ trajectories",
    "detail": "p[423>111] / component ramps / DBAP",
    "file": "spatial/03-XYZ-trajectories.syn",
    "code": "# XYZ mode uses DBAP. Compare with 02: this interpolates a physical position.\n# Packed p[423>111] = three digits per XYZ endpoint, 0..9 -> -1..1.\n# Exact centre: p[x 0 0 0]. p[-1 0 1] still means a sequential pan.\n!t[Three trajectories]\n!spk[000 900 909 009]\n!vs\ns220v0>1>0'10e0p[423>111]\nt330v0>0.6>0'10e0p[x -1 0 -1]>[x 1 0 1]\na440v0>0.3>0'10e0f3>8p[x 0 -1>1 0]\n",
    "category": "Routing",
    "group": "Spatial output",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "04 · Breathing probability",
    "detail": "Periodic silence probability / candidates retain their temporal slots",
    "file": "control-functions/04-Breathing-probability.syn",
    "code": "# prob is the probability of an ATTACK; ~? takes probability of SILENCE.\n!t[Breathing probability]\nprob=[=clip(.5+.45sin($n*.17),.05,.95)]\n(n2v.6f6p?e0254'.12~?[1-prob])128\n# Conditional transformation probability uses a separate pair of brackets:\n# (s330v.4'.2?[prob][o+1r4])64\n",
    "category": "Routing",
    "group": "Control functions"
  },
  {
    "name": "04 · Output matrix",
    "detail": "Direct output gains · no normalization",
    "file": "spatial/04-Output-matrix.syn",
    "code": "# p[o ...] specifies per-output gains, 0..9, in speaker row order.\n# No normalization: 9 9 means two unity sends. v is independent.\n!t[Matrix shadows]\n!spk[000 900 909 009]\n!vs\ns110v0>1>0'8e0p[o 9 0 0 9]\nt220v0>0.7>0'8e0p[o 0 9 9 0]\na330v0>0.3>0'8e0p[o 9>0 0>9 0 0]\n",
    "category": "Routing",
    "group": "Spatial output",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "05 · A return between objects",
    "detail": "Whole feedback bus · reverb / chop / raw output crossfade",
    "file": "spatial/05-Shared-return.syn",
    "code": "# A shared raw crossfade after a complete feedback/effect chain.\n# Spatial p gathers this bus into one emitter; its internal feedback remains stereo.\n# Other bus effects preserve N lanes; spatial bus reverb is lane-wise mono.\n!t[A return between two objects]\n!spk[000 900 909 009]\n!vs\n{{n2v0.1'0.3e0}d0.017g1.05f5x0.3v1'6}h1r3p[o1>4]\n",
    "category": "Routing",
    "group": "Spatial output",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "05 · Accent orbits",
    "detail": "Shared accent controls amplitude AND continuous pan speed",
    "file": "control-functions/05-Accent-orbits.syn",
    "code": "# A strong attack also travels faster. The random accent holds for the gate.\n!t[Accent orbits]\naccent=[=?]\nvel=[=.2+.5accent]\nrate=[=.2+.8accent]\norbit=[=sin(2*pi*rate*$t)]\n(n2v[=vel*sin(pi*$u)]p[orbit]f[=2+5accent]e0'1.6)12\n# rate is in cycles per second; $t keeps its global transport phase.\n",
    "category": "Routing",
    "group": "Control functions"
  },
  {
    "name": "06 · Forest beside the room",
    "detail": "Eight outputs · parameter mappings independent of spatial p",
    "file": "spatial/06-Forest-and-room.syn",
    "code": "# Keep parameter XYZ mapping @fov independent of speaker placement.\n# SP in footer overlays speakers on the normal FOLD; !vs shows the room alone.\n!t[Forest beside the room]\n!spk[000 900 909 009 090 990 999 099]\n!vc\nG234@fov (s165v0.8e0254'0.35p[o1>8])\nH232@fov (t220v0.5e0254'0.5p[x -1>1 0 -1])\nS223@fov (n2v0.1e0254'0.3f6p[o3])\n",
    "category": "Routing",
    "group": "Spatial output",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "06 · Shared weather, different clocks",
    "detail": "Event-rate FM index / continuous filter and gain / separate layers",
    "file": "control-functions/06-Noise-FM.syn",
    "code": "!t[Shared weather]\naccent=[=?]\nidx=[=.5+5accent]\nnoise=(n2v[=.3sin(pi*$u)]f[=3+2sin($t*.8)]p[=sin($t*.6)]e0'2.4)\nmetal=(t[=110+20sin($n*.4)]:s27.5i[idx]v[=.2+.2accent]f[=5+3sin($u*pi)]p[=1-2accent]e1354'.6)\n(noise)8\n(metal)32\n# Each layer has its own candidate accent. References within ONE event share it.\n",
    "category": "Routing",
    "group": "Control functions"
  },
  {
    "name": "07 · Biome in a room",
    "detail": "Metres / room-shaped growth / physical bodies + contour",
    "file": "spatial/07-Room-organism.syn",
    "code": "# FOLD and the room share a physical volume; green growth, cyan sound, amber speakers.\n# X width / Y height / Z depth, in metres, centered at the room origin.\n# Without an explicit p, growth occupies the room in XYZ. @ still routes sound parameters.\n# !vp = parameter cube. !vs = room + organism + trajectories. !vd is reserved.\n!t[Biome in a room]\n!room[20 8 30]\nspkOCT\n!vs\nG234@fov (s165v1e0254'0.5)\nH232@fov (t220v0.7e0254'0.7)\nS223@fov (n2v0.15e0254'0.4f5)\n",
    "category": "Routing",
    "group": "Spatial output",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "07 · Cycle garden",
    "detail": "Transport-cycle macroform / enable Loop / gradual spectral evolution",
    "file": "control-functions/07-Cycle-garden.syn",
    "code": "# Enable transport LOOP: $c=0,1,2...; $t continues, $n restarts each cycle.\n!t[Cycle garden]\nevolution=[=.5+.5sin($c*.25)]\npitch=[=110+110evolution+15sin($n*.5)]\naccent=[=?]\n(s[pitch]:s27.5i[=.5+6evolution]v[=(.15+.4accent)*sin(pi*$u)]f[=2+6evolution]p[=sin($t*.3)]e0'.5~?[.1+.3*(1-evolution)])16\n",
    "category": "Routing",
    "group": "Control functions",
    "loop": true,
    "seed": 3181
  },
  {
    "name": "08 · Four wires, three places",
    "detail": "Multi-hop raw p / co-located speakers retain separate IDs",
    "file": "spatial/08-Raw-path.syn",
    "code": "# Co-located speakers 3 and 4 remain different raw outputs.\n# Three equal crossfades over nine seconds: 1 -> 4 -> 3 -> 2.\n# The 4 -> 3 gesture has no geometric travel, but changes the discrete destination.\n!t[Four wires, three places]\n!r[20 10 30]\n!spk[123 323 432 432]\n!vs\ns100v0>3>0'9e0p[o1>4>3>2]\n",
    "category": "Routing",
    "group": "Spatial output",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "08 · Morphological controls",
    "detail": "L-system morphology and GEN share the analytic control evaluator",
    "file": "control-functions/08-Morphology.syn",
    "code": "!t[Vein pressure]\namp=[0:0 .2:1 .7:.5 1:0]\nvein=(s$(220)v[=.4amp($u)]f[=2+5*$depth]p[=clip($x,-1,1)]e0'.3)\nL3:F/35 F>F[+F]F[-F]F @F=vein[=165+110*$depth]\n# $depth and $x are supplied by each turtle segment; controls never call the renderer.\n",
    "category": "Routing",
    "group": "Control functions"
  },
  {
    "name": "09 · Layout desk",
    "detail": "Stereo / raw rings / surround / overhead presets · compare roles",
    "file": "spatial/09-Layout-desk.syn",
    "code": "# ONE active speaker layout per score. Alt+Up/Down on spk cycles the preset list.\n# Ring/full-range: spk4 spk8 spk12 / spkQUA spkOCT spkDOD\n# Stereo/front: spk1 spk2 spk2.1 spk3.0 spk3.1 / spkMON spkSTE spkLCR\n# Surround: spk4.0 spk5.0 spk5.1 spk6.1 spk7.1 / spkSUR = 5.1\n# Heights: spk5.1.2 spk5.1.4 spk7.1.2 spk7.1.4 spk9.1.6\n# spk8 is eight full-range outputs; spk7.1 is seven plus LFE.\n# spk12 is a flat ring; spk7.1.4 is seven + LFE + four overhead channels.\n# These are editable output layouts, not Atmos/DTS bitstream encoders.\n# Positional DBAP never sends to LFE. Raw p[o4] may address LFE explicitly, without automatic filtering.\n!t[Layout desk]\n!room[20 10 30]\nspk8\n!vs\ns220v0>2>0'8e0p[o1>2>3>4]\nt330v0>0.6>0'8e0p[x -1 0 -1]>[x 1 0 1]\n",
    "category": "Routing",
    "group": "Spatial output",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "Feedback · output reverb",
    "detail": "Outer braces · shared post-chain processing",
    "file": "Feedback-output-bus.syn",
    "code": "# SHARED OUTPUT BUS\n# The outer r8 processes the complete feedback output, outside the return.\n# Its reverb tail survives the inner circuit's 16-second lifetime.\n# Turn LOOP off before Play to hear that tail decay naturally.\n# Cmd+. or Escape cuts all audio, buses and tails.\n!vc\n{{ s220v0.03'0.2e0 }d0.2g1.4f4x0.5v5'16}r8\n",
    "category": "Routing",
    "group": "Feedback & buses"
  },
  {
    "name": "Feedback circuit",
    "detail": "Shared stereo return · bounded self-oscillation",
    "file": "Feedback-circuit.syn",
    "code": "# FEEDBACK CIRCUIT\n# A tiny 20 ms seed; no microphone and no continuous excitation.\n# d = delay seconds, g = return gain, x = cross-routing 0..1.\n# f = lowpass 0..9, v = output level, final '16 = circuit lifetime.\n# Try g0.85 for decay, g1.12 for growth toward bounded saturation.\n# Keep output v independent from g. Cmd+. disconnects the circuit.\n!vc\n{ n1v0.03'0.02e0 }d0.012g1.12f6.6x0.35v2'16\n",
    "category": "Routing",
    "group": "Feedback & buses"
  },
  {
    "name": "FM feedback · whole-output fade",
    "detail": "FM excitation / return / reverb / postfix bus volume",
    "file": "Feedback-fm-output-fade.syn",
    "code": "# FM excitation -> feedback return -> shared reverb -> final output fade.\n# carrier : modulator; i changes modulation depth; voice v scales the carrier output.\n# All inner FM ramps last 5 seconds here. The circuit continues until 16 seconds.\n# Postfix )v9>0'20 fades the COMPLETE output, including the reverb tail.\n(\n {t82.5>1000'5:s270.5i9>0'5v1>0'5e0}d0.013g1.08f5.5x0.35v2'16\n)r4v9>0'20\n",
    "category": "Routing",
    "group": "Feedback & buses"
  },
  {
    "name": "Input · chopper",
    "detail": "ih3 · channel 1 · gated input and reverb",
    "file": "Input-chop.syn",
    "code": "# i = i1. h3 gates the input before reverb.\n# Default input duration is 8 seconds; here it is explicit 30 seconds.\n# i2 requires a device exposing at least two channels; it is not a second device selector.\n!i1=(0.9)\nih3r3v3e0'30\n",
    "category": "Routing",
    "group": "Inputs"
  },
  {
    "name": "Input · delay",
    "detail": "i = i1 · input trim · 30-second microphone study",
    "file": "Input-delay.syn",
    "code": "# Press Play to authorize microphone input. No input permission is requested on load.\n# i means i1, the first channel of the selected browser input device.\n# !i1 is input trim on a 0..1 scale; v keeps the normal 0..9 sound level.\n# Stop releases the microphone. id0.3 = channel 1 + delay 0.3 seconds.\n!i1=(0.9)\nid0.3v3e0'30\n",
    "category": "Routing",
    "group": "Inputs"
  },
  {
    "name": "MIDI · arpeggiated instrument",
    "detail": "arp inside the definition · live template",
    "file": "inputs/03-MIDI-arp.syn",
    "code": "# MIDI · arpeggiated score-timbre instrument\n# The arp is written inside the definition, so each incoming note\n# becomes the same three-note figure through the instrument's timbre.\n!mdev1\ninstA=sm1nvm1v'arp7'/2)3\ninstA\n",
    "category": "Routing",
    "group": "Inputs"
  },
  {
    "name": "MIDI · cross-map note and velocity",
    "detail": "m1.V pitch · m1.N volume",
    "file": "inputs/05-MIDI-cross-map.syn",
    "code": "# MIDI · cross-map note and velocity\n# Frequency comes from raw velocity (m1.V, 0–127);\n# volume comes from normalized note (m1.N, 0–9).\n!mdev1\ninstA=sm1.Vvm1.N\ninstA\n",
    "category": "Routing",
    "group": "Inputs"
  },
  {
    "name": "MIDI · invert the note",
    "detail": "m1.n! · 127 − note",
    "file": "inputs/04-MIDI-invert-note.syn",
    "code": "# MIDI · invert the incoming note\n# m1.n is the MIDI note; ! inverts it inside 0–127.\n# note 60 becomes 67, note 69 becomes 58.\n!mdev1\ninstA=sm1.n!\ninstA\n",
    "category": "Routing",
    "group": "Inputs"
  },
  {
    "name": "MIDI · invert velocity",
    "detail": "m1.v! · 9 − velocity",
    "file": "inputs/06-MIDI-invert-velocity.syn",
    "code": "# MIDI · invert velocity\n# m1.v is velocity in the 0–9 scale; ! makes 9 − v.\n!mdev1\ninstA=sm1.nvm1.v!\ninstA\n",
    "category": "Routing",
    "group": "Inputs"
  },
  {
    "name": "MIDI · list and select an input",
    "detail": "!mlist comments · !mdev4 / !mdev=4 · activity LED",
    "file": "inputs/01-MIDI-list.syn",
    "code": "# MIDI · list and select an input\n# !mlist writes the device list below the command as # comments.\n# !mdev4 / !mdev=4 / !mdev\"Klais\" select one; 0 selects none.\n# The 5 px LED left of Play reports the last note, CC or sysex on hover.\n!mlist\n!mdev1\ns220'1\n",
    "category": "Routing",
    "group": "Inputs"
  },
  {
    "name": "MIDI · live controllers",
    "detail": "}r2fm1.b wheel / f5:m1.b,2 / m1.cc74 knob / m1.a pressure / m1.v / m1.n",
    "file": "inputs/07-MIDI-live-controllers.syn",
    "code": "# MIDI · live controllers — a wheel, knob or pressure moves a running control.\n# Outside instrument lines, m<channel>.<field> after a control is read live, not per note:\n#   m1.b  pitch-bend wheel        m1.cc74  any CC (here 74)     m1.a  aftertouch\n#   m1.v  last velocity           m1.n     last note\n# fm1.b      the controller owns the whole range of f (centre 4.5, 0…9)\n# f5:m1.b,2  the filter stays at 5 until you move the wheel, then 5 ± 2\n# Before the first message a control rests at its written value; values glide in ~10 ms.\n# Works on sounds (v p f d r) and on {…} buses; not yet on feedback circuits with g.\n# !mlist lists the devices, !mdev picks one; without !mdev the first input is used.\n!mdev1\n!b120\n;<the wheel opens a drum bus>\n{s[. . oh . . . . . . . . . . . . . ]:n16 s[hh hh . . hh . hh . hh . hh . hh . hh .]:n16 s[bd . . . . . . bd . . bd . . . . bd]:n16}r2fm1.b\n;<around a written value>\n{s[bd . . bd . . bd .]:n16 a55'2v2}r2f5:m1.b,2\n;<a knob on a drone>\na55'12v3f5:m1.cc74,3r2\n;<pressure deepens a tremolo>\ns220'12v3:m1.a,3\n;<velocity colours the next sound>\nt330'12v3f4:m1.v,3\n;<the last key places a sound in stereo>\ns440'12v2p:m1.n,1\n",
    "category": "Routing",
    "group": "Inputs"
  },
  {
    "name": "MIDI · score-timbre instrument",
    "detail": "instA=sm1nvm1v · call instA · note/velocity · 'm1g holds while the key is down",
    "file": "inputs/02-MIDI-instrument.syn",
    "code": "# MIDI · score-timbre instrument\n# instA=sm1nvm1v defines the instrument; the call instA activates it.\n# m1n is the key, m1v its velocity. Without a gate the written duration plays out\n# after note-off; write 'm1g as the duration to hold the note while the key is down,\n# then release with its envelope: instA=sm1nvm1v'm1g. A repeated key fades in 12 ms.\n# The template keeps this sound's wave, effects and arp, not a generic sine.\n!mdev1\ninstA=sm1nvm1v\ninstA\n",
    "category": "Routing",
    "group": "Inputs"
  },
  {
    "name": "Nested groups · shared chain",
    "detail": "Two returns / shared chop / reverb / final fade",
    "file": "Feedback-nested-group-chain.syn",
    "code": "# Nested composition: two feedback returns mix, chop together, then reverb, then fade.\n# () groups / repeats; postfix v/r/h/d process the complete mixed output in order.\n# {} with g closes an actual audio feedback loop. Nested () are composition, not recursion.\n(\n (\n  {n2v0.03e0'0.05}d0.013g1.06f5.4x0.2v1.5'12\n  {t110:s27.5i6v0.1e0'0.2}d0.029g1.03f4.8x0.4v1.2'12\n )h0.2>3'12r4\n)v9>0'18\n",
    "category": "Routing",
    "group": "Feedback & buses"
  },
  {
    "name": "No-input · two bands",
    "detail": "Independent returns · drive · cross-coupled delays",
    "file": "Feedback-two-bands.syn",
    "code": "# NO-INPUT · TWO BANDS\n# Two continuously excited, cross-coupled resonant returns.\n# b = band centres Hz, q = reciprocal Q, k = drive before tanh.\n# d and g accept left,right; x adds the other channel's output.\n# v is outside the return path. Cmd+. or Escape stops all audio.\n# Try b145,620 g0.82,0.75 k4, then apply with Cmd+Enter.\n!vc\n{\n n2v0.03p-1'24e0\n n1v0.03p1'24e0\n}b220,880q0.25,0.2k2.5g0.72,0.68d0.013,0.029x0.35v4'24\n",
    "category": "Routing",
    "group": "Feedback & buses"
  },
  {
    "name": "Output desk · named functions",
    "detail": "Eight minimal chains / comment-uncomment / explicit feedback",
    "file": "buses/01-Output-desk.syn",
    "code": "# OUTPUT DESK / choose one active case; comment/uncomment with Cmd/Ctrl+/.\n# () groups and finite repetitions; {} gathers audio; only explicit g enables feedback.\n# Processors read left-to-right. p and f ramps without a time span the whole bus.\n!b128\nroll=(n[1 1 1 1 1 1 1 1]v0.7e0012:n16f7)\nkick=(s[55 ~ ~ ~ 55 ~ ~ ~]v3e0093:n16)\n\n# 01 One named expression, one shared pan sweep.\n{roll}p1>-1\n# 02 One shared filter opens over roll's complete duration.\n# {roll}f1>8\n# 03 Combine two instruments, then filter / pan / delay / reverb the mix.\n# {kick roll}f2>8p-0.6>0.6d0.1875r3\n# 04 Chop BEFORE reverb: the tail crosses the silent gates.\n# {roll}h2r6\n# 05 Chop AFTER reverb: the wet tail is also gated.\n# {roll}r6h2\n# 06 Process each branch separately, then filter the complete mix.\n# {{kick}p-0.4 {roll}p0.4d0.1875}f3>8r3\n# 07 Pan/filter separately before and after a shared reverberant stage.\n# {{roll}p1>-1f2>8}r5f8>3p-1>1\n# 08 Feedback is explicit; its filter/delay live inside the return.\n# {{n2v0.02'0.03e0}g1.08d0.013f5v2'4}f8>2p1>-1r3\n",
    "category": "Routing",
    "group": "Buses & chains",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "Parallel machines · nested chains",
    "detail": "Three instruments / independent branches / shared output mix",
    "file": "buses/02-Parallel-machines.syn",
    "code": "# PARALLEL MACHINES / three instrument functions / nested serial and parallel buses.\n# The outer bus hears the MIX, so its effects really share one input.\n# Read the curly scopes from inside out; effects within a suffix are left-to-right.\n# f/p without times follow the complete child form; fixed delays remain in seconds.\n!b128\nkick=(s[55 ~ ~ ~ 55 ~ ~ ~]v3e0093:n16)\nroll=(n[1 ~ 1 1 ~ 1 1 1]v0.6e0002:n16f8)\nbass=(a[55 ~ 82.5 55]v0.8e0253:n8f3)\n\n{\n {((kick roll)8)}f2>8p-0.7>0.7d0.1875r3\n {((bass)8)}f5>2h0.2>3'7.5p0.7>-0.7r2\n}f8>3r4h1v7\n",
    "category": "Routing",
    "group": "Buses & chains",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "PLAY · keyboard and touch",
    "detail": "Cmd E / Q-A pairs / eleven values from cursor / custom faders",
    "file": "PLAY-values.syn",
    "code": "# PLAY — leave the cursor at this score and Cmd/Ctrl+E.\n# Q/A: N digit; W/S: U digit; E/D: D digit; R/F: Hz;\n# T/G and Y/H: volume endpoints; U/J: FM index;\n# I/K, O/L, P/; and [/apostrophe: ADSR stages.\n# Hold Shift for a finer decimal step (discrete digits remain whole).\n# U L = next loop; U W = live writing; PLAY also performs hot edits with manual U.\n# Cmd/Ctrl+E again restores ordinary typing. E in the bottom bar does the same.\nG588@gop ?111v3>1i2e0254'0.11r4p-1>1\n# Comma shortens / period lengthens the first written time from the anchor.\n# Numeric times use seconds and their decimal calibre; n figures halve/double duration.\n# To control reverb and pan, leave PLAY, place the cursor there, enter again.\n",
    "category": "Routing",
    "group": "Inputs"
  },
  {
    "name": "Return and voice · shared chain",
    "detail": "Feedback / local singing / branch pan / post-return filter",
    "file": "buses/03-Return-and-voice.syn",
    "code": "# RETURN AND VOICE / a real return plus a generated spoken modulator / shared output chain.\n# First use downloads local Kokoro. English voice; text stays local.\n# The g branch is feedback. Outer f is a post-return filter, not the feedback filter.\n# Literal pitch Hz here. Four one-second carrier cells make a four-second verse.\n{\n {{n2v0.025'0.03e0}g1.08d0.013f5v1.2'4}p-0.5f6>2\n {l[the circuit remembers every word]:a[110 165 220 147]v3'1}p0.5d0.25r3\n}f8>4r4p-0.3>0.3v6\n",
    "category": "Routing",
    "group": "Buses & chains",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "Shared duration · seven tones",
    "detail": "One bus gesture / missing gates inherit / written durations retained",
    "file": "buses/04-Shared-duration.syn",
    "code": "# SHARED GATE / seven simultaneous tones, one ten-second pan/filter gesture.\n# '10 supplies the missing gates; explicit note gates keep priority.\n{s100 s200 s300 s400 s500 s700 s800}p1>-1f5>3'10\n# {s100'2 2s200 s300'3}p1>-1f5>3'10  # gates: 2, 8 and 3 seconds\n# Rhythmic sequences, finite-repeat clocks and feedback excitations keep their own gates.\n",
    "category": "Routing",
    "group": "Buses & chains",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "Start here · feedback desk",
    "detail": "16 minimal comment/uncomment cases · one file · also in Help",
    "file": "Feedback-primer.syn",
    "code": "# FEEDBACK DESK — one file, one active line at a time\n# Comment the current line with #, uncomment the next one, then Cmd+Enter.\n# Loop OFF lets one circuit finish; Cmd+. / Escape stops all sound and returns.\n# Explicit g makes {} a feedback return; without g, {} is a plain audio bus.\n# Inside a return = excitation; outside = gain g, filter f, cross-feed x,\n# output level v, and circuit lifetime 'seconds. d is omitted here:\n# the internal delay defaults to 12 ms, with a slight stereo asymmetry.\n\n# 01 — dry excitation, no return circuit: hear the seed alone.\n# s220v3e0254'0.15\n\n# 02 — first closed loop: a brief seed keeps returning, then decays.\n{s220v3e0254'0.15}g0.6f8v4'4\n\n# 03 — g0: the lowpass circuit has no recirculation; one filtered seed.\n# {s220v3e0254'0.15}g0f8v4'4\n\n# 04 — longer memory: raise return gain, keep the same seed/output level.\n# {s220v3e0254'0.15}g0.94f8v4'5\n\n# 05 — grow toward self-oscillation from a small noise seed.\n# {n2v0.03e0'0.05}g1.08f7v2'8\n\n# 06 — grow, then decay: change return gain without changing output level.\n# {n2v0.03e0'0.05}g1.08>0.6'8f7v2'8\n\n# 07 — filter the recirculating signal: brightness changes on each pass.\n# {n1v0.1e0'0.05}g1.05f8>2'8v2'8\n\n# 08 — x0 isolates the returns; x1 feeds each side into the other.\n# {s220v2p-1e0254'0.15}g0.94f8x0>1'6v4'6\n\n# 09 — two excitations enter ONE shared circuit.\n# {s220v2p-0.6e0254'0.2 t330v1p0.6e0254'0.2}g0.94f7v3'6\n\n# 10 — a sustained injection: contrast this with a short starting seed.\n# {n2v0.1e0'3}g0.85f5v3'6\n\n# 11 — chop the INJECTION; the return continues between its pulses.\n# {s165v1h2e0'3}g0.94f7v3'6\n\n# 12 — chop the complete OUTPUT; the internal circuit still runs.\n# ({s165v1e0'3}g0.94f7v3'6)h2\n\n# 13 — add one reverb after the complete return circuit.\n# ({s220v2e0254'0.15}g0.94f7v3'6)r4\n\n# 14 — fade the COMPLETE result, including the reverb tail.\n# (({s220v2e0254'0.15}g0.94f7v3'6)r4)v9>0'10\n\n# 15 — two independent circuits: braces do not share their return paths.\n# {s165v2e0254'0.15}g0.92f6v3'6 {t247.5v1e0254'0.15}g0.95f7v3'6\n\n# 16 — explicit FM excitation, not a nested feedback circuit.\n# {t82.5:s27.5i4v1e0254'0.2}g1.04f6v2'8\n\n# Digital silence is not a seed. g changes regeneration; v changes listening level.\n# The audible result also depends on filtering, saturation and circuit delay.\n# Nested () compose processors. Actual refeeding requires an explicit g return.\n",
    "category": "Routing",
    "group": "Feedback & buses",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "Feedback after the seed",
    "detail": "A brief native injection / evolving digital image memory / independent sound",
    "file": "visuals/18-Native-Hydra-seed.syn",
    "code": "!t[Feedback after the seed]\nspk5.1\n# Injection ends at .15 s; the returned image continues evolving.\n# The silent zero-level point sets a four-second visual window.\n# This is digital image memory, not a physiological afterimage.\n# The strike lasts as long as the bright bar. The delay continues across the four-second window.\ns520v4'0.15e0092\ns520v.8d.35r5'4e0\nv[b.025,.18x.28v8'0.15 p.001v0'4]\nh[\n src(o0).scale(1.008).rotate(.025)\n .color(.985,.985,.985,1)\n .add(src(v),1).out(o0)\n]\n",
    "category": "Hydra",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "Hydra · anticipation",
    "detail": "$a breathes in before each written onset / $o at the attack",
    "file": "visuals/02-Hydra-anticipation.syn",
    "code": "# HYDRA · ANTICIPATION\n# The written future is known: $a rises from 0 to 1 during the half second\n# BEFORE each written onset, then $o takes over at the attack.\n# The image breathes in, the sound breathes out. Sparse onsets make it visible.\n!vh\n!b60\nh[shape(4 $a*.4+.1 .02).rotate($a*.8).diff(osc(6 .1 1).mult(shape(64 $o*.8 .3))).out()]\ns[110 ~ ~ 165 ~ ~ ~ 220]v4e0258:n4r4\n",
    "category": "Hydra"
  },
  {
    "name": "Hydra · camera and the world",
    "detail": "s0.initCam() / s1 screen / s2 image / s3 video / src(sN) / fold stays separate",
    "file": "visuals/07-Hydra-camera.syn",
    "code": "# HYDRA EXTERNAL SOURCES — s0..s3 bring the outside world in.\n#   s0.initCam()          the webcam (the browser asks permission on first use)\n#   s1.initScreen()       a screen / window share\n#   s2.initImage(\"url\")   an image      s3.initVideo(\"url\")  a video\n# Feed any of them to src(sN) and treat it like a Hydra source.\n# The FOLD growth canvas stays available as src(fold), independent of s0..s3.\n# !vh enters Hydra; the camera reacts to the sounding onset $o.\n!vh\n!b96\nh[s0.initCam()\n  src(s0).color(-1,1).modulate(osc(6,0.1).rotate($o),0.02).out()]\n# a quiet pulse so $o has something to follow\ns[c c f g c]'1v4r3\n",
    "category": "Hydra"
  },
  {
    "name": "Hydra · first light",
    "detail": "h[] material / !vh / $o onset pulse / live visual edits",
    "file": "visuals/01-Hydra-first-light.syn",
    "code": "# HYDRA · FIRST LIGHT\n# h[...] is visual material: Hydra chains read as data, never run as code.\n# !vh shows it in FOLD and behind the editors. Delete !vh and the music is unchanged.\n# $o = onset pulse: every note strikes the image and decays with its own release.\n# Edit numbers inside h[] while playing (Alt arrows work): visuals change live, audio keeps running.\n!vh\n!b120\nh[osc(18 .04 1.4).kaleid(5).scale($o*.7+1).color(.8 .4 $o+.3).out()]\ns[220 330 ~ 440 330 ~ 275 ~]v3e0254:n8r2\n",
    "category": "Hydra"
  },
  {
    "name": "Hydra · over the growth",
    "detail": "src(fold) / $x $y $z sounding centre / detach FOLD for a second screen",
    "file": "visuals/03-Hydra-over-the-growth.syn",
    "code": "# HYDRA · OVER THE GROWTH\n# src(fold) is the FOLD growth canvas itself: Hydra post-processes the organism.\n# $x $y $z are the weighted centre of everything sounding (pan / pitch / intensity),\n# so the image leans where the sound is. Detach FOLD (↗) and press ⛶ for a second screen.\n!vh\nh[src(fold).modulate(noise(3 .2) $z*.2+.05).scrollX($x*.3).kaleid($y*3+3).blend(o0 .6).out()]\nG234 (s220v1e0254'0.25p?r3)\n",
    "category": "Hydra"
  },
  {
    "name": "Hydra · voices and sections",
    "detail": "$kick.o / $pad / $b beat / $f spectrum / ;section visual cues",
    "file": "visuals/04-Hydra-voices-and-sections.syn",
    "code": "# HYDRA · VOICES AND SECTIONS\n# $name reads a named expression: $kick = its sounding gate, $kick.o = its onsets,\n# $kick.a = its anticipation. $b = beat phase from !b. $f0…$f7 = measured spectrum.\n# An h[] after ;name is a visual cue: the scene changes when that section is heard.\n!vh\n!t[Two rooms of light]\n!b124\nkick=(s[55 ~ ~ ~ 55 ~ ~ ~]v4e0094:n16)\npad=(t[220 275 330 412.5]v1.2e3358:n2r5)\n;dark\nh[voronoi(6 .3 $kick.o*.8).thresh(.5).mult(osc(40 .1 $b)).out()]\n(kick\npad)2\n;bright\nh[osc(30 .02 1).modulate(voronoi(4 $f1*4) $kick.o*.5).hue($b).saturate($pad*3).out(o1) render(o1)]\n(kick\npad)2\n",
    "category": "Hydra"
  },
  {
    "name": "Hydra + syNo · apomixis pulse",
    "detail": "A clonal voices SOUND / $o births / $g density / $y pitch lean",
    "file": "visuals/06-Growth-apomixis-pulse.syn",
    "code": "# HYDRA + syNo · APOMIXIS PULSE (A clonal lineage SOUNDS)\n# A N36 generates clonal voices that detach generation by generation; each birth\n# is a note. The disc blooms on $o, grows with $g (sounding density) and leans\n# by $y (pitch). The amber capsules you see are the notes you hear.\n!vh\n!b60\nA N36 U0.18 D1.4\ns110v3e0255'0.34r3\nt165v2e0144'0.2\nh[src(fold).color(0.95 0.75 0.55).add(shape(64 $o*0.7 0.35).scale(0.4+$g*0.5).color(1 0.9 0.8) $o*0.5).modulateScale(src(fold) $y*0.3+0.1).out()]\n",
    "category": "Hydra"
  },
  {
    "name": "Hydra + syNo · growth, linear stem",
    "detail": "G phyllotaxis SOUNDS / src(fold) / linear $c camera / $o node births",
    "file": "visuals/05-Growth-linear-stem.syn",
    "code": "# HYDRA + syNo · GROWTH, LINEAR STEM (G phyllotaxis SOUNDS)\n# G N40 generates the music: one sounding node per generation, a stem along the\n# pitch axis, linear in time. src(fold) is that sounding structure; the camera\n# rises linearly with $c and every note birth blooms through $o. One clock.\n!vh\n!b60\nG N40 U0.08 D1\ns110v2.5e0254'0.4r2\nt220v1e0153'0.2\nh[src(fold).scale(0.85+$c*0.4).scrollY(0.22-$c*0.45).color(0.55 0.95 0.78).add(src(fold).colorama($o*0.4+0.05) $o*0.6).out()]\n",
    "category": "Hydra"
  },
  {
    "name": "Hydra feedback orbit",
    "detail": "Previous-frame return / scale, rotation and gain / fixed-step replay",
    "file": "visuals/17-Native-Hydra-feedback.syn",
    "code": "!t[Hydra feedback orbit]\nspk5.1\n# The native source stays compact. Hydra feeds its previous output back into itself.\n# The return is transformed and attenuated once per frame at the selected fps.\n# Two turns in eight seconds, and a delay that keeps sounding after each cycle, as the image return does.\ns180o:s.25i12v2'8d.12r3e0\nv[R-90>630(p.025x.35v4'8)]\nh[\n src(o0).scale(1.012).rotate(.018)\n .color(.97,.97,.97,1)\n .add(src(v),1).out(o0)\n]\n",
    "category": "Hydra",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "Hydra scene director",
    "detail": "Twelve-second audiovisual study / independent audio cues at 0, 4, 8 / two-second visual and sonic dissolve",
    "file": "visuals/19-Native-Hydra-scenes.syn",
    "code": "!t[Hydra scene director]\nspk5.1\n# Three four-second scenes. The click marks each shared onset.\n# Rotation is 60 degrees per second throughout: one octave vibrato at one sixth of a hertz.\n# $t: global score seconds. $e: elapsed scene seconds. $u: scene phase 0–1.\n# R continues at 60 degrees/second across all three native source phrases.\n;<Source>\nv[R-90>150(S6(p.022x.45v4'4))]\ns880'0.04v2.4>0e0\ns220o:s.1667i12v0>1.8>0'4e0\nh[src(v).out(o0)]'4m0\n;<Return>\nv[R150>390(S6(p.022x.45v4'4))]\ns660'0.04v2.4>0e0\ns220o:s.1667i12v0>1.8'4e0\nh[\n src(o0).scale(1.008).rotate(.012)\n .color(.98,.98,.98,1).add(src(v),1).out(o0)\n]'4m1\n;<Dissolve>\nv[R390>630(S6(p.022x.45v4'4))]\ns440'0.04v2.4>0e0\n# The outgoing timbre fades for two seconds; the incoming one peaks at t=10.\ns220o:s.1667i12v1.8>0'2e0\na220f5v0>1.8>0'4e0\n# The visual crossfade also spans t=8..10, with both scene states evolving.\nh[src(v).rotate($e*.3).color(1,.35+$u*.65,.6,1).out(o0)]'4m0>1'2\n",
    "category": "Hydra",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "Hydra wire",
    "detail": "src(v) / native texture into Hydra / one circular master for WORLD and export",
    "file": "visuals/16-Native-Hydra-wire.syn",
    "code": "!t[Hydra wire]\nspk5.1\n# v[] is the generated source; h[] names the final visual pipeline explicitly.\n# src(v) keeps the front-at-bottom native orientation.\n# Two turns in six seconds: one octave vibrato at one third of a hertz.\ns220o:s.333i12v2'6e0\nv[R-90>630(b.025,.12x.48v6'6) p.012v2'6]\nh[src(v).out(o0)]\n",
    "category": "Hydra",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "Scene clocks",
    "detail": "Pure Hydra score / global $t, scene $e and phase $u / independent scene duration",
    "file": "visuals/20-Native-Hydra-clocks.syn",
    "code": "!t[Scene clocks]\nspk5.1\n# No sound or v[] is needed to own duration: each h[] advances the section clock.\n# Each scene repeats the same local gesture, despite different global start times.\n# Half a turn in four seconds, then the same half turn, then −0.4 radians per second.\n;<First>\ns220o:s.125i12v2'4e0\nh[osc(12,.1,0).rotate($u*3.14159265).out(o0)]'4m0\n;<Again>\ns220o:s.125i12v2'4e0\nh[osc(12,.1,0).rotate($u*3.14159265).out(o0)]'4m0\n;<Crossfade>\ns110o:s.0637i8v2'4e0\nh[osc(6,.1,0).rotate(-$e*.4).out(o0)]'4m0>1'2\n",
    "category": "Hydra",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "Z-tunnel · six temporal studies",
    "detail": "48 seconds / six sections / > scene paths, $u curvature, Voronoi, eased arrays and carried feedback / synchronized independent audio",
    "file": "visuals/25-Hydra-Z-tunnel.syn",
    "code": "!t[Z-tunnel · six temporal studies]\n!b60\nspk5.1\n# One patch, six eight-second scenes. WORLD: choose Zenith view, or M for Master.\n# > is a one-shot path over the current h[] duration, with no automatic loop.\n# $u is scene phase 0..1; $e is scene seconds; $t is global score seconds.\n# The click marks each shared onset.\n# Ring count × 10 is the carrier. A written phase magnitude ÷ 10 is the index.\n# These are radial-flow studies, not a calibrated 3D depth projection.\n;<01 Linear approach>\ns880'0.04v2.4>0e0\ns240:s60i[=4.8*$u]v0>2>0'8e0\nh[\n domeRings(24,0>-48)\n .color(.4,.7,1,1).brightness(-.15)\n .out(o0)\n]'8m0\n;<02 Accelerating phase>\ns784'0.04v2.4>0e0\ns240:s60i[=4.8*$u*$u]v0>2>0'8e0\n# Quadratic phase: the angular motion accelerates continuously.\nh[\n domeRings(24,-48*$u*$u)\n .color(.3>.8,.6>.2,1,1).brightness(-.15)\n .out(o0)\n]'8m0>1'1\n;<03 Cells approach>\ns660'0.04v2.4>0e0\ns120:s30i[=.55+1.65*$u]v0>2>0'8e0\n# The Voronoi texture itself expands from the image centre.\nh[\n voronoi(12,0,0).scale(.55>2.2)\n .modulate(domeRings(16,-$e*3),0>.035>0)\n .color(1,.35>.7,.12,1).brightness(-.1)\n .out(o0)\n]'8m0>1'1\n;<04 Cellular rings>\ns587.33'0.04v2.4>0e0\ns240>360>240v0>2>0'8e0\nh[\n domeRings(24>36>24,-$e*6)\n .modulate(voronoi(3>9>3,.04,0),0>.12>0)\n .mult(voronoi(8,.02,0).contrast(1.4))\n .color(.5,1,.6,1).brightness(-.08)\n .out(o0)\n]'8m0>1'1\n;<05 Breathing in beats>\ns523.25'0.04v2.4>0e0\ns160:s40i1>4>1v0>2>0'8e0\n# A cyclic, eased four-value array: one eight-second cycle at 60 BPM.\n# This deliberately breathes in/out, rather than moving only forwards.\nh[\n domeRings([16,24,40,24].fast(.5).smooth(1).ease(\"easeInOutQuad\").offset(.5),-$e*6)\n .scale(1>1.15>1).color(.4,.6,1,1).brightness(-.15)\n .out(o0)\n]'8m0>1'1\n;<06 Forward memory>\ns440'0.04v2.4>0e0\ns240>120:s60i6>0v0>2>0'8e0\n# Carry the previous image, expand its return at fixed 60 Hz, and inject fresh rings.\n# $t keeps a global phase while the other paths follow this scene's local duration.\nh[\n src(o0).scale(1.006>1.018>1.006).color(.97,.97,.97,1)\n .blend(domeRings(24>12,-$t*5).modulate(voronoi(4,.02,0),0>.04>0).color(.7,.4,1,1),.06>.18>.06)\n .out(o0)\n]'8m1\n",
    "category": "Hydra"
  },
  {
    "name": "01 · One orbit",
    "detail": "One point / 8-second return / R and >",
    "file": "perception/01-One-orbit.syn",
    "code": "!t[Perception · one orbit]\nspk5.1\n# 1. Play in WORLD Master. A point makes one revolution every 8 seconds.\n# 2. At 8 seconds it returns to its initial angle; the gate lasts 16 seconds.\n# 3. Change only the final R angle, then compare the return time.\n# Two revolutions in sixteen seconds: the voice sweeps one octave at one eighth of a hertz.\ns220o:s.125i12v2'16e0\nv[\n R-90>630(p.025x.55v6'16)\n p.012v2'16\n]\n",
    "category": "Dome",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "02 · Differential ensemble",
    "detail": "Four radii / rates 1:2:3:4 / common return",
    "file": "perception/02-Differential-ensemble.syn",
    "code": "!t[Perception · differential ensemble]\nspk5.1\n# 1. Four points share one clock, with rates 1:2:3:4.\n# 2. Each rate is revolutions per 8 seconds. The vibrato uses that same rate; the pitch tells the points apart.\n# 3. Watch the split at 4 seconds and the common return at 8 seconds.\n# 4. Keep radii and levels fixed while editing one R endpoint.\ns220o:s.125i12v2'16e0\ns330o:s.25i12v2'16e0\ns440o:s.375i12v2'16e0\ns550o:s.5i12v2'16e0\nv[\n R-90>630(p.025x.26v6'16)\n R-90>1350(p.025x.40v6'16)\n R-90>2070(p.025x.54v6'16)\n R-90>2790(p.025x.68v6'16)\n p.012v2'16\n]\n",
    "category": "Dome",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "03 · Rate laws",
    "detail": "Consecutive versus odd rates / shared period",
    "file": "perception/03-Rate-laws.syn",
    "code": "!t[Perception · rate laws]\nspk5.1\n# 1. Compare consecutive rates with odd rates. All other settings stay fixed.\n# 2. Both ensembles return after 8 seconds inside each section.\n# 3. At 4 seconds the odd ensemble aligns on the opposite ray.\n;<Consecutive>\n# Rates 1, 2, 3 and 4 revolutions per 8 seconds.\ns220o:s.125i12v2'16e0\ns330o:s.25i12v2'16e0\ns440o:s.375i12v2'16e0\ns550o:s.5i12v2'16e0\nv[\n R-90>630(p.025x.26v6'16)\n R-90>1350(p.025x.40v6'16)\n R-90>2070(p.025x.54v6'16)\n R-90>2790(p.025x.68v6'16)\n p.012v2'16\n]\n;<Odd>\n# Rates 1, 3, 5 and 7 revolutions per 8 seconds.\ns220o:s.125i12v2'16e0\ns330o:s.375i12v2'16e0\ns440o:s.625i12v2'16e0\ns550o:s.875i12v2'16e0\nv[\n R-90>630(p.025x.26v6'16)\n R-90>2070(p.025x.40v6'16)\n R-90>3510(p.025x.54v6'16)\n R-90>4950(p.025x.68v6'16)\n p.012v2'16\n]\n",
    "category": "Dome",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "04 · Break and return",
    "detail": "One displaced phase / recovery / visible hold",
    "file": "perception/04-Break-and-return.syn",
    "code": "!t[Perception · break and return]\nspk5.1\n# 1. Four R waypoints divide 24 seconds into three equal 8-second segments.\n# 2. At 8 seconds only the fourth point misses the common ray by 30 degrees.\n# 3. At 16 seconds correspondence returns; the final segment holds it visibly.\n# 4. Remove the 30-degree displacement (1380 becomes 1350) and compare.\n# Each point vibrates while it turns, then holds a plain tone for the last eight seconds.\n# The fourth voice is slightly faster, then slightly slower: that is the 30-degree miss.\ns220o:s.125i12v2'8e0\n8s220o:s.125i12v2'8e0\n16s220v2'8e0\ns330o:s.25i12v2'8e0\n8s330o:s.25i12v2'8e0\n16s330v2'8e0\ns440o:s.375i12v2'8e0\n8s440o:s.375i12v2'8e0\n16s440v2'8e0\ns550o:s.5104i12v2'8e0\n8s550o:s.4896i12v2'8e0\n16s550v2'8e0\nv[\n R-90>270>630>630(p.025x.26v6'24)\n R-90>630>1350>1350(p.025x.40v6'24)\n R-90>990>2070>2070(p.025x.54v6'24)\n R-90>1380>2790>2790(p.025x.68v6'24)\n p.012v2'24\n]\n",
    "category": "Dome",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "05 · Stationary adaptation",
    "detail": "Adapt 12 s / rest 2 s / uniform test 8 s",
    "file": "perception/05-Stationary-adaptation.syn",
    "code": "!t[Perception · stationary adaptation]\nspk5.1\n# 1. Play the whole piece: 12 seconds adaptor, 2 rest, 8 test.\n# 2. The small centre cue stays fixed; the rest of the test is uniform grey.\n# 3. Rest and test have identical pixels. No digital trace is retained.\n# 4. v3 is the computational midpoint of the preceding s12v6 field.\n# Observer reports are separate: an afterimage is not guaranteed.\n;<Adapt>\n# Twelve spatial cycles, heard twenty times higher so the pitch sits in range.\ns240v4'12e0\nv[s12v6'12 p.012v2'12]\n;<Rest>\n# The same quiet noise in rest and test: the pixels are the same undifferentiated field.\nn1v1.2'2e0\nv[b2,2v3'2 p.012v2'2]\n;<Test>\nn1v1.2'8e0\nv[b2,2v3'8 p.012v2'8]\n",
    "category": "Dome",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "06 · Motion adaptation",
    "detail": "Moving adaptor / rest / stationary test",
    "file": "perception/06-Motion-adaptation.syn",
    "code": "!t[Perception · motion adaptation]\nspk5.1\n# 1. The adaptor drifts through six phase cycles over 12 seconds.\n# 2. A 2-second uniform rest precedes an 8-second stationary grating.\n# 3. The test uses the adaptor's final phase; no reverse motion is drawn.\n# 4. Compare with lesson 05, then change only adaptor duration and phase endpoint.\n# Auditioning Test alone skips the adapting exposure.\n;<Adapt>\n# Six phase cycles in twelve seconds: one octave vibrato at one half hertz.\ns240o:s.5i12v4'12e0\nv[s12p0>37.6991118431v6'12 p.012v2'12]\n;<Rest>\nn1v1.2'2e0\nv[b2,2v3'2 p.012v2'2]\n;<Test>\n# The grating is still. The voice holds the same pitch, without the drift.\ns240v4'8e0\nv[s12p37.6991118431v6'8 p.012v2'8]\n",
    "category": "Dome",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "07 · Identical targets",
    "detail": "Equal grey targets / different surrounds / reveal",
    "file": "perception/07-Identical-targets.syn",
    "code": "!t[Perception · identical targets]\nspk5.1\n# 1. Both small targets have v4.5, surrounded by different grey levels.\n# 2. O1 makes each target an opaque layer: adding it would change its value.\n# 3. In Reveal the targets approach each other over a common background.\n# 4. Compare appearance with equal digital values; projection is not calibrated here.\n;<Context>\n# The two surrounds differ in pitch and level. The two targets are the same tone, placed left and right.\ns180v1.2'8e0\ns720v5'8e0\ns440p-.45v2.5'8e0\ns440p.45v2.5'8e0\nv[\n b.7,.7x-.45v1.5'8 b.7,.7x.45v7.5'8\n (b.16,.16x-.45v4.5'8)O1\n (b.16,.16x.45v4.5'8)O1\n]\n;<Reveal>\n# One background, and the two targets move toward the centre on the same path as their x positions.\ns360v2'8e0\ns440p-.45>-.1v2.5'8e0\ns440p.45>.1v2.5'8e0\nv[\n b2,2v3'8\n (b.16,.16x-.45>-.1v4.5'8)O1\n (b.16,.16x.45>.1v4.5'8)O1\n]\n",
    "category": "Dome",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "08 · Visibility sweep",
    "detail": "Fixed reference / varying contrast / fixed midpoint",
    "file": "perception/08-Visibility-sweep.syn",
    "code": "!t[Perception · visibility sweep]\nspk5.1\n# 1. Left contrast stays fixed; right contrast rises and falls over 12 seconds.\n# 2. Both patterns are composited over a fixed computational midpoint of 0.5.\n# 3. K limits their area; O changes contrast around that midpoint.\n# 4. Change only the right O path. Do not replace it with a v fade.\n# No response log or threshold estimation is implemented: this is a stimulus sweep.\n# Left contrast stays at index 1.2. The right index follows the written opacity path, times ten.\ns330:s82.5i1.2v2'12e0\ns660:s165i0>.2>2>.2>0v2'12e0\nv[\n b2,2v4.5'12\n (s12p1.5707963268v9'12)K(b.7,1.2x-.45v9'12)O.12\n (s12p1.5707963268v9'12)K(b.7,1.2x.45v9'12)O0>.02>.2>.02>0\n p.012v2'12\n]\n",
    "category": "Dome",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "09 · Shared clock, independent sound",
    "detail": "Differential returns / independent synchronized cues",
    "file": "perception/09-Shared-clock.syn",
    "code": "!t[Perception · shared clock, independent sound]\nspk5.1\n# 1. The same four revolution rates as lesson 02, each a vibrato.\n# 2. 880 Hz marks the initial/common ray at 0 and 8 seconds.\n# 3. 440 Hz marks the split at 4 and 12 seconds.\n# 4. Move an audio onset to compare coincidence with deliberate offset.\ns220o:s.125i12v2'16e0\ns330o:s.25i12v2'16e0\ns440o:s.375i12v2'16e0\ns550o:s.5i12v2'16e0\nv[\n R-90>630(p.025x.26v6'16)\n R-90>1350(p.025x.40v6'16)\n R-90>2070(p.025x.54v6'16)\n R-90>2790(p.025x.68v6'16)\n p.012v2'16\n]\ns880'0.08v1>0e0r2\n4s440'0.08v1>0e0r2\n8s880'0.08v1>0e0r2\n12s440'0.08v1>0e0r2\n",
    "category": "Dome",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "10 · Breathing symmetry",
    "detail": "Named function / intensity / numeric radial paths",
    "file": "perception/10-Breathing-symmetry.syn",
    "code": "!t[Perception · breathing symmetry]\nspk5.1\n# 1. One named function controls six points' intensity on the global score clock.\n# 2. Numeric > paths still own radial motion and rotation over twenty seconds.\n# 3. Change the .1 Hz function rate, leaving the written > paths untouched.\n# Six partials breathe with the function. One revolution in twenty seconds is a vibrato at .05 Hz.\nbreath=[=.5+.5*sin(tau*.1*$t)]\ns220v[=1+2*breath]'20e0\ns330v[=1+2*breath]'20e0\ns440v[=1+2*breath]'20e0\ns550v[=1+2*breath]'20e0\ns660v[=1+2*breath]'20e0\ns770v[=1+2*breath]'20e0\ns110o:s.05i8v1'20e0\nv[\n R0>360(S6(p.025x.3>.7>.3v[=2+5*breath]'20))\n p.012v2'20\n]\n",
    "category": "Dome",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "11 · Phase functions",
    "detail": "Carrier / modulator / relative phase",
    "file": "perception/11-Phase-functions.syn",
    "code": "!t[Perception · phase functions]\nspk5.1\n# 1. $e is elapsed time inside the field. Phase stays in radians.\n# 2. Each section changes which generator reads the temporal function.\n# 3. Compare carrier motion, modulator motion and opposite phase trajectories.\nphase=[=tau*.15*$e]\n;<Carrier>\n# The pitch sweeps with the same .15 Hz phase law, restarted in each section.\ns220o:[=12*sin(tau*.15*$u*6)],1v2'6e0\nv[s12p[phase]:s3i3v4'6]\n;<Modulator>\ns330o:[=12*sin(tau*.15*$u*6)],1v2'6e0\nv[s12:s3p[phase]i3v4'6]\n;<Relative>\ns220o:[=12*sin(tau*.15*$u*6)],1v2'6e0\ns440o:[=-12*sin(tau*.15*$u*6)],1v1.4'6e0\nv[s12p[phase]:s3p[=-phase]i3v4'6]\n",
    "category": "Dome",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "12 · Global and local clocks",
    "detail": "Global $t / owner $e / normalized $u",
    "file": "perception/12-Global-local-clocks.syn",
    "code": "!t[Perception · global and local clocks]\nspk5.1\n# 1. Inner bar uses global $t; outer bar uses owner elapsed $e.\n# 2. Both turn at 60 degrees per second.\n# 3. In section Two the global bar continues its written phase; elapsed time restarts.\n# 4. $u always spans 0–1 across its owning event or complete process.\n# Both bars turn at 60 degrees per second, so both voices vibrate at one sixth of a hertz.\n# The second voice restarts with the local clock; the first keeps the same rate.\n;<One>\ns220o:s.1667i12v2'8e0\ns330o:s.1667i12v2'8e0\nv[\n R[=60*$t](b.04,.15x.4v5'8)\n R[=60*$e](b.04,.15x.65v5'8)\n p.012v2'8\n]\n;<Two>\ns220o:s.1667i12v2'8e0\ns330o:s.1667i12v2'8e0\nv[\n R[=60*$t](b.04,.15x.4v5'8)\n R[=60*$e](b.04,.15x.65v5'8)\n p.012v2'8\n]\n",
    "category": "Dome",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "13 · Contrast function",
    "detail": "Fixed reference / periodic contrast / fixed midpoint",
    "file": "perception/13-Contrast-function.syn",
    "code": "!t[Perception · contrast function]\nspk5.1\n# 1. The left contrast stays fixed. The right contrast oscillates at .1 Hz.\n# 2. O composites both fields around computational midpoint .5.\n# 3. Change only the function rate or amplitude; keep reference and masks fixed.\n# This schedules a stimulus. It does not record responses or estimate a threshold.\n# Left index stays at 1.2. The right index is the contrast function times ten, on the score clock.\ncontrast=[=.06+.06*sin(tau*.1*$e)]\ns330:s82.5i1.2v2'20e0\ns660:s165i[=.6+.6*sin(tau*.1*$t)]v2'20e0\nv[\n b2,2v4.5'20\n (s12p1.5707963268v9'20)K(b.7,1.2x-.45v9'20)O.12\n (s12p1.5707963268v9'20)K(b.7,1.2x.45v9'20)O[contrast]\n p.012v2'20\n]\n",
    "category": "Dome",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "14 · One function, independent generators",
    "detail": "Shared clock / visual radius and level / sonic index and level",
    "file": "perception/14-Shared-function.syn",
    "code": "!t[Perception · one function, independent generators]\nspk5.1\n# 1. Image and sound read the same global .1 Hz control for twenty seconds.\n# 2. The visual points and the audio oscillator remain independent generators.\n# 3. Compare the visual intensity/radius maximum with the sonic intensity/index maximum.\n# 4. Edit only the shared function, then only one destination's scale.\nbreath=[=.5+.5*sin(tau*.1*$t)]\nv[\n R0>360(S6(p.025x[=.3+.2*breath]v[=2+5*breath]'20))\n p.012v2'20\n]\ns110:s27.5i[=1+3*breath]v[=.5+1.5*breath]'20e0\n",
    "category": "Dome",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "15 · Marked phase function",
    "detail": "Actual s! generator / phase / depth / intensity curves",
    "file": "perception/15-Marked-phase-function.syn",
    "code": "!t[Perception · marked phase function]\nspk5.1\n# 1. s! sends this actual field generator to audio at its written frequencies.\n# 2. Carrier phase, PM depth and intensity reuse the resolved visual control curves.\n# 3. This differs from lesson 14, which shares a control across independent generators.\n# 4. Geometry and masks remain visual transformations, without implicit audio processing.\nbreath=[=.5+.5*sin(tau*.2*$e)]\nv[s!110p[=sin(tau*.2*$e)]:s27.5i[=1+3*breath]v[=1+2*breath]'12]\n",
    "category": "Dome",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "16 · Growth excitations",
    "detail": "Actual node events / fitted visual gates / shared excitation envelopes",
    "file": "perception/16-Growth-excitations.syn",
    "code": "!t[Perception · growth excitations]\nspk5.1\n# 24 seconds / three eight-second sections / Loop off / seed 3181.\n# A nested v[] follows the immediately preceding growth sound or named call.\n# The whole visual template fits that excitation's final gate automatically.\n# v9 follows the source's written level and excitation envelope.\n# 1. Change the seed: sound and image use the same actual nodes.\n# 2. Change only the tone gate below: the marks follow it without regeneration.\n# 3. Change only .65 in the visual position: audio stays unchanged.\ntone=(s165:s41.25i[=1+3*$gen]v4'1.2e1454p[x [=$x] [=$y] [=$z]])\n;<Birth and position>\nG334@t_f (\n tone\n v[p[=.025+.015*($y+1)]x[=.65*$x]y[=.65*$z]v9]\n)\ns20v0'8e0\n;<Inheritance and size>\nA244^0.6@t_f (\n tone\n v[p[=.025+.04*$gen]x[=.65*$x]y[=.65*$z]v9]\n)\ns20v0'8e0\n;<Cloud and body>\nG334@mwj (\n M?30(s?[180:900]v.6'0.035eG)j[180 420:0.6 900:0.4],.6'1.2v4e1454p[x [=$x] [=$y] [=$z]]\n v[b.035,.09x[=.65*$x]y[=.65*$z]v9]\n)\ns20v0'8e0\n",
    "category": "Dome",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "29 · Tunnel · native surface",
    "detail": "30 s / Loop off / dome camera follows the Blender tunnel / texture[v] scrolls on the surface UV",
    "file": "world/29-Tunnel-native-texture.syn",
    "code": "!t[Tunnel · native surface]\nspk5.1\n# 30 seconds / authored dome camera / independent spectator / Loop off.\n# Geometry follows the supplied Blender tunnel: horizontal rings, radius wave, curved axis.\n# texture[v] maps the native source onto the tunnel's explicit UV coordinates.\n# Change texture offset without changing the camera path or audio.\nfade=[0:0 .06:1 .9:1 1:0]\nphase=[=tau*.12*$t]\nv[s!55p[phase]:s13.2i0>2>4>0v[=4*fade]'30]\nx[\n room0[100,100,100]\n dome[room0[0,0,0],follow[flow,.04>.65'30]]\n tunnel[room0[0,0,0],5,name[flow],length[50],segments[100],resolution[50],amplitude[1.5],period[10],bend[.1],curve[.1],\n  texture[v,repeat[2,3],offset[0>.5'30,0]],tint[1,.18,.1]]\n]\n",
    "category": "Dome",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "30 · Tunnel · Hydra reflections",
    "detail": "30 s / Loop off / Hydra is the metal environment, not a UV map / roughness and metallic",
    "file": "world/30-Tunnel-Hydra-reflections.syn",
    "code": "!t[Tunnel · Hydra reflections]\nspk5.1\n# 30 seconds / Hydra is the reflected environment, not a UV material.\n# Camera rays see black outside the mesh; the metal receives a generated environment.\n# This recalls the supplied World-node arrangement; it does not reproduce Blender Magic Texture.\n# Compare roughness .05 versus .3, or metallic 0 versus 1.\nfade=[0:0 .06:1 .9:1 1:0]\n{s55:s13.2i0>2>4>0v[=3*fade]'30e0}r2,2\nh[osc(12,.08,.5).modulate(noise(4,.08),.2).color(1,.05,.12).add(osc(5,-.1,1.7).rotate(.8).color(.1,.2,1),.5).brightness(-.08).mult(solid(1,1,1).brightness(-1+min(1,$u/.06,(1-$u)/.1))).out()]'30\nx[\n room0[100,100,100]\n dome[room0[0,0,0],follow[flow,.04>.65'30]]\n environment[h,3]\n tunnel[room0[0,0,0],5,name[flow],length[50],segments[100],resolution[50],amplitude[1.5],period[10],bend[.1],curve[.1],\n  metallic[1],roughness[.05>.3>.05'30],tint[1,.08,.035]]\n]\n",
    "category": "Dome",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "31 · Helix · Hydra surface",
    "detail": "30 s / Loop off / texture[h] on a helix / geometry spin and UV offset share the score clock",
    "file": "world/31-Helix-Hydra-texture.syn",
    "code": "!t[Helix · Hydra surface]\nspk5.1\n# 30 seconds / a separate helix geometry to compare with the curved tunnel.\n# texture[h] follows UV coordinates; spin[] turns the actual geometry.\n# Hydra phase, UV offset and geometry spin run on the same score clock.\nfade=[0:0 .06:1 .9:1 1:0]\ns110:s27.5i0>2>4>0v[=3*fade]'30e0\nh[osc(8,.08,.8).modulate(noise(3,.05),.15).color(1,.25,.1).mult(solid(1,1,1).brightness(-1+min(1,$u/.06,(1-$u)/.1))).out()]'30\nx[\n room0[100,100,100]\n dome[room0[0,0,0]]\n helix[room0[0,1,0],3,turns[6],height[12],width[.9],spin[0>120>0'30],texture[h,repeat[4,1],offset[0>.8'30,0]]]\n]\n",
    "category": "Dome",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "32 · Tunnel · quilt continuity",
    "detail": "30 s / Loop off / texture[q] GPU stripe / offset rolls, spin holds the middle third / pan keeps three turns",
    "file": "world/32-Tunnel-quilt.syn",
    "code": "!t[Tunnel · quilt continuity]\nspk5.1\n# 30 seconds / Loop off / a straight tube, so spin turns around the tunnel axis.\n# texture[q] paints one UV stripe on the GPU. Offset scrolls that stripe one turn every 10 seconds.\n# 0–10 the tube stays and the stripe rolls. 10–20 the tube spins one turn and the stripe holds. 20–30 the spin holds and the stripe rolls again.\n# Pan keeps those three turns, including through the visual hold.\nfade=[0:0 .06:1 .9:1 1:0]\ns220p[=sin(tau*$t/10)]v[=4*fade]'30e0\nx[\n room0[40,80,40]\n dome[room0[0,0,0],follow[flow,.08>.92'30]]\n tunnel[room0[0,0,0],4,name[flow],length[40],segments[64],resolution[48],amplitude[0],period[10],bend[0],curve[0],\n  texture[q,repeat[1,1],offset[0>1>2>3'30,0]],spin[0>0>360>360'30]]\n]\n",
    "category": "Dome",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "33 · Tunnel · quilt onset",
    "detail": "16 s / Loop off / q[] stripe / $t scrolls, $o widens each written attack",
    "file": "world/33-Tunnel-quilt-onset.syn",
    "code": "!t[Tunnel · quilt onset]\n!b60\nspk5.1\n# 16 seconds / Loop off. Eight notes, two seconds each.\n# q[] is one UV expression, read as data. u is across the surface.\n# $t is score seconds. $o is the written attack: it rises with each note and falls within a few hundredths of a second.\n# The stripe scrolls one turn across the phrase and widens on each attack.\ns[220 277 330 392 440 494 554 659]'16v3e0\nv[\n q[band(u-$t*.0625, .02+.06*$o)]\n]\nx[\n room0[40,80,40]\n dome[room0[0,0,0],follow[flow,.08>.92'16]]\n tunnel[room0[0,0,0],4,name[flow],length[40],segments[64],resolution[48],amplitude[0],period[10],bend[0],curve[0],texture[q,repeat[1,1]]]\n]\n",
    "category": "Dome",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "Coordinate displacement",
    "detail": "W moves a complete receiver / horizontal signed displacement / fields, marks and composed branches / independent audio at 0, 4, 8",
    "file": "visuals/24-Native-displacement.syn",
    "code": "!t[Coordinate displacement]\nspk5.1\n# W moves the horizontal sampling coordinate of a complete receiver.\n# Strength is in master-disc radii; positive driver values push material right.\n# Middle grey and transparent driver areas are neutral. All paths reuse >.\n# The click marks the shared onset. Displacement .15 is heard as index 1.5, the same shape.\n;<A field bends another field>\nv[\n (s12p0>6.2831853072:s3i1v6'4)W0>.15>0(R90(s2p0>6.2831853072v9'4))\n]\ns880'0.04v2.4>0e0\ns220:s55i0>6.2831853072v2'4e0\ns330:s82.5i0>1.5>0v1.5'4e0\n;<Symmetry under displacement>\nv[\n s2v.5'4\n (R0>90(S6(p.035x.5v7'4)))W0>.2>0(R90(s2p0>6.2831853072v9'4))\n]\ns660'0.04v2.4>0e0\ns220:s55i0>2>0v2'4e0\n;<The whole composition bends>\nv[\n s2v.5'4\n (s12p0>1:s3i2v8'4)D(s12p0>-1:s3i2v8'4)K((s2p0>6.2831853072v9'4)O.8)W0>.18>0(R90(s3p0>6.2831853072v9'4))O0>1>0\n]\ns440'0.04v2.4>0e0\ns220:s55i0>1.8>0v0>2>0'4e0\n",
    "category": "Dome",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "Coupled and independent",
    "detail": "s! sends the native field to audio / unmarked video and independent sound meet at second 1",
    "file": "visuals/11-Native-audio-send.syn",
    "code": "!t[Coupled and independent]\n# At second 1 the same shape is heard in the pitch range: 12 and 3 Hz sit below it, so both are written ×20.\n1s240:s60i0>4v0>7>0'10\nv[\n # Audio and image share this generator, including its written 12 Hz.\n 0s!12:s3i0>4v0>7>0'10\n # Video only. The line above is its twin, so the two stay in step.\n 1s12:s3i0>4v0>7>0'10\n]\n",
    "category": "Dome",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "Cyclic symmetry",
    "detail": "S6 sectors / nested rotation / localized points and bars",
    "file": "visuals/12-Native-symmetry.syn",
    "code": "!t[Cyclic symmetry]\n# S6 folds the field into six equal sectors around the zenith.\n# R rotates the material inside those sectors. Six partials sound the six sectors.\n# The slow pitch glide follows the written turn of 120 degrees: one third of a cycle in twelve seconds.\n{s220e0 s330e0 s440e0 s550e0 s660e0 s770e0}v2'12\ns110o:s.0278i0>8v1.2'12e0\nv[\n S6(\n  R0>120(\n   p.025x.5v6'12\n   b.018,.14x.68v3'12\n  )\n )\n]\n",
    "category": "Dome",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "Dome song · melody, chords and taleas",
    "detail": "Two minutes / Intro, Bridge, Lineup, Chorus, Coda / three marked staves / shared beat, scene paths, reverb and unmarked noise",
    "file": "visuals/26-Dome-song-form.syn",
    "code": "!t[Dome song · melody, chords and taleas]\n!b96\nspk5.1\n# Two minutes / 48 bars / D minor / three marked staves.\n# WORLD: Zenith view. SCORE: S (scroll), M (marked only).\n# _ sends notes to SCORE; named expressions keep Melody, Chords and Bass separate.\n# Noise is audible but unmarked. No samples, live inputs or audio sends from video.\n# Music and dome share section origins and the 96 BPM clock.\n# $b is beat phase; 1-$b gives a falling pulse. > follows each scene's duration.\n# Talea: X accent, x attack, . rest, _ tie. Its quoted span is one rhythm pass.\n# Pitch colour and talea cycle until both return; repeat whole phrases with )N.\n\n;<Intro>\n# 0–20 s / eight bars. Four pitches meet four attacks in each five-second talea.\nmelody=(s_[n4 d a f e]'[X . x _ x . x _]'5v1.25e0353p-.2)\nchords=(t_[dm bb f c]'[x _ _ _]'2.5v.5e1454p.3f1600)\nbass=(t_[n2 d bb1 f2 c2]'[X . . .]'2.5v1.4e0252p0f650)\n{ (melody)4 (chords)2 (bass)2\n  n1'20v0>.12>0e0fh1800p-1>1\n}r3,1.8\nh[\n domeRings(12>18,-$e*2).scale(1+(1-$b)*.02)\n .color(.15>.4,.3>.65,.8,1).brightness(-.2).out(o0)\n]'20m0\n\n;<Bridge>\n# 20–40 s / eight bars. Eight pitches need two passes of the four-attack talea.\nmelody=(s_[n4 e g bb d5 c5 a g e]'[x _ . x x . x _]'5v1.35e0353p.2)\nchords=(t_[gm dm bb a]'[x _ _ _]'2.5v.55e1454p-.3f1800)\nbass=(t_[n2 g d bb1 a1]'[X . . .]'2.5v1.5e0252p0f700)\n{ (melody)2 (chords)2 (bass)2\n  n1'20v0>.18>0e0fh2400p1>-1\n  15s1730:s231i0>7>0v0>.18>0'5e0p-.6>.6\n}r3,1.8\nh[\n voronoi(5>9,0,0).scale(.85>1.3)\n .modulate(domeRings(12,-$e*2),0>.05>0)\n .color(.8,.25>.5,.4,1).brightness(-.2).out(o0)\n]'20m0>1'2\n\n;<Lineup>\n# 40–60 s / eight bars. Eight pitches against six attacks: 24 notes over four passes.\nmelody=(s_[n4 d f a g f e c# d]'[X x . x X x . x]'5v1.5e0253p-.25>.25)\nchords=(t_[dm bb gm a]'[x _ _ _]'2.5v.6e1353p.3f2200)\nbass=(t_[n2 d d3 bb1 bb2 g2 g3 a2 a3]'[X . x .]'2.5v1.5e0252p0f800)\n{ melody (chords)2 (bass)2\n  n1'20v0>.22>.12e0fh2800h2>5p-1>1\n}r3,1.8\nh[\n domeRings(16>32,-$e*4).kaleid(4)\n .modulate(voronoi(6,.02,0),.02>.09)\n .scale(1+(1-$b)*.025).color(.3,.9,.65,1)\n .brightness(-.15).out(o0)\n]'20m0>1'2\n\n;<Chorus>\n# 60–100 s / sixteen bars. The eight-note hook now meets eight straight attacks.\nmelody=(s_[n4 d f a c5 a g f e]'[X x x x X x x x]'5v1.55e0253p-.15)\nchords=(t_[dm bb f c]'[x _ _ _]'2.5v.65e1353p.3f2400)\nbass=(t_[n2 d)4 bb1)4 f2)4 c2)4]'[X x x x]'2.5v1.5e0252p0f800)\n{ (melody)8 (chords)4 (bass)4\n  n1'40v.08>.18>.08e0fh3200h4p1>-1\n  10s1730:s231i0>5>0v0>.14>0'10e0p-.7>.7\n  30s1297:s173i0>5>0v0>.14>0'8e0p.7>-.7\n}r3,1.8\nh[\n domeRings(24>40>24,-$e*5)\n .add(osc(8,.03,0).kaleid(6),.1>.25>.1)\n .scale(1+(1-$b)*.045).color(.7,.45,1,1)\n .brightness(-.1).out(o0)\n]'40m0>1'2\n\n;<Coda>\n# 100–120 s / eight bars. Attacks stop early; the last bars contain the shared tail.\nmelody=(s_[n4 d c5 a g f e c# d]'[x _ x _ x _ x _]'5v1.2e0454p.2\n  10s_[n4 d a f d]'[x . x _]'2.5v.9e0454p0)\nchords=(t_[dm bb a dm]'[x _ _ _]'2.5v.5e1454p-.3f1400\n  10t_[dm]'pad'2.5v.4e1454p0f1100)\nbass=(t_[n2 d bb1 a1 d2]'[X . . .]'2.5v1.3e0252p0f600\n  10t_[n2 d]'2.5v1e0454p0f500)\n{ melody chords bass\n  n1'14v.12>0e0fh2200p-1>1\n}r3,1.8v9>9>9>0'20\nh[\n domeRings(24>8,-$e*1.5).modulate(voronoi(3,0,0),.04>0)\n .color(.4,.6,1,1).brightness(-.1)\n .mult(solid(1>1>1>0,1>1>1>0,1>1>1>0)).out(o0)\n]'20m0>1'3\n",
    "category": "Dome"
  },
  {
    "name": "Flash-lag alignment",
    "detail": "Silent baseline / localized moving and flashed bars / exact 60 fps alignment",
    "file": "visuals/15-Native-flash-lag.syn",
    "code": "!t[Flash-lag alignment]\nspk5.1\n# Export at 60 fps. Preview: choose 60 fps and step at t=1.\n# The moving bar turns once per second: the voice sweeps one octave at 1 Hz.\n# Each one-frame flash is a click of the same length.\n# Inner bar: six continuous revolutions in six seconds.\n# Outer bar: one-frame flashes at 1, 3 and 5 seconds, with exact angular alignment.\n# '1/60 means one sixtieth of a second; the flash is not painted behind the mover.\n# The central point is a fixation reference, not gaze tracking.\ns220o:s1i12v2'6e0\n1s1760'1/60v4e0092\n3s1760'1/60v4e0092\n5s1760'1/60v4e0092\nv[\n p.012v2'6\n R-90>2070(b.025,.12x.48v6'6)\n 1b.12,.025y-.64v6'1/60\n 3b.12,.025y-.64v6'1/60\n 5b.12,.025y-.64v6'1/60\n]\n",
    "category": "Dome",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "Masks and layers",
    "detail": "K moving aperture / D small phase differences / O black-layer transparency / independent audio at 0, 4, 8",
    "file": "visuals/22-Native-masks-layers.syn",
    "code": "!t[Masks and layers]\nspk5.1\n# Prefix spelling retained for comparison with Receiver chains.\n# K(material)(mask): mask luminance controls material coverage.\n# D(A)(B): absolute difference. O is opacity, independent of light level v.\n# Bodies share their process clock; all numeric paths use >.\n# The click marks the shared onset. The sustained voice follows the scene's own path.\n;<Moving aperture>\nv[\n s2v.5'4\n K(s12p0>6.2831853072:s3i2v6'4)(R0>180(b.35,1.8x.35v9'4))\n]\ns880'0.04v2.4>0e0\ns220:s55i0>6.2831853072v2'4e0\ns330p0>1v1.5'4e0\n;<Small difference>\nv[\n D(s18p0:s3i2v7'4)(s18p0>.6:s3i2v7'4)\n]\ns660'0.04v2.4>0e0\ns180:s45i2v2'4e0\ns180:s45i2.6v2'4e0\n;<Black can be transparent>\nv[\n s8p0>6.2831853072v6'4\n # At O0 the black bar is invisible; at O1 it covers the background.\n O0>1>0(R0>180(b.35,1.8x.35v0'4))\n]\ns440'0.04v2.4>0e0\ns330:s82.5i0>6.2831853072v0>2>0'4e0\n",
    "category": "Dome",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "One revolution",
    "detail": "R0>360 / master-disc coordinates / fixed zenith reference",
    "file": "visuals/14-Native-rotation.syn",
    "code": "!t[One revolution]\n# Positive R angles turn counterclockwise in the master, around the zenith.\n# Point radius, bar width/height and x/y use the unit-radius master disc.\n# One revolution in eight seconds is one octave vibrato at one eighth of a hertz.\ns220o:s.125i12v2'8e0\nv[\n R0>360(\n  b.025,.18x.55v7'8\n  p.025x.7v4'8\n )\n p.012v2'8\n]\n",
    "category": "Dome",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "Particles 01 · dot grid · 1 px to grain",
    "detail": "16 s / q[] dot grid / $o widens the dots on each attack / tunnel surface / loop off",
    "file": "images/dome/particles/01-Grid-size.syn",
    "code": "# PARTICLES 01 · a dot grid from 1 px to a grain.\n# q[] is one UV expression, read as data. Black between dots; $o widens them\n# on each written attack. The tunnel gives the grid a 3D surface.\n!t[Tunnel · particle grid]\n!b60\nspk5.1\ns[220 277 330 392 440 494 554 659]'16v3e0f2>8>2r2>5\nv[\n q[1-smoothstep(.18,.20+.16*$o,max(abs(fract(u*48)-.5),abs(fract(v*48)-.5)))]\n]\nx[\n room0[40,80,40]\n dome[room0[0,0,0],follow[flow,.08>.92'16]]\n tunnel[room0[0,0,0],4,name[flow],length[40],segments[64],resolution[48],amplitude[0],period[10],bend[0],curve[0],texture[q,repeat[1,1]]]\n]\n",
    "category": "Dome",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "Particles 02 · L-system bursts",
    "detail": "8 s / L2 tree, 25 events / every attack blooms the dot field / detuned FM bark / loop off",
    "file": "images/dome/particles/02-L-bursts.syn",
    "code": "# PARTICLES 02 · L-system bursts. The tree has few events; each attack ($o)\n# makes the many dots bloom. A detuned FM pair keeps the timbre alive.\n!t[Tunnel · L bursts]\n!b60\nspk5.1\nbark=s220:s221i4f[a]v3e0'0.3\nL2:F/25 F>F[+F]F[-F]F @F=bark\nv[\n q[1-smoothstep(.14,.16+.30*$o,max(abs(fract(u*36)-.5),abs(fract(v*36)-.5)))]\n]\nx[\n room0[40,80,40]\n dome[room0[0,0,0],follow[flow,.08>.92'8]]\n tunnel[room0[0,0,0],4,name[flow],length[40],segments[64],resolution[48],amplitude[0],period[10],bend[0],curve[0],texture[q,repeat[1,1]]]\n]\n",
    "category": "Dome",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "Particles 03 · dots become lines",
    "detail": "16 s / $u dissolves the grid into a scrolling band / filter and reverb open with it / loop off",
    "file": "images/dome/particles/03-Dots-to-lines.syn",
    "code": "# PARTICLES 03 · dots become lines. $u spans the score, so the grid dissolves\n# into a scrolling band; the audio opens a filter and a reverb over the same gate.\n!t[Tunnel · dots to lines]\n!b60\nspk5.1\ns[220 277 330 392]'16v3e0:s110i3f2>9>2r2>6\nv[\n q[max((1-smoothstep(.18,.20+.16*$o,max(abs(fract(u*40)-.5),abs(fract(v*40)-.5))))*(1-$u),(1-smoothstep(.02,.05,abs(fract(v*12+$t*.08)-.5)))*$u)]\n]\nx[\n room0[40,80,40]\n dome[room0[0,0,0],follow[flow,.08>.92'16]]\n tunnel[room0[0,0,0],4,name[flow],length[40],segments[64],resolution[48],amplitude[0],period[10],bend[0],curve[0],texture[q,repeat[1,1]]]\n]\n",
    "category": "Dome",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "Particles 04 · particles in the tunnel",
    "detail": "16 s / $t scrolls the dots in u and v / texture offset and tunnel depth move them in z / spatial pan / loop off",
    "file": "images/dome/particles/04-Tunnel-z.syn",
    "code": "# PARTICLES 04 · particles inside the tunnel. $t scrolls the dots in u and v;\n# the texture offset and the tunnel depth move them in z. Pan is spatial.\n!t[Tunnel · particle z]\n!b60\nspk5.1\ns[110 165 220 165 275 220 165 110]'16v3e0p-1>1f3>8>3\nv[\n q[1-smoothstep(.16,.18+.22*$o,max(abs(fract(u*36+$t*.03)-.5),abs(fract(v*36+$t*.25)-.5)))]\n]\nx[\n room0[40,80,40]\n dome[room0[0,0,0],follow[flow,.1>.9'16]]\n tunnel[room0[0,0,0],4,name[flow],length[40],segments[64],resolution[48],amplitude[0],period[10],bend[0],curve[0],texture[q,repeat[1,2],offset[0>1'16,0]]]\n]\n",
    "category": "Dome",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "Particles 05 · geometry → particles → lines",
    "detail": "16 s / lines open, a dot field takes over and closes into faster lines / FM cascade and detuned fifth / loop off",
    "file": "images/dome/particles/05-Geometry-particles-lines.syn",
    "code": "# PARTICLES 05 · geometry → particles → lines. Lines open, a dot field takes\n# over, and the field closes into faster lines. The FM cascade and the detuned\n# fifth keep the transition audible, not just visible.\n# Every picture value that can move does, on $u. > walks the written points\n# forward and < walks them backward. ^ stays a power, so a speed written\n# a*(b/a)^$u accelerates. Parentheses keep a path inside a product: v*(12>30).\n# Each smoothstep keeps its lower edge below its upper edge for the whole score.\n!t[Tunnel · geometry to particles]\n!b60\nspk5.1\ns110:s220i3>1>6:s55i2>3>4'16v2'16f2>9>2r2>6>2p-0.6>0.6>-0.2\nv[\n q[max((1-smoothstep(.02>.008,.05>.018,abs(fract(v*(12>30)+$t*(.04*(.18/.04)^$u))-.5)))*(1-smoothstep(.12>.40,.40>.72,$u)),(1-smoothstep(.16>.05,(.18>.08)+(.16>.5)*$o,max(abs(fract(u*(36>10)+$t*(.04<-.06))-.5),abs(fract(v*(36>14))-.5))))*smoothstep(.06>.02,.34>.18,$u)*(1-smoothstep(.60>.44,.90>.74,$u)),(1-smoothstep(.015>.006,.04>.016,abs(fract(v*(16>48)-$t*(.06>.24))-.5)))*smoothstep(.55>.28,.86>.58,$u))]\n]\nx[\n room0[40,80,40]\n dome[room0[0,0,0],follow[flow,.08>.5>.92'16]]\n tunnel[room0[0,0,0],4,name[flow],length[40],segments[64],resolution[48],amplitude[0],period[10],bend[0],curve[0],texture[q,repeat[1,1]]]\n]\n",
    "category": "Dome",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "Phase motion",
    "detail": "Carrier and modulator phase positions / p paths in radians / independent audio at 0, 4, 8",
    "file": "visuals/21-Native-phase-motion.syn",
    "code": "!t[Phase motion]\nspk5.1\n# p is phase position in radians. Paths use the complete event duration.\n# Before : it belongs to the carrier; after : it belongs to the modulator.\n# Geometry remains fixed. The click marks the shared onset.\n# Where the phase rises, the index rises with it. Where the modulator phase falls below zero, the pitch falls and returns.\n;<Carrier phase>\nv[s12p0>6.2831853072:s3p0i3v4'4]\ns880'0.04v2.4>0e0\ns220:s55i0>6.2831853072v2'4e0\n;<Modulator phase>\nv[s12p0:s3p0>6.2831853072i3v4'4]\ns660'0.04v2.4>0e0\ns220:s3i0>6.2831853072v2'4e0\n;<Relative motion>\nv[s12p0>6.2831853072>0:s3p0>-6.2831853072>0i3v4'4]\ns440'0.04v2.4>0e0\ns220:s55i0>6.2831853072>0v2'4e0\ns440>110>440v1.2'4e0\n# For the same native field sent to audio, add ! after its carrier s.\n# Example: v[s!120p0>6.2831853072:s30p0>-6.2831853072i3v2'4]\n",
    "category": "Dome",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "Receiver chains",
    "detail": "(material)K(mask)D(other)O0>1>0 / left-to-right processing / independent audio at 0, 4, 8",
    "file": "visuals/23-Native-receiver-chains.syn",
    "code": "!t[Receiver chains]\nspk5.1\n# Parenthesized material receives K mask, D difference and O opacity.\n# Suffixes attach directly and operate left to right; > remains a value path.\n# Each new suffix owns the full duration of its accumulated result.\n# The click marks the shared onset. Index, pan and level follow the chain's paths.\n;<Aperture into opacity>\nv[\n s2v.5'4\n (s12p0>6.2831853072:s3i2v7'4)K(R0>180(b.35,1.8x.35v9'4))O0>1>0\n]\ns880'0.04v2.4>0e0\ns220:s55i0>6.2831853072v0>2>0'4e0\ns330p0>1v1.2'4e0\n;<Difference as a message>\nv[\n (s18p0:s3i2v7'4)D(s18p0>.6:s3i2v7'4)\n]\ns660'0.04v2.4>0e0\ns180:s45i2v2'4e0\ns180:s45i2.6v2'4e0\n;<A branch has its own chain>\nv[\n s2v.5'4\n (s12p0>1:s3i2v8'4)D(s12p0>-1:s3i2v8'4)K((s2p0>6.2831853072v9'4)O.8)O0>1>0\n]\ns440'0.04v2.4>0e0\ns220:s55i0>1>0v0>2>0'4e0\n",
    "category": "Dome",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "Shader 01 · feedback",
    "detail": "16 s / v[shader[]] GLSL layer / iChannel0 previous frame / $o and $v / detuned FM chain / loop off",
    "file": "images/dome/shaders/01-Feedback.syn",
    "code": "# DOME · SHADER 01 · feedback\n# v[shader[...]] is a basic Shadertoy-style GLSL layer. iChannel0 is the\n# previous frame; $o is the written attack and $v the written level.\n# The audio is a detuned FM chain; the image breathes with its attacks.\n!t[Dome · shader feedback]\n!b60\nspk5.1\ns110:s221i4:s55i2v3'16f2>9>2r2>6p-0.6>0.6\nv[\n shader[\n#define PI 3.141592653589793\nvoid mainImage(out vec4 o, in vec2 p) {\n  vec2 uv = p.xy / iResolution.xy;\n  vec4 c = texture(iChannel0, uv);\n  float d = length(uv - .5);\n  float ring = smoothstep(.34 + .06*$o, .36 + .06*$o, d);\n  vec3 col = .5 + .5*cos(6.283*(vec3(0.,.33,.67) + uv.x + $o*.25));\n  o.rgb = c.rgb*.965 + col*.06*(1.-ring) + vec3(.08,.02,.12)*$o;\n  o.a = 1.;\n}\n ]\n]\n",
    "category": "Dome",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "Shader 02 · Shadertoy-compatible",
    "detail": "16 s / mainImage + iGlobalTime + texture2D / iChannel0 feedback / eight-note filter phrase / loop off",
    "file": "images/dome/shaders/02-Shadertoy-compatible.syn",
    "code": "# DOME · SHADER 02 · Shadertoy-compatible\n# Paste a mainImage() shader. iResolution, iTime, iGlobalTime, iFrame,\n# iMouse, iChannelResolution and texture2D are normalized for this basic layer.\n# iChannel0 is the previous frame; the audio gives the attacks.\n!t[Dome · shader · Shadertoy-compatible]\n!b60\nspk5.1\ns[220 277 330 392 440 494 554 659]'16v3e0f2>8>2r3\nv[\n shader[\nvoid mainImage(out vec4 o, in vec2 p) {\n  vec2 uv = p.xy / iResolution.xy;\n  vec4 c = texture2D(iChannel0, uv);\n  vec3 tint = .5 + .5*cos(vec3(0.,2.,4.) + iGlobalTime + uv.x*6.);\n  o = vec4(c.rgb*.94 + tint*.06, 1.);\n}\n ]\n]\n",
    "category": "Dome",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "Spatial carrier",
    "detail": "v[] / sine field / angular density / WORLD dome and master",
    "file": "visuals/08-Native-carrier.syn",
    "code": "!t[Spatial carrier]\n# WORLD → Dome / Master. Play or scrub Time while stopped.\n# s12: twelve cycles across the 180-degree horizontal angular coordinate.\n# v is linear light, 0–9. The > path spans the written ten seconds.\n# The mark sends that same field to the ear: twelve hertz, level following the light.\nv[s!12v2>6>2'10]\n",
    "category": "Dome",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "Spatial phase modulation",
    "detail": "v[] / :s modulator / i depth in radians / zero-depth carrier",
    "file": "visuals/09-Native-phase.syn",
    "code": "!t[Spatial phase modulation]\n# :s3 bends the spatial phase of s12; i is depth in radians.\n# The image does not flicker. The mark hears the same equation in time, depth as index.\nv[s!12:s3i0>4>0v3>6>3'16]\n",
    "category": "Dome",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "Symmetry lost and recovered",
    "detail": "M90 mirror / continuous fold strength / independent scope clocks",
    "file": "visuals/13-Native-mirror.syn",
    "code": "!t[Symmetry lost and recovered]\n# M90 mirrors across the vertical master axis, sampling its left half.\n# Header i is coordinate-fold strength, 0 original to 1 exact symmetry.\n# The ordinary field i inside a body retains its spatial phase-depth meaning.\n# Index 0→4→0 follows the fold strength. Pan −0.35→0.35 follows the −35→35 degree turn.\ns220:s55i0>4>0v2'12e0\ns330p-.35>.35v1.4'12e0\nv[\n M90i0>1>0(\n  R-35>35(\n   p.035x-.45y.2v7'12\n   b.015,.15x-.65y.2v4'12\n  )\n )\n]\n",
    "category": "Dome",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "Threshold study",
    "detail": "v[] and electroacoustic audio / three sections / independent 5.1 master",
    "file": "visuals/10-Native-audiovisual.syn",
    "code": "!t[Threshold study]\nspk5.1\n# Fixed audio master. The dome spectator camera never pans this sound.\n;<Carrier>\n# The field is the voice. Light and level are one path.\nv[s!12v0>5>0'8]\n;<Deformation>\n# Depth in the image is index in the sound.\nv[s!12:s3i0>4>0v0>6>0'12]\n;<Grain>\n# The noise field and the noise voice are the same generator.\nv[n!16:s2i0>2>0v0>4>0'10]\n",
    "category": "Dome",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "Transitions 01 · frontier",
    "detail": "24 s / $u is a place along v / dots ahead, scrolling band on the edge, helical stripe behind / index, filter and reverb share the gate / loop off",
    "file": "images/dome/transitions/01-Frontier.syn",
    "code": "# TRANSITIONS 01 · a frontier travels the tunnel.\n# Three drawings share one UV shader. $u, the score phase, is a place along v,\n# not a mix of the whole frame.\n#   ahead of $u (larger v): the dot grid. $o widens each written attack.\n#   on $u: a band scrolling in u. The .04 coefficient is one turn over 24 s.\n#   behind $u (smaller v): a helical stripe, six turns in u and two in v.\n# The .03 width is only the edge of that place. max() keeps the brighter\n# predicate, so the three drawings stay distinct.\n# The same 24 s gate opens the FM index, the filter and the reverb.\n# q[] reads u, v and the $ signals only. A named ramp does not enter the shader;\n# move the frontier by changing the score length, or the attacks that feed $o.\n!t[Transitions · frontier]\n!b60\nspk5.1\ns[220 277 330 392]'24v3e0:s110i1>4f2>8r1>5\nv[\n q[max((1-smoothstep(.18,.22+.12*$o,max(abs(fract(u*32)-.5),abs(fract(v*32)-.5))))*smoothstep(0,.03,v-$u),band(u-$t*.04,.06)*(1-smoothstep(.02,.07,abs(v-$u))),band(u*6+v*2+$t*.04,.05)*smoothstep(0,.03,$u-v))]\n]\nx[\n room0[40,80,40]\n dome[room0[0,0,0],follow[flow,.08>.92'24]]\n tunnel[room0[0,0,0],4,name[flow],length[40],segments[64],resolution[48],amplitude[0],period[10],bend[0],curve[0],texture[q,repeat[1,1]]]\n]\n",
    "category": "Dome",
    "group": "Transitions",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "Transitions 02 · shared phase",
    "detail": "24 s / tunnel ride arrives at a helix / one turn shared by stripe, UV offset and spin / loop off",
    "file": "images/dome/transitions/02-Shared-phase.syn",
    "code": "# TRANSITIONS 02 · two surfaces, one phase.\n# One x[] world. The dome camera can follow only a named tunnel, and that ride\n# is vertical: the mesh maps its length onto Y. follow runs from the mouth\n# toward the top. The helix stands on that axis at y=28, so the ride arrives\n# inside it. Both surfaces exist for the whole score.\n# The shared law is one turn in 24 s, written three times so none of them restarts:\n#   the tunnel stripe scrolls band(u-$t/24)\n#   helix offset[0>1'24] scrolls its UV one turn\n#   helix spin[0>360'24] turns the mesh one revolution\n# Index, filter and reverb use that same gate. Hydra stays present; its brightness\n# is not the transition. texture[q] and texture[h] are still separate sources.\n!t[Transitions · shared phase]\n!b60\nspk5.1\ns110:s27.5i0>4v3e0f2>8r1>5'24\nv[\n q[band(u-$t/24,.045)]\n]\nh[osc(8,.08,.8).modulate(noise(3,.05),.15).color(1,.25,.1).out()]'24\nx[\n room0[40,80,40]\n dome[room0[0,0,0],follow[flow,.08>.92'24]]\n tunnel[room0[0,0,0],4,name[flow],length[40],segments[64],resolution[48],amplitude[0],period[10],bend[0],curve[0],texture[q,repeat[1,1]]]\n helix[room0[0,28,0],3,name[coil],turns[6],height[12],width[.9],spin[0>360'24],texture[h,repeat[4,1],offset[0>1'24,0]]]\n]\n",
    "category": "Dome",
    "group": "Transitions",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "Transitions 03 · displacement",
    "detail": "24 s / the helical stripe shifts the dot grid inside one q[] / $u is the shift / loop off",
    "file": "images/dome/transitions/03-Displacement.syn",
    "code": "# TRANSITIONS 03 · the helix law displaces the grid.\n# q[] is one expression. It cannot sample texture[h], and one mesh takes one\n# texture, so this study rewrites the helix as a stripe inside the same shader\n# and uses that stripe as a coordinate shift.\n#   driver = band(u*6+v*2, .08), the helical stripe, 0..1\n#   shift  = $u * (driver-.5) * .3, zero at the start, about ±0.15 in u at the end\n#   the dot grid is read at u+shift\n#   the driver itself is drawn, scaled by $u, so the thing that pushes stays visible\n# max() shows the grid or the driver, whichever is brighter. $u is both the\n# shift amount and how present the driver is. The same 24 s gate opens the\n# FM index, the filter and the reverb. Change .3 to push harder.\n!t[Transitions · displacement]\n!b60\nspk5.1\ns82.5:s55i0>5v3e0f3>8r2>6'24\nv[\n q[max(1-smoothstep(.18,.22,max(abs(fract((u+$u*(band(u*6+v*2,.08)-.5)*.3)*28)-.5),abs(fract(v*28)-.5))),band(u*6+v*2+$t*.04,.05)*$u)]\n]\nx[\n room0[40,80,40]\n dome[room0[0,0,0],follow[flow,.08>.92'24]]\n tunnel[room0[0,0,0],4,name[flow],length[40],segments[64],resolution[48],amplitude[0],period[10],bend[0],curve[0],texture[q,repeat[1,1]]]\n]\n",
    "category": "Dome",
    "group": "Transitions",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "Transitions 04 · gates",
    "detail": "40 s / or, and, diff, xor, blend / one dot grid and one helical stripe / five equal slices / loop off",
    "file": "images/dome/transitions/04-Gates.syn",
    "code": "# TRANSITIONS 04 · five gates, one pair of drawings.\n# The dot grid is the product of a horizontal band and a vertical band.\n# The other drawing is a helical stripe, six turns in u and two in v, scrolling.\n# Both are 0–1. Each gate is a function of those two drawings:\n#   or(a,b)    max(a,b)                 the union\n#   and(a,b)   a*b                      lit only where both are lit\n#   diff(a,b)  abs(a-b)                 how much they disagree\n#   xor(a,b)   a+b-2*a*b                both lit cancels\n#   blend(a,b,t) a*(1-t)+b*t           t moves 0→1 inside the last slice\n# $u cuts the 40 s score into five equal slices. Neighbouring gates overlap\n# for under a second at each edge. The sound changes with the slice: an open\n# fifth, a thin filtered tone, an FM disagreement, a slow beat, then a filter\n# that opens as blend's t goes from the grid to the stripe.\n!t[Transitions · gates]\n!b60\nspk5.1\ns220'8v4e0f6\n8s330'8v2e0f2\n16s220:s55i4'8v3e0f5\n24s220:s221i2'8v3e0f4\n32s277'8v3e0f2>8\nv[\n q[or(band(u*24,.12)*band(v*24,.12),band(u*6+v*2+$t*.05,.06))*(1-smoothstep(.19,.21,$u))\n  +and(band(u*24,.12)*band(v*24,.12),band(u*6+v*2+$t*.05,.06))*smoothstep(.19,.21,$u)*(1-smoothstep(.39,.41,$u))\n  +diff(band(u*24,.12)*band(v*24,.12),band(u*6+v*2+$t*.05,.06))*smoothstep(.39,.41,$u)*(1-smoothstep(.59,.61,$u))\n  +xor(band(u*24,.12)*band(v*24,.12),band(u*6+v*2+$t*.05,.06))*smoothstep(.59,.61,$u)*(1-smoothstep(.79,.81,$u))\n  +blend(band(u*24,.12)*band(v*24,.12),band(u*6+v*2+$t*.05,.06),clip(($u-.8)/.2,0,1))*smoothstep(.79,.81,$u)]\n]\nx[\n room0[40,80,40]\n dome[room0[0,0,0],follow[flow,.08>.92'40]]\n tunnel[room0[0,0,0],4,name[flow],length[40],segments[64],resolution[48],amplitude[0],period[10],bend[0],curve[0],texture[q,repeat[1,1]]]\n]\n",
    "category": "Dome",
    "group": "Transitions",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "01 · First world",
    "detail": "Metre coordinates / cube and sphere / free wireframe navigation",
    "file": "world/01-First-world.syn",
    "code": "# WORLD 01 — first room / all positions in metres\n# Cmd/Ctrl+6. Focus canvas. WASD / Q E, arrows, drag, wheel. R resets.\n# Touch: one finger looks, two fingers translate, pinch travels.\nx[\n  room0[6,3,6]\n  cube[room0[1.5,1.5,2],.6]\n  sphere[room0[4,1.5,2],.7]\n  player[room0[3,1.5,5]]\n]\n",
    "category": "World",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "02 · Hearing radius",
    "detail": "hear[12,2] / full-gain reference / finite listening reach",
    "file": "world/02-Hearing-radius.syn",
    "code": "# WORLD 02 — hearing reach / Loop ON\n# hear[12,2]: full gain inside 2 m, smooth fall to silence at 12 m.\n# Change 12 to 6 or 24. Geometry edits do not restart this sounding instrument.\ndrone=(s110v1e0'30 t165v.5e0'30)\nx[\n  hear[12,2]\n  room0[6,3,20]\n  sphere[room0[3,1.5,3],.6,sound[drone]]\n  player[room0[3,1.5,10]]\n]\n",
    "category": "World",
    "loop": true,
    "seed": 3181
  },
  {
    "name": "03 · Physical speakers",
    "detail": "x[spk] / shared metre coordinates / four discrete DBAP outputs",
    "file": "world/03-Physical-speakers.syn",
    "code": "# WORLD 03 — shared physical / virtual coordinates\n# Orange SPK markers use exactly these physical metre coordinates, without scaling.\n# N-channel offline render gives four discrete lanes. Browser keeps the ST monitor.\n!spk[[1 0 1.5 0] [2 6 1.5 0] [3 6 1.5 6] [4 0 1.5 6]]\ndrone=s165v1e0'30\nx[\n  spk hear[18,2]\n  room0[6,3,6]\n  sphere[room0[2,1.5,2],.6,sound[drone]]\n  player[room0[3,1.5,4.5]]\n]\n",
    "category": "World",
    "loop": true,
    "seed": 3181
  },
  {
    "name": "04 · Octophony",
    "detail": "Eight fixed speakers / mono objects / DBAP / stereo monitor",
    "file": "world/04-Octophony.syn",
    "code": "# WORLD 04 — eight fixed wires / DBAP, no ambisonic stage\n# Turning the camera does not turn the array. Walking changes listening proximity.\n!spk[[1 0 1.5 0] [2 3 1.5 0] [3 6 1.5 0] [4 6 1.5 3] [5 6 1.5 6] [6 3 1.5 6] [7 0 1.5 6] [8 0 1.5 3]]\nlow=s82.5v.8e0'30\nbright=t330v.6e0'30\nx[\n  spk hear[16,1]\n  room0[6,3,6]\n  cube[room0[1.2,1.5,1],.5,sound[low]]\n  sphere[room0[5,1.5,3],.5,sound[bright]]\n  player[room0[3,1.5,4.5]]\n]\n",
    "category": "World",
    "loop": true,
    "seed": 3181
  },
  {
    "name": "05 · L rooms and passages",
    "detail": "Existing rewriting / metric turtle / connected sound rooms / free travel",
    "file": "world/05-L-rooms.syn",
    "code": "# WORLD 05 — procedural rooms + passages / Loop ON\n# Existing L rewriting / F forward, + - turns, [ ] branch restore.\n# L[generations:axiom/angle rules,step,roomSize,passageWidth]\n# 6 m between room origins, 3 m rooms, 1 m passages; coordinates stay metric.\n# Walk forward into the first passage; entering another room updates the local room.\nroot=s110v1e0'30\nbranch=t220v.8e0'30\nleaf=s330:s110i2v.6e0'30\nx[\n  hear[24,2]\n  L[2:F/90 F>F[+F]F[-F]F,6,3,1]\n  sphere[room0[1.5,1.5,1.5],.4,sound[root]]\n  cube[room1[1.5,1.5,1.5],.4,sound[branch]]\n  sphere[room3[1.5,1.5,1.5],.4,sound[leaf]]\n  player[room0[1.5,1.5,2.5]]\n]\n",
    "category": "World",
    "loop": true,
    "seed": 3181
  },
  {
    "name": "06 · Ten scattered instruments",
    "detail": "Ten distinct sound identities / octophonic DBAP / listener reach",
    "file": "world/06-Ten-objects.syn",
    "code": "# WORLD 06 — ten scattered instruments / Loop ON / 60 s\n# Eight physical outputs via DBAP. Browser monitor stays stereo; N render is discrete.\n# Each amber prop owns a different musical expression. Orange boxes are speakers.\n# hear[12,2]: sensitivity / listening radius 12 m, full gain inside 2 m.\n!spk[[1 0 1.5 0] [2 9 1.5 0] [3 18 1.5 0] [4 18 1.5 12] [5 18 1.5 24] [6 9 1.5 24] [7 0 1.5 24] [8 0 1.5 12]]\nsub=s55v1e0'60\nfm=s110:s27.5i3>7'60v.7e0f1600\nglass=((s660v1.5>0'1r3e0254)60)\nbreath=n1v.3e0'60f[a o u]\npulse=((t165v1.2'0.2e0254 1s220v.8'0.2e0254 ;0.8)30)\ngrain=n2v.4e0'60fb1800,4h5\nchord=(s220v.5e0'60 t275v.4e0'60 s330v.3e0'60)\necho=((s330v1.2>0'1d.2)60)\nsweep=a82.5v.4e0'60f200>3200\nmetal=s440:[s587i2 s911i1]v.5e0'60\nx[\n  spk hear[12,2]\n  room0[18,4,24]\n  player[room0[9,1.6,22]]\n  sphere[room0[2,1.2,3],.6,sound[sub]]\n  cube[room0[7,1.5,5],.5,sound[fm]]\n  sphere[room0[14,2,3],.4,sound[glass]]\n  cube[room0[4,1,9],.7,sound[breath]]\n  sphere[room0[10,1.6,10],.5,sound[pulse]]\n  cube[room0[16,1.3,12],.5,sound[grain]]\n  sphere[room0[3,1.8,16],.6,sound[chord]]\n  cube[room0[8,1.2,18],.4,sound[echo]]\n  sphere[room0[14,2,19],.5,sound[sweep]]\n  cube[room0[11,1.5,22],.5,sound[metal]]\n]\n",
    "category": "World",
    "loop": true,
    "seed": 3181
  },
  {
    "name": "07 · Original Canvas",
    "detail": "!xcanvasmode / preserved pure wireframe renderer",
    "file": "world/07-Canvas-mode.syn",
    "code": "# Preserve the original Canvas wireframe. Remove this command for Three.js.\n!xcanvasmode\nx[room0[6,3,8]\n  cube[room0[2,1.5,3],.8]\n  sphere[room0[4,1.5,3],.8]\n  player[room0[3,1.5,6]]]\n",
    "category": "World",
    "loop": false,
    "seed": 3181
  },
  {
    "name": "08 · Sims genetic creatures",
    "detail": "Seeded articulated chains / fixed-step evolution / ordinary DBAP sound",
    "file": "world/08-Sims-genetic.syn",
    "code": "# Seeded genetic articulated chains. Play starts motion; Stop restores spawn.\n# evolve[generations,population]; seed[] overrides the score seed.\n# Spring/oscillator surrogate with gravity, floor contact and motor-driven movement.\nlow=s110v.7e0'30\nhigh=t220v.5e0'30\nx[hear[12,2] room0[8,4,10]\n  sims[room0[2.5,2,3],2,seed[42],evolve[4,8],name[creature01],sound[low]]\n  sims[room0[5.5,2,3],2,seed[73],evolve[6,12],name[creature02],sound[high]]\n  player[room0[4,2,7]]]\n",
    "category": "World",
    "loop": true,
    "seed": 3181
  },
  {
    "name": "09 · Drop a GLB",
    "detail": "Local IndexedDB originals / fitted named instances / optional animation clips",
    "file": "world/09-Asset-drop.syn",
    "code": "# Drop a self-contained .glb on the editor, or use Import on mobile.\n# Original bytes stay in this browser's IndexedDB; notation gets a fitted named instance.\n# Add clip[0] inside its asset[] to play the first embedded animation.\n# Add sound[tone] to give the imported entity this ordinary SyNo voice.\n# Save the original GLB alongside .syn when moving to another device/origin.\ntone=s165v.5e0'30\nx[hear[12,2] room0[6,4,8]\n  sphere[room0[1,2,2],.25]\n  player[room0[3,2,6]]]\n",
    "category": "World",
    "loop": true,
    "seed": 3181
  },
  {
    "name": "10 · Sims moving sound parts",
    "detail": "Play-driven motor bodies / gravity / independent moving DBAP voices per segment",
    "file": "world/10-Sims-parts.syn",
    "code": "# Play starts the motors, gravity and floor/room contacts. Stop resets the creature.\n# part[0] is the root body, part[1] its first articulated segment (zero-based).\n# Each part has an ordinary SyNo voice and its own moving DBAP output.\n!spk[[1 0 0 0] [2 8 0 0] [3 8 0 10] [4 0 0 10]]\nbody=s110v.6e0'9\nlimb=((t330v.4e0254'.5 s440v.3e0254'.5)9)\nx[spk hear[16,2] room0[8,4,10]\n  sims[room0[4,2,4],3,seed[42],evolve[4,8],name[creature01],\n    part[0,sound[body]],part[1,sound[limb]]]\n  player[room0[4,1,7]]]\n",
    "category": "World",
    "loop": true,
    "seed": 3181
  },
  {
    "name": "11 · Triadic ballet, three rooms",
    "detail": "Library GLB kunstfigur01 / clip programs on the score clock / siren partials 5:6:7",
    "file": "world/11-Schlemmer-triadic.syn",
    "code": "# WORLD 11 — Triadisches Ballett for three rooms / Loop ON / 36 s\n#\n# After Oskar Schlemmer, Das Triadische Ballett (Stuttgart 1922; Bauhauswoche,\n# Weimar 1923) and his essay Mensch und Kunstfigur (Die Bühne im Bauhaus, 1925),\n# and Kurt Schmidt's Mechanisches Ballett (Bauhauswoche, Jena 1923).\n# Nothing here reconstructs a historical costume or choreography: the figure,\n# its rig and its sounds are a conjectural study.\n#\n# THE FIGURE · kunstfigur01 ships with the Library (public/library/world/assets).\n# Its bare alias needs no drop. A GLB you drop yourself is stored once in this\n# browser's IndexedDB and keeps working for every score that names its alias,\n# on this origin only; .syn files carry the reference, never the bytes.\n# 19 joints, rigid skin: every vertex belongs to one joint (Schlemmer's\n# Gliederpuppe, the jointed doll). Its four embedded clips:\n#   atem 4 s · breath, the skirt drifts one turn\n#   marsch 1 s · two steps, STEP interpolation: marionette staccato\n#   kreisel 8 s · the three-disc skirt accelerates from 0 to 4 rev/s\n#   geste 6 s · the disc-hands part and rise above the head\n# The skirt is a hole siren after Seebeck: discs with 25, 30 and 35 holes give\n# f = n·ω/2π, so any rotation speed sounds partials in the ratio 5:6:7.\n# The three voices below use exactly that ratio at three heights.\n#\n# THE TRIAD · Schlemmer's three series become three linked rooms:\n#   room0 yellow · heiter-burlesk   · marsch, one siren triad 250:300:350 per step\n#   room1 pink   · festlich-getragen · slow atem/geste, FM triad 100:120:140\n#   room2 black  · mystisch-phantastisch · slowest kreisel, 50:60:70 and breath\n# hear[7,1.5] keeps each series in its room; walk east through the passages\n# (WASD or two fingers) to cross from one series to the next.\n#\n# CLIP PROGRAMS · clip[step'seconds …,rate,fade]\n#   steps name embedded clips (or zero-based indices) and loop on the SCORE\n#   clock, not on a wall clock: Play, Stop, Loop and scrubbing move them.\n#   'seconds = time on stage; without it, one natural clip length.\n#   rate scales the clip's own time inside each step; fade crossfades steps (s).\n#   Same score, same time, same pose.\n#\n# RAUMLINEATUR · Schlemmer's Figur und Raumlineatur (1924) sets the dancer\n#   inside the stage's own geometry. Small silent spheres mark each floor's\n#   diagonals at quarter points: the lines the figure is drawn along.\n#\n# NOT YET · sound is emitted from the figure's anchor, not from its joints;\n#   the rig's per-joint mappings (extras.syno in the GLB) are not read yet.\nheiter=((t250v.5e0254'.5 t300v.4e0254'.5 t350v.35e0254'.5)72)\nfestlich=(s100:s200i.5>4'36v.5e0r3 t120v.3e0'36r3 t140v.25e0'36r3)\nmystisch=(s50v.8e0'36 s60v.5e0'36 s70v.4e0'36 n1v.12e0'36f[u o a])\nx[\n  hear[7,1.5]\n  room0[6,4,6] room1[6,4,6] room2[6,4,6]\n  place[room1[8,0,0]] place[room2[16,0,0]]\n  link[room0,room1,1.5] link[room1,room2,1.5]\n\n  # yellow · burlesque: marching, quick turns\n  asset[kunstfigur01,room0[3,1,3],2,name[gelb],\n    clip[marsch'6 kreisel'6 marsch'6,1,.15],sound[heiter]]\n  # pink · ceremonious: breath and the slow raising of the hands\n  asset[kunstfigur01,room1[3,1,3],2,name[rosa],\n    clip[atem'12 geste'12 atem'12,.66,1.5],sound[festlich]]\n  # black · mystical: the siren-skirt winds up at half speed\n  asset[kunstfigur01,room2[3,1,3],2,name[schwarz],\n    clip[kreisel'16 geste'8 atem'12,.5,2],sound[mystisch]]\n\n  # Raumlineatur: floor diagonals at quarter points, in every room\n  sphere[room0[1.5,.05,1.5],.08] sphere[room0[4.5,.05,1.5],.08]\n  sphere[room0[1.5,.05,4.5],.08] sphere[room0[4.5,.05,4.5],.08]\n  sphere[room1[1.5,.05,1.5],.08] sphere[room1[4.5,.05,1.5],.08]\n  sphere[room1[1.5,.05,4.5],.08] sphere[room1[4.5,.05,4.5],.08]\n  sphere[room2[1.5,.05,1.5],.08] sphere[room2[4.5,.05,1.5],.08]\n  sphere[room2[1.5,.05,4.5],.08] sphere[room2[4.5,.05,4.5],.08]\n\n  player[room0[3,1.6,5.6]]\n]\n",
    "category": "World",
    "loop": true,
    "seed": 3181
  },
  {
    "name": "13 · View 1 · light and fades",
    "detail": "view[] / v ramps: fade in, burn, fade to black on the score clock",
    "file": "world/13-View-light.syn",
    "code": "# WORLD 13 — view 1 · light and fades / Loop ON / 16 s\n# view[...] processes the whole WORLD image on the score clock.\n# A segment is: onset in seconds (optional), one letter, a value or a ramp a>b, 'seconds.\n# v is light: 0 black, 1 normal, above 1 overexposed.\n#   v0>1'3    fade in from black over 3 s, starting at 0\n#   6v1>2'1   at 6 s, burn up to double light in 1 s\n#   7v2>1'1   and back\n#   12v1>0'4  fade to black over the last 4 s\n# A single value (8v.5) jumps and holds. The latest started segment of a letter wins.\n# Everything loops with cam[] (here 16 s), so press Play and watch it come and go.\ndrone=s110v.3e0'16 t165v.15e0'16\ndrone\nx[room0[6,4,6]\n  asset[kunstfigur01,room0[3,1,3],2,name[fig],clip[atem]]\n  cam[wide[fig]'16]\n  view[v0>1'3 6v1>2'1 7v2>1'1 12v1>0'4]\n]\n",
    "category": "World",
    "loop": true,
    "seed": 3181
  },
  {
    "name": "14 · View 2 · colour",
    "detail": "view[] / s saturation, c hue rotation, k colorize (self-made tint)",
    "file": "world/14-View-colour.syn",
    "code": "# WORLD 14 — view 2 · colour: s saturation, c hue, k colorize / Loop ON / 16 s\n#   s   saturation: 0 grey, 1 normal, 2 vivid\n#   c   hue rotation in degrees (−360…360)\n#   k   colorize 0–1: a self-made tint, the image drawn in one hue; c turns that hue\n#   s1>0'3         drain the colour in 3 s\n#   4s0>1'2        and bring it back\n#   6c0>180'4      rotate every hue half way round the wheel\n#   10k1 10c200    a cold blue tint; 13k0 13c0 back to the original\ndrone=s147v.25e0'16 a220v.08e0'16f800\ndrone\nx[room0[6,4,6]\n  asset[kunstfigur01,room0[3,1,3],2,name[fig],clip[geste]]\n  cam[orbit[fig,3,1]'16]\n  view[s1>0'3 4s0>1'2 6c0>180'4 10k1 10c200 13k0 13c0]\n]\n",
    "category": "World",
    "loop": true,
    "seed": 3181
  },
  {
    "name": "15 · View 3 · focus, contrast, invert",
    "detail": "view[] / f blur, x contrast, i invert",
    "file": "world/15-View-focus.syn",
    "code": "# WORLD 15 — view 3 · focus, contrast, invert / Loop ON / 16 s\n#   f   blur in pixels: an image low-pass, like f on a sound\n#   x   contrast: 1 normal, 2.5 hard\n#   i   invert 0–1\n#   f12>0'3      open the focus out of a blur\n#   5x1>2.5'2    harden the image; 8x1 relaxes it at once\n#   9i1>0'1      a negative flash fading back\n#   11f0>8'3     drift out of focus again\ndrone=s196v.25e0'16 s294v.1e0'16\ndrone\nx[room0[6,4,6]\n  asset[kunstfigur01,room0[3,1,3],2,name[fig],clip[kreisel]]\n  cam[zoom[fig,5,.8]'16]\n  view[f12>0'3 5x1>2.5'2 8x1 9i1>0'1 11f0>8'3]\n]\n",
    "category": "World",
    "loop": true,
    "seed": 3181
  },
  {
    "name": "16 · View 4 · strobe and disruption",
    "detail": "view[] / h strobe locked to the beat, d displacement glitch",
    "file": "world/16-View-strobe-disruption.syn",
    "code": "# WORLD 16 — view 4 · strobe and disruption / Loop ON / 16 s, 120 BPM\n#   h   strobe: a square gate on the light at h Hz (here 4 Hz = eighth notes at 120)\n#   d   disruption 0–1: a displacement glitch, re-seeded twelve times a second\n#       from the score clock (same time, same tear)\n#   2h4 6h0       four seconds of strobe locked to the hats\n#   8d.6>0'2      a tear that heals in 2 s\n#   11d1 11h8     a full break, strobe doubled; 12d0 12h0 clean again\n!b120\nbeat=((s[bd hh sd hh]:n8v4)16)\nbeat\nx[room0[6,4,6]\n  asset[kunstfigur01,room0[3,1,3],2,name[fig],clip[marsch]]\n  cam[low[fig]'8 side[fig]'8]\n  view[2h4 6h0 8d.6>0'2 11d1 11h8 12d0 12h0]\n]\n",
    "category": "World",
    "loop": true,
    "seed": 3181
  },
  {
    "name": "17 · Credits",
    "detail": "credits[] / static screens or scroll, role and name lines, shared logos",
    "file": "world/17-Credits.syn",
    "code": "# WORLD 17 — credits / Loop ON\n# credits[...] run after the film: when the music and cam[] have ended, plus a pause.\n# The image goes black and the credits play over it; the score lasts through them.\n#   credits[static'1,2.5 …]   static screens: 1 s pause, 2.5 s per screen\n#   credits[scroll'1,1.2 …]   one rolling column: 1 s pause, 1.2 s per line\n# Lines:\n#   A line without a comma is a title.\n#   role, name                     two columns\n#   caption, logo-<name, name>     a caption over a row of logos\n#   A blank line starts a new screen (static) or leaves a gap (scroll).\n# Logos come from the shared registry (packages/brand): an anonymous build carries\n# only neutral ones (syno); an identified build carries all. Unknown names show as text.\nsong=s220v.3e0'6 t330v.15e0'6\nsong\nx[room0[6,4,6]\n  asset[kunstfigur01,room0[3,1,3],2,name[fig],clip[kopf]]\n  cam[close[fig]'6]\n  credits[static'1,2.5\n    A study in credits\n\n    Figure, kunstfigur01\n    Camera, close[]\n\n    with the support of, logo-<syno>\n  ]\n]\n",
    "category": "World",
    "loop": true,
    "seed": 3181
  },
  {
    "name": "18 · Three figures speak",
    "detail": "Three Library figures / one voice and language per phrase l[@dora:es …] / sprechen while speaking",
    "file": "world/18-Three-figures-speak.syn",
    "code": "# WORLD 18 — Three figures speak / Loop ON / 30 s\n#\n# Three figures of one family, three voices, four languages, one narrator.\n# A conjectural study after Schlemmer's Triadisches Ballett (1922): the\n# figures are not reconstructions.\n#\n# THE FIGURES · all three ship with the Library and share 19 joints and seven\n# clips, so a scene (or an agent) can swap one for another:\n#   atem · marsch · kreisel · geste · kopf · sprechen (4 s, head accents and a\n#   marking hand) · wenden (4 s, turn and return)\n#   kunstfigur01     the jointed doll, siren skirt 5:6:7\n#   spiralfigur01    tall and conical; its spiral skirt maps to a\n#                    Shepard–Risset glissando (extras.syno)\n#   scheibenfigur01  short and wide, a body of discs; the chest is a gong\n#\n# VOICES · a tag at the start of a lyric picks the voice or the language of\n# that phrase and is not spoken:\n#   l[@:de …]        German. Kokoro has no German voice: espeak gives the\n#                    phonemes, a Spanish voice reads them, so it is accented\n#   l[@dora:es …]    Dora in Spanish\n#   l[@:fr …]        French, its default voice (siwis)\n#   l_[…]            no tag: the default English narrator, off-screen\n#   l_[@george:gb …] a British narrator for the last line\n# !lang and !voice would set these for the whole score. Each voice renders\n# once and stays in the browser's voice cache.\n#\n# FICTION · the narrator is an unattached l_ (outside the scene, subtitles);\n# each figure's sound[] is diegetic speech, placed in the room by DBAP.\n# While one figure speaks (sprechen) the others listen (kopf).\n\nschwarzv=(4l_[@:de Ich bin die Kunstfigur.]v5'3r6 16l_[@:de Wer spricht?]v5'2r6)\nspiralv=(8l_[@dora:es Yo soy la espiral.]v5'3r6 18.5l_[@dora:es Habla el espacio.]v5'2.5r6)\nscheibev=(12l_[@:fr Je suis le disque.]v5'3r6 21.5l_[@:fr Et nous dansons.]v5'3r6)\nnarrator=(0.3l_[Three figures in one room.]v4'3r6 25.5l_[@george:gb And the room listens.]v4'3.5r6)\nfloor=(n1v.04'30fh900d.4r9)\nnarrator floor\n\nx[\n  hear[12,2]\n  room0[8,4,6]\n  asset[kunstfigur01,room0[2,1,3],2,name[schwarz],sound[schwarzv],\n    clip[atem'4 sprechen'3 kopf'9 sprechen'2 kopf'6 wenden'6,1,.3]]\n  asset[spiralfigur01,room0[4,1,4],2,name[spirale],sound[spiralv],\n    clip[kopf'8 sprechen'3 kopf'7.5 sprechen'2.5 kopf'4.5 kreisel'4.5,1,.3]]\n  asset[scheibenfigur01,room0[6,1,3],2,name[scheibe],sound[scheibev],\n    path[room0[6,1,3]'21.5 room0[5.4,1,2.6]'8.5],\n    clip[kopf'12 sprechen'3 geste'6.5 sprechen'3 marsch'5.5,1,.3]]\n  cam[\n    wide[room0,7,1]'4 close[schwarz]'4 close[spirale]'4 close[scheibe]'4\n    side[schwarz,2.5]'2.5 zoom[spirale,5,2]'3 track[scheibe,2,2]'4 orbit[room0,5,.4]'4.5\n  ]\n]\n",
    "category": "World",
    "loop": true,
    "seed": 3181
  },
  {
    "name": "19 · A day",
    "detail": "env[] sunrise, sunshine, sunset, night: sky, light and soundscape / prosody l[@/whisper …] l[@/shout …] l[@/sad …]",
    "file": "world/19-A-day.syn",
    "code": "# WORLD 19 — A day / Loop ON / 60 s\n#\n# One day in one room: env[] moves the light and the soundscape from sunrise\n# to night, and the figures' voices change their prosody with it.\n#\n# ENVIRONMENTS · env[sunrise'12 sunshine'18 sunset'14 night'16]\n#   names in order, seconds each; each crossfades in from the previous one\n#   (min 5 s, half its length) and the last one holds.\n#   sunrise   rose sky, colorized light, the first birds\n#   sunshine  open sky, brighter and more saturated, birds and bright air\n#   sunset    amber sky, warm colorize, gusts and a low hum\n#   night     near-black sky, blue tint, crickets and a far owl\n#   Aliases: dawn, day, dusk. The light stacks on view[] (multiplies light,\n#   contrast, saturation; adds hue; stacks colorize). Each soundscape is an\n#   ordinary named expression written in syNo, repeated through its segment;\n#   define sunset=(...) in the score to replace the built-in one.\n#\n# PROSODY · marks after the voice tag, one delivery and one emotion:\n#   l[@/whisper …]  noise-vocoded voice plus a 40 ms noise convolution\n#   l[@/shout …]    drive, presence, compression, +2 semitones\n#   l[@/sad …]      slower (Kokoro speed .78), −2 st, darker\n#   also calm, urgent, joy, cold; l[@alex:es/shout/urgent …] combines both.\n#   !mood calm sets a default for later lyrics; !mood off clears it.\n#   Speed renders a new phrase (cached); pitch and filters act on playback.\n#\n# NAMES · a group named sunrise, sunshine, sunset or night IS that\n# environment's soundscape: name dialogue groups otherwise.\n\nmorning=(1l_[@/whisper Is it morning?]v6'2.5r6 6l_[@dora:es/calm Todavía no.]v5'2.5r6)\nnoon=(13l_[@/joy The sun is on the floor!]v5'2.5r6 18l_[@:de/shout Licht!]v6'1.5r5 22l_[@:fr/joy Nous dansons.]v5'2.5r6\n  46l_[@/whisper/sad Good night.]v6'2.5r8 52l_[@:de/whisper Gute Nacht.]v6'2.5r8)\nevening=(31l_[@dora:es/sad Se va la luz.]v5'3r7 37l_[@/cold It always goes.]v5'2.5r7)\n\nx[\n  hear[12,2]\n  room0[8,4,6]\n  env[sunrise'12 sunshine'18 sunset'14 night'16]\n  asset[kunstfigur01,room0[2.5,1,3],2,name[schwarz],sound[noon],\n    clip[atem'13 sprechen'3 kopf'2 sprechen'2 kreisel'8 atem'16 kopf'16,1,.4]]\n  asset[spiralfigur01,room0[4.5,1,3.8],2,name[spirale],sound[evening],\n    clip[atem'6 sprechen'3 geste'22 sprechen'3 kopf'3 sprechen'3 wenden'8 atem'12,1,.4]]\n  asset[scheibenfigur01,room0[6,1,3],2,name[scheibe],sound[morning],\n    path[room0[6,1,3]'20 room0[5,1,2.4]'4 room0[5,1,2.4]'36],\n    clip[sprechen'3 kopf'19 marsch'4 geste'8 atem'12 sprechen'4 atem'10,1,.4]]\n  cam[\n    wide[room0,7,1]'12 close[schwarz]'6 track[spirale,2,2]'6 orbit[room0,5,.4]'8\n    close[spirale]'8 side[schwarz,2.5]'6 wide[room0,8,1.5]'14\n  ]\n]\n",
    "category": "World",
    "loop": true,
    "seed": 3181
  },
  {
    "name": "20 · Chimera, a face timeline",
    "detail": "procedural wireframe head / face[] jaw, lips, spread, tongue, tonguey, velum, brow / expression on the score clock",
    "file": "world/20-Chimera-face.syn",
    "code": "# WORLD 20 — Chimera · a face on the score clock\n#\n# chimera[room0[x,y,z],size,name[n],face[…] ] draws a procedural wireframe head:\n# cranium, jaw, lips, tongue and brows, in the same wireframe language as the\n# rest of WORLD. No GLB, no sample, no vocal-tract DSP: this is the expressive\n# layer (the \"victorian automaton\" made of lines).\n#\n# face[] channels (all 0–1):\n#   jaw      jaw opening\n#   lips     lip pucker\n#   spread   lip spreading / funnel\n#   tongue   tongue raised toward the palate\n#   tonguey  tongue forward (0.5 = centred)\n#   velum    soft palate (nasal space, drawn as a small plate)\n#   brow     brow raise\n#\n# Segments run in order; each lasts its 'seconds, and a>b interpolates across\n# that time. The face loops over its own period (here 4.5 s), with cam[].\n!xthreemode\nx[room0[7,4,7]\n  chimera[room0[3.5,0,3.5],.95,name[head],\n    face[\n      jaw.06 lips.15 spread0  tongue.3  tonguey.5 velum.05 brow.1  '0.8\n      jaw.55 lips.75 spread.2  tongue.15 tonguey.4 velum0   brow.5  '0.9\n      jaw.15 lips.3  spread.5  tongue.6  tonguey.7 velum.3  brow.2  '1.1\n      jaw.8  lips.9  spread0   tongue.85 tonguey.8 velum0   brow.8  '0.7\n      jaw.05 lips.2  spread.3  tongue.4  tonguey.5 velum.2  brow.15 '1\n    ]\n  ]\n  cam[close[head]'4 wide[head]'4]\n  hear[10,2]\n  player[room0[3.5,1.6,6]]\n]\n",
    "category": "World",
    "loop": true,
    "seed": 3181
  },
  {
    "name": "21 · Singing chimera",
    "detail": "y[hello world] text to vowels / painted articulators / face timeline on the phrase",
    "file": "world/21-Singing-chimera.syn",
    "code": "# WORLD 21 — Singing chimera · text, voice and painted articulators\n#\n# One voice, one face. `hello` is a vocal-tract phrase: y[hello world] maps the\n# words to vowels (e o o) — the tract sings vowels, it does not align phonemes.\n# The chimera head hangs the same expression on its articulators, painted in the\n# X-ray palette: jaw amber, tongue rose, lips cyan, brow green, cranium muted.\n# The face timeline follows the phrase's vowels and its duration.\n!xthreemode\nhello=y[hello world]196'2.4v3r3\nx[room0[7,4,7]\n  chimera[room0[3.5,0,3.5],.95,name[head],sound[hello],\n    face[\n      jaw.25 lips.35 spread.2 tongue.5 tonguey.6 velum0 brow.15 '0.8\n      jaw.4  lips.6  spread.5 tongue.2 tonguey.3 velum0 brow.2  '0.8\n      jaw.12 lips.25 spread.3 tongue.35 tonguey.5 velum0 brow.1 '0.8\n    ]\n  ]\n  cam[close[head]'4 wide[head]'4]\n  hear[10,2]\n  player[room0[3.5,1.6,6]]\n]\n",
    "category": "World",
    "loop": true,
    "seed": 3181
  },
  {
    "name": "21 · x& director",
    "detail": "One prompt, one scene per loop / bounded operations validated by code / state and hash-chained log in the score",
    "file": "world/21-Director.syn",
    "code": "# WORLD 21 — x& director, a scene that writes itself / Loop ON\n#\n# One prompt; the agent directs one scene per loop. Press Play: the stage is\n# empty for two seconds, then the first scene is written below the prompt.\n#\n# x&[prompt] · intention, content and curve in plain words. Optional:\n#   lang en+nb       languages: the first is the narrator's and the default for\n#                    new characters, the others are offered to the model for its\n#                    characters (nb = Norwegian Bokmål; locale codes such as nb_NO\n#                    and words such as Norwegian also work)\n#   arc 1>4>8>3'240  dramatic tension 0–9 spread over 240 s of the director's\n#                    clock. The curve governs FORM in code: music (silence,\n#                    drone, chorale, pulse, tension), the colour of unmarked\n#                    lines (calm when low, urgent when high) and the cutting\n#                    rate. The model writes CONTENT.\n#   day 3600         one continuous day over 3600 s of the director's clock\n#                    (env[daytime[from,to]] per scene): the sun climbs, crosses\n#                    and sets slowly; at night the moon\n#\n# WHAT THE AGENT CAN DO · bounded operations, never code:\n#   enter / exit (through the door, x 0.4) · say (a figure or \"narrator\",\n#   voice-off, with prosody whisper, shout, calm, urgent, sad, joy, cold) ·\n#   move / approach / withdraw · gesture (geste, kreisel, wenden, kopf, atem) ·\n#   env (sunrise, sunshine, sunset, night) · music (silence, drone, pulse,\n#   chorale, tension) · shot (wide, close, zoom, track, orbit, low, side, top)\n#   Figures: kunstfigur01, spiralfigur01, scheibenfigur01. At most 4 on stage,\n#   12 operations and 5 lines per scene. The manifest the model reads is\n#   generated from the same tables the parser uses: what is not there does\n#   not exist for it.\n#\n# WHAT THE CODE DOES · validates every operation (names, ranges, voices,\n#   prosody, environments), writes ordinary syNo between the marks\n#   #&{ x& director … #&} x& director, compiles it and adopts it at the next\n#   loop. A rejected answer is shown in Agents and sent back with the next\n#   request. Lines lose brackets, links and tags; words you list under the\n#   localStorage key syno.director.denylist (comma-separated) reject a line.\n#\n# CHARACTERS · each one has a sheet (desire, fear, trait, feelings toward the\n#   others), a voice, a figure and a four-note motif made from its name. The\n#   sheets steer what the model writes and live in \"#& state\". They are also\n#   kept in this browser (cast library): a character who returns in another\n#   score keeps its sheet, figure, voice and motif. A known character who is\n#   not on stage can still speak, from behind the door. chimera is a speaking\n#   mask: it appears, its jaw follows its voice, it does not walk.\n#\n# BODY · heads nod and halos breathe with the real envelope of each line;\n#   footsteps sound while figures walk; a motif plays when they enter or leave;\n#   the nearer the listener, the drier and quieter the voice.\n#\n# NO DEAD AIR · one scene is always prepared ahead. If the model is late\n#   (80 % of the scene), fails or is rejected, code writes an interlude: the\n#   figures breathe, look, turn; light and music go on.\n#\n# MEMORY · the score is the world's memory: \"#& state\" holds the cast, sheets,\n#   a synopsis rewritten every 5 scenes, the environment, the clock and the last\n#   lines; \"#& log\" lines form a SHA-256 chain over each step's operations.\n#   Everything outside the marks is yours: edit the prompt between scenes and\n#   the next scene follows it. Undo in Agents reverts a scene.\n#\n# OBJECTS · the director places cubes and spheres that matter to the story\n#   (object: a name, a meaning, a sound: bell, glass, wood, metal, hum, pulse);\n#   an unfound object hints at itself once per scene; when a character finds\n#   it (find), it walks there, gestures, and the object rings out.\n#\n# SPACE · the room grows slowly by an L-system: from scene 4 a passage and a\n#   room appear behind the stage, then more rooms at scenes 10 and 18.\n#\n# PACE · scenes last as long as their action (6–40 s), lines follow each other\n#   closely, shots cut on the lines; whisper and shout at most once a scene.\n#   The clock in the header shows the whole performance.\n#\n# MUSIC · written per scene from a seed, never a sustained bed: twelve-tone\n#   rows spread over sine, triangle, square and saw in several octaves; the\n#   opera cues aria, litania, tutti, corale, finale and coda join the moods\n#   polytonal chords (two triads a tritone or a semitone apart, in different\n#   timbres), irregular durations. The cue follows the tension (rows, polychords,\n#   irregular pulse, rows + clusters). Under it, a texture drawn from syNo's own\n#   procedures (sine clouds, L-system cells, FM clusters, pulse fields).\n#   The env[] soundscapes are sparse and draw pitch, pan and silence each loop.\n#\n# CAMERA · a new shot on every line, never the same kind twice in a row,\n#   moving shots (track, orbit) alternating with framed ones; lines over 3.5 s\n#   are cut in two; whispers in close-up.\n#\n# LIVE · write x&+[the lights go out] anywhere outside the marks: the next\n#   scene must make it happen (each intervention is used once).\n#\n# FREEZE · ❄ in Agents turns the performance into a new score of \"#& take\"\n#   lines: it replays scene by scene without a model or a key, with the same\n#   hashes, and stops on its last scene.\n#\n# MODEL · !&dpsk (DeepSeek chat, your key in Agents or !api=…) or !&ollama:<model>.\n#\n# VOICES · !tts say uses the macOS system voices through the dev server: each\n#   line renders in about a second, so new scenes arrive in time. Without it\n#   (or outside npm run dev on a Mac) Kokoro renders in the browser: better\n#   voices, much slower. Prosody, captions and DBAP work with both.\n\n!&dpsk !tts say\nx&[an opera for three bodies in one room, in seven numbers: aria, litania, tutti, corale, solo, finale, coda; it starts as a light comedy of manners and slowly turns into a quiet tragedy, and the last number is the end of the story: nobody waits any more; the figures walk, cross the room, approach and withdraw; at least a third of the lines are sung over a carrier, and the choir answers in the tutti; the camera keeps moving: wide scrolls of the room, travelling with whoever walks, close-ups on whispers; the objects are physical bodies that fall, bounce and knock the floor and the walls; after the finale the film shows its credits with the three character names and the model that directed; mostly Spanish, one figure speaks German; lang es+de; arc 1>3>8>3'900; day 3600]\n",
    "category": "World",
    "loop": true,
    "seed": 3181
  },
  {
    "name": "22 · Klee, circulating through six planes",
    "detail": "klee[] planes on a ring, one continuous square-spiral line, twist/tilt/grow, tubes, a travelling pen with its sound, cam follow[]",
    "file": "world/22-Klee-circulating.syn",
    "code": "# WORLD 22 — Klee, a theme circulating through six planes / Loop ON / 48 s\n#\n# After Paul Klee, Thema als Kreislauf durch 6 Ebenen (1931): upright planes on\n# a ring, one continuous line passing through all of them. A conjectural study,\n# not a reconstruction.\n#\n# klee[roomN[x,y,z],radius, …] · contiguous planes hinged on vertical edges\n#   The module of each plane is the drawing's: nine straight segments, no\n#   diagonals, every gap equal (¼ of the plane with turns[1]):\n#   (1,1) → (0,1) → (0,¼) → (¾,¼) → (¾,¾) → (¼,¾) → (¼,0) → (−¼,0) → (−¼,1)\n#   the ninth rises on the hinge, where the next plane begins at its (1,1)\n#   and the line turns about the vertical.\n#   planes[6]    how many planes (1–24): 360°/n at each hinge, so six close a\n#                hexagon at 60°; two make an L at 90°; one is a single module\n#                — a path, for instance for a camera to follow\n#   turns[1]     inner squares per plane (1 = the drawing; more go inward)\n#   twist[8]     degrees added at each hinge: the ring no longer closes\n#   tilt[5]      each plane leans 5° more than the one before\n#   gap[0>.6]    the link between planes grows: squares stay squares (the\n#                dividual), the planes part and the ring opens into a spiral\n#   grow[0>.3]   the whole square grows, plane by plane (an augmentation)\n#   stretch[x]   pulls the square into a rectangle (a deformation)\n#                — a space that is not Euclidean: the line goes on as if the\n#                ring closed, the pen jumps back to begin again\n#   coil, noise, smooth: the line itself — see World 23 (vom Kreislauf zum Knäul)\n#   height[m]    plane height (default: from the ring)\n#   thick[0]     line thickness in metres (default 0, a line); above 0 the line\n#                becomes a wireframe tube (Three renderer; Canvas keeps a line)\n#   speed[.6]    the pen travels the line at 0.6 m/s on the score clock;\n#                the entity's sound[] travels with it (DBAP follows the pen)\n#   draw[1]      the line is drawn as the pen moves, lap after lap\n#\n# cam[follow[name,behind,height]] · the camera rides the line itself, a little\n#   behind the pen and above it, looking ahead: the drawing as a journey.\n#   follow also trails a walking figure (path[]) or circles any other entity.\n\n# The pen's sound is sonic, not pitch-class: a feedback circuit seeded by slow\n# pulse modulation, its delay stretching from 20 ms to 0.6 s and folding back;\n# under it two resonant bands breathing in quiet noise, and a pulse train with\n# wide jumps that the pen carries round the planes.\npen=(\n  {z41[3 3.02]j60>-40y~800~mi3>9'48v.35}d.02>.6>.05'48g1.04f6>3>7'48x.4v3'48\n  {n1v.015'48e0 n2v.01'48e0}b150>620>200,900>300>700q.12,.2k3.5g.78,.72d.012,.031x.3v2.5'48\n  z[11 17.3]j-900>400y.06~ni12>3'48v.12\n)\nx[\n  hear[10,2]\n  room0[10,5,10]\n  # the drawing: six planes, one inner square, a closed circuit\n  klee[room0[5,0,5],2.2,name[kreis],planes[6],speed[.6],draw[1],sound[pen]]\n  # the smallest case: two planes, an L\n  klee[room0[1.6,0,8.4],1,name[winkel],planes[2]]\n  # the bent ring: it no longer meets itself\n  klee[room0[8.3,0,1.8],1.2,name[falte],planes[6],twist[8],tilt[5],gap[0>.6],speed[.4],draw[1]]\n  player[room0[5,1.6,9.6]]\n  cam[wide[kreis,7,2]'8 follow[kreis,1.2,.4]'16 wide[winkel,3,1]'4 orbit[falte,3.5,.5]'8 follow[kreis,2.4,1]'12]\n]\n",
    "category": "World",
    "loop": true,
    "seed": 3181
  },
  {
    "name": "23 · vom Kreislauf zum Knäul",
    "detail": "klee[] from the 1931 circuit to the 1932 loose coil and back: gap, coil, noise, smooth as ramps travelling in space and time",
    "file": "world/23-Kreislauf-Knaeul.syn",
    "code": "# WORLD 23 — vom Kreislauf zum Knäul / Loop ON / 80 s\n#\n# From Klee's Thema als Kreislauf durch 6 Ebenen (1931) to his Loser Knäul\n# (Loose Coil, 1932), and back, once per loop. A conjectural study.\n#\n# DIVIDUAL AND INDIVIDUAL · in his Bauhaus teaching Klee set the dividual —\n# units that repeat and can be divided without loss (a grid, a metre, a\n# module) — against the individual — the organic, which cannot be divided\n# without being destroyed. In klee[] the dividual is the module (the same\n# square, the same nine straight segments in every plane); the individual is\n# the line that walks between modules and can become a coil.\n#\n# Bending the dividual\n#   gap[a>b]      the link grows (the hinge moves out): squares stay squares,\n#                 the planes part, the ring opens into a spiral\n#   grow[a>b]     the whole square grows: an augmentation of the theme\n#   stretch[x]    the square is pulled into a rectangle: a deformation of the\n#                 theme, kept apart on purpose\n# Bending the individual\n#   coil[0>1]     the line leaves the planes and winds into a loose coil\n#                 (the planes fade as it does)\n#   noise[a]      a slow drift along the line: the hand's tremor, the ? of syNo\n#   smooth[0>1]   a smoother pulls each point toward its neighbours: the\n#                 right angles round off\n#\n# SPACE AND TIME · every one of them takes a ramp a>b. Without 'seconds it\n#   grows across the planes (along the line for coil, noise, smooth); with\n#   'seconds the same ramp travels round the circuit on the score clock:\n#   value at place x and time t = a … b … a over x + t/seconds. Here one cycle\n#   is the whole loop: at 0 s the drawing, at 40 s the coil, at 80 s the\n#   drawing again — and at any moment some part of the line is further on its\n#   way than another.\n\n# The pen's sound follows the cycle: at the Kreislauf a short, bright circuit;\n# toward the Knäul (40 s) the delay opens to almost a second, the filter opens,\n# the pulse jumps widen and the noise phase thickens; then it all folds back.\npen=(\n  {z55[2 2.03]j40>220y~900~mi2>12'40v.35 40z55[2 2.03]j220>40y~900~mi12>2'40v.35}d.015>.9>.015'80g1.03f4>8>4'80x.45v3'80\n  {n1v.012'80e0 n2v.008'80e0}b180>900>180,1200>260>1200q.1,.15k3g.8,.74d.011,.033x.35v2.3'80\n  z[7 11.3]j-200>-2400y.08~ni2>14'40v.1 40z[7 11.3]j-2400>-200y.08~ni14>2'40v.1\n)\nx[\n  hear[12,2]\n  room0[12,6,12]\n  klee[room0[6,0,6],2.4,name[knaeul],planes[6],gap[0>.5'80],coil[0>1'80],noise[0>.12'80],smooth[0>1'80],thick[.02],speed[.7],sound[pen]]\n  player[room0[6,1.6,11.5]]\n  cam[wide[knaeul,8,2]'12 follow[knaeul,1.4,.4]'20 orbit[knaeul,6,.4]'16 follow[knaeul,2.4,1]'16 top[knaeul,9]'16]\n]\n",
    "category": "World",
    "loop": true,
    "seed": 3181
  },
  {
    "name": "24 · the camera as instrument",
    "detail": "WASD performance: @cam.speed, turn, yaw, y, near, facing map onto pitch, filter, level and feedback; listen[] on entities",
    "file": "world/24-Camera-instrument.syn",
    "code": "# WORLD 24 — the camera as instrument / Loop ON / 60 s\n#\n# In WORLD the camera is the ear (proximity, DBAP). Here it also plays: how it\n# moves and what it looks at become control signals for the sound. Press\n# Play, open WORLD and perform: WASD move, Q E up and down, Shift faster,\n# arrows or drag to look. There is no cam[] here, so the camera is yours.\n#\n# MAPPING · after any parameter: v f p (level, lowpass, pan) on a sound, or\n# right after its frequency for pitch in cents; g d f v on a feedback circuit:\n#   f@cam.speed[2>8]     the lowpass follows the camera speed, 0 → 2, fast → 8\n#   s110@cam.y[-1200>1200]  the pitch follows the camera height, ±1 octave\n# Signals, all 0…1: speed (walking ≈ .3, Shift ≈ 1) · turn (turning speed) · yaw (0 facing\n# into the room, 1 facing back) · pitch (down … up) · x y z (place in the\n# room) · near (to this entity, or the nearest one) · facing (how squarely you\n# look at it) · cut (a shot change, decaying; directed cameras only).\n#\n# @cam.… is the camera on screen: the director's shot, or yours once you take\n# it (C on the shot label). Performed, live, like a microphone.\n# @shot.… is the camera cam[] writes, even while you fly: composed, the same\n# at every playback. With no cam[], both are your camera.\n#\n# ENTITIES · listen[…] declares how an entity answers being looked at; near\n# and facing are measured to that entity:\n#   listen[g@cam.facing[.75>1.08], f@cam.near[3>8]]\n#   — the circuit feeds back harder the more squarely you face it, and opens\n#   as you come close. The score keeps its ordinary state (proximity, DBAP)\n#   and the camera bends it.\n#\n# The WORLD pod must be open: the camera only exists while it is drawn.\n\n# score level, no entity: air and a line that follow the camera itself\nair=n1'60v@cam.speed[0>3]fb900,3@cam.speed[2>8]e1193\nline=s110@cam.y[-1200>1200]v1.5@cam.turn[.4>3]'60e1193r2\n\n# the entities: a feedback bloom, a bell that turns with you, a klee whose line breathes with your speed\nhum=({z55[2 2.03]j40y~800~mi3'60v.35}d.03g.9f5x.4v3'60)\nbell=(s330:s82.5i4v3'60e1193)\nbands=({n1v.012'60e0 n2v.008'60e0}b180>640>180,900>300>900q.1,.15k3g.8,.74d.012,.03x.3v2.5'60)\n\nair line\nx[\n  hear[14,2]\n  room0[10,5,10]\n  sphere[room0[5,1.5,3],.6,name[bloom],sound[hum],listen[g@cam.facing[.75>1.08], f@cam.near[3>8]]]\n  cube[room0[2,1.2,7],.4,name[glocke],sound[bell],listen[pitch@cam.yaw[-1200>1200], v@cam.near[.5>5]]]\n  klee[room0[7.5,0,7],1.3,name[kreis],planes[6],speed[.5],draw[1],sound[bands],listen[g@cam.speed[.7>1.05], d@cam.turn[.012>.4]]]\n  player[room0[5,1.6,9.4]]\n]\n# To compose the same experience instead of performing it, add a camera and\n# read it with @shot.… (or leave @cam.… and the shot drives it until you take it):\n#   cam[orbit[bloom,3,.5]'20 follow[kreis,1.4,.4]'20 wide[room0,7,1]'20]\n",
    "category": "World",
    "loop": true,
    "seed": 3181
  },
  {
    "name": "25 · bodies in flight",
    "detail": "move[] gravity, bounce, drag and rolling; foley[] materials on every impact; @name.y, @name.hit as written control signals",
    "file": "world/25-Bodies-in-flight.syn",
    "code": "# WORLD 25 — bodies in flight / Loop ON / 60 s\n#\n# move[…] throws a sphere or a cube into its room: gravity, air drag,\n# bounces on the six walls, rolling on the floor. The flight is integrated\n# from 0 s at a fixed step, so it is the same at every playback, live or\n# rendered: physical modelling written in the score.\n#\n#   move[v[x,y,z], g[9.8], bounce[.85], drag[0], friction[.3], float[amp,Hz]]\n#   v        the throw, m/s (x right, y up, z towards the front)\n#   g        gravity m/s²: 9.8 falls, 0 floats, negative rises to the ceiling\n#   bounce   what a wall gives back, 0–1 (1 never tires)\n#   drag     the air, per second · friction  rolling on the floor\n#   float    a bob drawn on top of the flight (amp m, Hz)\n#\n# foley[material] voices it: each impact a contact noise and a modal ring\n# (louder with the speed, lower for a larger body), rolling a stick-slip\n# friction texture — after library/simulation/01. Materials: rubber, wood,\n# metal, glass, stone; or the name of your own expression, played at each\n# impact: foley[tok]. foley[wood,.5] sets the level.\n#\n# Every named entity is also a source, like the camera: @name.speed,\n# @name.x, @name.y, @name.z, @name.hit (an impact, decaying over .25 s).\n# Bodies bounce off each other and off what stands in the room (World 26).\n# These are written, not performed: the engine computes them itself, so they\n# sound the same with WORLD closed and in an offline render.\n\ntok=(s1760'.04v.5e0152r2 s2640'.03v.3e0152r2)\n\n# the height of the ball is the pitch of the drone; each impact opens it\ndrone=s110@pelota.y[-1200>1200]v1.2f2@pelota.hit[2>8]'60e1193r2\n# the floating glass sets a slow feedback: its place across the room is the gain\nair=({n1v.01'60e0}b300>900>300q.1k2g.8@glas.x[.7>1.02]d.02x.3v2'60)\n\ndrone air\nx[\n  hear[16,2]\n  room0[8,4,8]\n  sphere[room0[1.5,3.4,5],.36,name[pelota],foley[wood],move[v[2.4,0,-1.6],bounce[.78],drag[.02],friction[.25]]]\n  sphere[room0[4,2,4],.5,name[glas],foley[glass,.7],move[v[.6,.25,-.4],g[0],bounce[1],float[.05,.3]]]\n  cube[room0[5.5,1,2.5],.3,name[dado],foley[metal,.6],move[v[-.8,1.5,.3],g[-1.2],bounce[.9]]]\n  sphere[room0[2,1,6],.2,name[tic],foley[tok],move[v[3,2,-2.5],g[0],bounce[1]]]\n  player[room0[4,1.6,7.6]]\n]\n# Try: give the ball bounce[1] and drag[0], and it never comes down.\n# Or follow it: cam[follow[pelota,1.5,.6]'60], and listen with @cam.near too.\n",
    "category": "World",
    "loop": true,
    "seed": 3181
  },
  {
    "name": "26 · kick",
    "detail": "bodies bounce off each other and standing things; a walking figure kicks; kick[cam] lets the camera push them; T writes the take as push[]",
    "file": "world/26-Kick.syn",
    "code": "# WORLD 26 — kick / Loop ON / 40 s\n#\n# Bodies meet: they bounce off each other (elastic spheres, heavier when\n# larger), off what stands in the room, and a walking figure kicks them.\n# All of that is written: the same at every playback.\n#\n# kick[cam] hands them to you. Press Play, open WORLD, take the camera and\n# walk into a ball (WASD, Shift to run): your camera is a body (.35 m wide,\n# 1.6 m down to the feet) and\n# pushes it with its own speed. Kicked bodies are performed: their flight,\n# their foley and their @name signals are live (WORLD must be open).\n#   kick[cam,2]   a harder foot\n#\n# T keeps the take: your kicks of this loop are written into each body's\n# move[] as push[seconds[vx,vy,vz] …]. kick[cam] stays, so the next loop\n# overdubs. Delete kick[cam] and the flight is composed again: foley is\n# written at compile time and renders offline.\n\n# each ball has a voice that rises with its speed; a hit on the red one opens the air\nalto=s392@uno.speed[0>700]v.6@uno.speed[0>2.5]'40e1193r2\ntenor=s261.6@dos.speed[0>700]v.6@dos.speed[0>2.5]'40e1193r2\nair=n1'40v.25fb700,4@tres.hit[3>8]e1193r2\n\nalto tenor air\nx[\n  hear[16,2]\n  room0[9,4,9]\n  asset[kunstfigur01,room0[1,1,6],2,name[gelb],clip[marsch],path[room0[1,1,6]'6 room0[8,1,3]'6 room0[8,1,6]'4 room0[1,1,3]'6]]\n  sphere[room0[4,.2,4],.4,name[uno],foley[rubber],move[kick[cam]]]\n  sphere[room0[5,.15,5],.3,name[dos],foley[wood],move[kick[cam]]]\n  sphere[room0[3,.25,5.5],.5,name[tres],foley[rubber,.8],move[bounce[.9],kick[cam,1.5]]]\n  sphere[room0[6,2.5,3],.25,name[cuatro],foley[glass,.6],move[v[-1,0,1.2],g[0],bounce[1],kick[cam]]]\n  cube[room0[4.5,.4,2],.8]\n  player[room0[4.5,1.4,8.4]]\n]\n",
    "category": "World",
    "loop": true,
    "seed": 3181
  },
  {
    "name": "27 · terrain",
    "detail": "the ground as a sound read in space: 1 Hz = 1 cycle per km, v metres, p direction; noise, FM warping, terraces; @cam.ground, @cam.slope",
    "file": "world/27-Terrain.syn",
    "code": "# WORLD 27 — terrain / Loop ON / 60 s\n#\n# terrain[room,phrase] is the ground as a sound read in space. The phrase is\n# an ordinary syNo expression; inside terrain[] its units turn:\n#   1 Hz = 1 cycle per kilometre   (20 Hz → 50 m hills, 110 → 9 m, 880 → 1 m)\n#   v    = metres of height         (times height[k])\n#   p    = the direction of the ridges (0 along x, ±1 along z)\n#   an onset (0.5s…) shifts the waves along it, seconds as metres\n# and synthesis becomes relief:\n#   s t a q        sine, triangle, saw, square: hills, peaks, cliffs, mesas\n#   n1 n2 n3       white, pink, brown noise: rough to smooth fractal ground;\n#                  f sets its scale (f0 50 m … f2 25 m … f5 3 m features)\n#   s30:s110i4     FM is domain warping: the folded ground of real land\n#   x3             waveshaping: plateaus and terraces\n#   s30>60'40      a ramp: the land changes on the score clock\n# terrain[] options: base[m] lifts the ground, height[k] scales it, island[0–1]\n# lowers the edges, crush[cell,step] quantises it into columns (World 28),\n# material[stone|wood|metal|glass|rubber|earth], name[], sound[].\n#\n# Everything stands on it: move[] bodies roll down the slopes, figures walk on\n# it, the camera stays above it. Two new camera signals read it:\n#   @cam.ground  the height of the ground under you · @cam.slope  its steepness\n#   @cam.above   how high you fly over it\n# The same phrase can be played: it is a sound and a land at once.\n\ncerros=(s24v4p.15 s70:s20i3v1.6p-.55 s190v.5p.8x2 n2v.6f1)\n# hear the land: the same phrase, two octaves up an audible register\neco=(s96'60v.4e1193 s280'60v.2e1193r2)\n# walking: the ground under you is the pitch, the slope opens the filter\npaso=t110@cam.ground[-1200>1200]v1.2f3@cam.slope[2>8]'60e1193r2\n\neco paso\nx[\n  hear[30,3]\n  room0[80,24,80]\n  terrain[room0,cerros,base[5],island[.55],name[cerros]]\n  asset[kunstfigur01,room0[20,1,20],2,name[gelb],clip[marsch],path[room0[20,1,20]'12 room0[60,1,24]'12 room0[54,1,60]'12 room0[22,1,52]'12]]\n  sphere[room0[40,20,40],.6,name[piedra],foley[stone],move[v[3,0,-2],bounce[.5],friction[.08]]]\n  sphere[room0[30,20,55],.4,name[guijarro],foley[wood,.7],move[v[-2,1,1],bounce[.6]]]\n  player[room0[40,9,74]]\n]\n",
    "category": "World",
    "loop": true,
    "seed": 3181
  },
  {
    "name": "28 · voxel",
    "detail": "a grid as a 3D score: seq[] sculpture played back by scan[], L-system tree under life[], a bitcrushed terrain; note blocks under feet and bouncing bodies",
    "file": "world/28-Voxel.syn",
    "code": "# WORLD 28 — voxel / Loop ON / 48 s\n#\n# voxel[room,cell,…] is the discrete twin of terrain[]. A cell is a sample:\n# its size is the sampling rate, its height step the bit depth. The grid is\n# a score in three dimensions: x is time, y the pitch (degrees of scale[]\n# above root[]), z the voice; the material is the timbre.\n#\n# SOURCES\n#   seq[phrase,.25]          a phrase leaves cells: onset → x (.25 s a cell),\n#                            pitch → y, pan → z, wave → material\n#                            (s glass · t wood · a metal · q stone · n rubber)\n#   terrain[phrase]          a ground, quantised into columns\n#   L[n:axiom/angle rules]   a 3D turtle grows: F forward, + − turn, & ^ pitch\n#   life[B5-7/S5-8,.3'2]     a 3D cellular automaton: born with 5–7 of 26\n#                            neighbours, survives with 5–8, fill .3 (or it grows\n#                            from the other sources), a generation every 2 s\n#   box[x0,y0,z0,x1,y1,z1]   solid cells\n# SOUND\n#   material[wood] scale[0 2 4 7 9] root[110]   how a cell sounds\n#   scan[x'8]   a plane sweeps the grid every 8 s and plays each cell it\n#               crosses: the sculpture plays back the phrase that made it\n# Cells are note blocks: your feet play the ones you step on, and a move[]\n# body bouncing on them strikes their notes. terrain[…,crush[cell,step]]\n# bitcrushes a land into columns the same way.\n\nmelodia=(s220'.5 .5s247'.5 1s294'.5 1.5s330'1 2.5t196'.5p-.6 3t220'.5p-.6 3.5a440'1p.6 4.5s392'.5 5s330'1.5)\ncerros=(s40v2.5 n3v.8f1)\n# a low bed sets the loop to 48 s (six passes of the scan)\nbajo=s55'48v.25e1193r2\n\nbajo\n\nx[\n  hear[24,2]\n  room0[16,10,16]\n  voxel[room0,.5,seq[melodia,.25],box[0,0,0,31,0,31],material[wood],scale[0 2 4 7 9],root[110],scan[x'8],name[escultura]]\n  room1[16,12,16] place[room1[20,0,0]] link[room0,room1,2]\n  voxel[room1,.5,L[4:F/28 F>FF[+F&F][-F^F][&&F],F>F[+F][-F]],life[B6-7/S4-9'3],material[metal],scale[0 3 5 7 10],root[82.5],name[arbol]]\n  room2[24,10,24] place[room2[-28,0,0]] link[room0,room2,2]\n  terrain[room2,cerros,base[2],crush[1,.5],material[stone],name[escalones]]\n  sphere[room0[3,6,4],.3,name[a],move[v[1.8,0,1.1],bounce[.82]]]\n  sphere[room0[12,7,10],.25,name[b],move[v[-1.2,0,.6],bounce[.86]]]\n  sphere[room2[12,8,12],.35,name[c],foley[rubber,.5],move[v[2,0,1.4],bounce[.7]]]\n  player[room0[8,2.5,15]]\n]\n",
    "category": "World",
    "loop": true,
    "seed": 3181
  },
  {
    "name": "12 · Conditioned signals",
    "detail": "Raw voice samples / amplitude follower / coupled pressure at audio rate",
    "file": "simulation/12-Conditioned-signals.syn",
    "code": "!t[Signals · waveform, envelope and coupled pressure]\n# One silent source supplies actual samples before its output volume.\nroll=(n1v0e0'4)\npressure=[=clip(12*lag(abs(lp($roll,12)),.03),0,1)]\n;<raw waveform>\nroll s180v0:roll,2'4e0\n;<amplitude follower>\nroll s180v0:[=follow($roll,.003,.06)],2'4e0\n;<coupled pressure>\n# Each reader owns its filter state; both read the same source with the same clock.\nroll n2v0:[=pressure],3f4:[=pressure],3'4e0\n",
    "category": "Simulation"
  },
  {
    "name": "13 · Threshold contacts",
    "detail": "Hysteretic crossings / triggered release / energy from the previous waiting interval",
    "file": "simulation/13-Threshold-contacts.syn",
    "code": "!t[Contacts · threshold, release and waiting time]\n# A continuous process excites a body through sample-timed threshold crossings.\n# These are DSP impulses/envelopes, not newly scheduled score notes.\nroll=(n1v0e0'6)\npressure=[=lp($roll,8)]\nslip=[=edge(pressure,.015,-.015)]\nrelease=[=decay(slip,.004)]\nenergy=[=clip(5*interval(slip),.15,1)]\n;<fixed release>\nroll {n1v0:[=release],4'6e0}j[127 286:0.65:0.15 493:0.4:0.1 768:0.2:0.06],0.2,0.05\n;0.3\n;<waiting time shapes release>\n# Longer intervals between crossings increase the next release's level.\nroll {n1v0:[=release*energy],4'6e0}j[127 286:0.65:0.15 493:0.4:0.1 768:0.2:0.06],0.2,0.05\n;0.3\n",
    "category": "Simulation"
  },
  {
    "name": "bell · soft and hard contact",
    "detail": "One modal body and strike gesture / longer dark contact versus short bright contact",
    "file": "simulation/11-Bell-contact.syn",
    "code": "!t[Bell · soft and hard contact]\n# The same modal body and two-hit gesture receive different contact durations.\n# Each mode has its own damping. Frequency and damping remain fixed per strike.\ngesture=(bell4 1.1bell2.6)\n;<soft contact>\nbell=n1'0.024v$(4)eHf1800j[315:0.7:2.8 630:1:2.1 752:0.4:1.3 933:0.25:0.9 1260:0.2:0.6],2.8,0\ngesture\n;0.8\n;<hard contact>\nbell=n1'0.001v$(4)eXf14000j[315:0.7:2.8 630:1:2.1 752:0.4:1.3 933:0.25:0.9 1260:0.2:0.6],2.8,0\ngesture\n;0.8\n",
    "category": "Simulation"
  },
  {
    "name": "bubbles · water column",
    "detail": "Irregular damped cavity glides / moving water band / seeded size and location",
    "file": "simulation/04-Bubble-column.syn",
    "code": "!t[Bubbles · water column]\n# Own liquid-cavity study: damped pitch glides at irregular arrival times.\n# The upward glides are an authored liquid gesture, not calibrated bubble radii.\n!b96\n;<water column>\nwater=[0:300 0.5:900 1:500]\n{\nn2'12v0.4e0fb[water],0.8\nM?6>18>5'12(s?[180:520]^?[700:1500]'?[0.035:0.12]eXp?[-0.8:0.8])v3e0\n}v0>9>9>0'12\n",
    "category": "Simulation"
  },
  {
    "name": "fire · lapping, hiss and crackle",
    "detail": "Shared heat contour / low turbulence / gas hiss / irregular exponentially decaying fractures",
    "file": "simulation/03-Fire-lapping.syn",
    "code": "!t[Fire · body, gas and crackle]\n# Own procedural model. One authored heat contour links the component levels.\n# Random noise bursts carry fast exponential decays; density rises then falls.\n# No metronomic chopper or hand-written sequence of increasingly spaced hits.\n!b72\nheat=[0:0 0.12:0.55 0.35:0.85 0.6:0.5 0.82:1 1:0]\n;<fire>\n# Low turbulent body and a restrained high gas layer.\nn2'12v2.6[heat]e0fb110,1.3\nn1'12v0.5[heat]e0fh3500\n# Uneven low pressure bursts and dry, bright material fractures.\nM?1.8(n2'?[0.035:0.12]eX)'12v3[heat]e0fb160,1.8p-0.15\nM?4>22>6'12(n1'?[0.004:0.027]eXp?[-0.7:0.7])v3.8[heat]e0fb1700,1.5\n",
    "category": "Simulation"
  },
  {
    "name": "footsteps · timber and gravel",
    "detail": "Same six-step gait and heel-to-toe timing / damped timber versus granular gravel",
    "file": "simulation/10-Footsteps-surfaces.syn",
    "code": "!t[Footsteps · timber and gravel]\n# The same gait and heel/toe timing read two material definitions.\n# Gait is written; foot load, contact area and body weight are not simulated.\nstep=(heel 0.075toe)\ngait=(step 0.55step 1.1step 1.65step 2.2step 2.75step)\n;<timber>\nheel=n1'0.004v5eXj[190 510:0.45:0.1 1030:0.18:0.06],0.16,0.1\ntoe=M?45(n1'?[0.003:0.009]eX)'0.12v2e0fb1400,1.8\ngait\n;0.65\n;<gravel>\nheel=n2'0.015v4eXfb250,1.2\ntoe=M?140(n1'?[0.001:0.006]eX)'0.14v3e0fb3200,1.4\ngait\n;0.65\n",
    "category": "Simulation"
  },
  {
    "name": "friction · grasp and slide",
    "detail": "Broadband contact impulses / damped modes / asynchronous slip density / pressure-controlled band-pass",
    "file": "simulation/01-Friction-grasp.syn",
    "code": "!t[Friction · grasp and slide]\n# Own procedural contact study: short noise excitation, damped modes, stochastic slip.\n# Pressure controls the contact band in Hz. Slip density is grains per second.\n# No periodic chopper or reverb fills the gaps. Loop OFF.\n!b96\npress=[0:700 0.4:2500 1:1100]\n\ngrasp_soft=n1'0.002v3eXj[360 1010:0.5:0.09 1960:0.2:0.05],0.12,0.1\ngrasp=n1'0.003v4eXj[280 790:0.5:0.1 1490:0.2:0.06],0.16,0.15\ngrasp_hard=n1'0.004v6eXj[190 520:0.6:0.14 1030:0.25:0.07],0.2,0.2\nfriction=M?12>90'2.4(n1'?[0.008:0.035]eX)v6e0fb[press],2.4j[280 790:0.4:0.055 1490:0.18:0.03],0.09,0.55\nfriction_wall=M?5>45'2(n1'?[0.015:0.06]eX)v6e0fb900>500,2.2j[180 470:0.35:0.06],0.1,0.6\ngrab=(grasp 0.03friction)\n\n;<grasp>\n0.1grasp_soft 0.5grasp 1.1grasp_hard\n;<friction>\n0.1friction 2.8friction_wall\n;<grab>\n0.1grab 2.8grab\n",
    "category": "Simulation"
  },
  {
    "name": "insects · field chirps",
    "detail": "Two asynchronous calling fields / longer chirps with internal 43 and 57 Hz amplitude motion",
    "file": "simulation/05-Insect-field.syn",
    "code": "!t[Insects · two calling fields]\n# Own two-species sketch: each call lasts long enough to carry a pulse texture.\n# 43 / 57 Hz amplitude motion supplies the internal buzz; arrivals remain irregular.\n!b108\n;<calling field>\n{\nM?2.4(s?[3300:3900]'?[0.16:0.32]eH)'12v2.2:s43i1.7e0fb3800,2.2p-0.55\nM?1.7(s?[4400:5200]'?[0.12:0.28]eH)'12v1.8:s57i1.4e0fb4700,2p0.55\nn1'12v0.1e0fh9000\n}v0>9>9>0'12\n",
    "category": "Simulation"
  },
  {
    "name": "noise · continuous, periodic, irregular",
    "detail": "Dry white noise / h chopper / asynchronous noise bursts / damped body comparison",
    "file": "simulation/00-Noise-bursts.syn",
    "code": "!t[Noise · continuous, periodic, irregular]\n# Four dry comparisons. Fresh noise grains make irregular bursts; h remains periodic.\n# h0 is the fastest chopper; larger h values lengthen its period.\n;<continuous white>\nn1'4v4e0\n;<periodic cuts>\nn1'4v4h4e0\n;<irregular white bursts>\nM?6(n1'?[0.03:0.1]eX)'4v4e0\n;<bursts through a body>\nM?6(n1'?[0.003:0.012]eX)'4v4e0j[460 1230:0.4:0.07 2450:0.15:0.04],0.1,0.15\n",
    "category": "Simulation"
  },
  {
    "name": "panel · regular and irregular slip",
    "detail": "Same load and density paths / synchronous versus asynchronous impulses / fixed panel modes",
    "file": "simulation/08-Creaking-panel.syn",
    "code": "!t[Panel · regular and irregular slip]\n# The same density/load trajectory and panel modes, with two timing processes.\n# This is an authored slip texture: release energy is not accumulated between events.\nload=[0:0.2 0.15:1 0.6:0.85 1:0]\n;<regular slip>\nM8>55>8'6(q20'0.00008e0)v6[load]e0j[127 286:0.65:0.15 493:0.4:0.1 768:0.2:0.06],0.2,0.05\n;0.5\n;<irregular slip>\nM?8>55>8'6(q20'0.00008e0)v6[load]e0j[127 286:0.65:0.15 493:0.4:0.1 768:0.2:0.06],0.2,0.05\n;0.5\n",
    "category": "Simulation"
  },
  {
    "name": "rain · drops on glass",
    "detail": "Asynchronous short noise impacts / fixed glass modes / fine distant spray",
    "file": "simulation/02-Rain-on-glass.syn",
    "code": "!t[Rain · drops on glass]\n# Own procedural model: brief broadband impacts excite a persistent glass body.\n# Two independent asynchronous arrival streams replace pitched sine pips and h gates.\n# Grain duration and location vary; the pane's resonances stay fixed. Loop OFF.\n!b84\n;<glass shower>\nM?22>65>28'14(n1'?[0.001:0.004]eXp?[-0.8:0.8])v4e0j[1480 3870:0.45:0.1 7010:0.12:0.04],0.14,0.08\n# The distant layer is a finer spray, darker and quieter than the close impacts.\nM?160(n1'?[0.001:0.002]eXp?[-1:1])'14v1.2e0fb4200,0.8\n",
    "category": "Simulation"
  },
  {
    "name": "rebounds · wood and metal",
    "detail": "One decreasing restitution gesture / two modal bodies / coupled written timing and impact levels",
    "file": "simulation/07-Rebound-materials.syn",
    "code": "!t[Rebounds · wood and metal]\n# One authored restitution recipe, two bodies. No collision solver is run here.\n# Flight intervals and impact amplitudes both shrink by 0.68 after each contact.\n# The hit function takes one amplitude argument; the same bounce phrase reads it.\nbounces=(hit4.8 0.72hit3.264 1.2096hit2.21952 1.542528hit1.509274 1.768919hit1.026306 1.922865hit0.697888 2.027548hit0.474564 2.098732hit0.322704)\n;<wood body>\nhit=n1'0.003v$(4)eXj[290 803:0.5:0.09 1570:0.2:0.05],0.14,0.12\nbounces\n;1\n;<metal body>\nhit=n1'0.003v$(4)eXj[570 1530:0.55:0.42 2910:0.25:0.23],0.65,0.08\nbounces\n;1\n",
    "category": "Simulation"
  },
  {
    "name": "rotor · open and screened",
    "detail": "Shared speed contour / blade-pass amplitude modulation and motor pitch / open versus muffled room",
    "file": "simulation/09-Rotor-distance.syn",
    "code": "!t[Rotor · open and screened]\n# One shared speed trajectory sets the blade-pass modulation and motor pitch.\n# It shares a control shape, not a single phase accumulator between both sources.\nrpm=[0:0.25 0.25:0.4 0.6:1 0.85:0.7 1:0.25]\nrotor=(n1'8e0fb1000,1.2v2.7:s24[rpm]i2.5 a240[rpm]'8v0.6e0f1800)\n;<open air>\n{rotor}v0>9>9>0'8\n;0.5\n;<behind a panel>\n{rotor}f1100r2,0.7v0>9>9>0'8\n",
    "category": "Simulation"
  },
  {
    "name": "wind · around a corner",
    "detail": "Linked gust level and spectral opening / narrow corner resonance / continuous air",
    "file": "simulation/06-Wind-around-a-corner.syn",
    "code": "!t[Wind · around a corner]\n# Own air-flow study: one gust shape links loudness, spectral opening and edge noise.\n# Broad air, a narrow corner resonance, and a quiet high layer move together.\n# Continuous turbulence remains continuous; no periodic h gate. Loop OFF.\n!b66\ngust=[0:0.03 0.2:0.8 0.38:0.2 0.62:1 0.82:0.45 1:0]\nwindf=[0:300 0.2:1000 0.38:400 0.62:1400 0.82:650 1:250]\n;<gusts>\nn1'16v4[gust]e0fb[windf],1.1\nn1'16v0.6[gust]e0fb750,7\nn1'16v0.45[gust]e0fh4200\n",
    "category": "Simulation"
  }
];

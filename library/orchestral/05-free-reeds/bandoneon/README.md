# Bandoneon · 05 free reeds

The bandoneon instrument lives in this folder. `instrument.json` is the source
of truth for its catalogue number, alias, defaults, modes, dynamic layers,
sample roots and the timecodes of each individual sound; the audio remains on
the sample service as the original sprite files.

- Instrument: `bandoneon`; alias: `ban`.
- Catalogue folder: **05 free reeds**.
- Audio base: `/samples/lib/bandoneon/`.
- Default: `ban` (SUSTAIN mode, MF layer, volume 5).
- Sprite files: sustain 1–5 (F/MF/P), stacc (P/F), trem, salto-octave, rep and
  the mechanical FX sprite. Every bank carries start/duration timecodes in
  `_syno.banks.<bank>.slices`; the FX banks carry numbered `variants`.

Play it like a generator:

```syno
ban                         # SUSTAIN, MF by default
ban[n4 c4 a4 f4]            # target notes; each note selects its nearest root
ban.oct[n4 c3 a3 f3]        # OCTAVE (short takes, the source's default)
ban.oct.l[n4 c3 a3 f3]      # LONG octave takes, exposed as an extra selector
ban.tro[n4 c4 a4]           # TREM OCT
ban.trw[n4 c4]              # WHOLE TONE TREM
ban.trh[n4 c4]              # HALF TONE TREM
ban.jmp[n4 c4 a4]           # SALTOS
ban.rep[n4 c4 a4]           # REP
ban.stacc[n4 c4 a4]         # staccato registers
ban.sus[n4 c4 a4]           # back to SUSTAIN
ban[n4 c4.oct a4.sus f4]    # modes are stateful inside a call
ban[c cm fm g7]             # chords use the normal pad/articulation grammar
ban[n4 c4 a4]v3             # P layer
ban[n4 c4 a4]v5             # MF layer (source default)
ban[n4 c4 a4]v6             # F layer
ban.breath                  # one of the recorded breath takes
ban.btn.l                   # mechanical button noise, left side
ban.btn.r                   # mechanical button noise, right side
ban.blow'2                  # full sample; a written gate cuts it
ban.lija
ban.tacon
ban.vomito

# Per-note durations persist until renewed. Numeric values are seconds here;
# 'n/'b values are musical figures. a4 and g4 inherit n16; c4 inherits n8.
ban[n4 c6'n8 b4'n16 a4 g4 f#4.stacc'n8 a4.sus'n4 d4'n8 c4]
# A grouped grid: 'n4 / 'n2 replace only that note; the next returns to n8.
ban[pc [0 2'n4 4 5'n2 7 [9 11]]:n8]
# _ sends the pitched notes to Score.
ban_[pc[047]:n8]
# Swap ban_ for s_/t_/a_/q_: known bandoneon layers are ignored inside pc.
s_[pc[-e.stacc 04.sus]:n8]
# Only inside pc: adjacent rests and subdivisions need no spaces.
ban[pc[0~~[te][ee]34.stacc]:n8]
# 34.stacc means 3 then 4.stacc, not staccato on both notes.
# Pitch classes and a talea duration list with mixed time.
ban[pc 0 2 4 7 11]:[n 8 16 16 '1 0.25]
```

The source mode names and their selectors:

| Selector | Recorded source mode | Layers |
| --- | --- | --- |
| `.sus` | SUSTAIN (default) | P / MF / F |
| `.stacc` | STACC | P / F (MF falls back to F) |
| `.oct` | OCTAVE SHORT | n |
| `.oct.l` | OCTAVE LONG | n |
| `.tro` | TREM OCT | n |
| `.trw` | WHOLE TONE TREM | n |
| `.trh` | HALF TONE TREM | n |
| `.jmp` | SALTOS | n |
| `.rep` | REP | n |
| `.breath` | BREATH | n, unpitched |
| `.btn.l` / `.btn.r` | BUTTONS LEFT / RIGHT | n, unpitched |
| `.blow` | BLOW | n, unpitched |
| `.lija` | LIJA | n, unpitched |
| `.tacon` | TACON | n, unpitched |
| `.vomito` | VOMITO | n, unpitched |

SUSTAIN and STACC are dynamic multiplies: `v` 0–9 chooses the nearest recorded
layer using the anchors P 3, MF 5 and F 6, and also supplies the output gain.
STACC has no MF recording, so its MF range selects F (the source normalises MF
to F). The tremolo, jump, rep, octave and FX modes have a single `n` layer, so
`v` is gain there. A full bank head such as `ban_sus_p` keeps its named layer
while `v` changes gain.

The dot selectors are stateful like the choir vowels: a head selector applies to
the phrase, a note/chord selector persists across later unmarked notes, and
state resets per call. `.?` remains the choir vowel wildcard; it is not used by
the bandoneon. The unique sounds are unpitched one-shots: each event chooses one
of the recorded takes deterministically from the score seed, event id and cycle
(the source used an unseeded random choice). Their source names are also
available as full bank heads (`ban_breath`, `ban_btn_l`, ...). Without a written
gate an unpitched event keeps its single-sample duration; a written gate cuts
it.

The low-level sample forms `s[ban]`, `s[ban_breath]` and every full bank name
remain available and use the same timecodes. The native JSON keeps the original
Strudel-compatible root maps; the `slices`/`variants` fields are the syNo
extension. `scripts/sync-library.mjs` copies the manifest to
`public/library/` and generates the runtime registry. The study
`bandoneon.syn` is the executable example.

Not modelled: bellows pressure and the simulator's per-pointer pressure, the
simulator's reverb/room response, and the source's live button/score visual
state. The recorded gate tails are stopped by the syNo gate; filters, pan,
volume, reverb, convolution and the ordinary sound modifiers apply normally.

# MIDI IN · live instruments

Library → **Inputs**. This file and `PLAN.md` live beside the seven executable MIDI studies.

Live MIDI in syNo. `!mlist` writes the input list into the patch as `#`
comments, `!mdev4` / `!mdev=4` selects an input, and `m1…m16` play a live
default sine with note-on/velocity/note-off. A 5 px LED left of Play reports
the last note, CC or sysex on hover. `instA=sm1nvm1v` plus a call `instA`
creates a live template with that sound's wave, effects and arp; `m1n`, `m1v`
and `m1g` are read at note-on. Without a gate the written duration plays out
after note-off; `instA=sm1nvm1v'm1g` holds the note while the key is down and
releases with its envelope. The arp from a written note and the
chord arp (`s[cm gm]'arp5s`) remain executable.

Sample instrument heads are live templates too:

```
instB=banm1nvm1v
instB
instC=pianom1nvm1v
instC
```

The incoming key re-selects the nearest recorded sample root and its sprite
timecode; velocity re-selects the nearest recorded P/MF/F layer and supplies
gain. A full bank head (`instE=ban_sus_pm1nvm1v`) keeps its named layer. Head
selectors stay in force (`instD=ban.octm1nvm1v`). Every called template on the
same MIDI channel receives the note, so the two calls above layer ban and
piano; comment out one to isolate it.

## Devices and channels

```
!mlist                # write the MIDI input list as # comments under the command
!mdev4  /  !mdev=4     # select device 4 from that list
!mdev="Klais"         # or by a unique part of the device name
!mdev0                # no MIDI input (default)
```

`m1` … `m16` are **MIDI channels** (1–16) of the selected device. The channel
comes from the score, not from the device.

## Fields · dotted canonical

```
m1.n   note (0–127; in a pitch position A4 = 440)
m1.N   normalized note (0–9)
m1.v   velocity (0–9)
m1.V   raw velocity (0–127)
m1.g   gate (held seconds; note-off releases)
m1.c   channel (1–16)
m1.b   pitch bend (−1…1)
m1.B   raw pitch bend (−8192…8191)
m1.a   aftertouch (0–9)
m1.A   raw aftertouch (0–127)
m1.p   program (0–127)
m1.cc  last CC value (0–9)
m1.cc74 CC 74 (0–9)
```

The compact `m1n`, `m1v`, `m1g` remain aliases. `!` inverts inside the field's
own domain: `m1.n!` is `127 − note`, `m1.v!` is `9 − velocity`, `m1.b!` is
`−bend`.

```
instA=sm1.nvm1.v       # pitch from note, volume from velocity
instB=sm1.Vvm1.N       # cross-map: pitch from raw velocity, volume from normalized note
instC=sm1.n!           # inverted note
instD=sm1.nvm1.v!      # pitch from note, volume from inverted velocity
```

## `'arp` from a note (single note or sequence cell)

There are no chord tones on a single note, so the number is an **interval in
semitones**, discrete 12-TET. Chord context keeps its chord-tone indices.

```
'arp                  # TAP: the note, 3 times at half the parent (default)
'arp7'/2)3            # fifths: 0 +7 +14, each half the parent gate
'arp5'/2)3            # fourths: 0 +5 +10
'arp-12'/1)2          # octave down, each the parent's length
'arp7'n8)4            # fifths, each an eighth note
'arp7'0.25)4          # fifths, each 250 ms
'arp7l'/2             # loop up and back (the existing l)
'arp[0 7 14 7 0]      # explicit interval list, 12-TET semitones
```

- `)N` is the count (1–64), chosen instead of `*N` because `*` is function
  arguments.
- units: `/N` (parent ÷ N), written figures, or seconds — all three.
- local application inside a sequence:

```
s[n3 1 2 3 4'arp5]'n1          # only the 4th cell arpeggiates
s[n3 1 2 3 4?1['arp5']]'n1     # the 4th cell, 10% of the time
```

## Rhythm durations (proposed)

```
s[n4 1 2 3 4]:n4                  # every cell lasts a quarter
s[n4 1 2 3 4]:[n4 n8 n8 n4 n4]    # a duration per cell
s[n4 1!2 2 3 4]'n1                # relative weights inside the total
```

`:` sets absolute cell durations, `!` sets relative weights, `)` stays the
single-event count, `*` stays arguments.

## Implemented so far

- `!mlist` writes the MIDI input list as `#` comments; `!mdev4` / `!mdev=4` selects a Web MIDI input.
- `m1…m16` listen on those channels and play a default sine; note-off releases. A 5 px LED left of Play shows the last MIDI message on hover.
- `'arp` from a **single written tone** is executable: `s220'1'arp` (tap),
  `s220'1'arp7'/2)3` (fifths), `s220'1'arp[0 7 14 7 0]` (list).
- Sample instrument heads (`ban`, `piano`, `choir`, aliases and full bank names)
  work as live templates; incoming note/velocity re-resolve root, timecode and
  dynamic layer. Multiple called templates on one channel layer together.
- Dotted fields (`m1.n`, `m1.v`, …), `!` inversion and cross-mapping are
  executable. The per-cell local form (`s[n3 1 2 3 4'arp5]'n1`) remains planned.

## Limits of the plan

- Web MIDI permission, device availability and browser support are handled at
  runtime; the written score stays canonical.
- A live take cannot be rendered offline; the plan includes a freeze that writes
  the take as ordinary events.
- `hold` (arpeggiating the currently sounding notes) is a later phase.

## Live controllers · outside instruments

After any control of a sound (`v p f d r`) or of a `{…}` bus, `m<channel>.<field>`
is read live, not per note (Library → Routing → Inputs → MIDI · live controllers):

```
{…}r2fm1.b          # the bend wheel owns the whole bus filter (centre 4.5, 0…9)
{…}r2f5:m1.b,2      # the filter rests at 5 and moves 5 ± 2 with the wheel
a55'12f5:m1.cc74,3  # a knob (CC 74)
s220'12v3:m1.a,3    # aftertouch deepens a tremolo
```

Sources: `m1.b` bend, `m1.ccN` any CC, `m1.a` aftertouch, `m1.v` last velocity,
`m1.n` last note; all map to −1…1 around the written value and glide in ~10 ms.
Feedback circuits with `g` do not take them yet.

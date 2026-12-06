# MIDI IN · live instruments

Library → **Inputs**. This file and `PLAN.md` live beside the three executable MIDI studies.

Live MIDI in syNo. `!mlist` writes the input list into the patch as `#`
comments, `!mdev4` / `!mdev=4` selects an input, and `m1…m16` play a live
default sine with note-on/velocity/note-off. A 5 px LED left of Play reports
the last note, CC or sysex on hover. `instA=sm1nvm1v` plus a call `instA`
creates a live template with that sound's wave, effects and arp; `m1n`, `m1v`
and `m1g` are live, and note-off releases. The arp from a written note and the
chord arp (`s[cm gm]'arp5s`) remain executable.

## Devices and channels

```
!mlist                # write the MIDI input list as # comments under the command
!mdev4  /  !mdev=4     # select device 4 from that list
!mdev="Klais"         # or by a unique part of the device name
!mdev0                # no MIDI input (default)
```

`m1` … `m16` are **MIDI channels** (1–16) of the selected device. The channel
comes from the score, not from the device.

## Fields · single-letter suffixes

```
m1n    note (MIDI number; in a pitch position, 12-TET with A4 = 440)
m1v    velocity as the 0–9 v scale (127 → 9)
m1g    gate: the held seconds
```

```
instA=sm1nvm1v        # sine at the note, volume from velocity
instB=am1nvm1v        # ramp instead of sine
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

- `!mlist` writes the MIDI input list as `#` comments; `!mdev` selects a Web MIDI input.
- `m1…m16` listen on those channels and play a default sine; note-off releases. A 5 px LED left of Play shows the last MIDI message on hover.
- `'arp` from a **single written tone** is executable: `s220'1'arp` (tap),
  `s220'1'arp7'/2)3` (fifths), `s220'1'arp[0 7 14 7 0]` (list).
- Still planned: the MIDI note path (`m1…m16`, fields) and the per-cell local
  form (`s[n3 1 2 3 4'arp5]'n1`).

## Limits of the plan

- Web MIDI permission, device availability and browser support are handled at
  runtime; the written score stays canonical.
- A live take cannot be rendered offline; the plan includes a freeze that writes
  the take as ordinary events.
- `hold` (arpeggiating the currently sounding notes) is a later phase.

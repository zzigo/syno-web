# MIDI fields · discrete message parts

Library → **Inputs**. Fields are written after the channel source, with a dot:

```sy
m1.n    m1.v    m1.g
```

The compact forms `m1n`, `m1v`, `m1g` remain accepted as aliases. Fields are
only meaningful inside a live instrument template such as:

```sy
instA=sm1.nvm1.v
instA
```

The definition is the template; the call `instA` activates it. Each incoming
note evaluates the fields and reuses the template's wave, effects and arp.
Sample instrument heads are templates too:

```sy
instB=banm1nvm1v        # incoming key -> sample pitch/timecode; velocity -> P/MF/F
instC=pianom1nvm1v
instD=ban.octm1nvm1v    # head selector stays: OCTAVE
```

A full bank head (`instE=ban_sus_pm1nvm1v`) keeps its named layer. A family
head re-selects the nearest recorded layer from velocity, and the incoming note
re-selects the nearest sample root and its recorded sprite timecode. Every
called template on the same MIDI channel receives the note.

## Values

| Field | Meaning | Range |
|---|---|---|
| `m1.n` | MIDI note | 0–127; pitch position uses A4 = 440 |
| `m1.N` | normalized note | 0–9 |
| `m1.v` | velocity | 0–9 |
| `m1.V` | raw velocity | 0–127 |
| `m1.g` | gate | held seconds; note-off releases |
| `m1.c` | channel | 1–16 |
| `m1.b` | pitch bend | −1…1 |
| `m1.B` | raw pitch bend | −8192…8191 |
| `m1.a` | aftertouch | 0–9 |
| `m1.A` | raw aftertouch | 0–127 |
| `m1.p` | program | 0–127 |
| `m1.cc` | last CC value | 0–9 |
| `m1.cc74` | CC 74 value | 0–9 |

Fields can sit in any numeric parameter position: frequency, volume, gate,
pan, filter, reverb, delay, index or chopper. Cross-mapping is deliberate:

```sy
instA=sm1.Vvm1.N        # pitch from raw velocity, volume from normalized note
instB=sm1.nvm1.v        # pitch from note, volume from velocity
```

## Inversion

`!` inverts a field inside its own domain:

| Field | `!` |
|---|---|
| `m1.n` | `127 − n` |
| `m1.N` | `9 − N` |
| `m1.v` | `9 − v` |
| `m1.V` | `127 − V` |
| `m1.b` | `−b` |
| `m1.B` | `−B` |
| `m1.a` | `9 − a` |
| `m1.A` | `127 − A` |
| `m1.p` | `127 − p` |
| `m1.cc` | `9 − cc` |
| `m1.cc74` | `9 − cc74` |

```sy
instA=sm1.n!            # note 60 becomes 67
instA=sm1.nvm1.v!       # pitch from the note, volume from inverted velocity
```

`+ - * /` and `sin/cos` are the next stage; `!` is the first field operator.

## Limits

- A field only works inside an `instA=…` definition (oscillator or sample head)
  plus its call.
- The template is live: it cannot be rendered offline.
- The gate field is released by note-off; the written template duration is a
  default.
- Fields in unsupported parameter positions are not evaluated yet.

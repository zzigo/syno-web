# Particle studies · Image → Dome

Five studies in `library/images/dome/particles/`. They are q[] shader
pictures on the 3D tunnel, driven by the score clock and the written attacks.
Library → Image → Dome; Loop is off; Cmd/Ctrl+6 opens WORLD; Play starts the
sound; spk5.1 is declared in every file.

| Study | q[] | Audio |
| --- | --- | --- |
| 01 · dot grid · 1 px to grain | square dot grid; `$o` widens every dot on an attack | eight pitches; filter and reverb open across the phrase |
| 02 · L-system bursts | L2 tree makes 25 events; each attack blooms the grid | detuned FM bark (`s220:s221i4`, formant `f[a]`) |
| 03 · dots become lines | dot grid and scrolling band mixed by `$u` | FM sequence; filter and reverb open over the same gate |
| 04 · particles in the tunnel | dots scroll in u and v with `$t`; texture offset moves them in z | descending/ascending cells, spatial pan, filter sweep |
| 05 · geometry → particles → lines | lines open, dots take over, lines close; `$u` runs the crossfade | three-operator FM cascade (`s110:s220i3:s55i2`), pan and filter paths |

## q[] in one line

`v[q[...]]` is one UV expression read as data, and it is only valid inside the visual domain. `u` and `v` are 0–1 on the tunnel
surface; `$t`, `$b`, `$c`, `$u`, `$o`, `$g` come from the score clock and the
written notes. Functions: `sin cos abs min max fract smoothstep band clip`;
arithmetic `+ - * / ^`. No raw WGSL, no random, no measured `$v` in this slice.

A dot is a square cell: `max(abs(fract(u*N)-.5),abs(fract(v*N)-.5))`, then
`1-smoothstep(edge,edge+width,d)`. The width follows `$o`, so the same written
attack opens both the sound and the picture.

`q[48]` and `q[48 60]` remain the **q oscillator** with a frequency list;
`q[band(...)]`, `q[$o]` and `q[u]` are the quilt shader. The parser
disambiguates by the body, not by the bracket.

## What these are not

These are UV shader particles, not an instanced particle engine. There is no
per-particle storage buffer, no lifetime, no lines topology and no true 3D
point cloud yet; the tunnel supplies the depth. L/B are used as control/audio
events (25 events in study 02, under the 50 limit), not as GPU emitters.

The next step is a real `P` primitive with instanced particles and a
point/line/tunnel topology, reusing this q[] signal vocabulary and the tunnel
camera.

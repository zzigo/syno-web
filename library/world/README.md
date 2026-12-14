# World

Edit the `.syn` files in this folder. They are the source. The app does not list a file just because it is here: `scripts/sync-library.mjs` is the registry, and it copies each listed score to `public/library/` and into Library. `dist/` is the production build of that public copy. Dev, test and build run the sync first.

Open **Library → Image → World**, choose a score, then **Cmd/Ctrl+6**. Sound scenes need Play; geometry-only scenes preview immediately. Loop ON repeats the complete score. Studies 29–33 stay in this folder and open from **Library → Image → Dome**: the score uses `x[]`, and the picture is the dome. They are finite and open with Loop off.

| Example | Focus |
|---|---|
| 01 · First world | Pure wireframe, direct metre positions, free navigation |
| 02 · Hearing radius | `hear[12,2]`: full gain to 2 m, silence at 12 m |
| 03 · Physical speakers | `x[spk]` visualizes the exact `!spk` metre layout |
| 04 · Octophony | Fixed eight-channel DBAP, stereo browser monitor |
| 05 · L rooms and passages | 26 rooms and 25 passages from existing L rewriting |
| 06 · Ten scattered instruments | Ten distinct sounds and props across a shared octophonic space |
| 07 · Original Canvas | `!xcanvasmode` preserves the first pure wireframe renderer |
| 08 · Sims genetic creatures | Seeded genetic chains, articulated animation, ordinary DBAP sound |
| 09 · Drop a GLB | Starter room: drop a local file, optional `clip[0]` and `sound[tone]` |
| 10 · Sims moving sound parts | Play-driven movement, gravity, segment voices and moving DBAP |
| 11 · Triadic ballet, three rooms | After Schlemmer: Library GLB `kunstfigur01`, clip programs `clip[a'4 b'8,rate,fade]`, three linked sounding series |
| 12 · Kunstfigur, a small film | moved to Library → Pieces: a finished 98 s film in six scenes |
| 13 · View 1 · light and fades | `v`: fade in, burn, fade out |
| 14 · View 2 · colour | `s` saturation, `c` hue, `k` colorize |
| 15 · View 3 · focus, contrast, invert | `f` blur, `x` contrast, `i` invert |
| 16 · View 4 · strobe and disruption | `h` strobe on the beat, `d` displacement glitch |
| 17 · Credits | `credits[static'1,2.5 …]` / `scroll`, role and name lines, shared logos |
| 18 · Three figures speak | `kunstfigur01`, `spiralfigur01`, `scheibenfigur01`; voices and languages `l[@dora:es …]`, `l[@:de …]`, `l[@:fr …]`; `sprechen` while speaking, `kopf` while listening |
| 19 · A day | `env[sunrise'12 sunshine'18 sunset'14 night'16]`: sky, fog, sun or moon with god rays and halo, figure halos at night, light and soundscape per environment; prosody `l[@/whisper …]`, `@/shout`, `@/sad`, `@/joy` |
| 21 · x& director | `x&[prompt]`: one scene per loop from bounded operations (enter, exit, say, move, gesture, env, music, shot) validated by code; state and SHA-256 log in the score |
| 22 · Klee, circulating through six planes | `klee[]`: planes on a ring, one continuous square-spiral line, `twist` `tilt` `grow` (non-Euclidean ring), `thick` tubes, a travelling pen that carries the sound, `cam[follow[…]]` |
| 23 · vom Kreislauf zum Knäul | `klee[]` from the 1931 circuit to the 1932 loose coil and back each loop: `gap`, `coil`, `noise`, `smooth` as ramps travelling in space and time; dividual module, individual line |
| 24 · the camera as instrument | WASD performance: `@cam.speed`, `turn`, `yaw`, `y`, `near`, `facing` drive pitch, filter, level and feedback; `listen[…]` on entities; `@cam` (on screen, performed) against `@shot` (written in `cam[]`, composed) |
| 25 · bodies in flight | `move[v[…],g[],bounce[],drag[],friction[],float[]]` throws spheres and cubes into the room (falling, floating, rising); `foley[wood|metal|glass|rubber|stone|expr]` voices each impact and roll; `@name.y`, `@name.hit` drive sound, deterministic live and offline |
| 26 · kick | bodies collide with each other, with spheres/cubes and with figures (a walking GLB kicks); `kick[cam]` lets the performer's camera push them, live foley; T writes the take as `push[t[vx,vy,vz] …]` |
| 27 · terrain | `terrain[room,phrase]`: a syNo phrase read as relief (1 Hz = 1 cycle/km, v metres, p ridge direction; s t a q waves, n1–3 fractal noise, FM = domain warping, x = terraces, ramps = a changing land); bodies roll, figures walk on it; `@cam.ground`, `@cam.slope`, `@cam.above` |
| 28 · voxel | `voxel[room,cell,…]`: seq[] (a phrase becomes a sculpture), terrain[], L[] (3D turtle), life[] (3D automaton), box[]; scale[] root[] material[]; `scan[x'8]` plays the grid; note blocks under the feet and under bouncing bodies; `crush[]` bitcrushes a terrain |
| 29 · Tunnel · native surface | `dome[]` follows the Blender tunnel; `texture[v]` maps the native field onto its UV. Offset scrolls the texture; the camera path stays |
| 30 · Tunnel · Hydra reflections | The same tunnel. `environment[h]` lights the metal; it is not a UV texture. `metallic` and `roughness` move on the score clock |
| 31 · Helix · Hydra surface | A helix beside the tunnel. `texture[h]` follows UV; `spin[]` turns the mesh. The two motions share one clock and can oppose each other |
| 32 · Tunnel · quilt continuity | `texture[q]` is one GPU stripe. Offset rolls it; spin holds it still for the middle 10 seconds. Pan keeps all three turns |
| 33 · Tunnel · quilt onset | `q[]` is one UV expression. `$t` scrolls the stripe one turn in 16 seconds; `$o` widens it on each written attack |

WASD / Q E move; Shift accelerates; arrows and drag look; wheel travels. Touch: one finger looks, two translate, pinch travels. R resets. Page Up/Down changes rooms; connected rooms also switch automatically when entered.

`L[2:F/90 F>F[+F]F[-F]F,6,3,1]` uses 2 rewrites, axiom F, 90-degree turns, 6 m steps, 3 m rooms and 1 m passages. `F` creates a step; X and other unbound symbols are silent turtle controls. This is planar XZ growth, not a new musical L grammar. Declare L before room/prop/player references. Add sound props in the generated room IDs afterward. Rooms and passages are wireframe geometry, with free movement rather than wall collision or occlusion.

With `!spk`, object positions determine DBAP weights into the fixed physical array, independently of camera yaw. Player distance controls a separate listening gain; `hear[range,reference]` edits it without rebuilding the voices. Without `!spk`, DBAP feeds two virtual listener-relative monitor channels. No Three audio or ambisonics is used. Use an N-channel offline render to obtain the discrete speaker feeds; the browser's existing output is its stereo monitor. Physical playback on an interface/PA is a separate hardware check.

Three.js is the default graphics renderer, retaining wireframe. `!xcanvasmode` restores Canvas; `!xthreemode` switches back. Canvas draws imported assets as labelled bounding proxies; Sims chains animate in both. See `docs/world.md` and `docs/spatial/ENTITY-COMPONENTS.md`.

Sims rest until Play. While playing, motors, gravity and room/floor contacts run at 60 Hz on the existing transport; Stop resets the spawn/pose. Geometry-only Sims play until Stop. `part[0,sound[body]]` attaches a voice to the root; `part[1,sound[limb]]` attaches another to the first child, etc. Unassigned parts are silent. A top-level `sound[]` remains an optional extra whole-creature output. These are simplified motor/contact dynamics, not a full rigid-body/neural Sims reproduction.

`clip[]` reads embedded GLB animation on the score clock: `clip[0]` (index), `clip[kreisel]` (name), `clip[kreisel,.5]` (rate), `clip[atem'4 marsch'2 kreisel'8,1,.3]` (looping program, stage seconds per step, 0.3 s crossfade). Stopped, WORLD previews on its own preview time; playing, the transport drives every figure, so the same score time gives the same pose. Library GLBs (`kunstfigur01`, `spiralfigur01`, `scheibenfigur01`, same 19 joints and the same seven clips: atem, marsch, kreisel, geste, kopf, sprechen, wenden) ship in `public/library/world/assets/` and need no drop. A dropped GLB is stored once per browser origin and can be named by its alias in any score there.

`cam[wide[fig]'4 close[fig]'2 zoom[fig,6,.6]'6]` directs the view on the same clock: wide, close, zoom, track, orbit, low, side and top shots aimed at `name[]` entities or rooms. While playing, the directed camera is also the listener. Navigate to take the camera; C or R returns it to the film.

`path[room0[1,1,1]'2 room0[5,1,1]'4 …]` makes an asset walk: each waypoint, then the seconds to the next; repeat a waypoint to stand. Sound and camera follow the walker.

`view[v0>1'4 70h8 72h0 94v1>0'4]` processes the whole image on the same clock: v light (fades), f blur, x contrast, s saturation, c hue, i invert, h strobe, k colorize, d disruption. Studies 13–16 teach them one at a time; 17 adds `credits[]`.

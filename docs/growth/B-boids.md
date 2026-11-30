# B · Boids: Reynolds flocking as a growth generator

Craig Reynolds' *boids* (1987) model collective motion from three local
urges — separation, alignment, cohesion — with no leader and no global
plan. syNo runs the flock as a seeded, deterministic growth generator:
each agent is advanced inside the FOLD cube `[-1,1]³` and read as a voice
at its evolved position, mapping `x → pan`, `y → pitch`, `z → intensity`
like every other generator.

## Musical invariant

A *population that coheres without converging*. The flock keeps a stable
count and a shared drift while individual voices never collapse onto a
single pitch/pan — the ensemble reads as one body made of many.

## Two spellings

### Compact — `B<quantity><separation><alignment><cohesion>`

One to four digits, each `0–9`, following the default-data rule (missing
digits fall back to their defaults, so partial forms are valid):

```
B9930      90 agents, max separation, max alignment, no cohesion
B19        10 agents, separation 9, alignment/cohesion default
B1         10 agents, all weights default
B          default count, all weights default
```

The leading digit is quantity: `9 → 90` agents (digit × 10, floored at 10).
The next three are the Reynolds weights, normalised `digit/9`.

### Long — `B(count, sep, ali, coh [, perception [, maxSpeed]] [, <tag><0-9> …])`

The long form takes the full Reynolds parameter set. The first positional
numbers are `count` (1–128), then `sep`, `ali`, `coh`, and optionally
`perception` and `maxSpeed` (all `0–9`); any can be omitted and defaults
fill in. Beyond those, two-letter tags carry the remaining behaviours, so
the extended set never collides with syNo's `name(...)` call grammar:

| tag | parameter            | effect                                              |
|-----|----------------------|-----------------------------------------------------|
| sw  | separation weight    | overrides positional `sep`                          |
| aw  | alignment weight     | overrides positional `ali`                          |
| cw  | cohesion weight      | overrides positional `coh`                          |
| pr  | perception radius    | base neighbour radius                               |
| vx  | max speed            | speed ceiling                                       |
| vn  | min speed            | speed floor (as a fraction of max) — keeps the flock in motion |
| fx  | max steering force   | how sharply an agent can turn                       |
| dg  | drag                 | velocity damping per step                           |
| sr  | separation radius    | neighbour radius for separation only                |
| ar  | alignment radius     | neighbour radius for alignment only                 |
| cr  | cohesion radius      | neighbour radius for cohesion only                  |
| fv  | field of view        | `0 → 36°` blinkered, `9 → full 360°` omniscient     |
| tw  | target weight        | seek toward the cube centre (origin)                |
| ow  | obstacle weight      | steer away from the cube walls                      |
| ww  | wander weight        | seeded turbulence (per-cycle, stays deterministic)  |

Each tag value is a single digit `0–9` (a decimal like `fv7.5` is allowed
and range-checked). Example:

```
B(48, sw5, aw4, cw5, pr6, fv7, vx6, vn2, fx4, dg2, tw3, ow5, ww2) s110'0.2
```

48 agents, balanced weights, a wide-ish field of view, a non-zero speed
floor, mild drag, a gentle pull to centre, strong wall avoidance and a
little wander. Old six-number scores (`B(48,5,4,5,6,7)`) still compile
unchanged.

## Environmental variation (N / U / D)

`N` sets the read count (how many agents become voices); `U` mutates the
seed-dependent initial scatter; `D` disperses the flock's spatial spread.
The weights and tags shape the motion between those reads.

## Visual identity

In FOLD the flock is drawn as moving cyan bodies inside the green cube;
`fv`, `ow` and `tw` are legible as blinkered turning, wall-shy edges and a
centre-seeking knot respectively.

## Determinism

The flock is advanced by one seeded `mulberry32` PRNG. `wander` draws from
that same stream, so a non-zero `ww` stays reproducible across backends; a
zero `ww` makes no draws, so every pre-existing boids score is bit-identical
to before this parameter was added.

## Current limits

- Constraint is the FOLD cube only (reflect-at-walls); arbitrary obstacles
  are not yet a separate field — `ow` avoids the cube boundary.
- `target` seeks the origin; an arbitrary seek point is future work.
- Speed/force are per-step scalars, not physical units.

See `library/B-boids-flock.syn` for executable short- and long-form studies.

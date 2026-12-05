# Simulation · friction and grasp

`library/simulation/01-Friction-grasp.syn` is a **custom** friction/grasp model
built from what syNo already has, not a new operator:

- **grasp** — a contact noise burst (`n`) plus a short modal ring (`s` with a
  fast envelope): light, normal and heavy versions.
- **friction** — noise through a moving band-pass (`f4[press]`), gated by the
  chopper (`h4>9》) whose rate is the slip speed: stick-slip pulses.
- **friction_wall** — the same with a lower chopper rate and a darker filter.
- **grab** — grasp and friction together in one gesture.
- `press` and the chopper sweeps are named values at the top of the study:
  change them and every gesture follows.

## Custom model or operator?

**Custom first.** Friction and grasp are, acoustically, filtered noise with a
pressure contour and a stick-slip gate; syNo's noise, chopper, filter sequences
and GEN functions cover that with no compiler change, and the study is the
place to try the gesture.

An operator would be justified only when we want what a signal chain cannot do:

- **state**: velocity and pressure coupled through an elastic stick-slip
  contact (Stribeck curve), so the texture changes with how fast the hand
  slides and how hard it grips, with memory between gestures;
- **continuous articulation**: pressure/speed as real time-varying parameters
  (PLAY faders, GEN tables) rather than written contours;
- **coupled bodies**: the same contact driving a physical body's motion and its
  foley.

If that is the goal, the honest design is a small *physical contact operator*
(a stateful model, likely an AudioWorklet like `z`), not a set of presets. The
custom study tells us whether the gesture is worth that operator first.

## Limits

This is foley, not rigid-body contact: no collision detection, no grip force
feedback, no friction coefficient. The physical bodies of WORLD (`sims`) still
own gravity/contacts; this model only voices the touch, slide and grip.

## In WORLD: foley[] on move[] bodies

The same model now voices bodies in flight (`src/packages/world/foley.ts`): a sphere or cube with
`move[…]` (gravity, bounce, drag, rolling friction; `src/packages/world/motion.ts`) and
`foley[wood|metal|glass|rubber|stone]` gets, at each wall impact, the grasp gesture (contact noise
plus modal ring, louder and brighter with the impact speed, lower for a larger body) and, while it
rolls on the floor, the friction texture (band-passed noise gated by the chopper, rate following the
speed). `foley[name]` plays an expression of the score at each impact instead. The flight is
integrated at a fixed step, so the foley is written into the score at compile time: identical live
and offline. Library → World 25.

Bodies also meet: they bounce off each other (elastic spheres, masses by volume), off standing
spheres, cubes and figures, and a walking GLB figure kicks them (all written, deterministic). With
`kick[cam]` the performer's camera (a .35 m capsule, eye to feet) pushes them: the world becomes
performed, WORLD plays the foley of each impact live through the body's DBAP emitter, and **T** in
WORLD writes the loop's kicks back as `push[t[vx,vy,vz] …]`. Library → World 26.

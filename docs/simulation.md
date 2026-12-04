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

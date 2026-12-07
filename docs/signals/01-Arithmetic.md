# Arithmetic and the two expression contexts

Formulas start with `[= ...]`. Their brackets delimit a mathematical vocabulary;
the surrounding syNo score retains its existing one-character grammar.

| Expression | Meaning | Example |
| --- | --- | --- |
| `a+b` | Addition / offset | `wave+1` |
| `a-b` | Subtraction | `1-wave` |
| `a*b` | Product / scaling | `wave*0.7` |
| `a/b` | Division | `(wave+1)/2` |
| `a^b` | Exponentiation, right associative | `wave^2` |
| `-a`, `+a` | Unary sign | `-wave` |
| `( ... )` | Group operations | `(wave+1)*0.5` |

Powers precede multiplication/division, which precede addition/subtraction.
Unary minus applies after a power: `-2^2` is −4. Write `(-2)^2` for +4.
Implicit products such as `2pi` and `2$u` are also accepted. Use explicit multiplication while learning. Outside formula brackets, `*`
continues to open function arguments and `^` continues to interpolate
exponentially; neither changes its score meaning.

| Function or constant | Meaning |
| --- | --- |
| `sin(x)`, `cos(x)` | Trigonometry, x in radians |
| `abs(x)` or <code>&#124;x&#124;</code> | Absolute value / full-wave rectification |
| `min(a,b,...)`, `max(a,b,...)` | Smallest / largest of 2–16 values |
| `clip(x,low,high)` | Bound x to an ordered interval |
| `pi`, `tau` | π and 2π |

```syno
wave=[=sin(tau*0.5*$t)]
positive=[=(wave+1)/2]
!vplot[wave positive]
s220'8v0:[=positive],3e0
```

This maps a bipolar −1…1 wave into a unipolar 0…1 contour. In an audio formula,
division by zero and non-finite arithmetic produce zero; finite intermediate
arithmetic is bounded to ±1,000,000. Negative bases with fractional powers can
be non-finite: rectify first if the intended curve is nonnegative.

## Control rate and sample rate

An ordinary parameter formula, such as `v3[=0.5+0.5*sin(tau*$t)]`, uses the
existing bounded control-rate evaluator (up to 100 points per second). It has
that evaluator's score/cycle/event variables and validation.

After a parameter colon, `v0:[=positive],3` uses the AudioWorklet's sample-rate
evaluator. `$t` is reader-local seconds and `$u` its normalized gate phase.
`$roll` reads an actual named voice waveform; `$i1`…`$i8` read live input.
Bare names such as `positive` reuse formula definitions. Random draws `?` are
not evaluated per audio sample; use a seeded noise voice as input.

Arithmetic is shared vocabulary, but stateful audio functions belong in the
sample-rate context. `>` paths remain outside formulas: for an eight-second
gate, `s220'8v0:[=positive],3>1'8` interpolates modulation depth from 3 to 1.

Absolute-value bars can nest: `||x||`. Their contents are grouped before
a surrounding power: `|x|^2`. Prefer explicit products between bar expressions
for readability, such as `|x|*|y|`. Score alternatives outside formulas retain
their existing `|...|` meaning.

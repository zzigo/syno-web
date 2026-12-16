# Absolute contours · `@` keypoints

A control ramp can place its keypoints at **absolute score seconds** with `@`.
The event gate and the internal contour are then independent: the gate says how
long the object lasts, the `@` times say where the values sit inside it.

```syno
s100'10v1@0>6@5>9@10
```

| Time | v |
| --- | --- |
| 0 s | 1 |
| 5 s | 6 |
| 10 s | 9 |

`v1@0` is a keypoint at time zero. Every value needs an `@` time; times must
strictly increase, and the first one is always `0`. The last `@` time is the
contour duration. The gate can be longer or shorter than that duration; after
the last keypoint the value holds.

`^` still means exponential between the values:

```syno
s100'10v1^9
```

is a 1→9 exponential ramp across the 10-second gate. `s100v1^9` without a gate
uses the default 2 seconds.

`<` reverses the path. `>` and `<` may not be mixed in one contour.

## How this differs from `'` times

- `'` after a ramp segment is a **duration**.
- `@` before a `>` is an **absolute position**.

```syno
# Evenly spaced: 1 at 0, 6 at 5, 9 at 10
s100'10v1>6>9'10

# Absolute keypoints: 1 at 0, 6 at 5, 9 at 10
s100'10v1@0>6@5>9@10
```

The second form is preferred when the keypoints are musical time positions
rather than equal divisions. It avoids the old ambiguity of writing durations
that also have to fit inside the event gate.

## Where it works today

`@` keypoints are implemented for:

- `v` intensity contours;
- values read by the generic control reader, including cloud density
  `M?38@0>10@20(a200)`.

Other parameters such as `p`, `f`, `r` and the growth operators still use their
own ramp readers and do not accept `@` yet. The intended direction is one ramp
reader for every numeric parameter, so the notation generalises beyond volume.

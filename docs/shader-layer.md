# v[shader[...]] · basic GLSL layer

`v[shader[...]]` is the escape hatch for a Shadertoy-style fragment shader.
It is scoped to the visual material; `q[]` remains the safe expression/quilt
and `q[48]` at score level remains the square oscillator.

```syno
v[
  shader[
    void mainImage(out vec4 o, in vec2 p) {
      vec2 uv = p.xy / iResolution.xy;
      vec4 c = texture(iChannel0, uv);
      o = vec4(c.rgb * .97 + .03, 1.);
    }
  ]
]
```

## Signals

`$t $b $c $u $o $g $v` become GLSL uniforms. `$v` is the written level of the
sounding events, not a measured microphone level. `$o` and `$g` follow the
written attacks.

## Uniforms

- `iResolution`
- `iTime`
- `iChannel0`: the previous frame (feedback ping-pong)

## What this slice is

- WebGL2, GLSL ES 3.0, one fullscreen layer, one program.
- `mainImage(out vec4 o, in vec2 p)` is required.
- The output becomes the native visual picture; with a WORLD dome it is the
  `v` input texture.
- It is one layer, not a material graph: no tunnel UV, no multiple slots, no
  subroutines, no imports, no WGSL, no measured `$v`, no per-pixel input from
  Hydra or the tunnel.

## Limits

Raw GLSL is code, not data. It is compiled by the browser and must be trusted
or authored by the user; there is no validation beyond the GLSL compiler.
A bad shader can hang the GPU; no watchdog is installed yet. It is excluded
from the deterministic event-stream claim (visuals are not the audio hash).

## Shadertoy compatibility

The basic layer accepts a Shadertoy-style `mainImage(out vec4, in vec2)` and
normalizes `iGlobalTime` to `iTime` and `texture2D` to `texture`. Available:
`iResolution`, `iTime`, `iFrame`, `iMouse`, `iChannelResolution[4]`,
`iTimeDelta`, `iSampleRate`, `iDate`, and `iChannel0` (previous frame).
`iChannel1–3` are declared but not fed; there are no buffers, multi-pass
passes, cubemaps, audio channels or `iChannelTime`.

Editing a shader recompiles the layer on the next frame; a full page reload is
not required. A compile error appears in the visual surface and the next edit
retries. This is still one layer: it is not a Shadertoy buffer graph.

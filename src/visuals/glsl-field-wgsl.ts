// SPDX-License-Identifier: 0BSD
/**
 * The native field plans still emit a small GLSL dialect (composition and warp).
 * This covers that dialect only: generated functions, vec constructors, and the
 * amounts/transforms uniforms. It is not a general GLSL compiler.
 */
export function translateFieldGlsl(source: string): string {
  let s = source;
  // Parameters are immutable in WGSL. The generated bodies assign to acc.
  s = s.replace(/vec2 (\w+)\(vec2 (\w+),vec2 (\w+)\)\{/g, 'fn $1($2In: vec2f, $3: vec2f) -> vec2f {var $2=$2In;');
  s = s.replace(/vec2 (\w+)=/g, 'var $1: vec2f =');
  s = s.replace(/float (\w+)=/g, 'var $1: f32 =');
  s = s.replace(/vec4\(/g, 'vec4f(');
  s = s.replace(/vec3\(/g, 'vec3f(');
  s = s.replace(/vec2\(/g, 'vec2f(');
  s = s.replace(/\bamounts\b/g, 'u.amounts');
  s = s.replace(/\btransforms\b/g, 'u.transforms');
  s = s.replace(/\bmod\(/g, 'gmod(');
  s = s.replace(/\batan\(/g, 'atan2(');
  // WGSL here has no ternary operator. select(false, true, cond) is cond ? true : false.
  s = s.replace(/=([^;=\n]+)\?([^:;\n]+):([^;\n]+)/g, '=select($3,$2,$1)');
  return s;
}

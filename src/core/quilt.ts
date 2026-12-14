// SPDX-License-Identifier: 0BSD
import type {CompiledScore} from './types';
import {rampValueAt} from './curves';

/**
 * q[] — one UV shader for texture[q], written in the score and read as data.
 * u and v are the surface coordinates. $ signals are the same score clock Hydra reads.
 * An untimed a>b>c path is 2–16 points, linear across the score on $u.
 * a<b<c walks those points backward. One direction per path. ^ stays a power.
 * Nothing in the brackets is evaluated as JavaScript or accepted as raw WGSL.
 */
export type QuiltExpr =
  | {k:'num';v:number}
  | {k:'coord';name:'u'|'v'}
  | {k:'sig';name:string}
  | {k:'unary';op:'-';a:QuiltExpr}
  | {k:'bin';op:'+'|'-'|'*'|'/'|'^';a:QuiltExpr;b:QuiltExpr}
  | {k:'path';dir:'>'|'<';points:QuiltExpr[]}
  | {k:'call';name:string;args:QuiltExpr[]};

export interface QuiltProgram {expr:QuiltExpr;signals:string[];text:string;from:number;to:number}
export interface QuiltSignals {t:number;b:number;c:number;u:number;o:number;g:number}

const FUNCTIONS: Record<string, [number, number]> = {
  sin: [1, 1], cos: [1, 1], abs: [1, 1], min: [2, 16], max: [2, 16],
  fract: [1, 1], smoothstep: [3, 3], band: [2, 2], clip: [3, 3],
  or: [2, 2], and: [2, 2], diff: [2, 2], xor: [2, 2], blend: [3, 3],
};
const GATES: Record<string, string> = { or: 'qOr', and: 'qAnd', diff: 'qDiff', xor: 'qXor', blend: 'qBlend' };
const SIGNALS = new Set(['t', 'b', 'c', 'u', 'o', 'g']);
export const QUILT_SIGNALS = [...SIGNALS].sort();

/** Only q[...] whose body reads a surface coordinate, a $ signal or a shader function is the quilt shader.
 *  q[48] and q[48 60] remain the legacy q oscillator with a frequency list. */
export function looksLikeQuilt(text:string):boolean{
  const body=text.trim();
  if(!body)return true;
  if(/\$[a-z]/.test(body))return true;
  if(/(?:^|[^A-Za-z0-9_])(?:u|v|pi|tau)(?![A-Za-z0-9_])/.test(body))return true;
  if (body.includes('>') || body.includes('<')) return true;
  return /\b(?:sin|cos|abs|min|max|fract|smoothstep|band|clip|or|and|diff|xor|blend)\s*\(/.test(body);
}

export class QuiltError extends Error {constructor(public from: number, public to: number, message: string){super(message);}}

/** q[...] at a statement start. A q inside texture[q] or q110 is not a shader. */
export function quiltRanges(source: string) {
  const ranges: {from:number;to:number;text:string;bodyFrom:number}[] = [];
  for (let at = 0; at < source.length; at++) {
    if (source[at] === '#') { const end = source.indexOf('\n', at); at = end < 0 ? source.length : end; continue; }
    if (source[at] !== 'q' || source[at + 1] !== '[') continue;
    if (at > 0 && !/[\s\\;]/.test(source[at - 1])) continue;
    let depth = 0;
    for (let i = at + 1; i < source.length; i++) {
      if (source[i] === '[') depth++;
      else if (source[i] === ']' && --depth === 0) {
        ranges.push({from: at, to: i + 1, text: source.slice(at + 2, i), bodyFrom: 2});
        at = i;
        break;
      }
    }
  }
  return ranges;
}

export function parseQuilt(text: string, offset = 0): QuiltProgram {
  const body = text.trim();
  if (!body) throw new QuiltError(offset, offset + text.length, 'q[] needs an expression. u and v are the surface; $t $b $c $u $o $g come from the score.');
  const tokens: {v:string;at:number}[] = [];
  for (let at = 0; at < text.length;) {
    if (/\s/.test(text[at])) { at++; continue; }
    const m = text.slice(at).match(/^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|^\$[a-z]|^[a-z_][A-Za-z_0-9]*|^[+\-*/^(),<>]/);
    if (!m) throw new QuiltError(offset + at, offset + at + 1, `Unexpected '${text[at]}' in q[]. Numbers, u, v, $signals and arithmetic only.`);
    tokens.push({v: m[0], at: offset + at});
    at += m[0].length;
    if (tokens.length > 512) throw new QuiltError(offset, offset + text.length, 'q[] has at most 512 tokens.');
  }
  let i = 0;
  const signals = new Set<string>();
  const peek = () => tokens[i]?.v ?? '';
  const take = () => tokens[i++]?.v ?? '';
  const need = (s: string) => { if (take() !== s) throw new QuiltError(tokens[i - 1]?.at ?? offset, (tokens[i - 1]?.at ?? offset) + 1, `Expected '${s}' in q[].`); };
  const expr = (): QuiltExpr => {
    const points = [binary(0)];
    const arrow = peek();
    if (arrow !== '>' && arrow !== '<') return points[0];
    while (peek() === '>' || peek() === '<') {
      const mark = tokens[i];
      const dir = take();
      if (dir !== arrow) throw new QuiltError(mark?.at ?? offset, (mark?.at ?? offset) + 1, 'A q[] path uses one direction, > or <.');
      if (!peek() || peek() === ')' || peek() === ',') throw new QuiltError(mark?.at ?? offset, (mark?.at ?? offset) + 1, 'A q[] path needs a value after > or <.');
      points.push(binary(0));
      if (points.length > 16) throw new QuiltError(mark?.at ?? offset, (mark?.at ?? offset) + 1, 'A q[] path has 2–16 points.');
    }
    signals.add('u');
    return {k: 'path', dir: arrow, points};
  };
  const binary = (min: number): QuiltExpr => {
    let left = unary();
    for (;;) {
      const op = peek();
      const power = op === '^' ? 3 : op === '*' || op === '/' ? 2 : op === '+' || op === '-' ? 1 : 0;
      if (power <= min) break;
      take();
      left = {k: 'bin', op: op as '+'|'-'|'*'|'/'|'^', a: left, b: binary(power)};
    }
    return left;
  };
  const unary = (): QuiltExpr => peek() === '-' ? (take(), {k: 'unary', op: '-', a: unary()}) : primary();
  const primary = (): QuiltExpr => {
    const token = tokens[i];
    if (!token) throw new QuiltError(offset, offset + text.length, 'Incomplete q[] expression.');
    const s = take();
    if (s === '(') { const value = expr(); need(')'); return value; }
    if (/^\d|^\./.test(s)) return {k: 'num', v: Number(s)};
    if (s[0] === '$') {
      const name = s.slice(1);
      if (!SIGNALS.has(name)) throw new QuiltError(token.at, token.at + s.length, `Unknown quilt signal $${name}. Use ${QUILT_SIGNALS.map(n => '$' + n).join(' ')}.`);
      signals.add(name);
      return {k: 'sig', name};
    }
    if (s === 'u' || s === 'v') return {k: 'coord', name: s};
    if (s === 'pi' || s === 'tau') return {k: 'num', v: s === 'pi' ? Math.PI : Math.PI * 2};
    if (peek() === '(') {
      const arity = FUNCTIONS[s];
      if (!arity) throw new QuiltError(token.at, token.at + s.length, `Unknown q[] function ${s}. Use ${Object.keys(FUNCTIONS).join(', ')}.`);
      take();
      const args: QuiltExpr[] = [];
      if (peek() !== ')') do { args.push(expr()); } while (peek() === ',' && take());
      need(')');
      if (args.length < arity[0] || args.length > arity[1]) throw new QuiltError(token.at, token.at + s.length, `${s}() takes ${arity[0] === arity[1] ? arity[0] : arity[0] + '–' + arity[1]} arguments.`);
      return {k: 'call', name: s, args};
    }
    throw new QuiltError(token.at, token.at + s.length, `Unknown name ${s} in q[]. Coordinates are u and v.`);
  };
  const tree = expr();
  if (i < tokens.length) throw new QuiltError(tokens[i].at, tokens[i].at + tokens[i].v.length, 'q[] holds one expression.');
  return {expr: tree, signals: [...signals].sort(), text: body, from: offset, to: offset + text.length};
}

/** Level expression inside the fixed quilt shader. The caller owns the vertex stage and the signal uniform. */
export function emitQuiltLevel(expr: QuiltExpr): string {
  const num = (v: number) => Number.isFinite(v) ? (Object.is(v, -0) ? '-0.' : String(v)) : '0.';
  const go = (e: QuiltExpr): string => {
    if (e.k === 'num') return num(e.v);
    if (e.k === 'coord') return e.name;
    if (e.k === 'sig') return e.name === 'u' ? 'sig.su' : `sig.${e.name}`;
    if (e.k === 'unary') return `(-${go(e.a)})`;
    if (e.k === 'bin') return e.op === '^' ? `pow(${go(e.a)},${go(e.b)})` : `(${go(e.a)}${e.op}${go(e.b)})`;
    if (e.k === 'path') { const points = e.dir === '<' ? [...e.points].reverse() : e.points; return `qPath${points.length}(${points.map(go).join(',')})`; }
    if (e.name === 'clip') return `clamp(${e.args.map(go).join(',')})`;
    if (e.name === 'min' || e.name === 'max') return e.args.slice(1).reduce((acc, arg) => `${e.name}(${acc},${go(arg)})`, go(e.args[0]));
    const gate = GATES[e.name];
    if (gate) return `${gate}(${e.args.map(go).join(',')})`;
    return `${e.name}(${e.args.map(go).join(',')})`;
  };
  return go(expr);
}

const VERTEX = `
struct Sig { phase: f32, t: f32, b: f32, c: f32, su: f32, o: f32, g: f32, pad: f32 }
@group(0) @binding(0) var<uniform> sig: Sig;
struct Out { @builtin(position) clip: vec4f, @location(0) uv: vec2f }
@vertex fn vs(@builtin(vertex_index) i: u32) -> Out {
  let x = f32(i32(i & 1u) << 2u) - 1.;
  let y = f32(i32(i >> 1u) << 2u) - 1.;
  var out: Out;
  out.clip = vec4f(x, y, 0., 1.);
  out.uv = vec2f(x, y) * .5 + .5;
  return out;
}`;

function pathArities(expr: QuiltExpr, into = new Set<number>()): Set<number> {
  if (expr.k === 'path') { into.add(expr.points.length); expr.points.forEach(point => pathArities(point, into)); }
  else if (expr.k === 'unary') pathArities(expr.a, into);
  else if (expr.k === 'bin') { pathArities(expr.a, into); pathArities(expr.b, into); }
  else if (expr.k === 'call') expr.args.forEach(arg => pathArities(arg, into));
  return into;
}

function pathFunction(count: number) {
  const args = Array.from({length: count}, (_, index) => `p${index}: f32`).join(', ');
  if (count === 2) return `fn qPath2(${args}) -> f32 { return mix(p0, p1, clamp(sig.su, 0., 1.)); }`;
  const steps = Array.from({length: count - 2}, (_, index) => {
    const segment = index + 1;
    return `  if (seg >= ${segment}.) { a = p${segment}; b = p${segment + 1}; }`;
  }).join('\n');
  return `fn qPath${count}(${args}) -> f32 {
  let x = clamp(sig.su, 0., 1.) * ${count - 1}.;
  let seg = min(floor(x), ${count - 2}.);
  let f = x - seg;
  var a = p0;
  var b = p1;
${steps}
  return mix(a, b, f);
}`;
}

export function emitQuiltShader(expr: QuiltExpr) {
  const paths = [...pathArities(expr)].sort((a, b) => a - b).map(pathFunction).join('\n');
  return `${VERTEX}
fn band(p: f32, width: f32) -> f32 {
  let x = fract(p);
  let d = min(abs(x - .5), 1. - abs(x - .5));
  let w = max(width, .0001);
  return 1. - smoothstep(w * .35, w, d);
}
fn qOr(a: f32, b: f32) -> f32 { return max(a, b); }
fn qAnd(a: f32, b: f32) -> f32 { return a * b; }
fn qDiff(a: f32, b: f32) -> f32 { return abs(a - b); }
fn qXor(a: f32, b: f32) -> f32 { return a + b - 2. * a * b; }
fn qBlend(a: f32, b: f32, t: f32) -> f32 { return a * (1. - t) + b * t; }
${paths}
@fragment fn fs(in: Out) -> @location(0) vec4f {
  let u = in.uv.x;
  let v = in.uv.y;
  let level = ${emitQuiltLevel(expr)};
  return vec4f(vec3f(clamp(level, 0., 1.)), 1.);
}`;
}

/** Written clock. $o is the onset pulse of the score's notes; $g is how much of them is still gated. */
export function quiltSignals(score: CompiledScore, time: number): QuiltSignals {
  const duration = score.duration > 0 ? score.duration : 1;
  let beats = 0, from = 0, bpm = 120;
  for (const tempo of score.tempos ?? []) {
    if (tempo.t > time) break;
    beats += (tempo.t - from) * bpm / 60;
    from = tempo.t;
    bpm = tempo.bpm;
  }
  let onset = 0, weight = 0;
  for (const event of score.events) {
    const start = Math.max(0, rampValueAt(event.volume, 0)) / 9;
    if (time >= event.t) {
      const pulse = Math.min(1, start) * Math.exp(-(time - event.t) / .08);
      if (pulse > 1e-4) onset += pulse;
    }
    if (time >= event.t && time < event.t + event.dur) weight += Math.max(0, rampValueAt(event.volume, time - event.t)) / 9;
  }
  return {
    t: time,
    b: (beats + (time - from) * bpm / 60) % 1,
    c: time / duration,
    u: Math.min(1, Math.max(0, time / duration)),
    o: Math.min(1, onset),
    g: 1 - Math.exp(-weight),
  };
}

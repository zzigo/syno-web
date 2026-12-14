// SPDX-License-Identifier: 0BSD
// Parser for the proposed [T …] modulator domain. It is deliberately separate
// from execute(): the DSP worklets (phase input, table source, frequency shifter)
// do not exist yet, so scores cannot silently pretend the domain is sounding.
export type TableRange = {start: number; end: number; direction: '>' | '<' | '^'};
export type TableHarmonic = number | TableRange;
export type TableExpr =
  | {kind: 'number'; value: number}
  | {kind: 'range'; start: number; end: number; direction: '>' | '<' | '^'}
  | {kind: 'table'; harmonics?: TableHarmonic[]; freq?: TableExpr}
  | {kind: 'lfo'; wave: 's' | 't' | 'a' | 'q' | 'n'; freq?: TableExpr}
  | {kind: 'binary'; op: '+' | '-' | '*' | '/' | 'o' | '%'; left: TableExpr; right: TableExpr};

class TableError extends Error {
  constructor(message: string, public at: number) { super(message); }
}

const WAVES = new Set(['s', 't', 'a', 'q', 'n']);
const BINARY = new Set(['+', '-', '*', '/', 'o', '%']);
const PRECEDENCE: Record<string, number> = {'+': 1, '-': 1, '*': 2, '/': 2, o: 2, '%': 2};

export function parseTableDomain(source: string): TableExpr {
  let p = 0;
  const fail = (message: string): never => { throw new TableError(message, p); };
  const spaces = () => { while (p < source.length && /\s/.test(source[p])) p++; };
  const number = (): number | undefined => {
    spaces();
    const match = source.slice(p).match(/^-?(?:\d+(?:\.\d*)?|\.\d+)/);
    if (!match) return undefined;
    p += match[0].length;
    return Number(match[0]);
  };
  const primary = (): TableExpr => {
    spaces();
    if (p >= source.length) fail('A table expression cannot end here.');
    if (source[p] === '(') {
      p++;
      const expr = expression(0);
      spaces();
      if (source[p] !== ')') fail('Close the table grouping with ).');
      p++;
      return expr;
    }
    if (source[p] === 'T') {
      p++;
      let harmonics: TableHarmonic[] | undefined;
      if (source[p] === '[') {
        p++;
        harmonics = [];
        for (;;) {
          spaces();
          if (source[p] === ']') { p++; break; }
          const value = number();
          if (value === undefined) fail('T[ … ] holds harmonic amplitudes: T[1 .5 .25].');
          spaces();
          if (source[p] === '>' || source[p] === '<' || source[p] === '^') {
            const direction = source[p++] as '>' | '<' | '^';
            spaces();
            const end = number();
            if (end === undefined) fail('A harmonic sweep needs an end amplitude, e.g. 1>.2.');
            harmonics.push({start: value!, end: end!, direction});
          } else harmonics.push(value!);
          spaces();
          if (source[p] === ',') p++;
          if (harmonics.length > 64) fail('A table holds at most 64 harmonics.');
        }
      }
      spaces();
      let freq: TableExpr | undefined;
      if (source[p] === '(') {
        p++;
        freq = expression(0);
        spaces();
        if (source[p] !== ')') fail('Close the table frequency with ).');
        p++;
      } else if (/^[-.\d]/.test(source[p] ?? '')) {
        freq = primary();
      }
      return {kind: 'table', ...(harmonics ? {harmonics} : {}), ...(freq ? {freq} : {})};
    }
    if (WAVES.has(source[p])) {
      const wave = source[p++] as 's' | 't' | 'a' | 'q' | 'n';
      const freq = /^[-.\d]/.test(source[p] ?? '') ? primary() : undefined;
      return {kind: 'lfo', wave, ...(freq ? {freq} : {})};
    }
    const value = number();
    if (value === undefined) fail(`Unknown table token '${source[p]}'. Use T, s t a q n, a number or ( ).`);
    spaces();
    if (source[p] === '>' || source[p] === '<' || source[p] === '^') {
      const direction = source[p++] as '>' | '<' | '^';
      spaces();
      const end = number();
      if (end === undefined) fail('A table sweep needs an end number, e.g. 110>20.');
      return {kind: 'range', start: value!, end: end!, direction};
    }
    return {kind: 'number', value: value!};
  };
  const expression = (minimum: number): TableExpr => {
    let left = primary();
    for (;;) {
      spaces();
      const op = source[p];
      if (!op || !BINARY.has(op) || PRECEDENCE[op] < minimum) break;
      p++;
      const right = expression(PRECEDENCE[op] + 1);
      left = {kind: 'binary', op: op as '+' | '-' | '*' | '/' | 'o' | '%', left, right};
    }
    return left;
  };
  const result = expression(0);
  spaces();
  if (p !== source.length) fail(`Unexpected '${source[p]}' after the table expression.`);
  return result;
}

export interface TableSpec {
  harmonics: TableHarmonic[];
  frequency: TableValue;
  /** Signal amplitude before frequency/phase injection. */
  scale: TableValue;
  /** Frequency shifter in Hz (local `o`). */
  shifter?: TableValue;
}

export interface TableLfo {wave: 's' | 't' | 'a' | 'q'; frequency: number; amplitude: number}
export interface TableSignal {base: number; lfos: TableLfo[]}
export type TableValue = number | TableRange | TableSignal;

const isRange = (value: TableValue | string): value is TableRange => typeof value === 'object' && value !== null && 'start' in value;
const isSignal = (value: TableValue | string): value is TableSignal => typeof value === 'object' && value !== null && 'lfos' in value;
const asSignal = (value: TableValue | string, sign = 1): TableSignal | string => {
  if (typeof value === 'string') return value;
  if (isRange(value)) return 'A sweep and an LFO cannot share one table operand yet.';
  if (isSignal(value)) return {base: value.base * sign, lfos: value.lfos.map(lfo => ({...lfo, amplitude: lfo.amplitude * sign}))};
  return {base: value * sign, lfos: []};
};

function constant(node: TableExpr): TableValue | string {
  switch (node.kind) {
    case 'number': return node.value;
    case 'range': return {start: node.start, end: node.end, direction: node.direction};
    case 'lfo': {
      if (node.wave === 'n') return 'Noise LFOs inside [T …] are not available yet.';
      const frequency = node.freq ? constant(node.freq) : 1;
      if (typeof frequency !== 'number') return 'An LFO frequency must be a number.';
      return {base: 0, lfos: [{wave: node.wave, frequency, amplitude: 1}]};
    }
    case 'table': return 'A nested T is not available yet.';
    case 'binary': {
      if (node.op === 'o') return 'The frequency shifter o is not available yet.';
      const a = constant(node.left), b = constant(node.right);
      if (typeof a === 'string') return a;
      if (typeof b === 'string') return b;
      if (isSignal(a) || isSignal(b)) {
        if (node.op !== '+' && node.op !== '-' && node.op !== '*' && node.op !== '/') return 'This LFO operation is not available yet.';
        if (node.op === '+' || node.op === '-') {
          const left = asSignal(a, 1), right = asSignal(b, node.op === '-' ? -1 : 1);
          if (typeof left === 'string') return left;
          if (typeof right === 'string') return right;
          return {base: left.base + right.base, lfos: [...left.lfos, ...right.lfos]};
        }
        if (node.op === '*') {
          const signal = isSignal(a) ? a : isSignal(b) ? b : undefined;
          const factor = isSignal(a) ? b : a;
          if (!signal) return 'This LFO operation is not available yet.';
          if (typeof factor !== 'number') return 'An LFO can only be scaled by a number in this slice.';
          return {base: signal.base * factor, lfos: signal.lfos.map(lfo => ({...lfo, amplitude: lfo.amplitude * factor}))};
        }
        if (node.op === '/') {
          const signal = isSignal(a) ? a : isSignal(b) ? b : undefined;
          const divisor = isSignal(a) ? b : a;
          if (!signal) return 'This LFO operation is not available yet.';
          if (typeof divisor !== 'number' || divisor === 0) return 'An LFO division needs a nonzero number.';
          return {base: signal.base / divisor, lfos: signal.lfos.map(lfo => ({...lfo, amplitude: lfo.amplitude / divisor}))};
        }
      }
      if (isRange(a) || isRange(b)) {
        if (isRange(a) && isRange(b)) return 'Two sweeps in one table operand are not available yet.';
        const range = isRange(a) ? a : b as TableRange;
        const scalar = isRange(a) ? b : a;
        if (typeof scalar !== 'number') return 'A table sweep needs a numeric operand.';
        if (node.op === '+' || node.op === '-') {
          const delta = node.op === '-' ? -scalar : scalar;
          return {start: range.start + delta, end: range.end + delta, direction: range.direction};
        }
        if (node.op === '*' ) return {start: range.start * scalar, end: range.end * scalar, direction: range.direction};
        if (node.op === '/') return scalar === 0 ? 'A table expression cannot divide by zero.' : {start: range.start / scalar, end: range.end / scalar, direction: range.direction};
        return 'This table sweep operation is not available yet.';
      }
      const x = a as number, y = b as number;
      if (node.op === '+') return x + y;
      if (node.op === '-') return x - y;
      if (node.op === '*') return x * y;
      if (node.op === '/') return y === 0 ? 'A table expression cannot divide by zero.' : x / y;
      return 'A table ratio needs numeric operands.';
    }
  }
}

/** Resolve the numeric subset of a table expression into an oscillator spec. */
export function resolveTable(expr: TableExpr): TableSpec | string {
  let found: {node: Extract<TableExpr, {kind: 'table'}>; parent?: TableExpr} | undefined;
  const walk = (node: TableExpr, parent?: TableExpr) => {
    if (node.kind === 'table') { if (!found) found = {node, parent}; return; }
    if (node.kind === 'binary') { walk(node.left, node); walk(node.right, node); }
  };
  walk(expr);
  if (!found) return 'A table domain needs a T source.';
  const table = found.node;
  const frequencyValue = table.freq ? constant(table.freq) : 110;
  if (typeof frequencyValue === 'string') return frequencyValue;
  const add = (left: TableValue, right: TableValue, sign = 1): TableValue | string => {
    if (isRange(left) || isRange(right)) {
      if (isRange(left) && isRange(right)) return 'Two sweeps in one table operand are not available yet.';
      const range = isRange(left) ? left : right as TableRange;
      const scalar = isRange(left) ? right : left;
      if (isSignal(scalar)) return 'A sweep and an LFO cannot share one table operand yet.';
      if (typeof scalar !== 'number') return 'A table sweep needs a number.';
      const delta = sign === -1 ? -scalar : scalar;
      return {start: range.start + delta, end: range.end + delta, direction: range.direction};
    }
    if (isSignal(left) || isSignal(right)) {
      const leftSignal = asSignal(left, 1), rightSignal = asSignal(right, sign);
      if (typeof leftSignal === 'string') return leftSignal;
      if (typeof rightSignal === 'string') return rightSignal;
      return {base: leftSignal.base + rightSignal.base, lfos: [...leftSignal.lfos, ...rightSignal.lfos]};
    }
    return (left as number) + sign * (right as number);
  };
  const multiply = (left: TableValue, right: TableValue): TableValue | string => {
    if (isRange(left) || isRange(right)) {
      if (isRange(left) && isRange(right)) return 'Two sweeps in one table operand are not available yet.';
      const range = isRange(left) ? left : right as TableRange;
      const scalar = isRange(left) ? right : left;
      if (typeof scalar !== 'number') return 'A table sweep needs a number.';
      return {start: range.start * scalar, end: range.end * scalar, direction: range.direction};
    }
    if (isSignal(left) || isSignal(right)) {
      const signal = isSignal(left) ? left : isSignal(right) ? right : undefined;
      const scalar = isSignal(left) ? right : left;
      if (!signal || typeof scalar !== 'number') return 'An LFO can only be scaled by a number in this slice.';
      return {base: signal.base * scalar, lfos: signal.lfos.map(lfo => ({...lfo, amplitude: lfo.amplitude * scalar}))};
    }
    return (left as number) * (right as number);
  };
  let frequency: TableValue = frequencyValue;
  let scale: TableValue = 1;
  let shifter: TableValue = 0;
  const apply = (node: TableExpr): string | undefined => {
    if (node === table) return undefined;
    if (node.kind === 'binary') {
      if (node.op === 'o') {
        const value = constant(node.right);
        if (typeof value === 'string') return value;
        const next = add(shifter, value);
        if (typeof next === 'string') return next;
        shifter = next;
        return apply(node.left);
      }
      if (node.op === '%') {
        const value = constant(node.right);
        if (typeof value === 'string' || typeof value !== 'number') return 'A table ratio needs a numeric amount.';
        const factor = 1 + value / 100;
        const scaled = multiply(frequency, factor);
        if (typeof scaled === 'string') return scaled;
        frequency = scaled;
        return apply(node.left);
      }
      if (node.op === '*') {
        const value = constant(node.right);
        if (typeof value === 'string') return value;
        const scaled = multiply(scale, value);
        if (typeof scaled === 'string') return scaled;
        scale = scaled;
        return apply(node.left);
      }
      if (node.op === '/') {
        const value = constant(node.right);
        if (typeof value === 'string' || typeof value !== 'number' || value === 0) return 'A table expression cannot divide by zero.';
        const scaled = multiply(scale, 1 / value);
        if (typeof scaled === 'string') return scaled;
        scale = scaled;
        return apply(node.left);
      }
      if (node.op === '+' || node.op === '-') {
        const value = constant(node.right);
        if (typeof value === 'string') return value;
        const next = add(frequency, value, node.op === '-' ? -1 : 1);
        if (typeof next === 'string') return next;
        frequency = next;
        return apply(node.left);
      }
      return 'This table operation is not available yet.';
    }
    if (node.kind === 'number') return undefined;
    return 'This table expression needs a later step.';
  };
  const reason = apply(expr);
  if (reason) return reason;
  if ((table.harmonics ?? []).some(h => typeof h !== 'number' && h.direction === '^')) return 'Harmonic morphing is linear; use > or < for an amplitude sweep.';
  const clampNumber = (value: number) => Math.max(0.01, Math.min(24000, value));
  const normalize = (value: TableValue, lo: number, hi: number): TableValue => {
    if (isRange(value)) return {start: Math.max(lo, Math.min(hi, value.start)), end: Math.max(lo, Math.min(hi, value.end)), direction: value.direction};
    if (isSignal(value)) return {...value, base: Math.max(lo, Math.min(hi, value.base))};
    return Math.max(lo, Math.min(hi, value));
  };
  frequency = normalize(frequency, 0.01, 24000);
  if (isRange(frequency) && frequency.direction === '^' && (frequency.start <= 0 || frequency.end <= 0)) return 'A table frequency sweep with ^ needs positive endpoints.';
  if (isRange(scale) && scale.direction === '^' && (scale.start <= 0 || scale.end <= 0)) return 'A table scale sweep with ^ needs positive endpoints.';
  if (isRange(shifter) && shifter.direction === '^' && (shifter.start <= 0 || shifter.end <= 0)) return 'A table shifter sweep with ^ needs positive endpoints.';
  return {
    harmonics: table.harmonics?.length ? table.harmonics : [1],
    frequency,
    scale,
    ...(typeof shifter === 'number' && shifter === 0 ? {} : {shifter}),
  };
}

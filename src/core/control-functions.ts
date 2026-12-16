import { durationForCycle } from './timbre';
import type { Ramp } from './types';
/** A portable control AST: no score text is executed as JavaScript. */
export type ControlExpr = {
    kind: 'number';
    value: number;
} | {
    kind: 'variable';
    name: string;
} | {
    kind: 'name';
    name: string;
} | {
    kind: 'random';
    id: number;
    low: ControlExpr;
    high: ControlExpr;
} | {
    kind: 'unary';
    op: '+' | '-';
    value: ControlExpr;
} | {
    kind: 'binary';
    op: '+' | '-' | '*' | '/' | '^';
    left: ControlExpr;
    right: ControlExpr;
} | {
    kind: 'call';
    name: string;
    args: ControlExpr[];
};
export class ControlError extends Error {
}
const arities: Record<string, [
    number,
    number
]> = { sin: [1, 1], cos: [1, 1], abs: [1, 1], min: [2, 16], max: [2, 16], clip: [3, 3], mix: [3, 3], range: [3, 3] };
export const CONTROL_FUNCTION_NAMES=Object.freeze(Object.keys(arities));
type Token = {
    value: string;
    at: number;
};
export function parseControl(text: string, offset = 0): ControlExpr {
    const tokens: Token[] = [];
    for (let at = 0; at < text.length;) {
        if (/\s/.test(text[at])) {
            at++;
            continue;
        }
        const m = text.slice(at).match(/^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|^\$(?:[a-z][A-Za-z_0-9]*|[1-9])|^Y\d*(?=\s*\()|^[a-z_][A-Za-z_0-9]*|^[+\-*/^(),?:\[\]|]/);
        if (!m)
            throw new ControlError(`Invalid control expression at ${offset + at}: '${text[at]}'.`);
        tokens.push({ value: m[0], at: offset + at });
        at += m[0].length;
        if (tokens.length > 1024)
            throw new ControlError('Control expressions have at most 1024 tokens.');
    }
    let i = 0, depth = 0, bars = 0;
    const peek = () => tokens[i]?.value ?? '', take = () => tokens[i++]?.value ?? '', need = (s: string) => { if (take() !== s)
        throw new ControlError(`Expected '${s}' in control expression.`); };
    const atom = (): ControlExpr => {
        if (++depth > 64)
            throw new ControlError('Control expressions nest at most 64 levels.');
        let value: ControlExpr;
        const token = tokens[i];
        if (!token)
            throw new ControlError('Incomplete control expression.');
        const s = take();
        if (s === '+' || s === '-')
            value = { kind: 'unary', op: s, value: binary(3) };
        else if (s === '(') {
            value = binary(0);
            need(')');
        }
        else if (s === '|') {
            bars++;
            const inner = binary(0);
            need('|');
            bars--;
            value = {kind:'call',name:'abs',args:[inner]};
        }
        else if (s === '?') {
            let low: ControlExpr = { kind: 'number', value: 0 }, high: ControlExpr = { kind: 'number', value: 1 };
            if (peek() === '[') {
                take();
                low = binary(0);
                need(':');
                high = binary(0);
                need(']');
            }
            value = { kind: 'random', id: token.at, low, high };
        }
        else if (/^\d|^\./.test(s))
            value = { kind: 'number', value: Number(s) };
        else if (s[0] === '$')
            value = { kind: 'variable', name: s.slice(1) };
        else if (s[0] === 'Y') {
            // Y950(x[,regimes]): a regime location with hysteresis, refractory, memory and plasticity (Y/1 digits).
            const digits = s.length === 1 ? '555' : s.slice(1);
            if (digits.length !== 3)
                throw new ControlError('Y takes exactly three digits: sensitivity, memory, plasticity; omitted means Y555.');
            need('(');
            const x = binary(0);
            let regimes: ControlExpr = { kind: 'number', value: 2 };
            if (peek() === ',') { take(); regimes = binary(0); }
            need(')');
            value = { kind: 'call', name: 'Y', args: [x, regimes, ...[...digits].map(d => ({ kind: 'number' as const, value: Number(d) }))] };
        }
        else if (/^[a-z_]/.test(s)) {
            if (peek() === '(') {
                take();
                const args: ControlExpr[] = [];
                if (peek() !== ')') {
                    do {
                        args.push(binary(0));
                        if (peek() !== ',')
                            break;
                        take();
                    } while (true);
                }
                need(')');
                if (arities[s] && (args.length < arities[s][0] || args.length > arities[s][1]))
                    throw new ControlError(`${s} takes ${arities[s][0] === arities[s][1] ? arities[s][0] : arities[s].join('–')} arguments.`);
                value = { kind: 'call', name: s, args };
            }
            else
                value = { kind: 'name', name: s };
        }
        else
            throw new ControlError(`Unexpected '${s}' in control expression.`);
        // x[lo:hi]: SC .range, maps a bipolar -1..1 atom onto lo..hi.
        while (peek() === '[') {
            take();
            const low = binary(0);
            need(':');
            const high = binary(0);
            need(']');
            value = { kind: 'call', name: 'range', args: [value, low, high] };
        }
        depth--;
        return value;
    };
    const precedence: Record<string, number> = { '+': 1, '-': 1, '*': 2, '/': 2, '^': 3 };
    function binary(min: number): ControlExpr { let left = atom(); while (i < tokens.length) {
        if (peek()==='|' && bars>0) break;
        const s = peek(), implicit = /^(?:\d|\.|\$|[a-z_]|\(|\?|\|)/.test(s), op = implicit ? '*' : s, p = precedence[op];
        if (p === undefined || p < min)
            break;
        if (!implicit)
            take();
        const right = binary(op === '^' ? p : p + 1);
        left = { kind: 'binary', op: op as '+' | '-' | '*' | '/' | '^', left, right };
    } return left; }
    const expr = binary(0);
    if (i !== tokens.length)
        throw new ControlError(`Unexpected '${peek()}' in control expression.`);
    return expr;
}
export type ControlRate = 'constant' | 'cycle' | 'event' | 'control';
export interface ControlContext {
    seed: number;
    cycle: number;
    event: number;
    time: number;
    duration: number;
    u?: number;
    scope?: string;
    morph?: Record<string, number>;
    signal?: (name: string) => number | undefined;
    random: Map<string, number>;
}
export interface ControlLibrary {
    definitions: Map<string, ControlExpr>;
    tables: Map<string, {
        t: number;
        v: number;
    }[]>;
    constants?: Map<string, number>;
}
const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++)
    h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
export function controlRate(expr: ControlExpr, library: ControlLibrary): ControlRate {
    const ranks: Record<ControlRate, number> = { constant: 0, cycle: 1, event: 2, control: 3 }, memo = new Map<string, ControlRate>();
    let budget = 10000;
    const combine = (rates: ControlRate[]) => rates.reduce((a, b) => ranks[a] >= ranks[b] ? a : b, 'constant');
    const named = (name: string, stack: string[]): ControlRate => {
        if (stack.includes(name) || stack.length >= 32)
            throw new ControlError('Circular or excessively deep control definition: ' + [...stack, name].join(' → '));
        if (memo.has(name))
            return memo.get(name)!;
        const definition = library.definitions.get(name), rate = definition ? walk(definition, [...stack, name]) : 'constant';
        memo.set(name, rate);
        return rate;
    };
    const walk = (n: ControlExpr, stack: string[]): ControlRate => {
        if (--budget < 0)
            throw new ControlError('Control dependency analysis exceeds its operation budget.');
        if (n.kind === 'variable')
            return n.name === 't' || n.name === 'u' ? 'control' : n.name === 'c' ? 'cycle' : 'event';
        if (n.kind === 'random')
            return combine(['event', walk(n.low, stack), walk(n.high, stack)]);
        if (n.kind === 'binary')
            return combine([walk(n.left, stack), walk(n.right, stack)]);
        if (n.kind === 'unary')
            return walk(n.value, stack);
        if (n.kind === 'name')
            return library.tables.has(n.name) ? 'control' : named(n.name, stack);
        if (n.kind === 'call')
            return combine([named(n.name, stack), ...n.args.map(a => walk(a, stack))]);
        return 'constant';
    };
    return walk(expr, []);
}
export function tableValue(points: {
    t: number;
    v: number;
}[], u: number) { const start = points[0].t, end = points.at(-1)!.t, at = start + Math.max(0, Math.min(1, u)) * (end - start); for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i];
    if (at <= b.t)
        return b.t === a.t ? b.v : a.v + (b.v - a.v) * (at - a.t) / (b.t - a.t);
} return points.at(-1)!.v; }
export function controlValue(expr: ControlExpr, context: ControlContext, library: ControlLibrary, scope = 'inline', budget = { remaining: 100000 }): number {
    const evaluate = (n: ControlExpr, tag: string, stack: string[], u = context.u ?? 0): number => {
        if (--budget.remaining < 0)
            throw new ControlError('Control evaluation exceeds the operation budget.');
        let result: number;
        if (n.kind === 'number')
            result = n.value;
        else if (n.kind === 'variable') {
            const vars: Record<string, number> = { t: context.time + u * context.duration, n: context.event, u, c: context.cycle, ...context.morph };
            const supplied = vars[n.name] ?? context.signal?.(n.name);
            if (supplied === undefined)
                throw new ControlError(`Control source $${n.name} is unavailable in this context.`);
            result = supplied;
        }
        else if (n.kind === 'random') {
            const key = (context.scope ?? 'event') + ':' + tag + ':' + n.id;
            if (context.random.has(key))
                return context.random.get(key)!;
            const low = evaluate(n.low, tag, stack, u), high = evaluate(n.high, tag, stack, u);
            if (low > high)
                throw new ControlError('Random control bounds must be ordered.');
            result = durationForCycle([low, high], context.seed, hash(key) ^ context.event, context.cycle);
            context.random.set(key, result);
        }
        else if (n.kind === 'unary') {
            const v = evaluate(n.value, tag, stack, u);
            result = n.op === '-' ? -v : v;
        }
        else if (n.kind === 'binary') {
            const a = evaluate(n.left, tag, stack, u), b = evaluate(n.right, tag, stack, u);
            if (n.op === '/' && b === 0)
                throw new ControlError('Division by zero in control expression.');
            result = n.op === '+' ? a + b : n.op === '-' ? a - b : n.op === '*' ? a * b : n.op === '/' ? a / b : a ** b;
        }
        else if (n.kind === 'name') {
            if (n.name === 'pi')
                result = Math.PI;
            else if (n.name === 'tau')
                result = 2 * Math.PI;
            else if (library.constants?.has(n.name))
                result = library.constants.get(n.name)!;
            else if (library.tables.has(n.name))
                result = tableValue(library.tables.get(n.name)!, u);
            else {
                const definition = library.definitions.get(n.name);
                if (!definition)
                    throw new ControlError(`Unknown control '${n.name}'.`);
                if (stack.includes(n.name) || stack.length > 32)
                    throw new ControlError(`Circular control definition: ${[...stack, n.name].join(' → ')}.`);
                result = evaluate(definition, n.name, [...stack, n.name], u);
            }
        }
        else {
            if (library.tables.has(n.name)) {
                if (n.args.length !== 1)
                    throw new ControlError('A GEN reader takes one normalized pointer.');
                result = tableValue(library.tables.get(n.name)!, evaluate(n.args[0], tag, stack, u));
            }
            else if (library.definitions.has(n.name)) {
                if (n.args.length !== 1)
                    throw new ControlError('A control reader takes one normalized pointer.');
                const pointer = evaluate(n.args[0], tag, stack, u);
                if (stack.includes(n.name) || stack.length > 32)
                    throw new ControlError('Circular control reader.');
                result = evaluate(library.definitions.get(n.name)!, n.name, [...stack, n.name], pointer);
            }
            else {
                const args = n.args.map(a => evaluate(a, tag, stack, u));
                if (!arities[n.name])
                    throw new ControlError(`Unknown control function '${n.name}'.`);
                result = n.name === 'sin' ? Math.sin(args[0]) : n.name === 'cos' ? Math.cos(args[0]) : n.name === 'abs' ? Math.abs(args[0]) : n.name === 'min' ? Math.min(...args) : n.name === 'max' ? Math.max(...args) : n.name === 'mix' ? args[0] + (args[1] - args[0]) * args[2] : n.name === 'range' ? args[1] + (args[2] - args[1]) * (args[0] + 1) / 2 : (() => { if (args[1] > args[2])
                    throw new ControlError('clip minimum exceeds maximum.'); return Math.max(args[1], Math.min(args[2], args[0])); })();
            }
        }
        if (!Number.isFinite(result))
            throw new ControlError('A control expression produced a non-finite value.');
        return result;
    };
    return evaluate(expr, scope, []);
}
/** Bounded control-rate automation, shared by native real-time and offline Web Audio paths. */
export function controlRamp(expr: ControlExpr, context: ControlContext, library: ControlLibrary, scope = 'inline'): Ramp {
    const rate = controlRate(expr, library), duration = rate === 'control' ? context.duration : 0;
    if (!duration) {
        const value = controlValue(expr, { ...context, u: 0 }, library, scope);
        return { start: value, end: value, duration: 0 };
    }
    const count = Math.max(2, Math.min(8193, Math.ceil(duration * 100) + 1)), budget = { remaining: 1000000 };
    const points = Array.from({ length: count }, (_, i) => { const u = i / (count - 1); return { time: u * duration, value: controlValue(expr, { ...context, u }, library, scope, budget) }; });
    return { start: points[0].value, end: points.at(-1)!.value, duration, points };
}

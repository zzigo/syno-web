/**
 * Chord arpeggio order for the talea operator: 'arp, 'arpd, 'arp5s, 'arp5l,
 * 'arp5s014235, 'arp5s15? and 'arp5s?.
 *
 * The number is the highest chord-tone index (0 = the lowest note of the
 * voicing, 1 the next one, …). The letter is the order: s straight up,
 * d straight down, l looped up–down. An optional digit string after the letter
 * is a written order (with l it loops up and back down); with a trailing ? it
 * is instead the number of obbligato attacks, and the remaining attacks take
 * seeded random tones from the span. A written order without an explicit span
 * takes its span from the order itself: 'arpl012345 = 0 1 2 3 4 5 4 3 2 1 0.
 *
 * With no written gate the chord gate is divided into sixteenth-note attacks
 * at the written tempo. With an explicit gate ('n4, :n4, seconds) the number is
 * the attack count and the gate is divided evenly; a written order contributes
 * one attack per number. `s[cm gm fm]'arp5s` at 60 BPM therefore plays sixteen
 * attacks per bar, while `s[cm gm fm]'arp5l'n4` plays five per quarter.
 */
export interface ArpeggioSpec {
  span: number;
  mode: 's' | 'd' | 'l';
  order?: number[];
  obbligato?: number;
  random: boolean;
  /** The span was written explicitly (digits after arp). */
  explicitSpan?: boolean;
}

export const ARPEGGIO_MAX_SPAN = 15;
export const ARPEGGIO_MAX_ATTACKS = 64;
/** `'arp` is 0 1 2 3 and `'arpd` is 4 3 2 1 0, as the reference patterns read. */
export const ARPEGGIO_DEFAULT_STRAIGHT = 3;
export const ARPEGGIO_DEFAULT_DOWN = 4;

/** Read one arpeggio operator starting at `at` (the text at `at` must begin with arp). */
export function readArpeggio(text: string, at = 0): { spec: ArpeggioSpec; end: number } {
  if (!text.startsWith('arp', at)) throw new Error('An arpeggio operator starts with arp.');
  let i = at + 3;
  const digits = (): string => {
    let out = '';
    while (i < text.length && text[i] >= '0' && text[i] <= '9') out += text[i++];
    return out;
  };
  const spanText = digits();
  let mode: 's' | 'd' | 'l' | undefined;
  if (i < text.length && (text[i] === 's' || text[i] === 'd' || text[i] === 'l')) mode = text[i++] as 's' | 'd' | 'l';
  const resolvedMode: 's' | 'd' | 'l' = mode ?? 's';
  const extra = digits();
  const explicitSpan = spanText ? Number(spanText) : undefined;
  if (explicitSpan !== undefined && (!Number.isInteger(explicitSpan) || explicitSpan < 0 || explicitSpan > ARPEGGIO_MAX_SPAN)) throw new Error(`Arpeggio span is 0–${ARPEGGIO_MAX_SPAN}.`);
  let order: number[] | undefined;
  let obbligato: number | undefined;
  let random = false;
  if (i < text.length && text[i] === '?') {
    i++;
    random = true;
    if (extra) obbligato = Number(extra);
    if (obbligato !== undefined && !(obbligato >= 1 && obbligato <= ARPEGGIO_MAX_ATTACKS)) throw new Error(`Arpeggio obbligato is 1–${ARPEGGIO_MAX_ATTACKS} attacks.`);
  } else if (extra) {
    order = [...extra].map(Number);
  }
  // A written order without its own span sizes the arpeggio: 'arpl012345 spans 0–5.
  const span = explicitSpan ?? (order?.length ? Math.max(...order) : resolvedMode === 'd' ? ARPEGGIO_DEFAULT_DOWN : ARPEGGIO_DEFAULT_STRAIGHT);
  if (order?.some(value => value > span)) throw new Error(`Arpeggio order uses indices 0–${span}.`);
  if (i < text.length) throw new Error("Arpeggio takes span, s/d/l, a written order and ?, e.g. 'arp5s, 'arp5l, 'arp5s014235, 'arp5s15?, 'arp5s?.");
  return { spec: { span, mode: resolvedMode, order, obbligato, random, explicitSpan: explicitSpan !== undefined }, end: i };
}

/** Number of attacks when an explicit gate commands the arp: the written
 *  number, the written order's length, or the documented default. */
export function arpeggioExplicitCount(spec: ArpeggioSpec): number {
  if (spec.order?.length) return Math.min(ARPEGGIO_MAX_ATTACKS, spec.order.length);
  const fallback = spec.mode === 'd' ? 5 : spec.mode === 'l' ? 6 : 4;
  const base = spec.explicitSpan ? Math.max(1, spec.span) : fallback;
  const obbligato = spec.random && spec.obbligato !== undefined ? Math.min(ARPEGGIO_MAX_ATTACKS, spec.obbligato + 1) : 0;
  return Math.max(1, Math.min(ARPEGGIO_MAX_ATTACKS, Math.max(base, obbligato)));
}

/** One cycle of the order: up, down or looped up–down. */
export function arpeggioBase(spec: ArpeggioSpec, count?: number): number[] {
  if (spec.order) {
    const order = [...spec.order];
    // Looped written order: up the order, then back down without repeating the ends.
    return spec.mode === 'l' ? [...order, ...order.slice(1, -1).reverse()] : order;
  }
  const length = count ?? spec.span + 1;
  const up = Array.from({ length: Math.max(1, length) }, (_, index) => index);
  if (spec.mode === 's') return up;
  if (spec.mode === 'd') return up.reverse();
  return [...up, ...up.slice(1, -1).reverse()];
}

/** Deterministic stream for random tones: no Math.random, stable for a seed and position. */
export function arpeggioDraw(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/** Number of sixteenth-note attacks across a chord gate at a tempo (no explicit gate). */
export function arpeggioAttacks(gate: number, bpm: number): number {
  const step = 60 / bpm / 4;
  return Math.max(1, Math.min(ARPEGGIO_MAX_ATTACKS, Math.round(gate / step)));
}

/** The chord-tone index played by every attack of one chord. */
export function arpeggioPlan(spec: ArpeggioSpec, gate: number, bpm: number, draw: () => number, explicitGate = false): number[] {
  const count = explicitGate ? arpeggioExplicitCount(spec) : undefined;
  const attacks = count ?? arpeggioAttacks(gate, bpm);
  // A written order keeps its own pitch sequence; an explicit count without an
  // order uses exactly that many chord-tone positions. Random attacks keep the
  // span-based cycle for their obbligato prefix.
  const base = spec.random ? arpeggioBase(spec) : arpeggioBase(spec, count);
  const plan: number[] = [];
  for (let i = 0; i < attacks; i++) {
    const fixed = !spec.random || (spec.obbligato !== undefined && i < spec.obbligato);
    plan.push(fixed ? base[i % base.length] : Math.floor(draw() * (spec.span + 1)));
  }
  return plan;
}

/** The arpeggio operator under the caret, for the header envelope preview. */
export function arpeggioAt(source: string, cursor: number): { spec: ArpeggioSpec; from: number; to: number } | undefined {
  const start = source.lastIndexOf('\n', Math.max(0, cursor - 1)) + 1;
  const end = source.indexOf('\n', cursor);
  const stop = end < 0 ? source.length : end;
  const line = source.slice(start, stop);
  for (const match of line.matchAll(/'arp[a-z0-9?]*/gi)) {
    const from = start + match.index!;
    const to = from + match[0].length;
    if (cursor < from || cursor > to) continue;
    try {
      const { spec, end: parsed } = readArpeggio(match[0].slice(1));
      if (parsed === match[0].length - 1) return { spec, from, to };
    } catch {
      return undefined;
    }
  }
  return undefined;
}

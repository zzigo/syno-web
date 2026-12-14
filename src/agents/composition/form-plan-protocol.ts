// SPDX-License-Identifier: 0BSD
// The first stage of Development: conjecture the macroformal curve before writing
// notes. The model returns data only; the host validates it, normalises it to the
// current span and stores it as the ghost. A failure falls back to the host
// conjecture, so the music never waits for a perfect plan.
import {compile} from '../../core/parser';
import type {FormPlan, FormPlanSection} from '../../core/form-plan';

const ROLES = new Set(['state', 'deviate', 'saturate', 'reset']);

export function formPlanMessages(source: string, seed: number, model = '') {
  const score = compile(source, seed);
  const compact = /smollm/i.test(model);
  return [
    {role: 'system' as const, content: `You are the formal planner of an agentic syNo score. Return ONLY one JSON object, no notes, no code, no markdown:
{"style":{"apollonian":0.0},"sections":[{"name":"exposition","role":"state","dur":4,"density":2,"register":0,"tutti":false,"silence":0,"tension":0.3,"complexity":{"spectral":3,"rhythmic":3,"organological":1,"spatial":2}}],"micro":{"grid":0.5,"talea":"x . X _","ornament":"accent","drift":0.25}}
Rules: 2-8 sections; durations sum to the score span (${score.duration.toFixed(2)} s); one state, one deviate, one saturate (a tutti) and one reset; a strategic silence; tension rises to the saturation and falls at the reset; each section names target complexity spectral/rhythmic/organological/spatial 0–10; style.apollonian 0 is irregular/baroque, 1 is geometric/Apollonian. The plan is a memory, not a gate: a human &() may revise it. ${compact ? 'Keep it short.' : 'Use the laws: variation, deviation, saturation/reset, information, order→entropy→order, silence, articulation, mass.'}`},
    {role: 'user' as const, content: `Span ${score.duration.toFixed(2)} s · ${score.events.length} events · ${score.sections?.length ?? 0} written section(s).\nConjecture the attack form: macro sections and micro grid/talea. Return the JSON only.`},
  ];
}

export function parseFormPlan(text: string, duration: number): FormPlan | undefined {
  const clean = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  let value: unknown;
  try { value = JSON.parse(clean); } catch { return undefined; }
  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined;
  const record = value as {style?: {apollonian?: unknown}; sections?: unknown; micro?: unknown};
  if (!Array.isArray(record.sections) || record.sections.length < 2 || record.sections.length > 9) return undefined;
  const raw = record.sections.map(item => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return undefined;
    const s = item as Record<string, unknown>;
    const name = typeof s.name === 'string' ? s.name.trim().slice(0, 24) : '';
    const role = typeof s.role === 'string' && ROLES.has(s.role) ? s.role as FormPlanSection['role'] : 'state';
    const dur = Number(s.dur);
    const density = Number(s.density);
    const register = Number(s.register);
    const tension = Number(s.tension);
    if (!name || !Number.isFinite(dur) || dur <= 0 || !Number.isFinite(density) || !Number.isFinite(register) || !Number.isFinite(tension)) return undefined;
    const complexityRaw = s.complexity && typeof s.complexity === 'object' ? s.complexity as Record<string, unknown> : {};
    const c = (key: string, fallback: number) => Math.max(0, Math.min(10, Number(complexityRaw[key]) || fallback));
    return {
      name, role, dur,
      density: Math.max(0, Math.min(9, density)),
      register: Math.max(-2, Math.min(2, register)),
      tutti: s.tutti === true || s.tutti === 1,
      silence: Math.max(0, Math.min(2, Number(s.silence) || 0)),
      tension: Math.max(0, Math.min(1, tension)),
      complexity: {
        spectral: c('spectral', 3), rhythmic: c('rhythmic', 3),
        organological: c('organological', 1), spatial: c('spatial', 2),
      },
    };
  });
  if (raw.some(item => !item)) return undefined;
  const sections = raw as NonNullable<typeof raw[number]>[];
  const total = sections.reduce((sum, s) => sum + s.dur, 0);
  if (!(total > 0)) return undefined;
  const span = Math.max(.5, Number.isFinite(duration) && duration > 0 ? duration : total);
  let cursor = 0;
  const scaled: FormPlanSection[] = sections.map(s => {
    const from = cursor;
    const width = span * s.dur / total;
    cursor = Math.min(span, from + width);
    return {name: s.name, role: s.role, from, to: cursor, density: s.density, register: s.register, tutti: s.tutti, silence: s.silence, tension: s.tension, complexity: s.complexity};
  });
  const microRaw = record.micro && typeof record.micro === 'object' ? record.micro as Record<string, unknown> : {};
  const apollonian = Number(record.style?.apollonian);
  return {
    version: 1,
    apollonian: Number.isFinite(apollonian) ? Math.max(0, Math.min(1, apollonian)) : .5,
    duration: span,
    sections: scaled,
    micro: {
      grid: Math.max(.05, Math.min(2, Number(microRaw.grid) || .5)),
      talea: typeof microRaw.talea === 'string' ? microRaw.talea.slice(0, 32) : 'x . X _',
      ornament: typeof microRaw.ornament === 'string' ? microRaw.ornament.slice(0, 24) : 'accent',
      drift: Math.max(0, Math.min(1, Number(microRaw.drift) || .25)),
    },
    source: 'model',
  };
}

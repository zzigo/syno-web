import { compile, eventData } from '../../core/parser';
import { compactDomainNumbers } from '../../core/agent-numbers';
import { audibleIdentity } from '../../core/audible-identity';
import { accretionCapacity, accretionLevels, THREE_LAWS } from '../../core/accretion';
import { filterHz } from '../../audio/effects';
import { weightBrief, type MutationRegion } from '../../core/mutation';
import type { FormPlan } from '../../core/form-plan';
import {catalogue} from '../../core/combinatorics';
import { analyzeCompiledScore, type ComplexityProfile, type ComplexityVector } from '../context/score-analysis';
import { capabilitiesForStage, TIMING_RULES } from '../context/capabilities';
import { buildHydraContext } from '../context/hydra';
import {
  chooseNextDevelopment,
  STAGE_NAMES,
  type DevelopmentOperation,
  type DevelopmentPlanDecision,
  type GenealogyEntry,
} from '../development/stages';

const VALID_OPERATIONS = new Set<DevelopmentOperation>([
  'append',
  'differentiate',
  'process',
  'develop',
  'branch',
  'recall',
  'suspend',
  'extend',
  'visual',
  'lyric',
  'slot',
]);

const SLOT_HINTS: Record<string, string> = {
  time: "Return ONLY a duration/rhythm value WITHOUT leading ': seconds (0.5, 2), figure (n4, n8, n3 triplet, n5 quintuplet, n7 septuplet, b2), path (0.2>1.2), random (?[0.2:1.5]), Euclidean ([5, 8]), or Talea ([(x x. X ? _)]'n8).",
  freq: 'Return ONLY a pitch/frequency target WITHOUT wave letter: Hz (220, 440>880), clef list ([n c4 e4 g4], [n4 c e g], [m 60 64 67], [n1 3 5], or chords [c/d fm7]), or random (?[110:440]).',
  volume: "Return ONLY an intensity value WITHOUT leading v: 0..9, ramp (0>6'4), list ([4 1 3 0]), or GEN ref (4[env]).",
  filter: "Return ONLY a filter value WITHOUT leading f/fh/fb: 0..9 or Hz (20..20000), ramp (2>8'4), list ([400 900 1800]), or vowels ([a e i o u]).",
  pan: "Return ONLY stereo pan WITHOUT leading p: -1..1, sweep (-0.8>0.8'4), random (?[-1:1]), or list ([-0.7 0.7]).",
  delay: "Return ONLY delay time WITHOUT leading d: 0.001..9 or sweep (0.12>0.38'4).",
  reverb: 'Return ONLY reverb WITHOUT leading r: 0..9 or [mix, roomSeconds] e.g. [4, 6].',
  index: "Return ONLY FM index WITHOUT leading i: 0..20, ramp (1>8'4), or GEN ref (6[bite]).",
  chop: 'Return ONLY chopper rate WITHOUT leading h: 0..9, ramp (1>6), or list ([1 4 2]).',
  wet: "Return ONLY vocoder wet/dry mix WITHOUT leading w: 0..9 or ramp (2>8'4).",
};

/** The control letter already written before the slot; it must not be repeated in the value. */
const SLOT_OPS: Record<string, string> = {
  time: "'",
  volume: 'v',
  filter: 'f',
  pan: 'p',
  delay: 'd',
  reverb: 'r',
  index: 'i',
  chop: 'h',
  wet: 'w',
};

/** Short, precise expectation used in rejection feedback (the long hint stays in the scope). */
const SLOT_EXPECT: Record<string, string> = {
  time: 'seconds, n4/b2, a path or a list',
  freq: 'Hz, a pitch list or a chord',
  volume: '0..9, a ramp or a list',
  filter: '0..9, Hz, a ramp or vowels [a e i o u]',
  pan: '-1..1, a sweep or a list',
  delay: '0.001..9 seconds or a sweep',
  reverb: '0..9 or [mix, roomSeconds]',
  index: '0..20, a ramp or a GEN reference',
  chop: '0..9, a ramp or a list',
  wet: '0..9 or a ramp',
};

/**
 * A slot receives the value only — never the control letter, a whole sound, or a bare
 * vowel that the parser would read as a modifier. The coercion is deliberately small:
 * it repairs the two mistakes models make most often and leaves every real error visible.
 */
export function normalizeSlotToken(target: string, raw: string): string {
  let token = raw.trim().replace(/^`+|`+$/g, '').trim();
  const op = SLOT_OPS[target];
  if (op === "'" && token.startsWith("'")) token = token.slice(1).trim();
  else if (op && op !== "'" && token.startsWith(op)) {
    token = /^f[hb]/.test(token) ? token.slice(2).trim() : token.slice(1).trim();
  }
  // A frequency slot already owns the wave letter; a model often repeats it.
  if (target === 'freq' && /^[staq](?=\d)/.test(token)) token = token.slice(1).trim();
  // `f[a e i o u]` is the vowel form; a lone `a` is parsed as a modifier, so bracket it.
  if (target === 'filter' && /^[aeiou](?:[\s,]+[aeiou])*$/i.test(token)) {
    token = `[${token.replace(/,/g, ' ')}]`;
  }
  return token;
}

function extractHydraBody(code: string): string | undefined {
  const m = code.match(/\bh(?:&\[[^\]]*\])?\[/);
  if (!m || m.index === undefined) return undefined;
  let depth = 1;
  let i = m.index + m[0].length;
  const start = i;
  for (; i < code.length; i++) {
    if (code[i] === '[') depth++;
    else if (code[i] === ']' && --depth === 0) return code.slice(start, i).trim();
  }
  return undefined;
}

export interface DevelopmentProposal {
  operation: DevelopmentOperation;
  intent: string;
  code: string;
  section?: string;
  capabilities?: string[];
}

export interface DevelopmentResultOk {
  ok: true;
  source: string;
  addedEvents: number;
  expressions: number;
  decision: DevelopmentPlanDecision;
  proposal: DevelopmentProposal;
  beforeVector: ComplexityVector;
  afterVector: ComplexityVector;
  summary: string;
}

export interface DevelopmentResultErr {
  ok: false;
  error: string;
  decision?: DevelopmentPlanDecision;
}

export type DevelopmentResult = DevelopmentResultOk | DevelopmentResultErr;

const ALLOWED_KEYS = new Set(['operation', 'intent', 'code', 'section', 'capabilities']);

export function developmentProtocolError(text: string): string | undefined {
  const first = text.match(/^\s*\{\s*"((?:[^"\\]|\\.)*)"\s*:/);
  if (!first) return undefined;
  let key: string;
  try {
    key = JSON.parse('"' + first[1] + '"');
  } catch {
    return undefined;
  }
  if (!ALLOWED_KEYS.has(key)) {
    return `Expected {"operation":"...","intent":"...","code":"..."}; received key "${key.slice(0, 60)}".`;
  }
  return undefined;
}

export function parseDevelopmentProposal(text: string): DevelopmentProposal | undefined {
  let clean = text.trim();
  const fence = clean.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence) clean = fence[1].trim();
  try {
    const obj = JSON.parse(clean) as Record<string, unknown>;
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return undefined;
    const op = typeof obj.operation === 'string' ? obj.operation.trim().toLowerCase() : '';
    const code = typeof obj.code === 'string' ? obj.code.trim() : '';
    if (!VALID_OPERATIONS.has(op as DevelopmentOperation) || !code) return undefined;
    return {
      operation: op as DevelopmentOperation,
      intent: typeof obj.intent === 'string' && obj.intent.trim() ? obj.intent.trim() : op,
      code,
      ...(typeof obj.section === 'string' && obj.section.trim()
        ? { section: obj.section.trim().replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 40) }
        : {}),
      ...(Array.isArray(obj.capabilities)
        ? { capabilities: obj.capabilities.filter((c): c is string => typeof c === 'string') }
        : {}),
    };
  } catch {
    return undefined;
  }
}

export function assembleDevelopmentMessages(
  source: string,
  region: MutationRegion,
  seed: number,
  profile: ComplexityProfile,
  history: GenealogyEntry[],
  lastRejection = '',
  model = '',
  limit = 12,
  formPlan?: FormPlan
): { messages: { role: 'system' | 'user'; content: string }[]; decision: DevelopmentPlanDecision } {
  const analysis = analyzeCompiledScore(source, region, seed);
  const decision = chooseNextDevelopment(analysis, profile, history, analysis.score.hasHydra, region);
  const levels = accretionLevels(source, region, seed);
  const capBefore = accretionCapacity(source, region, seed, limit);
  const remaining = Math.max(1, capBefore.limit - capBefore.expressions);
  const compact = /smollm/i.test(model);

  const relevantCaps = capabilitiesForStage(decision.stage, decision.operation)
    .slice(0, compact ? 2 : 5)
    .map(c => `- [${c.id}] (${c.category}, stage ${c.stage}): ${c.syntax}\n  ex: ${c.example}\n  effects: ${c.musicalEffects.join(', ')}`)
    .join('\n');

  const hydraBlock =
    analysis.score.hasHydra || decision.operation === 'visual'
      ? `\n${buildHydraContext(false)}\n`
      : '';

  const isMacroOp = ['branch', 'extend', 'recall', 'suspend'].includes(decision.operation);
  const directiveRule = region.directive ? `\nINLINE FINE-TUNING DIRECTIVE: "${region.directive}" (prioritize this user creative direction).` : '';
  const isSoundFreeLocus =
    region.target === 'free' &&
    !!region.locus &&
    analysis.score.eventCount > 0 &&
    source.slice(region.from, region.locus.from).trim().length > 0 &&
    !source.slice(region.from, region.to).includes('\n') &&
    source.slice(region.locus.from, region.locus.to).startsWith('&');

  const sectionCountRule =
    region.maxExpressions !== undefined && !region.interval
      ? `Write EXACTLY ${remaining} distinct sound expression(s) separated by newlines (do NOT exceed ${remaining} expressions).`
      : `Write 1 to ${Math.min(2, remaining)} sound expression(s) (${remaining} remaining of ${capBefore.limit} limit).`;

  const scopeRule =
    decision.operation === 'lyric'
      ? `SCOPE: Return ONLY plain spoken lyric words in "code" (NO [ ] brackets, NO l[...] wrapper, NO syNo syntax, 1–320 characters).${region.seedText ? ` Preserve or seamlessly continue from seed words: "${region.seedText}".` : ''}${directiveRule}`
      : decision.operation === 'slot'
        ? `SCOPE: Realize ONLY the "${region.target}" parameter locus (${region.locus ? source.slice(region.locus.from, region.locus.to) : '&'}) inside expression \`${source.slice(region.from, region.to)}\`. ${SLOT_HINTS[region.target ?? 'time'] ?? ''}${directiveRule}`
        : decision.operation === 'visual'
          ? `SCOPE: Return ONLY a top-level !vh h[...] statement. Preserve 100% of musical audio events. NEVER place h[...] inside parentheses.${directiveRule}`
          : region.target === 'section'
            ? `SCOPE: Return syNo code to insert inside section ${region.sectionName ? `";${region.sectionName}"` : 'current section'} without writing ";" section headers or "&" markers. ${sectionCountRule} Built-in drum atoms inside s[...] are bd, sd, hh, oh, cp, rim, lt, ht, cy (e.g. s[bd ~ sd ~]'n4v1.5); pads use chords or sustained oscillators with reverb (e.g. t[c3 g3 bb3 d4]'pad'2v0.9f5r4). Levels v${levels.min.toFixed(2)}..${levels.max.toFixed(2)}.${directiveRule}`
            : isMacroOp
              ? `SCOPE: Return syNo code for a new macroform section (";${decision.operation}" will be placed at score level by host). Total score duration must stay <= 120s.${region.seedText ? ` Section label seed: "${region.seedText}".` : ''}${directiveRule}`
              : isSoundFreeLocus
                ? `SCOPE: Mutate sound \`${source.slice(region.from, region.to)}\` by returning syNo modifiers (e.g. :s110i4f[a e o]r3) or a complementary layer to replace \`${source.slice(region.locus!.from, region.locus!.to)}\`.${directiveRule}`
                : `SCOPE: Return syNo code inserted INSIDE the existing ${analysis.score.duration}s region without altering earlier events or total duration (${analysis.score.duration}s). ${sectionCountRule} New levels v${levels.min.toFixed(2)}..${levels.max.toFixed(2)} (aim v${levels.suggested.map(v => v.toFixed(2)).join('..')}).${directiveRule}`;

  const slotTarget = !!region.target && region.target in SLOT_OPS;
  const firstHz = analysis.eventsSummary.find(event => event.wave !== 'n')?.hz ?? 220;
  const hasSample = /\[\s*((?:github:)?[A-Za-z][\w.-]*\/[\w.-]+)\s+[\w.-]+\s*\]/.test(source);
  const menu = compact ? [] : catalogue({hz: firstHz, gate: "'1"}, source)
    .filter(entry => entry.valid && !entry.used && entry.level >= 2 && entry.level <= 3 && (!entry.requires || hasSample))
    .slice(0, 8);
  const menuRule = menu.length
    ? `\nTIMBRE MENU (compiled cells from the current score state; use one or compose): ${menu.map(entry => `${entry.id}: ${entry.syntax}`).join(' | ')}`
    : '';
  const multiRule = compact
    ? '\nGROW: a new section must grow the form AND at least two non-formal dimensions (spectral, rhythmic, organological, spatial); a plain note is not enough.'
    : '\nMULTI-DIMENSION GROWTH: a macroformal branch/extend/recall must grow the form AND at least two non-formal dimensions: spectral (FM/filter/timbre), rhythmic (talea/onsets/durations), organological (feedback/bus/resonator), spatial (pan/room). A new plain note is not enough; add timbre/FM, a talea, feedback/a bus, or spatial motion.';
  const ghostRule = formPlan
    ? `\nFORM GHOST (host conjecture, not a gate): ${formPlan.sections.map(section => `${section.from.toFixed(1)}–${section.to.toFixed(1)} s ${section.name} (density ${section.density}, tension ${section.tension.toFixed(2)}${section.tutti ? ', tutti' : ''}${section.silence ? ', silence' : ''}${section.complexity ? `, complexity S${section.complexity.spectral}/R${section.complexity.rhythmic}/O${section.complexity.organological}/Sp${section.complexity.spatial}` : ''})`).join('; ')}. Realize the current step inside this curve; do not overwrite earlier sections. A new human &() may revise it.`
    : '';
  const weightRule = region.weightLevel
    ? compact
      ? `
WEIGHT &${region.weightLevel} (${Math.round((region.weightLevel / 9) * 100)}%): ${slotTarget ? 'move this value' : 'grow form and behaviour'} by that fraction.`
      : `
${weightBrief(region.weightLevel, slotTarget?'slot':'form')}`
    : '';

  const systemPrompt = compact
    ? `syNo composer (Stage ${decision.stage}: ${decision.stageName}, op: ${decision.operation}). Return ONLY JSON {"operation":"${decision.operation}","intent":"short rationale","code":"valid syNo"}.
${scopeRule}${weightRule}${ghostRule}${multiRule}${menuRule}
LAWS: keep making music; correct a rejected proposal; preserve earlier events.
Capabilities:\n${relevantCaps}\n${TIMING_RULES}${hydraBlock}`
    : `syNo — Agentic Composition System (Stage ${decision.stage} · ${decision.stageName} · target: ${decision.focusDimension})
You are a composer of synthetic instruments, temporal structures and audiovisual organisms working in syNo.
Treat the existing score as a genealogy of musical material. Preserve recognizable relationships without relying exclusively on octave transpositions, arpeggios or conventional countermelodies.
Prefer transformations of musical mechanisms over adding redundant voices.
Silence, subtraction, suspension and discontinuity are legitimate compositional operations.

AVAILABLE CAPABILITIES FOR THIS STAGE:
${relevantCaps}

${TIMING_RULES}
TIME: whitespace is parallel. Advance time with onset prefixes (0.5s220), finite group counts ((s220\'0.5)4), measured repeats ((cell)n4 n8 n16), gates and ; sections; never stack the same sound at one onset.
${hydraBlock}
${scopeRule}${weightRule}${ghostRule}${multiRule}${menuRule}
${THREE_LAWS}
Trust the compiled score analysis below instead of guessing durations from raw text.
Output ONLY one valid JSON object:
{"operation":"${decision.operation}","intent":"concise musical purpose","code":"executable syNo code"${isMacroOp ? ',"section":"section_name"' : ''}}
No markdown fences, no prose outside JSON, no JavaScript.`;

  const recentHistory = history
    .slice(-5)
    .map(h => `gen ${h.generation} [${h.operation}/${h.stageName}] ${h.accepted ? 'ADOPTED' : 'REJECTED'}: ${h.intent} (${h.reason})`)
    .join('\n');

  const userPrompt = `Compiled score analysis:
${JSON.stringify({
    score: analysis.score,
    region: analysis.region,
    analysis: analysis.analysis,
    eventsSummary: analysis.eventsSummary.slice(0, compact ? 8 : 20),
  })}
Developmental guidance: ${decision.rationale}
Current region text:
${source.slice(region.from, region.to)}
${recentHistory ? `Recent genealogy:\n${recentHistory}\n` : ''}${lastRejection ? `Correction required (previous rejected): ${lastRejection}\n` : ''}${weightRule ? weightRule.trim() + '\n' : ''}Compose one coherent "${decision.operation}" transformation as JSON.`;

  return {
    decision,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ],
  };
}

export function applyAndEvaluateDevelopment(
  source: string,
  region: MutationRegion,
  proposal: DevelopmentProposal,
  seed: number,
  limit = 12,
  history: GenealogyEntry[] = []
): DevelopmentResult {
  const before = compile(source, seed);
  if (before.diagnostics.length) return { ok: false, error: 'Current score must compile before development.' };

  const beforeAnalysis = analyzeCompiledScore(source, region, seed);
  const decision = chooseNextDevelopment(beforeAnalysis, DEFAULT_ZERO_DEFICIT_HINT, history, beforeAnalysis.score.hasHydra, region);

  if (proposal.operation === 'lyric') {
    const cleanText = proposal.code
      .trim()
      .replace(/^l_?\[([\s\S]*)\]$/i, '$1')
      .replace(/[\[\]]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (!cleanText || cleanText.length > 450) {
      return { ok: false, error: 'Write 1–450 characters of spoken lyric text.' };
    }
    let candidate = '';
    if (region.locus) {
      const beforeLocus = source.slice(region.from, region.locus.from);
      if (beforeLocus === 'l' || beforeLocus === 'l_') {
        candidate = source.slice(0, region.locus.from) + `[${cleanText}]` + source.slice(region.locus.to);
      } else if (source[region.locus.from - 1] === ']') {
        const openIdx = source.indexOf('[', region.from);
        const existing = openIdx >= 0 ? source.slice(openIdx + 1, region.locus.from - 1).trim() : '';
        const merged =
          existing && cleanText.toLowerCase().startsWith(existing.toLowerCase())
            ? cleanText
            : existing
              ? `${existing} ${cleanText}`
              : cleanText;
        candidate = source.slice(0, openIdx + 1) + merged + source.slice(region.locus.from - 1, region.locus.from) + source.slice(region.locus.to);
      } else {
        const openIdx = source.indexOf('[', region.from);
        const seedBefore = openIdx >= 0 ? source.slice(openIdx + 1, region.locus.from).trim() : '';
        const body =
          seedBefore && cleanText.toLowerCase().startsWith(seedBefore.toLowerCase())
            ? cleanText
            : seedBefore
              ? `${seedBefore} ${cleanText}`
              : cleanText;
        candidate = source.slice(0, openIdx + 1) + body + source.slice(region.locus.to);
      }
    } else {
      candidate = `${source.trimEnd()}\nl_[${cleanText}]'${Math.min(12, Math.max(2, Math.round(cleanText.split(/\s+/).length * 0.45)))}\n`;
    }

    if (candidate.length > 64000) return { ok: false, error: 'Score exceeded 64000 characters.' };
    const after = compile(candidate, seed);
    if (after.diagnostics.length) return { ok: false, error: after.diagnostics[0].message };
    if (after.events.length > 512 || after.duration > 120) {
      return { ok: false, error: 'Score exceeded 512 events or 120-second budget.' };
    }
    const prevLyrics = before.events.filter(e => e.from === region.from && e.lyrics).map(e => e.lyrics!.text).join('|');
    const nextLyrics = after.events.filter(e => e.from === region.from && e.lyrics).map(e => e.lyrics!.text).join('|');
    if (!nextLyrics || (region.locus && nextLyrics === prevLyrics)) {
      return { ok: false, error: 'Lyric proposal must produce changed spoken text.' };
    }
    const afterAnalysis = analyzeCompiledScore(candidate, { ...region, to: candidate.length }, seed);
    return {
      ok: true,
      source: candidate,
      addedEvents: Math.max(1, after.events.filter(e => e.lyrics).length),
      expressions: 1,
      decision: { ...decision, operation: 'lyric' },
      proposal,
      beforeVector: beforeAnalysis.analysis.complexityVector,
      afterVector: afterAnalysis.analysis.complexityVector,
      summary: `lyric (Semiosis) · "${cleanText.slice(0, 42)}${cleanText.length > 42 ? '…' : ''}"`,
    };
  }

  const formattedCode = compactDomainNumbers(proposal.code.trim());
  if (!formattedCode || formattedCode.length > 6000) {
    return { ok: false, error: 'Write 1–6000 characters of valid syNo code.' };
  }

  if (proposal.operation === 'slot' && region.locus) {
    const target = region.target ?? 'time';
    const token = normalizeSlotToken(target, formattedCode);
    if (!token) {
      return { ok: false, error: `Expected a syNo value for the "${target}" slot: ${SLOT_EXPECT[target] ?? 'write the value only'}.` };
    }
    const candidate = source.slice(0, region.locus.from) + token + source.slice(region.locus.to);
    if (candidate.length > 64000) return { ok: false, error: 'Score exceeded 64000 characters.' };
    const after = compile(candidate, seed);
    if (after.diagnostics.length) {
      return {
        ok: false,
        error: `${after.diagnostics[0].message} Slot "${target}" received ${JSON.stringify(token)}; expected ${SLOT_EXPECT[target] ?? 'a parameter value'}.`,
      };
    }
    if (!after.events.length || after.events.length > 512 || after.duration > 120) {
      return { ok: false, error: 'Score exceeded 512 events or 120-second budget.' };
    }
    const prevData = eventData(before);
    const nextData = eventData(after);
    if (JSON.stringify(prevData) === JSON.stringify(nextData)) {
      return { ok: false, error: `Slot "${target}" received ${JSON.stringify(token)} but changed no musical event; write a different value.` };
    }
    const afterAnalysis = analyzeCompiledScore(candidate, { ...region, to: region.from + (candidate.length - source.length) + (region.to - region.from) }, seed);
    return {
      ok: true,
      source: candidate,
      addedEvents: after.events.length,
      expressions: 1,
      decision: { ...decision, operation: 'slot' },
      proposal,
      beforeVector: beforeAnalysis.analysis.complexityVector,
      afterVector: afterAnalysis.analysis.complexityVector,
      summary: `${region.target ?? 'slot'} (${STAGE_NAMES[decision.stage]}) · ${token.slice(0, 28)}`,
    };
  }

  let candidate = '';
  let updatedRegionTo = region.to;
  let targetedRewrite = false;

  if (proposal.operation === 'visual') {
    // Reject unauthorized external media capture unless already authorized in source
    if (/\binit(?:Cam|Screen|Image|Video)\s*\(/i.test(formattedCode) && !/\binit(?:Cam|Screen|Image|Video)\s*\(/i.test(source)) {
      return { ok: false, error: 'Agents may not activate camera, screen, image or video inputs without explicit score permission.' };
    }
    if (!/\bh(?:&\[[^\]]*\])?\[/.test(formattedCode)) {
      return { ok: false, error: 'Visual operation requires a top-level h[...] cue.' };
    }
    if (region.target === 'hydra' && region.locus) {
      const inner = extractHydraBody(formattedCode);
      if (!inner) return { ok: false, error: 'Close the Hydra chain with ].' };
      const wrapped = region.directive ? `h&[${region.directive}][${inner}]` : `h&[${inner}]`;
      candidate = source.slice(0, region.locus.from) + wrapped + source.slice(region.locus.to);
      if (candidate === source) return { ok: false, error: 'Hydra visual proposal must modify the visual chain.' };
      targetedRewrite = true;
    } else {
      const visualLine = formattedCode.includes('!vh') ? formattedCode : `!vh ${formattedCode}`;
      const existingHydra = before.hydra?.at(-1);
      if (existingHydra) {
        candidate = source.slice(0, existingHydra.from) + formattedCode.replace(/^!vh\s*/, '') + source.slice(existingHydra.to);
      } else {
        candidate = `${source.trimEnd()}\n${visualLine}\n`;
      }
    }
  } else if (['branch', 'extend', 'recall', 'suspend'].includes(proposal.operation)) {
    const rawSec = (region.seedText || proposal.section || proposal.operation).replace(/[^A-Za-z0-9_-]/g, '');
    const secName = /^[A-Za-z_]/.test(rawSec) ? rawSec : `${proposal.operation}_${history.length + 1}`;
    const hasExplicitSection = /^\s*;/.test(formattedCode);
    const block = hasExplicitSection ? formattedCode : `;${secName}\n${formattedCode}`;
    if (region.target === 'form' && region.locus) {
      if (region.directive) {
        candidate = source.slice(0, region.locus.from) + block + source.slice(region.locus.to);
      } else {
        candidate = source.slice(0, region.locus.from) + block + '\n' + source.slice(region.locus.from);
      }
      targetedRewrite = true;
    } else {
      candidate = `${source.trimEnd()}\n${block}\n`;
    }
  } else if (region.target === 'section') {
    const cleanBody = formattedCode.replace(/^\s*;[^\n]*\n?/, '').trim();
    if (!cleanBody) return { ok: false, error: 'Write sound expressions for this section.' };
    const prefix = source.slice(0, region.to).replace(/[ \t]+$/, '');
    const insert = (prefix.endsWith('\n') ? '' : '\n') + cleanBody + '\n';
    candidate = prefix + insert + source.slice(region.to);
    updatedRegionTo = prefix.length + insert.length;
    targetedRewrite = true;
  } else if (region.target === 'free' && region.locus && !source.slice(region.from, region.locus.from).includes('(') && source.slice(region.locus.from, region.locus.to).startsWith('&') && region.locus.from > region.from) {
    // Sound-level trailing & mutation (e.g. s220'1&[turn into FM bell])
    const isModifier = /^[:vpfhrdiw'e]/.test(formattedCode);
    const replacement = isModifier ? formattedCode : ' ' + formattedCode;
    candidate = source.slice(0, region.locus.from) + replacement + source.slice(region.locus.to);
    updatedRegionTo = region.to + replacement.length - (region.locus.to - region.locus.from);
    targetedRewrite = true;
  } else {
    const insert = '\n' + formattedCode + '\n';
    candidate = source.slice(0, region.to) + insert + source.slice(region.to);
    updatedRegionTo = region.to + insert.length;
  }

  if (candidate.length > 64000) return { ok: false, error: 'Score exceeded 64000 characters.' };

  const after = compile(candidate, seed);
  if (after.diagnostics.length) return { ok: false, error: after.diagnostics[0].message };
  if (after.events.length > 512 || after.duration > 120) {
    return { ok: false, error: 'Score exceeded 512 events or 120-second budget.' };
  }
  if (after.feedback.length < before.feedback.length) {
    return { ok: false, error: 'Preserve all existing feedback circuits.' };
  }

  // Verify existing events are preserved intact (for targeted mid-score rewrites, events up to the insertion boundary remain intact)
  const prevData = eventData(before);
  const nextData = eventData(after);
  const byId = new Map(after.events.map((e, i) => [e.id, i]));
  const immutabilityBoundary =
    region.target === 'section' ? region.to : targetedRewrite && region.locus ? region.locus.from : Infinity;
  for (let i = 0; i < before.events.length; i++) {
    if (targetedRewrite && before.events[i].to > immutabilityBoundary) continue;
    const idx = byId.get(before.events[i].id);
    if (idx === undefined || JSON.stringify(prevData[i]) !== JSON.stringify(nextData[idx])) {
      return { ok: false, error: 'Earlier musical events, effects and timing must remain intact.' };
    }
  }

  const prevIds = new Set(before.events.map(e => e.id));
  const addedEvents = after.events.filter(e => !prevIds.has(e.id));
  const updatedRegion: MutationRegion = { ...region, to: updatedRegionTo };
  const isRegionMutation = !targetedRewrite && ['append', 'differentiate', 'develop', 'process'].includes(proposal.operation);

  if (isRegionMutation) {
    if (Math.abs(after.duration - before.duration) > 1e-8) {
      return { ok: false, error: `Keep loop duration ${before.duration}s for in-region operations (got ${after.duration}s). Check cell durations in [...].` };
    }
  }
  if (isRegionMutation || region.target === 'section') {
    const capacity = accretionCapacity(candidate, updatedRegion, seed, limit);
    if (capacity.expressions > capacity.limit) {
      return { ok: false, error: `Growth reached its ${capacity.limit}-expression limit (got ${capacity.expressions}).` };
    }
  }

  if (proposal.operation === 'visual') {
    if (JSON.stringify(prevData) !== JSON.stringify(nextData)) {
      return { ok: false, error: 'Visual operation must not alter audio event data.' };
    }
    if ((after.hydra?.length ?? 0) === 0) {
      return { ok: false, error: 'Visual operation produced no active Hydra cue.' };
    }
  } else {
    // Audible & Musical Critic checks
    const knownIdentities = new Set(before.events.map((e, i) => audibleIdentity(e, prevData[i])));
    let hasNovelIdentity = false;
    for (let i = 0; i < after.events.length; i++) {
      const ev = after.events[i];
      if (prevIds.has(ev.id)) continue;
      const key = audibleIdentity(ev, nextData[i]);
      if (!knownIdentities.has(key)) {
        hasNovelIdentity = true;
        knownIdentities.add(key);
      }
    }
    if (!addedEvents.length || (!hasNovelIdentity && proposal.operation !== 'suspend')) {
      return { ok: false, error: 'Musical critic rejected duplicate or zero-novelty addition; vary topology, rhythm, spectrum or pitch.' };
    }

    if (proposal.operation !== 'suspend') {
      const levels = accretionLevels(source, region, seed);
      const peaks = addedEvents.map(e => {
        if (e.feedbackBus !== undefined && after.feedback[e.feedbackBus]) {
          const fbVol = after.feedback[e.feedbackBus].volume;
          return Math.max(fbVol.start, fbVol.end, ...(fbVol.points?.map(p => p.value) ?? []));
        }
        return Math.max(e.volume.start, e.volume.end, ...(e.volume.points?.map(p => p.value) ?? []));
      });
      if (isRegionMutation && peaks.some(v => v > levels.max)) {
        return { ok: false, error: `New layer level must be at most v${levels.max.toFixed(2)} relative to existing voices.` };
      }
      const audible = addedEvents.map((e, idx) => {
        const cutoff = e.filter ? filterHz(Math.max(e.filter.start, e.filter.end, ...(e.filter.points?.map(p => p.value) ?? [])), 48000) : Infinity;
        return peaks[idx] * (e.wave === 'n' || e.feedbackBus !== undefined ? 1 : Math.min(1, (cutoff / Math.min(e.freq.start, e.freq.end)) ** 2));
      });
      if (!audible.some(v => v >= levels.min)) {
        return { ok: false, error: 'Addition is inaudible (too quiet or filtered below fundamental).' };
      }
    }
  }

  const afterAnalysis = analyzeCompiledScore(candidate, updatedRegion, seed);
  const capCount = accretionCapacity(candidate, updatedRegion, seed, limit);
  const dimensionKeys = Object.keys(beforeAnalysis.analysis.complexityVector) as (keyof ComplexityVector)[];
  const changedDimensions = dimensionKeys.filter(k => Math.abs(afterAnalysis.analysis.complexityVector[k] - beforeAnalysis.analysis.complexityVector[k]) >= .5);
  // A macroformal step must not be only a new section: branch/extend/recall
  // must grow the form and at least two non-formal dimensions (spectrum,
  // rhythm, organology, space). A new plain note is not enough.
  if (['branch', 'extend', 'recall'].includes(proposal.operation)) {
    const grown = (['spectral', 'rhythmic', 'organological', 'spatial'] as const)
      .filter(k => afterAnalysis.analysis.complexityVector[k] - beforeAnalysis.analysis.complexityVector[k] >= .5);
    const formalGrew = afterAnalysis.analysis.complexityVector.formal - beforeAnalysis.analysis.complexityVector.formal >= .5;
    if (!formalGrew || grown.length < 2) {
      return {
        ok: false,
        error: `This section grew ${formalGrew ? 'formally' : 'without formal growth'} but only ${grown.length} other dimension(s)${grown.length ? ` (${grown.join(', ')})` : ''}; a macroformal step must grow the form and at least two of spectral, rhythmic, organological or spatial. Add timbre/FM, a talea, feedback/a bus, or spatial motion.`,
      };
    }
  }
  const deltaSummary = (Object.keys(beforeAnalysis.analysis.complexityVector) as (keyof ComplexityVector)[])
    .map(k => {
      const d = Math.round((afterAnalysis.analysis.complexityVector[k] - beforeAnalysis.analysis.complexityVector[k]) * 10) / 10;
      return d > 0 ? `+${d} ${k}` : '';
    })
    .filter(Boolean)
    .join(', ');

  return {
    ok: true,
    source: candidate,
    addedEvents: addedEvents.length,
    expressions: capCount.expressions,
    decision: { ...decision, operation: proposal.operation },
    proposal,
    beforeVector: beforeAnalysis.analysis.complexityVector,
    afterVector: afterAnalysis.analysis.complexityVector,
    summary: `${proposal.operation} (${STAGE_NAMES[decision.stage]}) · +${addedEvents.length} ev${deltaSummary ? ' · ' + deltaSummary : ''}`,
  };
}

const DEFAULT_ZERO_DEFICIT_HINT: ComplexityProfile = {
  spectral: 8,
  rhythmic: 8,
  organological: 9,
  spatial: 5,
  formal: 9,
  audiovisual: 6,
};

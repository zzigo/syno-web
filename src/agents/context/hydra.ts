import { HYDRA_FUNCTIONS, type HydraKind } from '../../core/hydra-functions';
import { HYDRA_SIGNALS } from '../../core/hydra';

/** Build a compact Hydra manual directly from syNo's whitelisted catalogue and $signal table. 0BSD. */
export function buildHydraContext(allowExternalMedia = false): string {
  const byKind: Record<HydraKind, string[]> = {
    src: [],
    coord: [],
    color: [],
    combine: [],
    combineCoord: [],
  };
  for (const [name, [kind, argc]] of Object.entries(HYDRA_FUNCTIONS)) {
    byKind[kind].push(`${name}(${argc})`);
  }
  const signals = Object.entries(HYDRA_SIGNALS)
    .map(([k, desc]) => `$${k}: ${desc}`)
    .join('; ');

  return [
    'HYDRA VISUALS (Olivia Jack) inside score-level !vh and h[...]:',
    `Sources (arity): ${byKind.src.join(', ')}. Built-in buffer/cube refs: o0, o1, o2, o3, fold.`,
    `Geometry: ${byKind.coord.join(', ')}.`,
    `Color: ${byKind.color.join(', ')}.`,
    `Combine & Modulate: ${[...byKind.combine, ...byKind.combineCoord].join(', ')}.`,
    `Audio-reactive $ signals (plus $name, $name.o, $name.a for named expressions): ${signals}.`,
    'CRITICAL SYNTAX RULE: h[...] is parsed as syNo DATA, NOT JavaScript. NEVER write arrow functions ()=>... or var/let/const.',
    'Use syNo arithmetic directly inside arguments: osc(24 .02 $p).modulate(noise(4+$n*12) $f3*.2).blend(src(o0).scale(1.01) .9).out(o0)',
    'Higher-order audiovisual idioms:',
    '- Anticipation ($a rises 0->1 over 0.5s before onset): osc(20 .1 $a).scale(1+$a*.3).out(o0)',
    '- Visual memory / feedback: src(o0).scale(1.01).rotate(.002).blend(osc(12 .05).kaleid(4) .15).out(o0)',
    '- Spectral transduction ($f0..$f7): osc(40).modulate(noise(5) $f3*.4).saturate(1+$f5).out(o0)',
    allowExternalMedia
      ? 'External media sources s0..s3 are permitted only if already declared.'
      : 'Do NOT emit initCam, initScreen, initImage or initVideo calls.',
  ].join('\n');
}

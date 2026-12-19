/**
 * A score as syNo lines, so PLAY sounds what is written: every note becomes
 * `{t}{head}[m {midi}]'{dur}v{level}` in seconds from the score start. Dynamics set the
 * level (ppp 1 … fff 8) and hairpins ramp it. Instruments with a syNo sampler sound
 * through it; the rest use a sine until the sample library grows.
 */
import type {Score} from './ir';

/** sco library instrument → syNo sound head. shortcut: piano only; add a head here as each sampler lands. */
const HEAD: Record<string, string> = {pno: 'pno', cho: 'choir', choir: 'choir'};
const LEVEL: Record<string, number> = {pppp: 1, ppp: 1, pp: 2, p: 3, mp: 4, mf: 5, f: 6, ff: 7, fff: 8, ffff: 9};
const STEP: Record<string, number> = {c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11};
const fmt = (n: number) => String(Math.round(n * 1000) / 1000);

/** 'C#4' → 61, 'Bb3' → 58; a multiphonic's +/- arrow is ignored. shortcut: written pitch, transposing instruments are not transposed yet. */
export function midiOf(pitch: string): number | undefined {
  const m = pitch.match(/^([a-g])(#|b|n)?(-?\d)/i);
  return m ? 12 * (Number(m[3]) + 1) + STEP[m[1].toLowerCase()] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) : undefined;
}

export function scoToSyno(score: Score): string {
  const lines: string[] = [], level = new Map<string, number>();
  const ramps: {alias: string; a: number; b: number; va: number; vb: number}[] = [];
  let offset = 0;
  for (const system of score.systems) {
    const sounding = system.items.filter(i => (i.shape === 'note' && i.pitch) || (i.shape === 'multi' && i.pitches)).sort((a, b) => a.t0 - b.t0);
    for (const item of sounding) {
      const t = offset + item.t0, alias = item.instrument;
      const lib = score.instruments.find(i => i.alias === alias)?.lib ?? '';
      // A finished ramp leaves its end level; a running one interpolates.
      for (const r of ramps) if (r.alias === alias && t >= r.b) level.set(alias, r.vb);
      if (item.dyn) level.set(alias, LEVEL[item.dyn]);
      let v = level.get(alias) ?? 5;
      const ramp = ramps.find(r => r.alias === alias && t >= r.a && t < r.b);
      if (ramp && !item.dyn) v = Math.round(ramp.va + (ramp.vb - ramp.va) * (t - ramp.a) / (ramp.b - ramp.a));
      if (item.hairpin) {
        const end = offset + (item.hairpin.t1 ?? item.t1 ?? item.t0);
        const vb = item.hairpin.to ? LEVEL[item.hairpin.to] : item.hairpin.niente && item.hairpin.dir === '>' ? 0 : Math.max(0, Math.min(9, v + (item.hairpin.dir === '<' ? 2 : -2)));
        // Dal niente starts from silence.
        const va = item.hairpin.niente && item.hairpin.dir === '<' && !item.dyn ? 0 : v;
        ramps.push({alias, a: t, b: Math.max(end, t + 1e-3), va, vb});
        v = va;
      }
      const dur = Math.max(0.05, (item.t1 ?? item.t0 + 1) - item.t0);
      for (const p of item.pitches ?? [item.pitch!]) {
        const midi = midiOf(p);
        if (midi !== undefined) lines.push(`${fmt(t)}${HEAD[lib] ?? 's'}[m ${midi}]'${fmt(dur)}v${Math.max(1, v)}`);
      }
    }
    offset += system.duration;
  }
  return lines.join('\n');
}


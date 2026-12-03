// SPDX-License-Identifier: 0BSD
import type {CompiledScore} from '../core/types';
import {TRACT_SECTIONS, tractDiameters, vocalTractFrame, type Articulation} from '../core/vocal-tract';
const INK = '#9edbd8', DIM = '#4a5e50', AMBER = '#e9c784', ROSE = '#e8a0b4', CYAN = '#8fe3e0', GREEN = '#b6f29a';
/** !vg · the 44-section vocal tract, didactic: glottis on the left, lips on the right. */
export function drawVocalTract(ctx: CanvasRenderingContext2D, width: number, height: number, score: CompiledScore, time: number, background = false) {
  ctx.clearRect(0, 0, width, height);
  if (!width || !height) return;
  const frame = vocalTractFrame(score.events, time);
  ctx.font = '11px monospace';
  ctx.textAlign = 'center';
  const mid = height * 0.5, half = Math.min(width, height) * 0.26;
  const left = width * 0.10, right = width * 0.90, step = (right - left) / (TRACT_SECTIONS - 1);
  const targets: Articulation = frame ? (vowelArticulationSafe(frame.vowel)) : { tongueIndex: 0.28, tongueDiameter: 0.22, lips: 0.62, velum: 0.05 };
  const d = tractDiameters(targets);
  const max = Math.max(...d), scale = half / Math.max(0.6, max);
  const x = (i: number) => left + i * step;
  const top = (i: number) => mid - d[i] * scale * 0.5;
  const bottom = (i: number) => mid + d[i] * scale * 0.5;
  // The air column between the walls.
  ctx.beginPath();
  ctx.moveTo(x(0), top(0));
  for (let i = 1; i < TRACT_SECTIONS; i++) ctx.lineTo(x(i), top(i));
  for (let i = TRACT_SECTIONS - 1; i >= 0; i--) ctx.lineTo(x(i), bottom(i));
  ctx.closePath();
  ctx.fillStyle = background ? 'rgba(158,219,216,.06)' : 'rgba(158,219,216,.10)';
  ctx.fill();
  // Section walls, coloured by region: glottis amber, tongue rose, lips cyan.
  ctx.lineWidth = 1.1;
  for (let i = 0; i < TRACT_SECTIONS - 1; i++) {
    const tongue = Math.abs(i - (8 + targets.tongueIndex * (TRACT_SECTIONS - 16))) < 8;
    ctx.strokeStyle = i < 4 ? AMBER : i >= TRACT_SECTIONS - 3 ? CYAN : tongue ? ROSE : INK;
    ctx.beginPath(); ctx.moveTo(x(i), top(i)); ctx.lineTo(x(i + 1), top(i + 1)); ctx.moveTo(x(i), bottom(i)); ctx.lineTo(x(i + 1), bottom(i + 1)); ctx.stroke();
  }
  // Every fourth section a faint separator, like the waveguide grid.
  ctx.strokeStyle = DIM;
  for (let i = 4; i < TRACT_SECTIONS; i += 4) { ctx.beginPath(); ctx.moveTo(x(i), top(i)); ctx.lineTo(x(i), bottom(i)); ctx.stroke(); }
  // Velum plate, nose side.
  const velum = x(18), vy = top(18);
  ctx.strokeStyle = GREEN; ctx.beginPath(); ctx.moveTo(velum - step, vy - 10); ctx.lineTo(velum + step, vy - 10); ctx.lineTo(velum + step, vy - 2); ctx.stroke();
  // Labels.
  ctx.fillStyle = '#7f9a8a';
  const labelY = mid + half + 18;
  ctx.fillText('glotis', left + 20, labelY);
  ctx.fillText('lengua', left + (right - left) * (0.25 + targets.tongueIndex * 0.5), labelY + 14);
  ctx.fillText('velo', x(18), labelY - 24);
  ctx.fillText('labios', right - 24, labelY);
  ctx.textAlign = 'left';
  ctx.fillStyle = DIM; ctx.font = '10px monospace';
  ctx.fillText('VOCAL TRACT · ' + TRACT_SECTIONS + ' tubes', 12, 18);
  ctx.fillStyle = INK;
  if (!frame) { ctx.fillText('no y[] voice in this score · add y[a e i]220\'2', 12, 34); return; }
  ctx.fillText(`${frame.vowel.toUpperCase()} · ${frame.vowels.join(' ')} · tongue ${targets.tongueIndex.toFixed(2)} / ${targets.tongueDiameter.toFixed(2)} · lips ${targets.lips.toFixed(2)} · velum ${targets.velum.toFixed(2)}`, 12, 34);
  // The vowel travelling through the event.
  ctx.fillStyle = frame.active ? CYAN : DIM;
  ctx.fillText(frame.active ? `playhead ${(frame.progress * 100).toFixed(0)}%` : 'preview at 0%', 12, 50);
}
function vowelArticulationSafe(vowel: string): Articulation {
  return vowel === 'a' || vowel === 'e' || vowel === 'i' || vowel === 'o' || vowel === 'u'
    ? { a: { tongueIndex: 0.28, tongueDiameter: 0.22, lips: 0.62, velum: 0.05 }, e: { tongueIndex: 0.52, tongueDiameter: 0.45, lips: 0.42, velum: 0.03 }, i: { tongueIndex: 0.86, tongueDiameter: 0.72, lips: 0.22, velum: 0.02 }, o: { tongueIndex: 0.30, tongueDiameter: 0.38, lips: 0.70, velum: 0.04 }, u: { tongueIndex: 0.46, tongueDiameter: 0.52, lips: 0.78, velum: 0.03 } }[vowel]
    : { tongueIndex: 0.28, tongueDiameter: 0.22, lips: 0.62, velum: 0.05 };
}

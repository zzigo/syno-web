/**
 * Cover templates. 'zz' is the house cover (Incursion, 2023): a right-aligned block
 * at the top right in caps — bold title, then composer /yy and the instrumentation in
 * a light weight — and the dedication alone at the bottom right. Nothing else.
 */
import type {ScoreMeta} from './ir';

const SANS = `font-family="Helvetica Neue, Helvetica, Arial, sans-serif"`;
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Break text into lines of at most `max` characters, on word boundaries. */
export function wrap(text: string, max: number): string[] {
  const lines: string[] = [];
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const last = lines.at(-1);
    if (last !== undefined && (last + ' ' + word).length <= max) lines[lines.length - 1] = last + ' ' + word;
    else lines.push(word);
  }
  return lines;
}

/** "2021 - 23" → "23"; "2023" → "23". */
export const shortYear = (year = '') => year.match(/(\d{2})\s*$/)?.[1] ?? '';

export function renderCover(meta: ScoreMeta, W: number, H: number): string {
  if (meta.cover !== 'zz') return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W / 10}mm" height="${H / 10}mm"><rect width="${W}" height="${H}" fill="#fff"/></svg>`;
  const right = W * 0.905, size = H * 0.044, lead = size * 1.2;
  let y = H * 0.135;
  const rows: string[] = [];
  if (meta.title) { rows.push(`<text x="${right}" y="${y}" ${SANS} font-size="${size}" font-weight="700" text-anchor="end">${esc(meta.title.toUpperCase())}</text>`); y += lead; }
  const byline = [meta.composer?.toUpperCase(), shortYear(meta.year) && '/' + shortYear(meta.year)].filter(Boolean).join(' ');
  for (const line of [byline, ...wrap(meta.for ? 'FOR ' + meta.for.toUpperCase() : '', 14)].filter(Boolean)) {
    rows.push(`<text x="${right}" y="${y}" ${SANS} font-size="${size}" font-weight="300" text-anchor="end">${esc(line)}</text>`);
    y += lead;
  }
  if (meta.to) rows.push(`<text x="${right}" y="${H * 0.9}" ${SANS} font-size="${size * 0.62}" font-weight="300" text-anchor="end">to ${esc(meta.to)}</text>`);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W / 10}mm" height="${H / 10}mm"><rect width="${W}" height="${H}" fill="#fff"/>${rows.join('')}</svg>`;
}

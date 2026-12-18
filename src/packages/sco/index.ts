/** Public API of the sco package. Front ends call parseSco; back ends take a Score. */
export type * from './ir';
export {parseSco, midiName, type Realize, type RealizedNote, type ParseOptions} from './parse';
export {renderScore, pageSize, SP, type RenderOptions} from './render-svg';
export {renderCover} from './cover';
export {INSTRUMENTS} from './instruments';
import type {Score} from './ir';
import {renderScore, pageSize, type RenderOptions} from './render-svg';

/** Printable HTML: one SVG per page at true size, for a browser or headless Chrome. */
export function scoreHTML(score: Score, options: RenderOptions = {}): string {
  const [W, H] = pageSize(score);
  const pages = renderScore(score, options).map(svg => `<section>${svg}</section>`).join('');
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${score.meta.title ?? 'score'}</title><style>@page{size:${W / 10}mm ${H / 10}mm;margin:0}html,body{margin:0}section{width:${W / 10}mm;height:${H / 10}mm;page-break-after:always;break-after:page;overflow:hidden}section:last-child{page-break-after:auto;break-after:auto}svg{display:block}</style></head><body>${pages}</body></html>`;
}

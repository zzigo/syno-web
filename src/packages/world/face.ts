// SPDX-License-Identifier: 0BSD
// face[] · articulation channels for a procedural chimera head, on the score clock.
export const FACE_CHANNELS = ['jaw', 'lips', 'spread', 'tongue', 'tonguey', 'velum', 'brow'] as const;
export type FaceChannel = typeof FACE_CHANNELS[number];
export interface FaceSegment { channel: FaceChannel; at: number; from: number; to: number; seconds: number }
export type FaceTimeline = FaceSegment[];
/** Neutral expression: mouth barely open, tongue centred, lips relaxed. */
export const FACE_DEFAULTS: Record<FaceChannel, number> = { jaw: .08, lips: .1, spread: 0, tongue: .3, tonguey: .5, velum: 0, brow: 0 };
const ORDER = [...FACE_CHANNELS].sort((a, b) => b.length - a.length);
/** face[jaw.1'2 lips.3 jaw.6'1.5 tongue.2>0.8'1]: onset (optional), channel, value, a>b ramp, 'seconds. */
export function parseFace(body: string, fail: (message: string) => never): FaceTimeline {
  const read = (re: RegExp) => { const match = body.slice(0).match(re); return match; };
  let p = 0;
  const skip = () => { while (p < body.length && /\s/.test(body[p])) p++; };
  const num = (): number => { skip(); const token = body.slice(p).match(/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)/)?.[0]; if (!token) fail('face[] needs a number, e.g. jaw.4'); const value = Number(token); p += token.length; return value; };
  const segments: FaceTimeline = [];
  let cursor = 0;
  while (true) {
    skip(); if (p >= body.length) break;
    if (segments.length >= 64) fail('face[] accepts at most 64 segments.');
    let at = cursor;
    if (/\d/.test(body[p])) at = num();
    skip();
    const channel = ORDER.find(name => body.startsWith(name, p));
    if (!channel) fail('face[] channels: ' + FACE_CHANNELS.join(', ') + '.');
    p += channel.length;
    const from = num();
    if (from < 0 || from > 1) fail('face[] values are 0–1.');
    let to = from;
    skip();
    if (body[p] === '>') { p++; to = num(); if (to < 0 || to > 1) fail('face[] values are 0–1.'); }
    let seconds = 1;
    skip();
    if (body[p] === "'") { p++; seconds = num(); if (!(seconds > 0)) fail("face[] 'seconds must be positive."); }
    if (at < 0 || at > 1e6) fail('face[] onset is 0–1e6 s.');
    segments.push({ channel, at, from, to, seconds });
    cursor = at + seconds;
  }
  if (!segments.length) fail('face[] needs at least one segment, e.g. jaw.3 lips.2.');
  return segments;
}
/** How long the face timeline runs: the end of its last segment, or its last onset. */
export function facePeriod(segments: FaceTimeline | undefined): number {
  if (!segments?.length) return 0;
  return Math.max(0, ...segments.map(segment => segment.at + segment.seconds));
}
/** Looping expression at a score time: per channel the latest started segment wins,
 *  interpolating to its end and holding after it. */
export function faceState(segments: FaceTimeline | undefined, time: number, period = facePeriod(segments)): Record<FaceChannel, number> {
  const state = { ...FACE_DEFAULTS };
  if (!segments?.length) return state;
  const t = period > 0 ? ((Math.max(0, time) % period) + period) % period : Math.max(0, time);
  for (const channel of FACE_CHANNELS) {
    const started = segments.filter(segment => segment.channel === channel && segment.at <= t).sort((a, b) => a.at - b.at);
    const segment = started.at(-1);
    if (!segment) continue;
    const u = segment.seconds > 0 ? Math.min(1, (t - segment.at) / segment.seconds) : 1;
    state[channel] = segment.from + (segment.to - segment.from) * u;
  }
  return state;
}

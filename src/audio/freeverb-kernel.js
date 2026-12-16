// SPDX-License-Identifier: 0BSD
// Freeverb (Jezar), independently implemented from the published topology.
// Fixed sample counts and one-sample history calibrated against SC FreeVerb2.
// Self-contained for AudioWorklet registration. One bank per output channel.
export function createFreeverbBank(right = false) {
  const spread = right ? 23 : 0;
  const lines = [1116,1188,1277,1356,1422,1491,1557,1617,556,441,341,225]
    .map(length => new Float32Array(length + spread));
  const cursor = new Uint16Array(12), previous = new Float32Array(12);
  const low = new Float32Array(8);
  return (input, room, damp) => {
    const feedback = .7 + .28 * room, pole = .4 * damp;
    let sum = 0;
    for (let i = 0; i < 12; i++) {
      const line = lines[i], at = cursor[i], echo = line[at];
      if (i < 8) {
        low[i] = (1 - pole) * previous[i] + pole * low[i];
        line[at] = input * .015 + feedback * low[i];
        sum += echo;
      } else {
        line[at] = sum + .5 * previous[i];
        sum = echo - sum;
      }
      previous[i] = echo;
      cursor[i] = at + 1 === line.length ? 0 : at + 1;
    }
    return sum;
  };
}

// SPDX-License-Identifier: 0BSD
/** Working picture. The interactive field is this square, not the offline master. */
export const TEXTURE_PREVIEW = 2048;
/** Offline domemaster. 4096 is the ~4000 px render. */
export const TEXTURE_EXPORT = 4096;

/**
 * Cube-face resolution for a square master.
 * The working preview keeps a face at half the master, capped.
 * An offline master uses a full-size face so the fisheye is not a scaled-up cube.
 */
export function domeCubeFace(master: number): number {
  const half = Math.max(64, 2 ** Math.ceil(Math.log2(Math.max(1, master) / 2)));
  if (master >= TEXTURE_EXPORT) return master;
  return Math.min(TEXTURE_PREVIEW / 2, half);
}

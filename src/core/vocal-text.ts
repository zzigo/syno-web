// SPDX-License-Identifier: 0BSD
// y[text] · a crude, honest text→vowel map: the tract sings vowels, not phonemes.
export const VOWELS = 'aeiou';
/** Every word yields its vowel letters in order; a word without vowels yields a. */
export function vowelsFromText(text: string): string[] {
  const vowels: string[] = [];
  for (const word of text.toLowerCase().split(/[^a-z']+/).filter(Boolean)) {
    const found = [...word].filter(char => VOWELS.includes(char));
    if (found.length) vowels.push(...found);
    else vowels.push('a');
    if (vowels.length >= 64) break;
  }
  return vowels.slice(0, 64);
}
/** A written vocal-tract bracket is text when it holds letters beyond the five vowels. */
export function isVocalText(body: string): boolean {
  const letters = body.replace(/[^A-Za-z]/g, '');
  return letters.length > 0 && !/^[aeiouAEIOU]+$/.test(letters);
}

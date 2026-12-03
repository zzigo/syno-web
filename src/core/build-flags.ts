/** Build-time flags: set by Vite `define` (anonymous review build vs identified site). */
declare const __SYNO_ANONYMOUS__: boolean;
export const ANONYMOUS_BUILD = typeof __SYNO_ANONYMOUS__ === 'boolean' ? __SYNO_ANONYMOUS__ : false;
/** The review build carries no credits: worlds drop credits[] and the Library hides the study. */
export const CREDITS_ENABLED = !ANONYMOUS_BUILD;

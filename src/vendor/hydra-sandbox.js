// syNo replacement for hydra-synth/src/lib/sandbox.js (wired in vite.config.ts).
// h[] material is read as data and rebuilt from whitelisted synth methods; nothing is evaluated.
// This also keeps the site's Content-Security-Policy free of 'unsafe-eval'.
export default () => ({
  addToContext() {},
  eval() { throw new Error('syNo reads h[] as data; JavaScript evaluation is disabled.'); }
});

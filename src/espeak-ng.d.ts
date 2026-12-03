// espeak-ng 1.0.2 (GPL-3.0-or-later, loaded as a separate wasm module) ships without types.
declare module 'espeak-ng' {
  type ESpeakModule = {FS:{readFile(path:string,options:{encoding:'utf8'}):string}};
  export default function createESpeak(options:{arguments:string[]}):Promise<ESpeakModule>;
}

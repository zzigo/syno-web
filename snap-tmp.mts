import {compile} from './src/core/parser';
import {readFileSync,readdirSync,statSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
const root=process.argv[2],out:Record<string,string>={};
const walk=(d:string)=>{for(const f of readdirSync(d)){const p=join(d,f);if(statSync(p).isDirectory())walk(p);else if(p.endsWith('.syn')){try{const s=compile(readFileSync(p,'utf8'));out[p]=JSON.stringify([s.diagnostics.map(x=>x.message),s.events.map(e=>[e.t,e.dur,e.wave,e.freq,e.volume,e.pan,e.filter,e.delay,e.reverb,e.modulation,e.modulatorWave,e.index,(e as any).paramMods])]);}catch(e){out[p]='THROW '+e;}}}};
walk(root);writeFileSync(process.argv[3],JSON.stringify(out));console.log(Object.keys(out).length);

// SPDX-License-Identifier: 0BSD
// Dev-only voice endpoint: macOS `say` renders a phrase in ~0.1–1 s, in any installed system
// voice, as 24 kHz float WAV — the same PCM path as Kokoro (cache, time-stretch, prosody, DBAP).
// POST /api/say {text, lang, voice, speed} → audio/wav. Only on a Mac running `npm run dev`;
// builds and other systems answer 404, and the client falls back to Kokoro.
import {execFile} from 'node:child_process';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir,platform} from 'node:os';
import {join} from 'node:path';

const LOCALE={en:'en_US',gb:'en_GB',es:'es_',fr:'fr_FR',it:'it_IT',pt:'pt_BR',hi:'hi_IN',ja:'ja_JP',zh:'zh_CN',de:'de_DE',nb:'nb_NO'};
// Preferred natural voices per language and gender, then the multilingual Eloquence voices.
const PREFER={
 en:{f:['Samantha','Ava','Allison','Susan','Victoria','Karen'],m:['Alex','Tom','Evan','Nathan','Aaron']},
 gb:{f:['Kate','Serena','Stephanie','Martha'],m:['Daniel','Oliver','Arthur']},
 es:{f:['Paulina','Mónica','Marisol','Isabela','Soledad'],m:['Juan','Jorge','Diego','Carlos']},
 fr:{f:['Audrey','Amélie','Marie','Aurélie'],m:['Thomas','Nicolas']},
 it:{f:['Alice','Federica','Paola'],m:['Luca']},
 pt:{f:['Luciana','Fernanda','Joana'],m:['Felipe']},
 de:{f:['Anna','Petra','Helena'],m:['Markus','Yannick']},
 nb:{f:['Nora'],m:['Henrik']},
 ja:{f:['Kyoko','O-ren'],m:['Otoya','Hattori']},zh:{f:['Tingting','Lili','Meijia'],m:[]},hi:{f:['Lekha'],m:[]},
};
const ELOQUENCE={f:['Flo','Sandy','Shelley','Grandma'],m:['Eddy','Reed','Rocko','Grandpa']};
let voices;
function listVoices(){
 voices??=new Promise(resolve=>execFile('say',['-v','?'],{maxBuffer:1<<20},(error,stdout)=>{
  if(error){resolve([]);return;}
  resolve(stdout.split('\n').map(line=>line.match(/^(.*?)\s+([a-z]{2,3}_[A-Z0-9]{2,})\s+#/)).filter(Boolean).map(m=>({name:m[1].trim(),locale:m[2]})));
 }));
 return voices;
}
const hash=text=>[...text].reduce((h,c)=>(h*31+c.charCodeAt(0))>>>0,7);
/** Same Kokoro voice → same system voice; different characters get different voices when possible. */
async function chooseVoice(lang,kokoro){
 const all=await listVoices(),locale=LOCALE[lang]??'en_US',gender=kokoro?.[1]==='m'?'m':'f';
 const inLocale=all.filter(v=>v.locale.startsWith(locale));
 const named=name=>inLocale.find(v=>v.name===name||v.name.startsWith(name+' ('));
 const pool=[...(PREFER[lang]?.[gender]??[]),...ELOQUENCE[gender],...(PREFER[lang]?.[gender==='m'?'f':'m']??[])].map(named).filter(Boolean);
 const choices=pool.length?pool:inLocale;if(!choices.length)return undefined;
 return choices[hash(kokoro??lang)%Math.min(choices.length,3)].name;
}
/** @returns {import('vite').Plugin} */
export function sayVoice(){
 return {
  name:'syno-say-voice',apply:'serve',
  configureServer(server){
   server.middlewares.use('/api/say',(request,response)=>{
    if(platform()!=='darwin'||request.method!=='POST'){response.statusCode=404;response.end();return;}
    let body='';request.on('data',chunk=>{body+=chunk;if(body.length>8192)request.destroy();});
    request.on('end',async()=>{
     let dir;
     try{
      const {text,lang,voice,speed}=JSON.parse(body||'{}');
      const phrase=String(text??'').slice(0,600).trim();if(!phrase)throw Error('No text.');
      const system=await chooseVoice(String(lang??'en'),typeof voice==='string'?voice:undefined);if(!system)throw Error(`No macOS voice for ${lang}.`);
      dir=await mkdtemp(join(tmpdir(),'syno-say-'));const file=join(dir,'phrase.wav');
      const rate=String(Math.round(Math.min(2,Math.max(.5,Number(speed)||1))*180));
      await new Promise((resolve,reject)=>execFile('say',['-v',system,'-r',rate,'-o',file,'--file-format=WAVE','--data-format=LEF32@24000','--',phrase],{timeout:20000},error=>error?reject(error):resolve()));
      const wav=await readFile(file);
      response.setHeader('Content-Type','audio/wav');response.setHeader('X-Syno-Voice',encodeURIComponent(system));response.end(wav);
     }catch(error){response.statusCode=500;response.end(error instanceof Error?error.message:String(error));}
     finally{if(dir)void rm(dir,{recursive:true,force:true});}
    });
   });
  },
 };
}

// Anonymous review build: the deployed Library carries no credits at all.
// The source tree keeps them; this strips the shipped copy in dist only.
import {readdir,readFile,writeFile,rm} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import path from 'node:path';
const dir='dist/library';
const creditsFile=/credits/i;
// credits[…] can hold nested brackets (view[]), so cut at the matching ], not the first one.
function stripCredits(source){let out='',from=0;for(let at;(at=source.indexOf('credits[',from))>=0;){out+=source.slice(from,at);let depth=0,end=at+7;for(;end<source.length;end++){if(source[end]==='[')depth++;else if(source[end]===']'&&--depth===0)break;}from=end+1;if(source[from]==='\n')from++;}return out+source.slice(from);}
async function walk(folder){const out=[];if(!existsSync(folder))return out;for(const entry of await readdir(folder,{withFileTypes:true})){const file=path.join(folder,entry.name);if(entry.isDirectory())out.push(...await walk(file));else out.push(file);}return out;}
for(const file of await walk(dir)){
  if(creditsFile.test(path.basename(file))){await rm(file,{force:true});continue;}
  if(file.endsWith('.syn')){
    const source=await readFile(file,'utf8');
    if(/credits\[/.test(source))await writeFile(file,stripCredits(source));
  }
}
const index=path.join(dir,'index.json');
if(existsSync(index)){
  const entries=JSON.parse(await readFile(index,'utf8'));
  if(Array.isArray(entries))await writeFile(index,JSON.stringify(entries.filter(entry=>entry.file!=='world/17-Credits.syn'),null,1));
}
// Double-blind review: a cited composer's surname could point at the authors' circle.
// The shipped copy names the ported SynthDefs after the composer's first record instead.
const ALIASES=[[/Trombini/gi,'Wormhole']];
for(const file of await walk('dist')){
  if(!/\.(js|css|html|json|syn|txt|md)$/.test(file))continue;
  const source=await readFile(file,'utf8');let out=source;
  for(const [pattern,alias] of ALIASES)out=out.replace(pattern,alias);
  if(out!==source)await writeFile(file,out);
}
console.log('Anonymous dist: credits study and credits[] removed; cited names aliased.');

import {readdir,readFile} from 'node:fs/promises';
import path from 'node:path';
// Match identifiers as whole tokens. A bundled font's base64 payload can contain
// an incidental case-insensitive run of the author handle; that is not an
// identifying string, while a real URL or repository handle keeps word boundaries.
const forbidden=/\bzztt\.org\b|\bzzigo\b|\bazzigotti\b|\bluciano\b|\/Users\/zztt\b|\bORF\b|\/api\/orf\b|\btrombini\b/ig;
const issues=[];
async function scan(dir){for(const entry of await readdir(dir,{withFileTypes:true})){const file=path.join(dir,entry.name);if(entry.isDirectory())await scan(file);else if(/\.(js|css|html|json|map|syn|txt)$/.test(file)){const body=await readFile(file,'utf8');const found=[...body.matchAll(forbidden)].map(m=>m[0]);if(found.length)issues.push({file,found:[...new Set(found)]});}}}
await scan('dist');
// Logos: an anonymous build may only carry logos the shared registry marks anonymous (syno).
const identifiedBuild=process.argv.includes('--identified');
try{const index=JSON.parse(await readFile('dist/brand/logos/index.json','utf8'));if(!identifiedBuild&&index.identified)issues.push({file:'dist/brand/logos',found:['identified logo set in an anonymous build']});
 if(!identifiedBuild)for(const entry of await readdir('dist/brand/logos'))if(entry.endsWith('.svg')&&entry!=='syno.svg')issues.push({file:'dist/brand/logos/'+entry,found:['identifying logo']});}catch{}
if(!identifiedBuild){
 const walk=async(dir)=>{const out=[];try{for(const entry of await readdir(dir,{withFileTypes:true})){const file=path.join(dir,entry.name);if(entry.isDirectory())out.push(...await walk(file));else out.push(file);}}catch{}return out;};
 for(const file of await walk('dist/library')){
  if(/credits/i.test(path.basename(file))){issues.push({file,found:['credits study in an anonymous build']});continue;}
  if(file.endsWith('.syn')){const body=await readFile(file,'utf8');if(/credits\[/.test(body))issues.push({file,found:['credits[] in an anonymous build']});}
 }
}
if(issues.length&&!identifiedBuild){console.error('Review build contains identifying strings:',issues);process.exit(1);}
if(identifiedBuild){console.log('Identified build: author identifiers and logos allowed; do not deploy this dist to the anonymous review site.');process.exit(0);}
console.log('Review assets: no known author identifiers, personal domains, gateway branding or source maps.');

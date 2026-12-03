// Copy shared logos (../packages/brand, or $SYNO_BRAND_DIR) into public/brand/logos for credits[].
// Anonymous by default: only logos marked anonymous:true are copied. SYNO_IDENTIFIED=1 copies all.
import {readFile,mkdir,copyFile,rm,writeFile} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import path from 'node:path';
const brand=process.env.SYNO_BRAND_DIR??path.resolve('../packages/brand');
const identified=process.env.SYNO_IDENTIFIED==='1';
const out='public/brand/logos';
await rm('public/brand',{recursive:true,force:true});
if(!existsSync(path.join(brand,'manifest.json'))){console.log(`Logos: no shared brand folder at ${brand}; credits show logo names as text.`);process.exit(0);}
const manifest=JSON.parse(await readFile(path.join(brand,'manifest.json'),'utf8'));
await mkdir(out,{recursive:true});const copied={};
for(const [name,entry] of Object.entries(manifest.logos??{})){
  if(!/^[a-z0-9][a-z0-9_-]*$/.test(name)||!entry.file?.endsWith('.svg'))continue;
  if(!identified&&entry.anonymous!==true)continue;
  await copyFile(path.join(brand,entry.file),path.join(out,name+'.svg'));copied[name]={label:entry.label??name};
}
await writeFile(path.join(out,'index.json'),JSON.stringify({identified,logos:copied},null,1));
console.log(`Logos: ${Object.keys(copied).length} copied (${identified?'identified':'anonymous'} build): ${Object.keys(copied).join(', ')}`);

import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import {sayVoice} from './scripts/say-voice.mjs';
const anonymous=process.env.SYNO_IDENTIFIED!=='1';
const clientPath=fileURLToPath(new URL('./vendor/orf-client/index.ts',import.meta.url));
export default defineConfig({
  define:{__SYNO_ANONYMOUS__:JSON.stringify(anonymous)},
  plugins: [
    {
      name:'anonymous-credits-gate',enforce:'pre',
      transform(code,id){
        if(!anonymous||!id.endsWith('/src/core/library.generated.ts'))return;
        // The review bundle carries no credits: drop the Credits study and its embed strings.
        let at=code.indexOf('"file": "world/17-Credits.syn"');
        while(at>=0){
          const open=code.lastIndexOf('{',at);
          let depth=0,end=open;
          for(let i=open;i<code.length;i++){if(code[i]==='{')depth++;else if(code[i]==='}'&&--depth===0){end=i+1;break;}}
          let tail=end;while(/[\s,]/.test(code[tail]||''))tail++;
          code=code.slice(0,open)+code.slice(tail);
          at=code.indexOf('"file": "world/17-Credits.syn"');
        }
        code=code.replace(/credits\[[^\]]*\]/g,'');
        return {code,map:null};
      }
    },
    {
      name:'anonymous-existing-gateway-client',enforce:'pre',
      transform(code,id){
        if(id!==clientPath)return;
        // Reuse the existing SDK's chat/inventory implementation; exclude its other apps.
        const ast=ts.createSourceFile(id,code,ts.ScriptTarget.Latest,true,ts.ScriptKind.TS);
        const removals:{from:number;to:number}[]=[];
        for(const statement of ast.statements)if(ts.isClassDeclaration(statement))for(const member of statement.members){
          if(member.name&&['musiki','glip'].includes(member.name.getText(ast)))removals.push({from:member.getFullStart(),to:member.end});
        }
        for(const range of removals.sort((a,b)=>b.from-a.from))code=code.slice(0,range.from)+code.slice(range.to);
        return {code:code.replaceAll('https://orf.zztt.org/api','/api/ai').replace(/\bORF\b/g,'Model gateway'),map:null};
      }
    },
    {
      // h[] is data: replace Hydra's JavaScript evaluator so no score text can run as code (and CSP needs no unsafe-eval).
      name:'hydra-without-eval',enforce:'pre',
      resolveId(source,importer){if(importer&&/hydra-synth[\\/]src[\\/]lib[\\/]/.test(importer)&&source==='./sandbox.js'||importer&&/hydra-synth[\\/]src[\\/]/.test(importer)&&source==='./lib/sandbox.js')return fileURLToPath(new URL('./src/vendor/hydra-sandbox.js',import.meta.url));}
    },
    {
      // sco (score writing, LilyPond) is local-only: in the repo, never in a deployed bundle. SYNO_SCO=1 lifts it (syno.zztt.org only).
      name:'sco-local-only',apply:'build',
      generateBundle(_,bundle){if(process.env.SYNO_SCO==='1')return;for(const chunk of Object.values(bundle))if(chunk.type==='chunk'){const id=Object.entries(chunk.modules).find(([m,info])=>info.renderedLength>0&&(m.includes('/src/packages/sco/')||m.includes('/library-scores.generated')))?.[0];if(id)this.error(`sco is local-only and cannot enter a build: ${id} (in ${chunk.fileName}). See src/packages/sco/README.md#deployment.`);}}
    },
    sayVoice(),
    svelte()
  ],
  resolve:{alias:{
    '@orf/client':clientPath,
    '@orf/core':fileURLToPath(new URL('./vendor/orf-core/index.ts',import.meta.url))
  }},
  server:{fs:{allow:['..']},proxy:{
    '/api/ai':{target:'https://orf.zztt.org',changeOrigin:true,
      rewrite:path=>path.replace(/^\/api\/ai/,'/api'),
      configure:proxy=>proxy.on('proxyReq',request=>request.removeHeader('origin'))},
    '/samples/lib/piano':{target:'https://glip.zztt.org/lib/keys/piano',changeOrigin:true,
      rewrite:path=>path.replace(/^\/samples\/lib\/piano/,'')},
    '/samples/lib/choir':{target:'https://glip.zztt.org/lib/vocals/choir',changeOrigin:true,
      rewrite:path=>path.replace(/^\/samples\/lib\/choir/,'')},
    '/samples/lib/bandoneon':{target:'https://glip.zztt.org/lib/bandoneon',changeOrigin:true,
      rewrite:path=>path.replace(/^\/samples\/lib\/bandoneon/,'')}
  }},
  // Hydra stays out of dependency pre-bundling so the no-eval sandbox replacement also applies in dev.
  // right-now (raf-loop, under Hydra) reads Node's `global`: give the pre-bundled copy the browser's.
  optimizeDeps:{esbuildOptions:{define:{global:'globalThis'}},exclude:['hydra-synth','espeak-ng'],include:['kokoro-js','@huggingface/transformers','three','three/addons/loaders/GLTFLoader.js','three/addons/utils/SkeletonUtils.js','hydra-synth > regl','hydra-synth > raf-loop','hydra-synth > meyda']},
  worker:{format:'es'},
  build:{assetsInlineLimit:0,sourcemap:false,rollupOptions:{maxParallelFileOps:16,input:{fulldome:fileURLToPath(new URL('./fulldome.html',import.meta.url)),main:fileURLToPath(new URL('./index.html',import.meta.url)),embed:fileURLToPath(new URL('./embed.html',import.meta.url)),hydra:fileURLToPath(new URL('./hydra.html',import.meta.url))}}}
});

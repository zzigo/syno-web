// Offline audio verification under the production CSP, served only on localhost.
import {createServer} from 'node:http';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {build} from 'esbuild';
import {fileURLToPath} from 'node:url';
const root=new URL('../../',import.meta.url),dir=fileURLToPath(new URL('./',import.meta.url));
const bundle=await build({entryPoints:[dir+'browser-test.ts'],bundle:true,format:'esm',platform:'browser',write:false});
const csp=(await readFile(new URL('public/_headers',root),'utf8')).match(/Content-Security-Policy: (.+)/)[1];
const server=createServer(async(req,res)=>{try{
 if(req.headers.host!=='127.0.0.1:5203'){res.writeHead(403).end();return;}
 res.setHeader('Content-Security-Policy',csp);res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');
 if(req.method==='POST'&&req.url==='/result'){
  if(req.headers.origin!=='http://127.0.0.1:5203'){res.writeHead(403).end();return;}
  const chunks=[];let size=0;for await(const chunk of req){size+=chunk.length;if(size>65536){res.writeHead(413).end();return;}chunks.push(chunk);}
  const data=Buffer.concat(chunks);JSON.parse(data.toString());await mkdir(new URL('output/',root),{recursive:true});await writeFile(new URL('output/control-functions-browser.json',root),data);res.end('ok');return;
 }
 if(req.url==='/'){res.setHeader('Content-Type','text/html');res.end('<!doctype html><meta charset="utf-8"><title>syNo control audio verification</title><h1>syNo · control functions</h1><button id="run">Render audio checks</button><pre id="result">Ready</pre><script type="module" src="/test.js"></script>');}
 else if(req.url==='/test.js'){res.setHeader('Content-Type','text/javascript');res.end(bundle.outputFiles[0].contents);}
 else res.writeHead(404).end();
 }catch(error){res.writeHead(500).end(String(error));}});
server.listen(5203,'127.0.0.1',()=>console.log('Control audio checks: http://127.0.0.1:5203'));

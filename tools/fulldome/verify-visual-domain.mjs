import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {withBrowser} from './browser.mjs';

await withBrowser(async({evaluate,send,errors})=>{
 await send('Emulation.setDeviceMetricsOverride',{width:1000,height:660,deviceScaleFactor:1,mobile:false});
 const result=await evaluate("import('/tools/fulldome/visual-domain-preview.ts').then(m=>m.preview())");
 assert.notEqual(result.visualBackground,result.worldBackground);assert.equal(result.visualBackground,'rgb(36, 19, 34)');assert.equal(result.phaseColour,'rgb(255, 211, 157)');
 assert.ok(result.visualText.includes('s12:s3i2'));assert.ok(result.fitsViewport);
 const output=new URL('../../output/visual-domain/',import.meta.url);await mkdir(output,{recursive:true});
 const shot=await send('Page.captureScreenshot',{format:'png'});await writeFile(new URL('desktop.png',output),Buffer.from(shot.data,'base64'));
 await send('Emulation.setDeviceMetricsOverride',{width:380,height:700,deviceScaleFactor:1,mobile:true});
 await evaluate('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))');
 const mobile=await evaluate('({width:innerWidth,scrollWidth:document.documentElement.scrollWidth,visual:!!document.querySelector(".syno-visual")})');
 assert.ok(mobile.visual);assert.ok(mobile.scrollWidth<=mobile.width);
 const small=await send('Page.captureScreenshot',{format:'png'});await writeFile(new URL('mobile.png',output),Buffer.from(small.data,'base64'));
 assert.deepEqual(errors,[]);console.log(JSON.stringify({pass:true,desktop:result,mobile},null,2));
});

// SPDX-License-Identifier: 0BSD
import test from 'node:test';
import assert from 'node:assert/strict';
import {stereoReduction,exportName} from '../src/capture/dome-export';
test('stereo reduction preserves channel identity, excludes LFE and leaves correlated headroom',()=>{
 const source=Array.from({length:6},()=>new Float32Array(6));for(let c=0;c<6;c++)source[c][c]=1;
 const [l,r]=stereoReduction(source),k=Math.SQRT1_2,g=1/(1+2*k),near=(a:number,b:number)=>assert.ok(Math.abs(a-b)<1e-7);
 near(l[0],g);near(r[1],g);assert.equal(l[1],0);assert.equal(r[0],0);near(l[2],k*g);near(r[2],k*g);assert.equal(l[3],0);assert.equal(r[3],0);near(l[4],k*g);assert.equal(r[4],0);assert.equal(l[5],0);near(r[5],k*g);
 const all=stereoReduction(Array.from({length:6},()=>new Float32Array([1])));near(all[0][0],1);near(all[1][0],1);assert.equal(source[3][3],1);
 assert.throws(()=>stereoReduction(source.slice(1)));assert.throws(()=>stereoReduction([...source.slice(1),new Float32Array(2)]));
});
test('export folder names cannot escape their chosen directory',()=>{
 for(const name of ['','..','.','../work','a/b','a\\b','work.','bad:name'])assert.throws(()=>exportName(name));assert.equal(exportName('  Purjinke 01  '),'Purjinke 01');
});

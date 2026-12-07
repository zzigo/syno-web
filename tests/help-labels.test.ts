// SPDX-License-Identifier: 0BSD
import test from 'node:test';
import assert from 'node:assert/strict';
import {helpLabel,helpHeadingHtml} from '../src/core/help-labels';
test('Help titles use lowercase prose while preserving WORLD, branding and operator case',()=>{
 for(const [input,expected] of [['Start here','start here'],['Time','time'],['Sound & envelope','sound & envelope'],['WORLD','WORLD'],['WORLD · Spatial Material','WORLD · spatial material'],['syNo in one page','syNo in one page'],['Growth · G A S H R K · N U D','growth · G A S H R K · N U D']] as const)assert.equal(helpLabel(input),expected);
});
test('lowercase heading presentation does not alter examples, commands or markup',()=>{
 const html='<h3 class="title">WORLD · Sound &amp; Envelope <code>G234</code></h3><pre>G234 s220eX</pre><p>Ordinary prose.</p>';
 assert.equal(helpHeadingHtml(html),'<h3 class="title">WORLD · sound &amp; envelope <code>G234</code></h3><pre>G234 s220eX</pre><p>Ordinary prose.</p>');
});

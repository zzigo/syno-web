import test from 'node:test';
import assert from 'node:assert/strict';
import {visualRanges} from '../src/visuals/visual-ranges';
import {syntaxSpans,sequenceTokens,highlightScoreHtml} from '../src/editor/syntax';
import {numberRoles} from '../src/core/number-roles';
import {performanceSlots} from '../src/core/performance';
import {compile} from '../src/core/parser';

test('native visual blocks balance nested controls and preserve incomplete drafts',()=>{
 const visual="v[ s12:s3i2v7[breath]'20 # ] stays in the comment\n ]";
 assert.deepEqual(visualRanges(visual),[{from:0,to:visual.length,closed:true}]);
 assert.deepEqual(visualRanges('v['),[{from:0,to:2,closed:false}]);
 assert.deepEqual(visualRanges('v[s12'),[{from:0,to:5,closed:false}]);
 assert.deepEqual(visualRanges('v[s12]'),[{from:0,to:6,closed:true}]);
 assert.equal(visualRanges('v[]\nv[n2]').length,2);
});

test('audio volume controls, literals, comments and other domains do not become v[]',()=>{
 for(const source of ["s110v[shape]'2","s110 v[shape]'2","v[=sin($t)] s110",'v[shape;pointer] s110','v[2 3] s110','valuev[s12]',"l[v[s12]]",'!t[v[s12]]','# v[s12]', 'h[osc().out() # v[s12]\n]', 'x[view[0 v[2 3]]]','s[repo v[s12]]',"s12=2\nv[s12] s110"]){
  assert.deepEqual(visualRanges(source),[],source);
 }
 const audio="shape=[=.5+.5sin($t)]\ns110v[shape]'2";
 assert.deepEqual(compile(audio).diagnostics,[]);
 assert.ok(numberRoles(audio).some(r=>r.text==='110'));
});

test('visual token roles remain isolated from audio, WORLD and Hydra',()=>{
 const visual="v[s12:s3i2v0>7>0'10]",source=visual+"\ns110:s55i2v3'1\nx[room0]\nh[osc().out()]";
 const spans=syntaxSpans(source),colon=visual.indexOf(':');
 assert.ok(spans.some(s=>s.from===colon&&s.cls==='syno-phase-modulation'));
 assert.ok(spans.some(s=>s.from===source.indexOf(':',visual.length)&&s.cls==='syno-punctuation'));
 assert.ok(spans.some(s=>s.from===source.indexOf('110')&&s.cls==='syno-frequency'));
 assert.ok(spans.filter(s=>s.from<visual.length).every(s=>s.cls!=='syno-frequency'));
 assert.deepEqual(sequenceTokens(visual),[]);
 assert.deepEqual(numberRoles(source).filter(r=>r.from<visual.length),[]);
 const html=highlightScoreHtml(source);
 assert.match(html,/syno-phase-modulation syno-visual syno-visual-region/);
 assert.match(html,/syno-world/);assert.match(html,/syno-hydra/);
 assert.equal((html.match(/syno-phase-modulation/g)??[]).length,1);
});

test('visual values do not acquire musical PLAY controls',()=>{
 const source="v[s12:s3i2'10]\ns220v3'1";
 assert.deepEqual(numberRoles(source).map(s=>s.text),['220','3','1']);
 // v[] is still a non-executable draft. PLAY must not turn its values into
 // musical faders or pretend that the unimplemented score is valid.
 assert.deepEqual(performanceSlots(source,source.length),[]);
});

test('clipped multiline highlighting stays in the requested viewport and escapes HTML',()=>{
 const source="v[\n S4(s12:s3i2) # <test>\n n2v[=sin($t)]'10\n]";
 const spans=syntaxSpans(source,4,source.length-2);
 assert.ok(spans.length>0);assert.ok(spans.every(s=>s.from>=4&&s.to<=source.length-2));
 assert.ok(spans.some(s=>s.cls==='syno-process'));assert.ok(spans.some(s=>s.cls==='syno-hydra-signal'));
 const html=highlightScoreHtml(source);assert.ok(html.includes('&lt;test&gt;'));assert.ok(!html.includes('<test>'));
});

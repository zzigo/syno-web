// SPDX-License-Identifier: 0BSD
import test from 'node:test';
import assert from 'node:assert/strict';
import {compile} from '../src/core/parser';
import {visualFields,visualProcessPaths} from '../src/visuals/native';
import {sectionScore} from '../src/core/sections';
import {musicalCanonical} from '../src/core/visualization';
import {syntaxSpans} from '../src/editor/syntax';
import {rampValueAt} from '../src/core/curves';
import {presets} from '../src/core/presets';
import {helpSections} from '../src/core/help-content';
import {buildCommandIndex,commandSummary} from '../src/core/help-index';
import {contextCommandAt} from '../src/core/context-command';
import {readFileSync} from 'node:fs';
const score=(code:string)=>{const s=compile(code);assert.deepEqual(s.diagnostics,[],code);return s;};
const near=(a:number,b:number)=>assert.ok(Math.abs(a-b)<1e-7,`${a} != ${b}`);
test('named and inline functions coexist with numeric paths on fields, marks and geometry',()=>{
 const s=score("breath=[=.5+.5*sin(tau*.1*$t)] v[S6(R0>360(p.025x.3>.7>.3v[=2+5*breath]'20))]");
 near(visualFields(s.visual!,2.5)[0].volume,7/9);near(visualFields(s.visual!,7.5)[0].volume,2/9);
 const all=score("phase=[=tau*$u] v[R[=90*$u](s[=12+2*$u]p[phase]:s[=2+$u]p[=-$e]i[=3*$u]v[=2+$u]'4) p[=.02+.01*$u]x[=.5*sin($e)]y[=.2*cos($e)]v3'4]");
 const [field,mark]=visualFields(all.visual!,2);near(field.frequency,13);near(field.phase,Math.PI);near(field.modPhase,-2);near(field.index,1.5);near(field.transforms![0].value,45);near(mark.size![0],.025);near(mark.position![0],.5*Math.sin(2));
 const reference=score("level=[=4] v[s12v[level]'2]");near(visualFields(reference.visual!,1)[0].volume,4/9);
});
test('global, elapsed and normalized clocks belong to the owning event or complete process',()=>{
 const s=score("v[p.02'2] ;<Later> v[1R[=90*$e](2p.02x.3v[=$u*6]'2 p.02x.5v[=$t]'4)]");
 const at=visualFields(s.visual!,6);assert.equal(at.length,2);near(at[0].transforms![0].value,270);near(at[0].volume,3/9);near(at[1].volume,6/9);
 const cut=sectionScore(s,1);assert.deepEqual(visualFields(cut.visual!,4),at);
 const mapped=score("v[(s12'2)K[=$u](1p.2v9'3)O[=.5+.5*sin($e)]]");
 const paths=visualProcessPaths(mapped.visual!,2);near(paths[0][0].type==='composition'?paths[0][0].amount:NaN,.5+.5*Math.sin(2));
 const mask=mapped.visual!.find(e=>e.shape);assert.ok(mask);near(rampValueAt(mask.compositions!.find(p=>p.kind==='K')!.amount,2),.5);
});
test('GEN readers and existing math share the bounded evaluator; unsupported live/stateful sources fail',()=>{
 const s=score("shape=[0:0 .5:1 1:0] v[p.02v[=2+4*shape]'4]");near(visualFields(s.visual!,2)[0].volume,6/9);
 for(const code of ["v[s12v[=10]]","v[p.02x[=$i1]]","v[s12i[=follow(1,.1,.2)]]","v[s12v[=?]]","bad=[=$n] v[s12v[bad]]","v[R[=missing](p.02)]","v[S[=6](p.02)]","v[p.02v[=sin($t)]>4]","a=[=b] b=[=a] v[s12v[a]]"]){assert.ok(compile(code).diagnostics.length,code);}
 assert.ok(score("v[s12v[=clip(5+8*sin($t),0,9)]'4]").visual?.length);
});
test('marked field functions use the same resolved curves for audio; visual-only controls preserve musical identity',()=>{
 const s=score("motion=[=sin($t)] v[s!110p[motion]:s22i[=2+$u]v[=2+$u]'4]");const [field]=s.visual!,[audio]=s.events;
 assert.deepEqual(audio.freq,field.frequency);assert.deepEqual(audio.modulation,field.modulator!.frequency);assert.deepEqual(audio.index,field.index);assert.deepEqual(audio.volume,field.volume);assert.deepEqual(audio.visualField!.phase,field.phase);
 const canonical=(source:string)=>musicalCanonical(score(source).canonical);
 const base="breath=[=.5+.5*sin($t)] s220'4 ";
 assert.equal(canonical(base+"v[p.02v4'4]"),canonical(base+"v[p.02v[=2+5*breath]'4]"));
 assert.equal(canonical(base+"v[p.02v[=2+5*breath]'4]"),canonical(base.replace('sin($t)','sin(2*$t)')+"v[p.02v[=2+5*breath]'4]"));
 assert.notEqual(canonical(base+"v[s!110v[=2+5*breath]'4]"),canonical(base.replace('sin($t)','sin(2*$t)')+"v[s!110v[=2+5*breath]'4]"));
 assert.notEqual(canonical("level=[=2] s220v[level]'4"),canonical("level=[=3] s220v[level]'4"));
});
test('visual expressions retain builtin, name, signal and arithmetic roles inside the visual domain',()=>{
 const src="breath=[=.5] v[p.02v[=2+5*breath+sin($e)]'4]",spans=syntaxSpans(src),at=src.indexOf('sin');
 assert.ok(spans.some(s=>s.from===at&&s.to===at+3&&s.cls==='syno-builtin'));assert.ok(spans.some(s=>s.from===src.indexOf('$e')&&s.cls==='syno-hydra-signal'));assert.ok(spans.some(s=>s.from===src.indexOf('+5')&&s.cls==='syno-math-operator'));
});
test('six progressive visual-function lessons are served, indexed and reachable through contextual Help',()=>{
 const lessons=presets.filter(p=>/^perception\/1[0-5]-/.test(p.file??''));assert.equal(lessons.length,6);
 for(const p of lessons){score(p.code);assert.equal(p.loop,false);assert.equal(readFileSync(new URL('../public/library/'+p.file,import.meta.url),'utf8'),p.code);assert.ok(helpSections.some(h=>h.title==='Perception '+p.name));}
 const code="v[p.02v[=2+sin($e)]'4]",target=contextCommandAt(code,code.indexOf('sin'));assert.equal(target?.section,'Visual functions · [=] · clocks and paths');assert.ok(helpSections.some(h=>h.title===target?.section));
 const index=buildCommandIndex(helpSections),sine=index.find(e=>e.domain==='Visual'&&e.command==='sin()');assert.ok(sine);assert.match(commandSummary(sine),/sine/);for(const command of ['[=…]','[name]','cos()','abs()','clip()','min()','max()'])assert.ok(index.some(e=>e.domain==='Visual'&&e.command===command),command);
 const shared=score(lessons[4].code),visual=visualFields(shared.visual!,2.5)[0];near(visual.volume,7/9);near(visual.position![0],.5);near(rampValueAt(shared.events[0].volume,2.5),2);
});

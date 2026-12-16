import test from 'node:test';
import assert from 'node:assert/strict';
import {compile,eventData} from '../src/core/parser';
import {notationOf,notationBeamGroups} from '../src/core/notation';
const model=(source:string)=>{
 const score=compile('!b120\n'+source,3181);
 assert.deepEqual(score.diagnostics,[],source);
 return notationOf(score,{markedOnly:true});
};
const groups=(source:string)=>{
 const m=model(source);
 return m.staves.flatMap(s=>s.lanes.flatMap(l=>notationBeamGroups(l.notes,m.beatsPerBar)));
};

test('written pc subdivisions survive as separate beams, including letter-only compact runs',()=>{
 const pairs=groups('s_[pc[te][ee]]:n4');
 assert.deepEqual(pairs.map(g=>g.length),[2,2]);
 const four=groups('ban_[pc[79te]]:n2');
 assert.deepEqual(four.map(g=>g.length),[4]);
 const same=compile('s_[pc[te][ee]]:n4');
 const [a,b,c,d]=same.events;
 assert.deepEqual(a.scoreGroup,b.scoreGroup);
 assert.deepEqual(c.scoreGroup,d.scoreGroup);
 assert.notDeepEqual(a.scoreGroup,c.scoreGroup);
});

test('metrical beaming fills ungrouped notes and metered bar groups',()=>{
 assert.deepEqual(groups('s_[pc 0 2 4 5]:n8').map(g=>g.length),[2,2]);
 assert.deepEqual(groups('ban_[pc[0 2 4 5]:n8]').map(g=>g.length),[2,2]);
 assert.deepEqual(groups('ban_[pc[0[24]5]:n8]').map(g=>g.length),[2]);
});

test('rests, long notes and barlines split beams even in a written group',()=>{
 assert.deepEqual(groups('s_[pc[7~9t]]:n2').map(g=>g.map(n=>n.beat)),[[1,1.5]]);
 assert.deepEqual(groups('ban_[pc[[7\'n8 9\'n8 t\'n4 e\'n8 0\'n8]]:n8]').map(g=>g.length),[2,2]);
 const crossing=groups('n8s_[pc[024579te]]:n1');
 assert.deepEqual(crossing.map(g=>g.length),[7]);
 assert.ok(crossing.every(g=>g.every(n=>Math.floor(n.beat/4)===Math.floor(g[0].beat/4))));
});

test('beam provenance is display metadata and repeated group executions stay distinct',()=>{
 const score=compile('s_[pc ([te])2]:n4');
 assert.deepEqual(score.diagnostics,[]);
 assert.notDeepEqual(score.events[0].scoreGroup,score.events[2].scoreGroup);
 const without={...score,events:score.events.map(({scoreGroup,...e})=>e)};
 assert.deepEqual(eventData(score),eventData(without));
});

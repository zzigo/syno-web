import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compile,eventData} from '../src/core/parser';
import {setViewMessage,musicalCanonical} from '../src/core/visualization';
import {systemNetwork} from '../src/core/system-network';
test('SubFilterSwitch exposes its explicit dependencies and routing without a Y adapter',()=>{
 const source=readFileSync('library/hybrid-systems/08-SubFilterSwitch.syn','utf8'),original=compile(source);
 const viewSource=setViewMessage(source,'systems',original.viewMessages),viewed=compile(viewSource);
 assert.deepEqual(viewed.diagnostics,[]);assert.equal(viewed.hybrids?.length??0,0);assert.equal(viewed.visualization,'systems');
 assert.equal(musicalCanonical(original.canonical),musicalCanonical(viewed.canonical));assert.deepEqual(eventData(original),eventData(viewed));
 const before=JSON.stringify(viewed),graph=systemNetwork(viewed);
 assert.ok(graph.nodes.find(n=>n.id==='s:regime')!.functions.includes('Y950'));
 assert.ok(graph.edges.some(e=>e.from==='s:parameter'&&e.to==='s:regime'));
 assert.ok(graph.edges.some(e=>e.from==='s:exc'&&e.to==='s:switched'));
 assert.ok(graph.nodes.some(n=>n.kind==='feedback'));assert.ok(graph.edges.some(e=>e.feedback));
 assert.ok(viewed.signalPlot?.traces.some(t=>t.label==='$regime'));
 assert.equal(viewed.viewMessages.filter(r=>viewSource.slice(r.from,r.to)==='!vsystems').length,1);
 assert.equal(JSON.stringify(viewed),before);
});
test('generic dependency extraction never invents a Y controller or an unobserved state',()=>{
 const score=compile("!vsystems\n$a=[=.5]\n$b=[=step($a-.4)]\ns110v0:[=$b],1'1");
 assert.deepEqual(score.diagnostics,[]);const network=systemNetwork(score);
 assert.equal(network.nodes.filter(n=>n.kind==='signal').length,2);
 assert.ok(network.edges.some(e=>e.from==='s:a'&&e.to==='s:b'));
 assert.equal(score.hybrids,undefined);
});

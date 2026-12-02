import test from 'node:test';
import assert from 'node:assert/strict';
import {compile} from '../src/core/parser';
import {rampValueAt} from '../src/core/curves';

test('^ makes a two-value intensity ramp exponential',()=>{
 const e=compile("s600v3^0.005'2.2e0").events[0];
 assert.deepEqual(e.volume,{start:3,end:.005,duration:2.2,exponential:true});
 assert.equal(e.dur,2.2);
 // The audible shape is a straight line in dB, not in amplitude.
 assert.ok(Math.abs(rampValueAt(e.volume,1.1)-3*Math.sqrt(.005/3))<1e-9);
 assert.ok(rampValueAt(e.volume,1.1)<3-1.4,'linear would still be near 1.5');
});

test('^ works in either direction and needs positive endpoints',()=>{
 assert.deepEqual(compile("s600v.005^3'1e0").events[0].volume,{start:.005,end:3,duration:1,exponential:true});
 assert.match(compile("s600v3^0'1e0").diagnostics[0].message,/positive endpoints/);
 assert.match(compile("s600v0^3'1e0").diagnostics[0].message,/positive endpoints/);
});

test('> keeps linear multipoint contours and ^ is reserved for two values',()=>{
 const linear=compile("s600v3>1>0.5'2e0").events[0].volume;
 assert.equal(linear.exponential,undefined);
 assert.ok(linear.points);
 assert.match(compile("s600v3^1^0.5'2e0").diagnostics[0].message,/two-value intensity ramp/);
 assert.match(compile("s600v3>1^0.5'2e0").diagnostics[0].message,/two-value intensity ramp/);
});

test('the gate follows an exponential decay and e0 leaves the curve alone',()=>{
 const e=compile("s600v3^0.01'1.4e0").events[0];
 assert.equal(e.envelope,'off');
 assert.equal(e.volume.duration,1.4);
});

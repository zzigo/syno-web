// SPDX-License-Identifier: 0BSD
// Run from the repository root: npx tsx tools/hybrid-systems/experiment.ts
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {HybridProcess,HYBRID_VERSION} from '../../src/core/hybrid-process';
import {hybridConfig,autonomousStimulus,type HybridState} from '../../src/core/hybrid-systems';
import {defaultRails,type GrowthIntent} from '../../src/core/growth-rails';

const output=new URL('../../papers/hybrid-scores/results/',import.meta.url);
await mkdir(output,{recursive:true});
const sources=['src/core/hybrid-systems.ts','src/core/hybrid-process.ts','src/core/growth-rails.ts','src/core/parser.ts','tools/hybrid-systems/experiment.ts'];
const digests=Object.fromEntries(await Promise.all(sources.map(async path=>[path,createHash('sha256').update(await readFile(path)).digest('hex')])));
const run=(plasticity:number)=>{
  const config=hybridConfig([7,3,plasticity]),p=new HybridProcess(config),trace:Readonly<HybridState>[]=[];
  for(let i=0;i<3000;i++)trace.push(p.step(autonomousStimulus(i,config.dt)));
  return {config,initial:new HybridProcess(config).inspect(),trace,metrics:{
    transitionTicks:trace.filter(s=>s.edge!==0).map(s=>s.tick),
    occupancy:config.dt*trace.filter(s=>s.q===1).length,
    thetaMin:Math.min(...trace.map(s=>s.theta)),thetaMax:Math.max(...trace.map(s=>s.theta))}};
};
const probe=(history:number)=>{
  const p=new HybridProcess(hybridConfig([5,5,9]));p.advanceTo(2000,()=>history);
  const before=p.inspect(),trace=[];
  for(let tick=0;tick<100;tick++)trace.push(p.step(.5));
  return {config:p.config,history:{ticks:2000,stimulus:history},before,probe:{ticks:100,stimulus:.5,trace}};
};
const proposals:GrowthIntent[]=[
  {revision:0,regime:0,kind:'branching',parent:'root',id:'a',operator:'G'},
  {revision:1,regime:0,kind:'branching',parent:'root',id:'b',operator:'G'},
  {revision:1,regime:1,kind:'branching',parent:'a',id:'c',operator:'S'},
];
const grow=(maxPerTick:number)=>{
  const scaffold={root:{id:'root',parent:null,depth:0,operator:'G'},regimes:{0:['G'],1:['S']}};
  const rails={...defaultRails(),maxPerTick},p=new HybridProcess(hybridConfig([9,5,0]),{scaffold,rails});
  const records=proposals.map(intent=>p.propose(intent));
  return {scaffold,rails,records,graph:p.inspectGrowth()};
};
const result={date:'2026-12-16',version:HYBRID_VERSION,sourceCommit:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),
  sourceStatus:execFileSync('git',['status','--porcelain'],{encoding:'utf8'}).trim().split('\n'),sourceSHA256:digests,
  environment:{node:process.version,platform:process.platform,arch:process.arch},
  clock:{dt:.01,units:'seconds; normalized stimulus 0–1',solver:'exponential relaxation per fixed tick',autonomous:'clipped sum of two sinusoids; no LFNoise equivalence'},
  E01:{fixed:run(0),adaptive:run(8)},E02:{high:probe(.9),low:probe(.1)},E04:{proposals,strict:grow(1),relaxed:grow(2)}};
await writeFile(new URL('2026-12-16-controller.json',output),JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({E01:{fixed:result.E01.fixed.metrics,adaptive:result.E01.adaptive.metrics},
  E02:{high:result.E02.high.probe.trace[0],low:result.E02.low.probe.trace[0]},
  E04:{strict:result.E04.strict.records,relaxed:result.E04.relaxed.records}},null,2));

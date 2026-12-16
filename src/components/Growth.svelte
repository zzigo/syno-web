<script lang="ts">
  import Systems from './Systems.svelte';
  import {drawSystems} from '../visuals/systems';
  import {setSystemsHover} from '../visuals/system-network';
  import {systemsView} from '../visuals/systems-view.svelte';
  import SignalPlot from './SignalPlot.svelte';
  import TableScope from './TableScope.svelte';
  import type {SignalPlotData} from '../audio/signal-plot';
  import {drawSignalPlot} from '../visuals/signal-plot';
  import {signalPlotView} from '../visuals/signal-plot-view.svelte';
  import {drawApomixis} from '../visuals/apomixis';
  import {drawSpatial,spatialAspect} from '../visuals/spatial';
  import {visualDrag as orbitDrag,stockyCamera} from '../visuals/interaction.svelte';
  import {drawStocky,stockyMixtures} from '../visuals/stocky';
  import {generatorMorph,TONAL_WAVES} from '../core/generator-morph';
  import {cubeAxes} from '../visuals/axis-labels';
  import {foldCentre,drawFoldGlow} from '../visuals/glow';
  import {drawWaveGlyph} from '../visuals/glyphs';
  import {HydraLayer} from '../visuals/hydra-layer';
  import {hydraCues,hydraScoreTime,hydraTempo} from '../visuals/hydra-bridge';
  import {activeHydraCue} from '../core/hydra';
  import { onMount } from 'svelte';
  import { session,engine } from '../state.svelte';
  import { camera, ORBIT_DURATION_MS, orbitPhase } from '../camera.svelte';
  import {rampValueAt} from '../core/curves';
  import { soundPositionAt, layoutEvents, type VisualMode, type VisualPoint } from '../core/visualization';
  import { drawVocalTract } from '../visuals/vocal-tract';
  import type {TurtleSegment} from '../core/lsystem-turtle';
  import type { NoteEvent } from '../core/types';
  let { background = false }: { background?: boolean } = $props();
  let canvas: HTMLCanvasElement;let pod:HTMLDivElement;
  // !vh enters Hydra only when the score holds h[] material; otherwise the view stays on FOLD.
  $effect(()=>{if(session.visualization==='plot')signalPlotView.freeze=false;});
  const hydraLive=$derived(session.visualization==='hydra'&&!!hydraCues()?.length);
  const displayedScore=$derived(session.playing?(session.time,engine.currentScore??session.applied??session.score):session.score);
  const axes=$derived(cubeAxes(displayedScore.events));
  const tableEvents=$derived(displayedScore.events.filter(event=>event.tableModulator||event.tableCarrier));
  const tableLocal=(event:NoteEvent)=>{
    const span=Math.max(.001,event.dur),local=((session.time-event.t)%span+span)%span;
    return local>=0&&local<span?local:undefined;
  };
  const tableEvent=$derived(tableEvents.find(event=>session.activeIds.includes(event.id))??tableEvents.find(event=>session.playing&&tableLocal(event)!==undefined)??tableEvents[0]);
  const activeTableEvent=$derived.by(()=>{
    if(!tableEvent||!session.playing)return undefined;
    if(session.activeIds.includes(tableEvent.id))return tableEvent;
    const local=tableLocal(tableEvent);
    return local!==undefined?tableEvent:undefined;
  });
  const physicalDisplay=$derived(session.visualization==='spatial'||session.visualization==='cube'&&!!(displayedScore.room||displayedScore.speakers));
  const soundTrajectories=$derived(displayedScore.events.length>0&&displayedScore.events.every(event=>!event.node&&event.sequence?.mode!=='spatial'));
  onMount(() => {
    const ctx=canvas.getContext('2d')!;
    let systemsDrawAt=-Infinity;
    let frame=0,width=0,height=0,frameWindow=canvas.ownerDocument.defaultView??window;
    const schedule=()=>{frameWindow=canvas.ownerDocument.defaultView??window;frame=frameWindow.requestAnimationFrame(draw);};
    let yaw=camera.yaw,pitch=camera.pitch,fromYaw=yaw,fromPitch=pitch,toYaw=yaw,toPitch=pitch,changedAt=0;
    let cachedEvents:NoteEvent[]|undefined,cachedMode:VisualMode|undefined,points:VisualPoint[]=[];
    let frozenPlot:SignalPlotData[]|undefined;
    let layer:HydraLayer|undefined,hydraClock=0,hydraWall=0,hydraFailure='';
    const hydra=(cues:ReturnType<typeof hydraCues>,now:number)=>{
      if(!cues?.length){if(layer){layer.dispose();layer=undefined;}if(background)canvas.ownerDocument.documentElement.removeAttribute('data-hydra');return;}
      if(!layer||layer.document!==canvas.ownerDocument){layer?.dispose();layer=new HydraLayer(pod,canvas);}
      if(background)canvas.ownerDocument.documentElement.setAttribute('data-hydra','');
      const previous=hydraClock;hydraClock=engine.running?engine.audibleTime:hydraClock+Math.min(.25,Math.max(0,(now-hydraWall)/1000));hydraWall=now;
      layer.apply(activeHydraCue(cues,hydraScoreTime())!.program);layer.frame(hydraClock,Math.max(0,Math.min(250,(hydraClock-previous)*1000)),hydraTempo());
      if(layer.failure&&layer.failure!==hydraFailure&&!background)session.message=layer.failure;hydraFailure=layer.failure;
    };
    let lookup=new Map<string,VisualPoint>();let stockScore:typeof session.score|undefined,mixtures:ReturnType<typeof stockyMixtures>=[];
    const resize=new ResizeObserver(()=>{
      width=canvas.clientWidth;height=canvas.clientHeight;
      const ratio=Math.min(canvas.ownerDocument.defaultView?.devicePixelRatio??1,2);canvas.width=width*ratio;canvas.height=height*ratio;ctx.setTransform(ratio,0,0,ratio,0,0);
    });resize.observe(canvas);
    function draw(now=performance.now()) {
      if(camera.yaw!==toYaw||camera.pitch!==toPitch){fromYaw=yaw;fromPitch=pitch;toYaw=camera.yaw;toPitch=camera.pitch;changedAt=now;}
      const progress=Math.min(1,(now-changedAt)/ORBIT_DURATION_MS),ease=1-(1-progress)**3;
      yaw=fromYaw+(toYaw-fromYaw)*ease;pitch=fromPitch+(toPitch-fromPitch)*ease;
      const phase=orbitPhase();
      const angle=yaw+(session.visualization!=='lsystem'?phase:0);
      schedule();hydra(session.visualization==='hydra'?hydraCues():undefined,now);
      if(session.visualization==='systems'){
        if(now-systemsDrawAt<50)return;systemsDrawAt=now;
        if(width&&height){
          const score=engine.running?(engine.currentScore??displayedScore):displayedScore;
          const history=!session.playing||session.playbackDocumentId===session.activeDocumentId?session.hybridGrowth:undefined;
          const view=drawSystems(ctx,width,height,score,engine.running?engine.audibleCycleTime:0,history,systemsView,background,session.infoHidden||session.zenPhase===2,engine.signalPlots,{controls:engine.running?engine.controls():undefined,probe:name=>engine.probe(name)});
          canvas.dataset.systems=JSON.stringify(view);
        }return;
      }
      if(session.visualization==='plot'){
        if(signalPlotView.freeze){frozenPlot??=engine.signalPlots.map(trace=>({...trace,points:trace.points.slice()}));}else frozenPlot=undefined;
        if(width&&height)drawSignalPlot(ctx,width,height,frozenPlot??engine.signalPlots,(displayedScore.signalPlot?.traces??[]).map(t=>t.label),signalPlotView.seconds,background,session.infoHidden||session.zenPhase===2);return;
      }
      ctx.clearRect(0,0,width,height);if(!width||!height)return;
      const playing=engine.running,time=engine.cycleTime,totalTime=engine.time,visualEvents=playing?engine.visualEvents:[],activeSourceIds=playing?engine.activeSourceIds:[];
      const score=playing?(engine.currentScore??session.applied??session.score):session.score;
      if(session.visualization==='vocalTract'){drawVocalTract(ctx,width,height,score,playing?time:0,background);return;}
      if(session.visualization==='stocky'){if(stockScore!==score){stockScore=score;mixtures=stockyMixtures(score);}drawStocky(ctx,width,height,score,mixtures,playing?time:0,session.followTime,background,stockyCamera.zoom,stockyCamera.center);return;}
      // In !vh the cube is still drawn, invisibly, as Hydra's src(fold) texture.
      const mode=session.visualization==='hydra'?'cube':session.visualization,flower=mode==='phyllotaxis',branches=mode==='lsystem';
      const trajectories=score.events.length>0&&score.events.every(event=>!event.node&&event.sequence?.mode!=='spatial');
      const events=playing&&score.period?visualEvents:score.events;
      if(cachedEvents!==events||cachedMode!==mode){cachedEvents=events;cachedMode=mode;points=layoutEvents(events,mode);lookup=new Map(points.map(p=>[p.id,p]));}
      const roomMode=mode==='spatial'||mode==='cube'&&!!(score.room||score.speakers);
      const full=session.infoHidden||session.zenPhase===2;const scale=camera.zoom*Math.min(width*(background&&!full ? (roomMode&&width<700?.30:.18) : .35),height*(branches ? .43 : session.infoHidden ? .4 : flower ? .34 : .29));
      const {x:baseX,y:cy}=foldCentre(width,height,background,full,camera.panX,camera.panY);
      const cx=baseX-(roomMode&&background&&!full&&width<700?width*.1:0);
      drawFoldGlow(ctx,cx,cy,Math.min(width,height)*.85,width,height);
      const aspect=mode==='parameters'?[1,1,1]:spatialAspect(score);
      const project=(x:number,y:number,z:number)=>{
        if(roomMode){x*=aspect[0];y*=aspect[1];z*=aspect[2];}
        const xx=x*Math.cos(angle)-z*Math.sin(angle),zz=x*Math.sin(angle)+z*Math.cos(angle);
        const depth=y*Math.sin(pitch)+zz*Math.cos(pitch),perspective=camera.projection==='perspective'?5/Math.max(1,5+depth):1;
        return [cx+xx*scale*perspective,cy-(y*Math.cos(pitch)-zz*Math.sin(pitch))*scale*perspective];
      };
      const roomEvents=playing?visualEvents.map(event=>({...event,t:event.t-(totalTime-time)})):score.events;
      if(roomMode){drawSpatial(ctx,score,time,playing,project,roomEvents,{yaw:angle,pitch,scale});return;}
      if(session.spatialOverlay&&score.speakers)drawSpatial(ctx,score,time,playing,project,roomEvents,{yaw:angle,pitch,scale},false);
      const line=(a:number[],b:number[],color:string,w=1)=>{ctx.strokeStyle=color;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();};
      const corners=[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]];
      if(!branches)for(const [a,b] of [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]]){
        line(project(...corners[a] as [number,number,number]),project(...corners[b] as [number,number,number]),flower?'#253d3155':'#354640');
      }
      if(flower){ctx.setLineDash([3,8]);line(project(0,-1,0),project(0,1,0),'#6b897450');ctx.setLineDash([]);}
      else if(!branches)for(let y=-.5;y<1;y+=.5){line(project(-1,y,1),project(1,y,1),'#1b2b26');line(project(-1,y,-1),project(-1,y,1),'#1b2b26');}
      // TABLE ribbon: the local table domain drawn as a minimal harmonic plane in
      // the cube, without borders, labels or values. The pod adds the detailed inset.
      const tableEvents=score.events.filter(event=>event.tableModulator||event.tableCarrier);
      const tableLocal=(event:NoteEvent)=>{
        const span=Math.max(.001,event.dur),local=((time-event.t)%span+span)%span;
        return local>=0&&local<span?local:undefined;
      };
      const tableEvent=tableEvents.find(event=>activeSourceIds.includes(event.id))??tableEvents.find(event=>playing&&tableLocal(event)!==undefined);
      if(tableEvent&&!branches&&session.visualization==='cube'&&playing){
        const spec=tableEvent.tableModulator??tableEvent.tableCarrier!;
        const gate=Math.max(.001,tableEvent.dur);
        const local=playing?((time-tableEvent.t)%gate+gate)%gate:gate*.5;
        const progress=Math.max(0,Math.min(1,local/gate));
        const isRange=(v:any)=>typeof v==='object'&&v!==null&&'start' in v;
        const isSignal=(v:any)=>typeof v==='object'&&v!==null&&'lfos' in v;
        const wave=(kind:string,phase:number)=>kind==='t'?Math.asin(Math.sin(phase))*2/Math.PI:kind==='a'?((phase/(Math.PI*2))%1)*2-1:kind==='q'?Math.sin(phase)>=0?1:-1:Math.sin(phase);
        const value=(v:any,seconds:number)=>{
          if(typeof v==='number')return v;
          if(isRange(v))return (v.direction==='<'?v.end:v.start)+((v.direction==='<'?v.start:v.end)-(v.direction==='<'?v.end:v.start))*progress;
          return v.base+(v.lfos??[]).reduce((sum:number,lfo:any)=>sum+lfo.amplitude*wave(lfo.wave,Math.PI*2*lfo.frequency*seconds),0);
        };
        const harmonics=spec.harmonics.map((h:any)=>{
          const start=typeof h==='number'?h:h.direction==='<'?h.end:h.start;
          const end=typeof h==='number'?h:h.direction==='<'?h.start:h.end;
          return {start,end,now:start+(end-start)*progress};
        });
        const peak=Math.max(.001,...harmonics.flatMap((h:any)=>[Math.abs(h.start),Math.abs(h.end)]));
        // Anchor at the sounding generator point; the table is not a side panel.
        const activePoint=playing?points.find(point=>point.id===String(tableEvent.id)):undefined;
        const ax=activePoint?.x??0,ay=activePoint?.y??0,az=activePoint?.z??0;
        const floorY=-.98;
        const fh=Math.max(.001,Math.abs(value(spec.frequency,local)));
        const shift=spec.shifter?Math.abs(value(spec.shifter,local)):0;
        const tableScale=Math.abs(value(spec.scale,local));
        const scaleGain=Math.min(1,tableScale/300);
        const fan=Math.log2(Math.max(20,fh)/110)*.55+Math.min(.4,shift/200);
        const xs=(i:number)=>harmonics.length===1?0:(i/(harmonics.length-1)-.5)*1.1;
        const px=(i:number)=>ax+Math.cos(fan)*xs(i),pz=(i:number)=>az+Math.sin(fan)*xs(i);
        const floor=project(ax-.72,floorY,az-.34),ceiling=project(ax+.72,floorY,az+.34);
        line(project(ax-.72,floorY,az),project(ax+.72,floorY,az),background?'#9ad7ff12':'#9ad7ff22',.6);
        line(project(ax,floorY,az-.34),project(ax,floorY,az+.34),background?'#9ad7ff12':'#9ad7ff22',.6);
        line(floor,ceiling,background?'#9ad7ff08':'#9ad7ff12',.5);
        const height=(amplitude:number)=>Math.abs(amplitude)/peak*.6*(.15+.85*scaleGain);
        const starts:number[][]=[],ends:number[][]=[],nows:number[][]=[],shadows:number[][]=[];
        harmonics.forEach((h:any,i:number)=>{
          const x=px(i),z=pz(i),base=project(x,ay,z),start=project(x,ay+height(h.start),z),end=project(x,ay+height(h.end),z),current=project(x,ay+height(h.now),z);
          const shadow=project(x,floorY,z);
          line(base,start,background?'#c9a7ff22':'#c9a7ff44',.7);
          line(base,end,background?'#9ad7ff22':'#9ad7ff44',.7);
          line(base,current,background?'#9ad7ff88':'#9ad7ffcc',background?.9:1.2);
          line(current,shadow,background?'#9ad7ff18':'#9ad7ff33',.6);
          starts.push(start);ends.push(end);nows.push(current);shadows.push(shadow);
        });
        for(let i=1;i<nows.length;i++){line(starts[i-1],starts[i],background?'#c9a7ff18':'#c9a7ff33',.6);line(ends[i-1],ends[i],background?'#9ad7ff18':'#9ad7ff33',.6);line(nows[i-1],nows[i],background?'#9ad7ff99':'#9ad7ff',.9);line(shadows[i-1],shadows[i],background?'#9ad7ff12':'#9ad7ff22',.6);}
        const ring=project(ax+Math.cos(fan)*Math.min(.55,fh/700)*.55,floorY,az+Math.sin(fan)*Math.min(.55,fh/700)*.55-Math.min(.35,shift/160)*.25);
        for(let i=0;i<24;i++){const a=i/24*Math.PI*2,b=(i+1)/24*Math.PI*2;line(project(ax+Math.cos(a)*.18,floorY,az+Math.sin(a)*.18),project(ax+Math.cos(b)*.18,floorY,az+Math.sin(b)*.18),background?'#f0c67422':'#f0c67455',.5);}
        line(project(ax-.55,floorY,az),ring,background?'#f0c67433':'#f0c67477',.6);
      }
      // Biological structures retain their generated positions; plain voices follow audio time.
      const runtimeEvents=new Map(visualEvents.map(e=>[e.originId,e]));
      let moving=trajectories?points.map(point=>{const played=runtimeEvents.get(point.event.id);if(played&&(point.event.freqRange||point.event.freqEndRange||point.event.panRandom||point.event.durationRange))point={...point,event:{...point.event,freq:played.freq,pan:played.pan,dur:played.dur}};return {...point,...soundPositionAt(point.event,playing?(score.period?totalTime:time):0)};}):points.map(point=>{
        const traj=point.event.node?.trajectory;if(!traj||traj.length<2||!playing)return point;
        const u=Math.max(0,Math.min(1,(time-point.event.t)/Math.max(.001,point.event.dur)))*(traj.length-1),i=Math.min(traj.length-2,Math.floor(u)),f=u-i,a=traj[i],b=traj[i+1];
        return {...point,x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f,z:a.z+(b.z-a.z)*f};
      });
      const branchSegments=new Map<string,TurtleSegment>(score.lSystems.flatMap((system,index)=>system.turtle?.segments.map(segment=>[`${index}:${segment.id}`,segment] as const)??[]));
      if(branches){
        for(const [key,segment] of branchSegments){
          const elapsed=playing?Math.max(0,Math.min(1,(time-segment.t)/Math.max(.001,segment.dur))):1;
          if(elapsed<=0)continue;
          const end={x:segment.start.x+(segment.end.x-segment.start.x)*elapsed,y:segment.start.y+(segment.end.y-segment.start.y)*elapsed,z:0};
          const active=playing&&elapsed<1;
          line(project(segment.start.x,segment.start.y,segment.start.z),project(end.x,end.y,end.z),active?'#b7f5a0':`rgba(132,190,166,${playing?.62:.46})`,Math.max(.65,2.5-segment.depth*.4));
        }
        moving=moving.filter(point=>!playing||point.event.t<=time).map(point=>{
          const segment=branchSegments.get(`${point.event.lSystemIndex}:${point.event.lSegment}`);if(!segment)return point;
          const progress=playing?Math.max(0,Math.min(1,(time-segment.t)/Math.max(.001,segment.dur))):1;
          return {...point,x:segment.start.x+(segment.end.x-segment.start.x)*progress,y:segment.start.y+(segment.end.y-segment.start.y)*progress,z:0};
        });
      }
      const activeIds=new Set(activeSourceIds);
      const runtimeWaves=new Map(visualEvents.map(e=>[e.originId,e.wave]));
      if(trajectories&&!branches){
        for(const point of points.slice(0,128)){
          let previous=soundPositionAt(point.event,point.event.t);
          for(let i=1;i<=32;i++){
            const next=soundPositionAt(point.event,point.event.t+point.event.dur*i/32);
            line(project(previous.x,previous.y,previous.z),project(next.x,next.y,next.z),`hsla(${(point.event.id*137.508+90)%360},55%,65%,.15)`);
            previous=next;
          }
        }
      }
      if(!flower&&!branches)drawApomixis(ctx,moving,project,time,playing);
      const sorted=flower?[...moving].sort((a,b)=>(a.x-b.x)*Math.sin(angle)+(a.z-b.z)*Math.cos(angle)):moving;
      for(const point of sorted){
        const {event,x,y,z}=point,runtime=score.period!==undefined?event:runtimeEvents.get(event.id),gate=runtime?.gateLevel??1,active=playing&&(score.period!==undefined||activeIds.has(event.id))&&gate>.02,xy=project(x,y,z);
        const age=Math.max(0,(score.period?totalTime:time)-event.t);
        const transitional=event.volume.start!==event.volume.end||(event.volume.points?.length??0)>0;
        // A moving volume is also the object's opacity: v1..v9 -> 10%..100%.
        const transitionAlpha=transitional?.1+.9*Math.max(0,Math.min(9,rampValueAt(event.volume,Math.min(age,event.dur))))/9:undefined;
        const parent=point.parent?lookup.get(point.parent):undefined;
        if(event.cloud){
          // A cloud is one event but many grains: show a deterministic halo whose
          // count and radius follow the current density ramp. No extra audio nodes.
          const density=rampValueAt(event.cloud.density,Math.min(age,event.dur));
          const count=Math.min(28,Math.max(4,Math.round(5+Math.sqrt(Math.max(.1,density))*.55)));
          const spread=5+Math.min(22,Math.sqrt(Math.max(.1,density))*1.1);
          const paint=transitionAlpha??(playing?(active?.95:.3):.6);
          ctx.strokeStyle=`hsla(${(event.id*47)%360},72%,76%,${paint*.34})`;ctx.lineWidth=1;
          ctx.beginPath();ctx.arc(xy[0],xy[1],spread+2,0,Math.PI*2);ctx.stroke();
          for(let grain=0;grain<count;grain++){
            const h=(n:number)=>{const x=Math.sin((event.id+1)*97.13+n*131.71)*43758.5453;return x-Math.floor(x);};
            const a=h(grain*.73+1)*Math.PI*2+time*.12*(grain%3-1),rr=spread*(.25+.75*h(grain*1.91+2));
            ctx.fillStyle=`hsla(${(event.id*47+grain*23)%360},72%,76%,${paint*(.18+.32*h(grain*2.7+3))})`;
            ctx.beginPath();ctx.arc(xy[0]+Math.cos(a)*rr,xy[1]+Math.sin(a)*rr,Math.max(.6,1.2+2.2*h(grain*1.37+4)),0,Math.PI*2);ctx.fill();
          }
        }
        if(!flower&&!branches&&parent&&!event.node?.capsule)line(project(parent.x,parent.y,parent.z),xy,active?'#b7f5a0':playing?'#56724b70':'#65835190',active?1.6:.8);
        if(!flower&&!branches&&event.node?.trajectory&&event.node.trajectory.length>=2){
          const tr=event.node.trajectory;for(let k=1;k<tr.length;k++)line(project(tr[k-1].x,tr[k-1].y,tr[k-1].z),project(tr[k].x,tr[k].y,tr[k].z),active?'#9edbd888':'#7aa89930',active?1.2:.6);
        }
        if(flower){
          const tint=Math.max(0,Math.min(1,(y+1)/2));
          const depth=x*Math.sin(angle)+z*Math.cos(angle);
          const baseAlpha=playing?(active?1:event.t>time ? .25 : .68):.86,alpha=transitionAlpha??baseAlpha;
          ctx.fillStyle=`rgba(${Math.round(82+58*tint)},${Math.round(154+65*tint)},${Math.round(105+125*tint)},${alpha})`;
          const radius=playing&&!active?2:2.6+(event.volume.start+event.volume.end)/18*2.2+(depth+1)*.65;
          if(active){ctx.shadowColor='#91e8eb';ctx.shadowBlur=12;}
          ctx.beginPath();ctx.arc(xy[0],xy[1],radius,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;
          if(active){ctx.strokeStyle='#ec8fbe';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(xy[0],xy[1],radius+4,0,Math.PI*2);ctx.stroke();}
        }else{
          const hue=trajectories?(event.id*137.508+90)%360:85+y*25;
          const perspective=camera.projection==='perspective'?5/Math.max(1,5+y*Math.sin(pitch)+(x*Math.sin(angle)+z*Math.cos(angle))*Math.cos(pitch)):1;const radius=(points.length>256?(active?5:2.8):active?9:6.5)*perspective*(event.node?.capsule?.scale??1);
          const wave=event.waveOptions&&playing?runtimeWaves.get(event.id)??event.wave:event.wave,morph=event.generatorMix===undefined?undefined:generatorMorph(event.generatorMix),fmAmount=morph?.fmMix??(event.modulation?1:0);
          const seed=(score.seed+event.id*997)>>>0,glyphTime=playing?totalTime:0,baseAlpha=playing&&!active?.4:.95*gate,alpha=transitionAlpha??baseAlpha;
          const carrier=(r:number,opacity:number)=>{if(morph){morph.carrier.forEach((weight,i)=>{if(weight>1e-6)drawWaveGlyph(ctx,TONAL_WAVES[i],seed,glyphTime,[x,y,z],r,scale*perspective,angle,pitch,project,hue,active,opacity*weight);});}else drawWaveGlyph(ctx,wave,seed,glyphTime,[x,y,z],r,scale*perspective,angle,pitch,project,hue,active,opacity);};
          if(!active){ctx.fillStyle=`hsla(${hue},42%,60%,${playing?.4:.75})`;ctx.beginPath();ctx.arc(xy[0],xy[1],2,0,Math.PI*2);ctx.fill();}
          else if(fmAmount>0){
            const age=Math.max(0,(score.period?totalTime:time)-event.t),index=rampValueAt(event.index,age);
            carrier(radius*(1+.65*fmAmount),alpha*(1-.73*fmAmount));
            if(morph){morph.modulator.forEach((weight,i)=>{if(weight>1e-6)drawWaveGlyph(ctx,TONAL_WAVES[i],seed+1,glyphTime,[x,y,z],radius*(.4+.4*index/(index+2)),scale*perspective,angle,pitch,project,(hue+48)%360,active,alpha*fmAmount*weight);});}else drawWaveGlyph(ctx,event.modulatorWave??'s',seed+1,glyphTime,[x,y,z],radius*(.4+.4*index/(index+2)),scale*perspective,angle,pitch,project,(hue+48)%360,active,alpha);
            ctx.strokeStyle=`hsla(${hue},65%,78%,${alpha*.65})`;ctx.lineWidth=.8;ctx.beginPath();ctx.arc(xy[0],xy[1],radius*(1+.65*fmAmount),0,Math.PI*2);ctx.stroke();
          }else carrier(radius,alpha);
        }
      }
      if(!session.infoHidden){
      ctx.font='10px ui-monospace,monospace';ctx.fillStyle='#748d82';
      const top=project(0,1,0),bottom=project(1,-1,1);
      const currentAxes=axes;
      if(!branches)ctx.fillText(flower?'PITCH':currentAxes.labels[1],top[0]-(flower?16:45),top[1]-16);
      if(!branches)ctx.fillText(flower?'137.5° · EVENT ORDER':currentAxes.labels[0],bottom[0]-(flower?120:55),bottom[1]+25);
      if(!branches&&!flower)ctx.fillText(currentAxes.labels[2],project(-1,-1,1)[0]-70,project(-1,-1,1)[1]+20);
      }
    }
    const moved=()=>{frameWindow.cancelAnimationFrame(frame);layer?.dispose();layer=undefined;schedule();};window.addEventListener('syno:document-moved',moved);
    const follow=()=>{if(session.followTime&&session.visualization==='stocky')stockyCamera.zoom=Math.max(1,(engine.currentScore??session.score).duration/24);};window.addEventListener('syno:follow-time',follow);
    draw();return()=>{window.removeEventListener('syno:document-moved',moved);window.removeEventListener('syno:follow-time',follow);frameWindow.cancelAnimationFrame(frame);resize.disconnect();layer?.dispose();if(background)canvas.ownerDocument.documentElement.removeAttribute('data-hydra');};
  });
</script>
<svelte:window onpointermove={e=>{if(session.visualization!=='systems'||!canvas){setSystemsHover(undefined);return;}const r=canvas.getBoundingClientRect();setSystemsHover([e.clientX-r.left,e.clientY-r.top]);}} />
<div bind:this={pod} class:background class="growth-pod" data-hydra={hydraLive?'on':undefined} data-axis-x={physicalDisplay?'X · RIGHT':axes.labels[0]} data-axis-y={physicalDisplay?'Y · UP':axes.labels[1]} data-axis-z={physicalDisplay?'Z · DEPTH':axes.labels[2]} data-visualization={session.visualization}>
  {#if !background&&session.visualization==='systems'}<div class="fold-systems-controls"><Systems score={displayedScore}/></div>{/if}
  <canvas class="fold-canvas" bind:this={canvas} use:orbitDrag tabindex={background?-1:0} aria-label={session.visualization==='systems'?'Hybrid system circuits, context curves, regime timeline and agent genealogy. Read-only visualization.':session.visualization==='plot'?'Signal plot: separate measured waveform rows over time. '+(displayedScore.signalPlot?.traces.map(t=>t.label).join(', ')??''):physicalDisplay?'Spatial speaker positions and source trajectories. X right, Y up, Z depth. Camera movement does not change audio.':session.visualization==='stocky'?'Stocky score. Frequency bands in Hz above; intensity envelopes in dB below. Playhead follows transport.':session.visualization==='vocalTract'?'Vocal tract: the 44 tube sections from glottis to lips, shaped by the vowels of the y[] voice at the playhead.':session.visualization==='lsystem'?'L-system branches. Timed trunk, forks and veins; noise and complex sound bodies. Drag to orbit.':soundTrajectories?'Sound trajectories. X pan, Y frequency, Z intensity. One moving point per voice. Drag to orbit.':session.visualization==='phyllotaxis'?'Phyllotaxis points. One point per note; golden-angle event layout. Drag to orbit.':`FOLD growth cube. ${axes.labels.join('; ')}. Drag to orbit; three-finger touch or trackpad drag. Arrow keys rotate the view.`}></canvas>
  {#if !background&&session.visualization==='plot'}<div class="fold-plot-controls"><SignalPlot/></div>{/if}
  {#if !background&&activeTableEvent}<TableScope event={activeTableEvent}/>{/if}
  {#if !background&&session.visualization!=='stocky'&&session.visualization!=='plot'&&session.visualization!=='systems'}<div class="growth-caption"><span>{activeTableEvent?'TABLE · ':''}{session.visualization==='hydra'?(hydraLive?'HYDRA · h[] · audio clock as heard':'HYDRA · no h[] in this score · showing FOLD'):session.visualization==='lsystem'?'L · BRACKETED GROWTH':new Set(displayedScore.events.map(e=>e.growthInstance).filter(id=>id!==undefined)).size>1?'FOREST · '+new Set(displayedScore.events.map(e=>e.growthInstance).filter(id=>id!==undefined)).size+' GROWTHS':soundTrajectories?'TRAJECTORIES · X p / Y Hz / Z v':session.visualization==='vocalTract'?'VOCAL TRACT · 44 TUBES':session.visualization==='phyllotaxis'?'PHYLLOTAXIS · POINTS':(displayedScore.generator||'trajectories · X pan / Y Hz / Z intensity').toUpperCase()}</span><span>{session.visualization==='hydra'?'$o onset · $a anticipation · $x $y $z FOLD · $b beat · $name voice':session.visualization==='lsystem'?(()=>{const active=session.playing?displayedScore.events.find(e=>session.activeIds.includes(e.id)&&e.lSegment!==undefined):undefined;const seg=active&&active.lSystemIndex!==undefined?displayedScore.lSystems[active.lSystemIndex]?.turtle?.segments[active.lSegment!]:undefined;return seg?`seg #${seg.id} · depth ${seg.depth} · len ${seg.len.toFixed(2)} · path ${(seg.morph?.path??0).toFixed(2)}${active?.lSegmentArgs?` · args [${active.lSegmentArgs.map(v=>v.toFixed(2)).join(', ')}]`:''}`:'[ ] fork · + − turn · $x $y $z $depth $len $heading $path $order $rand';})():session.visualization==='cube'?axes.summary+' · s sphere · t pyramid · a ramp · q cube · n noise':'seed '+session.seed+' · drag to orbit · slow Y'}</span></div>{/if}
</div>

<style>.fold-systems-controls{position:absolute;bottom:8px;right:12px;z-index:2}.fold-plot-controls{position:absolute;bottom:8px;right:12px}</style>

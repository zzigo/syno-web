// SPDX-License-Identifier: 0BSD
/** One reader per modulation link. Compile bounded data into closures, never eval score text.
 * Keep this function self-contained: its source also installs the identical worklet kernel. */
export function createSignalReader(program, rate, names=['s']) {
  const finite=x=>Number.isFinite(x)?Math.max(-1e6,Math.min(1e6,x)):0;
  const pole=seconds=>seconds>0?Math.exp(-1/(seconds*rate)):0;
  const build=n=>{
    if(n.kind==='number')return ()=>n.value;
    if(n.kind==='variable'){const index=names.indexOf(n.name);return (x,t,u)=>n.name==='t'?t:n.name==='u'?u:x[index]??0;}
    if(n.kind==='unary'){const a=build(n.value);return (x,t,u)=>n.op==='-'?-a(x,t,u):a(x,t,u);}
    if(n.kind==='binary'){
      const left=build(n.left),right=build(n.right);
      return (x,t,u)=>{const a=left(x,t,u),b=right(x,t,u);return finite(n.op==='+'?a+b:n.op==='-'?a-b:n.op==='*'?a*b:n.op==='/'?(b===0?0:a/b):a**b);};
    }
    const f=n.args.map(build);let state=0,previous=0,elapsed=0,seen=false;
    // Allocate scratch once. All arguments are evaluated once per sample, including nested state.
    const a=new Float64Array(f.length);
    return (x,t,u)=>{
      for(let i=0;i<f.length;i++)a[i]=f[i](x,t,u);
      switch(n.name){
        case 'sin':return Math.sin(a[0]);case 'cos':return Math.cos(a[0]);case 'abs':return Math.abs(a[0]);
        case 'min':{let v=a[0];for(let i=1;i<a.length;i++)v=Math.min(v,a[i]);return v;}
        case 'max':{let v=a[0];for(let i=1;i<a.length;i++)v=Math.max(v,a[i]);return v;}
        case 'clip':return Math.max(a[1],Math.min(a[2],a[0]));
        case 'lag':{const p=pole(a[1]);state=finite(a[0]+p*(state-a[0]));return finite(state);}
        case 'lp':case 'hp':{
          const p=Math.exp(-2*Math.PI*Math.max(0,Math.min(rate*.49,a[1]))/rate);
          state=finite(a[0]+p*(state-a[0]));return finite(n.name==='hp'?a[0]-state:state);
        }
        case 'follow':{
          const level=Math.abs(a[0]),p=pole(level>state?a[1]:a[2]);state=finite(level+p*(state-level));return finite(state);
        }
        case 'edge':{
          // Armed at reset. Emit one sample at the high crossing; rearm only below low.
          if(!state&&a[0]>=a[1]){state=1;return 1;}
          if(state&&a[0]<=a[2])state=0;return 0;
        }
        case 'decay':{
          const fired=a[0]>0&&previous<=0;previous=a[0];
          state=fired?1:state*pole(a[1]);return state;
        }
        case 'hold':{
          if(a[1]>0&&previous<=0)state=a[0];previous=a[1];return state;
        }
        case 'interval':{
          elapsed+=1/rate;
          if(a[0]>0&&previous<=0){state=seen?elapsed:0;elapsed=0;seen=true;}
          previous=a[0];return state;
        }
        case 'since':{
          if(a[0]>0&&previous<=0){elapsed=0;seen=true;}else if(seen)elapsed+=1/rate;
          previous=a[0];return seen?elapsed:0;
        }
        default:return 0;
      }
    };
  };
  const read=build(program);
  return (sample,seconds,phase)=>finite(read(sample,seconds,phase));
}

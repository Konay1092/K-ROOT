import Mascot from './Mascot';
import {WheelSkeleton} from './Skeleton';
import React,{useState,useEffect,useRef} from 'react';
import {api,useApi} from './api';

// The chime in wheel-spin.mp3 begins when the dial finishes rotating.
const spinMs=1950;
const colors=['#ffbb89','#ad99ff','#94ded3','#ffd675','#f699b8','#b6caff'];
function Dial({items,angle,spin,busy}) {
  const count=items.length;
  const half=Math.PI/count;
  const x=140*Math.sin(half), y=-140*Math.cos(half);
  return <div className="wheel">
    <svg aria-hidden="true" viewBox="-150 -150 300 300" style={{transform:'rotate('+angle+'deg)'}}>
      <circle r="150" fill="#fff9ee"/>
      {items.map(({_id,name},i)=>{
        const label=Array.from(name);
        const max=count>6?7:10;
        return <g key={_id} transform={'rotate('+360*i/count+')'}>
          {count===1?<circle r="140" fill={colors[0]}/>:
            <path d={['M0 0 L',-x,y,'A140 140 0 0 1',x,y,'Z'].join(' ')} fill={colors[i%6]} stroke="#fff9ee" strokeWidth="3"/>}
          <circle cy="-128" r="4" fill="#fff9ee"/>
          <text y={count>6?5:-83} transform={count>6?'translate(0,-87) rotate(-90)':undefined}
            fill="#282142" fontSize={Math.min(18,112/Math.min(max,label.length))} fontWeight="700" textAnchor="middle">
            {label.slice(0,max).join('')}{label.length>max?'…':''}
          </text>
        </g>
      })}
    </svg>
    <button onClick={spin} disabled={busy} aria-label="Spin the wheel">SPIN</button>
  </div>;
}

export default function Wheel({home=false,paused=false}) {
  const {data:items,loading,error,retry}=useApi('/spin-titles');
  const [angle,rotate]=useState(0);
  const [start,setStart]=useState(0);
  // Keep labels legible while giving every topic the same chance on each spin.
  const visible=items?.length>12?Array.from({length:12},(_,i)=>items[(start+i)%items.length]):items;
  const [busy,setBusy]=useState(false);
  const [result,setResult]=useState(null);
  const active=useRef(null);
  const sound=useRef(null);
  useEffect(()=>{
    const clip=new Audio('/wheel-spin.mp3');
    clip.volume=0.6;
    sound.current=clip;
    return ()=>{
      active.current?.abort();
      clip.pause();
      sound.current=null;
    };
  },[]);
  async function spin(){
    if(busy||!items?.length)return;
    const controller=new AbortController();
    active.current=controller;
    setBusy(true);
    setResult(null);
    const i=Math.floor(Math.random()*items.length),topic=items[i];
    const slot=items.length>12?Math.floor(Math.random()*12):i;
    setStart((i-slot+items.length)%items.length);
    rotate(Math.ceil(angle/360)*360+1440-360*slot/visible.length);
    const delay=matchMedia('(prefers-reduced-motion: reduce)').matches?0:spinMs;
    const clip=sound.current;
    if(clip){
      clip.currentTime=delay?0:spinMs/1000;
      clip.play().catch(()=>{}); // Keep the wheel usable if audio is blocked.
    }
    const request=api('/spin-titles/'+topic._id+'/paragraphs/random',controller.signal)
      .then(paragraph=>({topic,paragraph})).catch(()=>({topic,failed:true}));
    const [next]=await Promise.all([request,new Promise(resolve=>setTimeout(resolve,delay))]);
    if(!controller.signal.aborted){setResult(next);setBusy(false)}
  }
  const paragraph=result?.paragraph;
  const stage=<section style={{'--spin-duration':spinMs+'ms'}} data-spinning={busy||undefined} className={'hero '+(home?'':'play')}>

    <img src="/seoul-evening.svg" alt="" className="sky"/>
    <div className="intro" data-result={result?true:undefined}>
      <div className="eyebrow">{result?'Your topic':home?'✦  Korean reading wheel':'Reading wheel'}</div>
      <div aria-live="polite">
        <h1>{result?.topic.name || <>Spin a <em>story</em></>}</h1>
        <p>{error?'Could not load topics.':!loading&&!items?.length?'No topics available yet.':
          result?.failed?'Could not load a paragraph.':paragraph?paragraph.title+' · '+paragraph.vocab.length+(paragraph.vocab.length===1?' word':' words'):
          result?'No paragraphs for this topic yet.':home?'Spin the wheel to read a Korean story and learn the words in it.':'Spin to discover a Korean paragraph and practice its vocabulary.'}</p>
      </div>
      <div className="buttons">
        {paragraph&&<a className="cta" href={'/paragraph/'+result.topic._id+'/'+paragraph._id}>Read paragraph →</a>}
        {error?<button className="cta" onClick={retry}>Retry</button>:
          <button className={paragraph?'secondary':'cta'} onClick={spin} disabled={busy||!items?.length}><svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"><path d="M21 10a9 9 0 1 0-2 8M21 4v6h-6"/></svg>{result?'Retry':busy?'Spinning…':'Spin the wheel'}</button>}
      </div>
    </div>
    <Mascot paused={paused} className="wheel-mascot"/>
    {loading?<WheelSkeleton/>:visible?.length>0&&<Dial items={visible} angle={angle} busy={busy} spin={spin}/>}
  </section>;
  return home?stage:<div className="layout game">{stage}</div>;
}

import {CardSkeleton} from './Skeleton';
import React,{useEffect,useRef,useState} from 'react';
import {flushSync} from 'react-dom';
import {api,photoSource} from './api';

export function Photo({word}){
  return <img draggable={false} alt="" decoding="async" referrerPolicy="no-referrer" src={photoSource(word.photoUrl)||'/seoul.jpg'}
    onError={e=>{if(e.currentTarget.getAttribute('src')!=='/seoul.jpg')e.currentTarget.src='/seoul.jpg'}}/>;
}

function Card({word,back}){
  return (
    <span className="turn">
      <span className="side front" aria-hidden={back}>
        <Photo word={word}/>
        <strong lang="ko">{word.korean}</strong>
        <span className="flip-action">Show English / Burmese</span>
      </span>
      <span className="side answer" aria-hidden={!back}>
        <span className="eyebrow">English</span><strong>{word.english}</strong>
        <span className="eyebrow">Burmese</span><strong lang="my">{word.burmese}</strong>
        <span className="flip-action">Show Korean</span>
      </span>
    </span>
  );
}

const translate=x=>'translate3d('+x+'px,0,0)';
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;

export default function Deck({words}){
  const [index,setIndex]=useState(0);
  return <DeckTrack index={index} setIndex={setIndex} total={words.length} wordAt={i=>words[i]}/>;
}

export function VocabularyDeck({data,query,page,pageSize,offset=0,languages=''}){
  const total=data.total??data.items.length;
  const pageCount=Math.ceil(total/pageSize);
  const [index,setIndex]=useState((page-1)*pageSize+offset);
  const current=Math.floor(index/pageSize);
  const [pages,setPages]=useState(()=>new Map([[page-1,data.items]]));
  const [attempt,retry]=useState(0);

  // Keep the current batch and both neighbors ready, including wraparound.
  useEffect(()=>{
    const controller=new AbortController();
    const nearby=new Set([current,(current+1)%pageCount,(current+pageCount-1)%pageCount]);
    const cached=new Map();
    for(const n of nearby){
      if(pages.get(n)?.length===Math.min(pageSize,total-n*pageSize)){
        cached.set(n,pages.get(n));
        continue;
      }
      const params=new URLSearchParams({search:query,page:n+1,limit:pageSize,languages});
      api('/vocabulary?'+params,controller.signal)
        .then(result=>result.items)
        .catch(()=>null)
        .then(items=>{
          if(!controller.signal.aborted)setPages(prev=>new Map(prev).set(n,items));
        });
    }
    setPages(cached);
    return ()=>controller.abort();
  },[current,pageCount,pageSize,total,query,attempt,languages]);

  const wordAt=i=>pages.get(Math.floor(i/pageSize))?.[i%pageSize];
  const failed=pages.has(current)&&!wordAt(index);
  return <>
    <DeckTrack {...{index,setIndex,total,wordAt}} failed={failed}/>
    {failed&&<div className="status" role="alert">
      Could not load this word. <button className="link" onClick={()=>retry(n=>n+1)}>Retry</button>
    </div>}
  </>;
}

function DeckTrack({index,setIndex,total,wordAt,failed}){
  const [back,flip]=useState(false);
  const track=useRef(null);
  const drag=useRef(null);
  const motion=useRef(null);
  const suppressTap=useRef(false);
  const multiple=total>1;
  const at=offset=>(index+offset+total)%total;

  useEffect(()=>()=>motion.current?.cancel(),[]);

  // Move the track directly during a gesture. React updates only when it settles.
  function slide(step){
    if(!multiple||motion.current||drag.current)return;
    const node=track.current;
    const finish=()=>{
      node.style.transform='';
      if(step){
        setIndex(at(step));
        flip(false);
      }
    };
    if(reduced()||!node.animate){finish();return}
    const animation=node.animate([
      {transform:node.style.transform||translate(0)},
      {transform:translate(-step*(node.offsetWidth+32))}
    ],{duration:step?265:160,easing:'cubic-bezier(.2,.75,.24,1)',fill:'forwards'});
    motion.current=animation;
    animation.onfinish=()=>{
      flushSync(finish);
      animation.cancel();
      motion.current=null;
    };
  }

  function start(e){
    if(!e.isPrimary||e.button!==0)return;
    suppressTap.current=!!motion.current;
    if(!multiple||motion.current)return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current={id:e.pointerId,x:e.clientX,y:e.clientY,width:e.currentTarget.offsetWidth};
  }
  function move(e){
    const d=drag.current;
    if(!d||d.id!==e.pointerId)return;
    const dx=e.clientX-d.x,dy=e.clientY-d.y;
    if(!d.axis){
      if(Math.max(Math.abs(dx),Math.abs(dy))<8)return;
      d.axis=Math.abs(dx)>Math.abs(dy)?'x':'y';
      suppressTap.current=true;
    }
    if(d.axis==='x'&&!reduced()){
      track.current.style.transform=translate(Math.max(-d.width,Math.min(dx,d.width)));
    }
  }
  function end(e){
    const d=drag.current;
    if(!d||d.id!==e.pointerId)return;
    drag.current=null;
    if(d.axis!=='x')return;
    const dx=e.clientX-d.x;
    const commit=e.type==='pointerup'&&Math.abs(dx)>=Math.min(65,d.width*.16);
    slide(commit?-Math.sign(dx):0);
  }
  function key(e){
    if(!multiple||e.altKey||e.ctrlKey||e.metaKey)return;
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault();
      slide(e.key==='ArrowRight'?1:-1);
    }
  }
  return <div className="deck" onKeyDown={key} role="group" aria-label="Flashcards">
    <button className="face" onPointerDown={start} onPointerMove={move}
      onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end}
      onClick={e=>{if(wordAt(index)&&!motion.current&&(!e.detail||!suppressTap.current))flip(!back)}}>
      <span ref={track} className="card-track">
        {(multiple?[-1,0,1]:[0]).map(offset=>
          <span className={'card-slot'+(!offset&&back?' reverse':'')} key={offset}
            aria-hidden={offset!==0}>
            {wordAt(at(offset))?<Card key={at(offset)} word={wordAt(at(offset))} back={!offset&&back}/>:
              <span className="side pending-card">{!offset&&failed?'Word unavailable':<CardSkeleton/>}</span>}
          </span>)}
      </span>
    </button>
    {multiple&&<>
      <div className="row">
        <button className="link" onClick={()=>slide(-1)}>← Previous</button>
        <span className="caption" aria-live="polite">{index+1} / {total}</span>
        <button className="link" onClick={()=>slide(1)}>Next →</button>
      </div>
      <p className="gesture">Swipe left for next · Swipe right for previous</p>
    </>}
  </div>;
}

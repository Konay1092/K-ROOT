import {DictionarySkeleton} from './Skeleton';
import React,{useEffect,useState} from 'react';
import {api} from './api';

function dayNumber(){
  const d=new Date();
  return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000;
}

// Wrap a short final page around to the first ten words.
async function dailyWords(day,signal){
  const load=page=>api('/vocabulary?limit=10&page='+page,signal);
  const first=await load(1);
  const page=day%(first.totalPages||1)+1;
  if(page===1)return first.items;
  const next=await load(page);
  return [...new Map([...next.items,...first.items].map(w=>[w._id,w])).values()].slice(0,10);
}

const progressKey='k-root-reading';

function visited(day){
  try{
    // Preserve today's progress for returning learners after the rename.
    const saved=JSON.parse(localStorage.getItem(progressKey) ?? localStorage.getItem('seoulmate-reading'));
    if(saved?.day===day&&Array.isArray(saved.ids))return new Set(saved.ids);
  }catch{}
  return new Set();
}

export function markRead(id){
  const day=dayNumber();
  const ids=visited(day);
  ids.add(id);
  try{localStorage.setItem(progressKey,JSON.stringify({day,ids:[...ids]}))}catch{}
}

export default function DailyWords(){
  const [day,setDay]=useState(dayNumber);
  const [items,setItems]=useState(null);
  const [attempt,retry]=useState(0);
  useEffect(()=>{
    const tick=setInterval(()=>setDay(dayNumber()),60000);
    return ()=>clearInterval(tick);
  },[]);
  useEffect(()=>{
    const controller=new AbortController();
    setItems(null);
    dailyWords(day,controller.signal).then(words=>{
      if(!controller.signal.aborted)setItems(words);
    }).catch(()=>{if(!controller.signal.aborted)setItems(false)});
    return ()=>controller.abort();
  },[day,attempt]);
  const seen=visited(day);
  const count=items?items.filter(w=>seen.has(w._id)).length:0;
  return <section className="daily">
    <div className="row section-head">
      <h2>Today’s words</h2>
      {!!items?.length&&<span className="progress-label">
        <progress value={count} max={items.length} aria-label="Words opened today"/>
        {count} / {items.length} opened
      </span>}
      <a href="/vocab" className="link">See all →</a>
    </div>
    {items===false?<div className="status">Could not load words. <button className="link" onClick={()=>retry(n=>n+1)}>Retry</button></div>:
      items===null?<DictionarySkeleton/>:!items.length?<div className="status">No words yet.</div>:
      <Dictionary items={items} seen={seen}/>}
  </section>;
}

export const Dictionary=React.memo(function Dictionary({items,seen,offset=0,single=false}){
  const headings=<div className="language-headings">
    <span>Korean</span><span>Burmese</span><span>English</span>
  </div>;
  return <div className={'daily-list'+(single?' single':'')}>
    {headings}
    <div className="language-headings-copy" aria-hidden="true">{headings}</div>
    {items.map((word,i)=>
        <a className="entry" href={'/vocab/'+word._id} key={word._id}>
          <span className={'number '+(seen?.has(word._id)?'opened':'')}>{seen?.has(word._id)?'✓':String(offset+i+1).padStart(2,'0')}</span>
          <span lang="ko">{word.korean}</span>
          <span lang="my">{word.burmese}</span>
          <span lang="en">{word.english}</span><i aria-hidden="true">›</i>
        </a>)}</div>;
});

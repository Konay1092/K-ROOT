import Mascot from './Mascot';
import React,{useEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {useApi} from './api';
import Deck,{Photo,VocabularyDeck} from './Deck';
import Wheel from './Wheel';
import LanguageFilter from './LanguageFilter';
import DailyWords,{markRead,Dictionary} from './DailyWords';
import './styles.css';
import './home.css';
import './study.css';
import './shell.css';
import {DictionarySkeleton,CardSkeleton,WordSkeleton,PassageSkeleton} from './Skeleton';
import './skeleton.css';
import Academy,{SchoolHome,SocialLinks,schoolPages} from './Academy';

function State({result,children}) {
  if(result.loading)return children;
  return <div className="status" role="status">{result.error?
    <>Could not load content. <button className="link" onClick={result.retry}>Retry</button></>:'This item is unavailable.'}</div>;
}

function Modes({flash,setFlash}) {
  return <div className="switch" role="group" aria-label="Study mode">
    <button aria-pressed={!flash} onClick={()=>setFlash(false)}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"/></svg>
      Dictionary
    </button>
    <button aria-pressed={flash} onClick={()=>setFlash(true)}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="8" width="18" height="13" rx="3"/><path d="M6 4h12"/></svg>
      Flashcards
    </button>
  </div>;
}

const pageSize=20;

function Vocabulary({paused}) {
  const [flash,setFlash]=useState(false);
  const [input,type]=useState('');
  const [{query,page,languages},setFilter]=useState({query:'',page:1,languages:''});
  useEffect(()=>{
    const timer=setTimeout(()=>setFilter(prev=>prev.query===input.trim()?prev:{...prev,query:input.trim(),page:1}),250);
    return ()=>clearTimeout(timer);
  },[input]);
  const result=useApi('/vocabulary?'+new URLSearchParams({search:query,page,limit:pageSize,languages}));
  const data=result.data;
  return <section className="library">
    <header className="vista">
      <div className="eyebrow">✦ Korean dictionary</div>
      <h1>Vocabulary</h1>
      <Mascot paused={paused}/>
    <div className="search">
      <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>
      </svg>
      <input type="search" aria-label="Search in English, Burmese or Korean" placeholder="Search vocabulary" value={input} onChange={e=>type(e.target.value)}/>
      <LanguageFilter languages={languages} onChange={value=>setFilter({languages:value,query:input.trim(),page:1})}/>
    </div>
    </header>
    <div className="row section-head">
      <h2 aria-live="polite">{query?(data?.total===1?'Search result':'Search results'):'All words'} {data&&<span className="count">{data.total}</span>}</h2>
      <Modes {...{flash,setFlash}}/>
    </div>
    {!data?<State result={result}>{flash?<div className="deck"><CardSkeleton/></div>:<DictionarySkeleton count={pageSize}/>}</State>:!data.items.length?<div className="empty-search" role="status">
        <svg aria-hidden="true" width="48" height="48" viewBox="0 0 48 48" stroke="currentColor" fill="none" strokeWidth="3" strokeLinecap="round">
          <circle cx="20" cy="20" r="14" fill="#f1ebff"/><path d="m30 30 11 11M15 20h10"/>
        </svg>
        <h3>{query?'No words found':'No vocabulary yet'}</h3>
        {query&&<>
          <p>No matches for “{query}”. Try another spelling or change the search language.</p>
          <button className="cta" onClick={()=>{type('');setFilter({query:'',languages:'',page:1})}}>Clear search and filters</button>
        </>}
      </div>:
      flash?<VocabularyDeck key={JSON.stringify([query,page,languages])} languages={languages} data={data} query={query} page={page} pageSize={pageSize}/>:
        <Dictionary items={data.items} single={data.items.length===1} offset={(page-1)*pageSize}/>}
    {!flash&&data?.totalPages>1&&<div className="row pager">
      <button disabled={page===1} onClick={()=>setFilter({query,languages,page:page-1})}>← Previous page</button>
      <span>{page} / {data.totalPages}</span>
      <button disabled={page===data.totalPages} onClick={()=>setFilter({query,languages,page:page+1})}>Next page →</button>
    </div>}
  </section>;
}

function SelectedWordDeck({id}){
  const result=useApi('/vocabulary?'+new URLSearchParams({around:id,limit:pageSize}));
  const data=result.data;
  if(!data)return <State result={result}><div className="deck"><CardSkeleton/></div></State>;
  const offset=data.items.findIndex(word=>word._id===id);
  if(offset<0)return <div className="status" role="alert">Word unavailable. <a className="link" href="/vocab">Browse vocabulary</a></div>;
  return <VocabularyDeck data={data} page={data.page} pageSize={pageSize} query="" offset={offset}/>;
}

function Word({id,paused}) {
  const result=useApi('/vocabulary/'+id);
  const [flash,setFlash]=useState(false);
  const word=result.data;
  useEffect(()=>{if(word?._id)markRead(word._id)},[word]);
  return <article className="word-page">
    <div className="row"><a className="link" href="/vocab">← Vocabulary</a>{flash&&<Mascot paused={paused}/>}<Modes {...{flash,setFlash}}/></div>
    {!word?<State result={result}>{flash?<div className="deck"><CardSkeleton/></div>:<WordSkeleton/>}</State>:flash?<SelectedWordDeck id={word._id}/>:<div className="word-sheet">
      <div className="portrait"><Photo word={word}/></div>
      <div className="word-copy">
      <div className="word-heading">
        <div><div className="eyebrow">Korean</div><h1 lang="ko">{word.korean}</h1></div>
        <Mascot paused={paused}/>
      </div>
      <div className="definition">
        <div><small>English</small>{word.english}</div>
        <div><small>Burmese</small><span lang="my">{word.burmese}</span></div>
      </div>
      <button className="cta" onClick={()=>setFlash(true)}>Practice with flashcard →</button>
      </div>
    </div>}
  </article>;
}

function Paragraph({topic,id,paused}) {
  const result=useApi('/spin-titles/'+topic+'/paragraphs/'+id);
  const title=useApi('/spin-titles/'+topic);
  const [flash,setFlash]=useState(false);
  const [size,resize]=useState(0);
  const paragraph=result.data;
  const words=paragraph?.vocabIds?.filter(Boolean)||[];
  return <article className="passage">
    <div className="row">
      <a href="/spin" className="link">← Spin wheel</a>
      <div className="text-size" role="group" aria-label="Reading text size">
        <button aria-label="Decrease text size" disabled={size<=-1} onClick={()=>resize(size-1)}>A−</button>
        <button aria-label="Increase text size" disabled={size>=3} onClick={()=>resize(size+1)}>A+</button>
      </div>
    </div>
    {!paragraph?<State result={result}><PassageSkeleton/></State>:<>
      <div className="read">
        <header className="vista">
          <div className="eyebrow">✦ {title.data?.name||'Reading'}</div>
          <h1>{paragraph.title}</h1>
          <Mascot paused={paused}/>
        </header>
        <p lang="ko" style={{'--adjust':size*3+'px'}}>{paragraph.description}</p>
      </div>
      <div className="row section-head"><h2>Vocabulary <span className="count">{words.length}</span></h2>{!!words.length&&<Modes {...{flash,setFlash}}/>}</div>
      {!words.length?<p>No linked words yet.</p>:flash?<Deck words={words}/>:<Dictionary items={words} single/>}
    </>}
  </article>;
}

function redirectLegacyLink(){
  const legacy=location.hash.slice(1);
  if(!/^(home|vocab|spin|word\/[\w-]+|paragraph\/[\w-]+\/[\w-]+)$/.test(legacy))return;
  const path=legacy==='home'?'/':'/'+legacy.replace(/^word\//,'vocab/');
  history.replaceState(null,'',path+location.search);
}

redirectLegacyLink();

const destinations=[
  {key:'home',label:'Home',href:'/',icon:<path d="m3 10 9-8 9 8v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z"/>},
  {key:'vocab',label:'Vocabulary',href:'/vocab',icon:<path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"/>},
  {key:'spin',label:'Spin wheel',href:'/spin',icon:<><circle cx="12" cy="12" r="9.5"/><circle cx="12" cy="12" r="2.5"/><path d="M12 2.5v7m0 5v7M3.8 7l6.1 3.7m4.2 2.6 6.1 3.7M3.8 17l6.1-3.7m4.2-2.6L20.2 7"/></>},
  {key:'about',label:'About us',href:'/about',icon:<path d="M2 9l10-6 10 6M4 9v12h16V9M9 21v-7h6v7M12 8v2"/>}
];

function BottomBar({current,school}){
  return <footer className="bottom-bar">
    <div className="footer-brand">
      <span className="signature"><img src="/brand.svg?v=sprout" width="30" height="30" alt=""/> K-ROOT</span>
      <SocialLinks school={school} iconsOnly/>
    </div>
    <div role="navigation" aria-label="Bottom navigation" className="destinations">
      {destinations.map(({key,label,href,icon})=>
        <a key={key} href={href} aria-current={current===key?'page':undefined}>
          <svg aria-hidden="true" viewBox="0 0 24 24">{icon}</svg>{label}
        </a>)}
    </div>
    <small className="credit">
      <span>© 2026 K-ROOT</span>
      <span>Developed by <strong>SaeHa</strong></span>
    </small>
  </footer>;
}

// Fixed offsets keep the flowers in motion across route changes.
const flowers=[
  [6,37,18,4],[92,42,21,14],[14,30,19,15],[84,32,20,6],
  [27,28,16,9],[72,36,18,16],[38,25,20,10],[63,33,21,3],
  [18,40,22,2],[81,34,24,19],[22,27,20,12],[76,26,23,16],
  [11,44,24,22],[89,28,18,8],[46,29,18,7],[57,31,22,19],
  [4,45,21,11],[95,38,22,4],[8,30,17,6],[91,37,20,19],
  [25,26,19,6],[74,36,18,11],[34,32,24,16],[68,27,22,8],
];
// Keep a few blooms visible in the narrow margins beside mobile content.
const edgeFlowers=[
  [2,31,17,3],[98,34,19,7],[2,27,21,10],[98,29,16,2],
  [2,36,19,15],[98,31,23,14],[2,25,18,17],[98,26,17,14],
];

function FlowerFall({edges=false}){
  return <div className={edges?'flower-fall edge-flowers':'flower-fall'} aria-hidden="true">
    {(edges?edgeFlowers:flowers).map(([left,size,duration,delay],i)=>
      <span key={i} style={{left:left+'%',width:size+'px',animationDuration:duration+'s',animationDelay:-delay+'s'}}/>
    )}
  </div>;
}

function App(){
  const [paused,setPaused]=useState(false);
  const school=useApi('/school');
  const [route,navigate]=useState(location.pathname);
  useEffect(()=>{
    function change(){
      redirectLegacyLink();
      navigate(location.pathname);
    }
    window.addEventListener('popstate',change);
    window.addEventListener('hashchange',change);
    return ()=>{
      window.removeEventListener('popstate',change);
      window.removeEventListener('hashchange',change);
    };
  },[]);
  function follow(event){
    if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    const link=event.target.closest('a[href]');
    if(!link||link.origin!==location.origin||link.target||link.hasAttribute('download'))return;
    event.preventDefault();
    if(link.href!==location.href)history.pushState(null,'',link.href);
    navigate(location.pathname);
    window.scrollTo(0,0);
  }
  const [page,id,paragraphId]=route.slice(1).split('/');
  const current=schoolPages.includes(page)?'about':page==='paragraph'?'spin':page||'home';
  return <div className="study" data-paused={paused} onClick={follow}>
    <FlowerFall/>
    <FlowerFall edges/>
    <nav aria-label="Main navigation">
      <a href="/" className="brand"><img src="/brand.svg?v=sprout" width="36" height="36" alt=""/> K-ROOT</a>
      {destinations.map(({key,label,href})=>
        <a key={key} href={href} aria-current={current===key?'page':undefined}>{label}</a>)}
      <button className="flower-control" onClick={()=>setPaused(value=>!value)}
        aria-label={paused?'Resume falling flowers':'Pause falling flowers'}
        title={paused?'Resume falling flowers':'Pause falling flowers'}>
        <img src="/mugunghwa.svg" alt=""/>
        <svg viewBox="0 0 12 12" aria-hidden="true">
          <path fill="currentColor" d={paused?'M3 1L11 6L3 11Z':'M2 1H5V11H2ZM7 1H10V11H7Z'}/>
        </svg>
      </button>
    </nav>
    <main key={route}>
      {page==='vocab'?(id?<Word id={id} paused={paused}/>:<Vocabulary paused={paused}/>):page==='spin'?<Wheel paused={paused}/>:
        page==='paragraph'?<Paragraph topic={id} id={paragraphId} paused={paused}/>:
        schoolPages.includes(page)?<Academy school={school} page={page} id={id}/>:
        <div className="layout"><Wheel home paused={paused}/><SchoolHome school={school}/><DailyWords/></div>}
    </main>
    <BottomBar current={current} school={school.data}/>
  </div>;
}

createRoot(document.getElementById('root')).render(<App/>);

import React,{useState} from 'react';
import {photoSource,submitInquiry,useApi} from './api';
import './academy.css';

const links={about:'About us',teacher:'Teacher',courses:'Courses',inquiry:'သင်တန်းစုံစမ်းရန်'};
export const schoolPages=Object.keys(links);

function Content({result,children}){
  if(result.loading)return <div className="academy-pad skeleton" role="status" aria-label="Loading school information">
    {[45,90,80,65].map(n=><span key={n} className="sk-line" style={{width:n+'%',marginBlock:16}}/>)}
  </div>;
  if(result.error)return <div className="academy-pad" role="alert">This information is unavailable. <button className="link" onClick={result.retry}>Retry</button></div>;
  return children(result.data);
}

const networks=[
  ['facebook','Facebook','M14 22v-9h3l.5-3.5H14V7.3c0-1 .3-1.8 1.8-1.8H18V2.3C17.6 2.2 16.3 2 15 2c-3.1 0-5 1.9-5 5.1v2.4H7V13h3v9z'],
  ['telegram','Telegram','M2 10.8 21 3q1.6-.6 1.2 1.3l-3.3 16q-.3 1.4-1.7.6l-6-4.5 7.1-8.2q.6-.8-.4-.2L8 14.5l-6-2.1q-1.8-.7 0-1.6'],
  ['tiktok','TikTok','M13 2h3.5a5.8 5.8 0 0 0 5.2 5.3V11a9 9 0 0 1-5.2-1.7v6.3A6.5 6.5 0 1 1 11 9.2v3.7a3 3 0 1 0 2 2.7z']
];

export function SocialLinks({school,iconsOnly=false}){
  const active=networks.filter(([key])=>school?.[key]);
  if(!active.length)return null;
  return <div className="school-social" role="group" aria-label="School social media">
    {active.map(([key,label,path])=><a key={key} href={school[key]} aria-label={label} target="_blank" rel="noopener noreferrer">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d={path}/></svg>
      {!iconsOnly&&label}
    </a>)}
  </div>
}

function Intro({school,home=false,teacher}){
  const Heading=home?'h2':'h1';
  return <section className="academy-hero">
    <div className="academy-pad">
      <div className="eyebrow">✦ About our school</div>
      <Heading>{school.name}</Heading>
      <p>{school.about}</p>
      {home&&teacher&&<a className="teacher-link" href="/teacher">
        <img alt="" src={photoSource(teacher.photoUrl)||'/brand.svg'}/>Meet {teacher.name} →</a>}
      <div className="academy-actions">
        <a className="cta" href={home?'/about':'/courses'}>{home?'About us':'Explore courses'} →</a>
        <a href="/inquiry" className="link" lang="my">{links.inquiry}</a>
      </div>
      <SocialLinks school={school}/>
    </div>
    <img className="campus" src={photoSource(school.photoUrl)||'/seoul.jpg'} alt={school.photoUrl?school.name:'Seoul'}/>
  </section>
}

export function SchoolHome({school}){
  const teacher=useApi('/teacher');
  return <div className="academy school-home">
    <Content result={school}>{data=><Intro school={data} home teacher={teacher.data}/>}</Content>
    <Catalog home/>
  </div>
}

function Teacher({full=false}){
  const teacher=useApi('/teacher');
  const Heading=full?'h1':'h2';
  return <Content result={teacher}>{t=><section className="academy-pad teacher-intro">
    <div className="portrait">{t.photoUrl?<img src={photoSource(t.photoUrl)} alt={t.name}/>:<img className="sprout" alt="" src="/brand.svg"/>}</div>
    <div><div className="eyebrow">Meet your teacher</div><Heading>{t.name}</Heading>
      {t.about&&<p>{t.about}</p>}
      {full&&t.focus&&<><h3>Inside a lesson</h3><p>{t.focus}</p></>}
      {full?<a className="cta" href="/inquiry">Ask about a class →</a>:<a className="link" href="/teacher">Teacher profile →</a>}
    </div>
  </section>}</Content>
}

function About({school}){
  return <>
    <Content result={school}>{s=><>
      <Intro school={s}/>
      <section className="academy-pad">
        <div className="eyebrow">How we learn</div>
        <h2>From one word to a full paragraph</h2>
        {s.focus&&<p>{s.focus}</p>}
        <div className="academy-steps">
          {[
            ['Find a word','Look up Korean words using English or Burmese meanings.','/vocab'],
            ['Test your memory','Flip a flashcard to check the meaning, then swipe to the next word.','/vocab'],
            ['Read in context','Spin for a passage and review the words that appear in it.','/spin']
          ].map(([title,copy,href],i)=><a href={href} key={title}><b>0{i+1}</b><h3>{title} ↗</h3><p>{copy}</p></a>)}
        </div>
      </section>
    </>}</Content>
    <Teacher/><Catalog/>
  </>
}

function Catalog({home=false,full=false}){
  const [page,setPage]=useState(1);
  const result=useApi('/courses?limit='+(home?2:6)+'&page='+page);
  const Heading=full?'h1':'h2';
  return <section className="academy-pad">
    <div className="row"><Heading>Courses</Heading>{!full&&<a href="/courses" className="link">All courses →</a>}</div>
    <Content result={result}>{({items,totalPages})=><>
      {!items.length&&<p>No classes are listed yet. Ask us about the next intake.</p>}
      {items.map(c=><a key={c._id} className="course-row" href={'/courses/'+c._id}>
        <div><h3>{c.name}</h3><span>{c.level} · {c.format}</span><br/>{c.schedule}</div>
        <strong>{c.fee}</strong><span className="link">View course →</span>
      </a>)}
      {full&&totalPages>1&&<div className="row">
        <button disabled={page===1} onClick={()=>setPage(page-1)}>← Previous</button>{page} / {totalPages}
        <button disabled={page===totalPages} onClick={()=>setPage(page+1)}>Next →</button>
      </div>}
    </>}</Content>
    {!home&&<p>Unsure where to start? <a className="link" href="/inquiry">Ask about your level →</a></p>}
  </section>
}

function Course({id}){
  const result=useApi('/courses/'+encodeURIComponent(id)),teacher=useApi('/teacher');
  return <section className="academy-pad">
    <a className="link" href="/courses">← All courses</a>
    <Content result={result}>{c=><div className="academy-split">
      <div><div className="eyebrow">{c.level}</div><h1>{c.name}</h1><p>{c.description}</p></div>
      <div className="academy-box">
        <a className="link" href="/teacher">{teacher.data?.name}</a>
        <p>{c.schedule}<br/>{c.format}</p><h2>{c.fee}</h2>
        <a href={'/inquiry/'+c._id} className="cta" lang="my">{links.inquiry}</a>
      </div>
    </div>}</Content>
  </section>
}

function Inquiry({id,school}){
  const courses=useApi('/courses');
  const [busy,setBusy]=useState(false),[sent,setSent]=useState(false),[error,setError]=useState('');
  async function send(e){
    e.preventDefault();
    if(busy)return;
    const values=Object.fromEntries(new FormData(e.currentTarget));
    if(!values.courseId)delete values.courseId;
    setBusy(true);setError('');
    try{await submitInquiry(values);setSent(true);window.scrollTo(0,0)}
    catch(err){setError(err.message||'Could not send your inquiry. Please try again.')}
    finally{setBusy(false)}
  }
  if(sent)return <section className="academy-pad" role="status"><h1>Inquiry received</h1>
    <p lang="my">သင့်မေးခွန်းကို လက်ခံရရှိပါပြီ။ ကျေးဇူးတင်ပါတယ်။</p><a className="cta" href="/courses">Browse courses →</a></section>;
  return <section className="academy-pad academy-split">
    <div><div className="eyebrow">Course inquiry</div><h1 lang="my">{links.inquiry}</h1>
      <p lang="my">သင်တန်းချိန်၊ သင်တန်းကြေးနဲ့ ကိုယ်တက်သင့်တဲ့ အတန်းအကြောင်း မေးမြန်းနိုင်ပါတယ်။</p>
      <p>Leave your phone number or email so the school can reply.</p>
      <SocialLinks school={school.data}/>
    </div>
    <Content result={courses}>{items=><form className="academy-box" onSubmit={send} aria-busy={busy}>
      {id&&!items.some(c=>c._id===id)&&<p role="alert">That course is no longer listed. Choose another option below.</p>}
      <label>Course<select name="courseId" defaultValue={id||''}>
        <option value="">Help me choose</option>
        {items.map(c=><option key={c._id} value={c._id}>{c.name} · {c.schedule}</option>)}
      </select></label>
      <label>Your name<input name="name" autoComplete="name" maxLength={150} required/></label>
      <label>Phone or email<input name="contact" placeholder="09… or name@example.com" maxLength={150} required/></label>
      <label>Your question<textarea name="message" rows="4" required maxLength={2000}/></label>
      {error&&<p role="alert">{error}</p>}
      <button className="cta" disabled={busy}>{busy?'Sending…':'Send inquiry →'}</button>
    </form>}</Content>
  </section>
}

export default function Academy({page,id,school}){
  return <div className="academy">
    <div className="academy-links" role="navigation" aria-label="School">
      {schoolPages.map(key=><a key={key} aria-current={page===key?'page':undefined} href={'/'+key}>{links[key]}</a>)}
    </div>
    {page==='about'?<About school={school}/>:page==='teacher'?<><Teacher full/><Catalog/></>:
      page==='courses'?(id?<Course id={id}/>:<Catalog full/>):<Inquiry id={id} school={school}/>}
  </div>
}

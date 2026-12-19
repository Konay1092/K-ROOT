import React,{useEffect,useRef,useState} from 'react';

const options={korean:'Korean',burmese:'Burmese',english:'English'};

export default function LanguageFilter({languages,onChange}){
  const [open,setOpen]=useState(false);
  const root=useRef(null),trigger=useRef(null);
  const selected=languages?languages.split(','):[];
  const label=selected.length===1?options[selected[0]]:
    selected.length===2?'2 languages':'All languages';

  useEffect(()=>{
    if(!open)return;
    function outside(e){if(!root.current?.contains(e.target))setOpen(false)}
    document.addEventListener('pointerdown',outside);
    document.addEventListener('focusin',outside);
    return ()=>{
      document.removeEventListener('pointerdown',outside);
      document.removeEventListener('focusin',outside);
    };
  },[open]);

  function close(){
    setOpen(false);
    trigger.current.focus();
  }
  function toggle(key){
    const next=selected.includes(key)?selected.filter(k=>k!==key):[...selected,key];
    onChange(next.join(','));
  }
  return <div className="language-filter" ref={root}
    onKeyDown={e=>{if(e.key==='Escape'&&open)close()}}>
    <button ref={trigger} className="language-trigger" aria-expanded={open}
      aria-controls={open?'language-options':undefined} onClick={()=>setOpen(!open)}>
      {label}
      <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true">
        <path d="M3 6l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
      </svg>
    </button>
    {open&&<div id="language-options" role="group" aria-label="Search languages">
      <label><input type="checkbox" checked={!selected.length||selected.length===3}
        onChange={()=>onChange('')}/>All languages</label>
      {Object.entries(options).map(([key,name])=>
        <label key={key}><input type="checkbox" checked={selected.includes(key)}
          onChange={()=>toggle(key)}/>{name}</label>)}
      <button className="cta" onClick={close}>Done</button>
    </div>}
  </div>;
}

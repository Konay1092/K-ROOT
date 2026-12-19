import React from 'react';

function Lines({widths}){
  return widths.map((width,index)=><span className="sk-line" key={index} style={{width:width+'%'}}/>);
}

export function DictionarySkeleton({count=10,single=false}){
  return <div className={'daily-list skeleton'+(single?' single':'')} role="status" aria-label="Loading vocabulary">
    {Array.from({length:count},(_,i)=>
      <div className="entry" key={i} aria-hidden="true">
        <span className="number"/><strong className="sk-line" style={{width:i%3===1?'82%':'60%'}}/>
        <span className="sk-line" style={{width:i%2?'62%':'83%'}}/>
        <small className="sk-line" style={{width:i%3?'76%':'58%'}}/><i/>
      </div>)}
  </div>;
}

export function WheelSkeleton(){
  return <div className="wheel sk-wheel skeleton" role="status" aria-label="Loading wheel">
    <span/>
  </div>;
}

export function WordSkeleton(){
  return <div className="word-sheet skeleton" role="status" aria-label="Loading word">
    <div className="portrait"/>
    <div className="word-copy">
      <Lines widths={[26,62]}/>
      <div className="definition">
        <div><Lines widths={[22,68]}/></div>
        <div><Lines widths={[25,54]}/></div>
      </div>
      <span className="sk-line sk-button"/>
    </div>
  </div>;
}

export function PassageSkeleton(){
  return <>
    <div className="read skeleton" role="status" aria-label="Loading paragraph">
      <header className="vista"><Lines widths={[18,46]}/></header>
      <p><Lines widths={[95,88,98,60]}/></p>
    </div>
    <div className="row section-head"><span className="sk-line sk-heading"/></div>
    <DictionarySkeleton single count={3}/>
  </>;
}

export function CardSkeleton(){
  return <span className="sk-card skeleton" role="status" aria-label="Loading flashcard">
    <Lines widths={[100,48,30]}/>
  </span>;
}

import React from 'react';

export default function Mascot({paused,className='study-mascot'}){
  return <picture className={className} aria-hidden="true">
    {!paused&&<source media="(prefers-reduced-motion: no-preference)" srcSet="/mascot.webp"/>}
    <img src="/mascot-still.webp" width="320" height="320" decoding="async" alt=""/>
  </picture>;
}

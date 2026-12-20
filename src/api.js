import {useState,useEffect} from 'react';

const base = (import.meta.env.VITE_API_URL || 'http://localhost:4000/api').replace(/\/$/, '');
export const photoSource = url => url?.startsWith('/') ? base + url : url;

export async function api(path,signal) {
  const response = await fetch(base + path,{signal});
  if (!response.ok) throw new Error('Could not load this content.');
  const text = await response.text();
  return text ? JSON.parse(text) : null;
}

async function allPages(path,signal) {
  const items = [];
  let page = 1, pages;
  do {
    const result = await api(path+'?limit=100&page='+page,signal);
    items.push(...result.items);
    pages = result.totalPages;
  } while (++page <= pages);
  return items;
}

export function useApi(path) {
  const [result,set] = useState({});
  const [attempt,retry] = useState(0);
  useEffect(()=>{
    const control = new AbortController();
    const {signal} = control;
    set({path,loading:true});
    const request = ['/spin-titles','/courses'].includes(path) ? allPages(path,signal) : api(path,signal);
    request.then(data=>{ if (!signal.aborted) set({path,data}); })
      .catch(()=>{ if (!signal.aborted) set({path,error:true,retry:()=>retry(x=>x+1)}); });
    return ()=>control.abort();
  },[path,attempt]);
  return result.path === path ? result : {loading:true};
}

export async function submitInquiry(values){
  const response=await fetch(base+'/inquiries',{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(values)
  });
  const result=await response.json();
  if(!response.ok || !result.received){
    throw new Error([result.message].flat().join(' ') || 'Could not send your inquiry.');
  }
}

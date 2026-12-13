'use client';
import Link from 'next/link';
import {useState} from 'react';
import {canonicalHref} from '@/lib/site-data';

export type SitemapGroup={title:string;pages:{label:string;href:string}[]};

/** Filterable grid of numbered cards, one per group, each listing page names and their paths. */
export function SitemapDirectory({groups}:{groups:SitemapGroup[]}){
 const [query,setQuery]=useState('');
 const q=query.trim().toLowerCase();
 const total=groups.reduce((n,g)=>n+g.pages.length,0);
 const match=(p:{label:string;href:string})=>!q||`${p.label} ${p.href}`.toLowerCase().includes(q);
 const shown=groups.reduce((n,g)=>n+g.pages.filter(match).length,0);
 return <section className="bs-sitemap" aria-label="All pages">
  <div className="bs-shell">
   <div className="bs-sm-tools">
    <label className="bs-sm-filter">
     <svg aria-hidden="true" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>
     <input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Filter pages, e.g. crm, hosting, faq" aria-label="Filter pages" autoComplete="off"/>
    </label>
    <span className="bs-sm-status" role="status" aria-live="polite">{q?`${shown} of ${total} pages`:''}</span>
   </div>
   <div className="bs-sm-grid">
    {groups.map((g,i)=>{const pages=g.pages.filter(match);if(!pages.length)return null;return <div className="bs-sm-col" key={g.title}>
     <div className="bs-sm-meta"><span className="bs-sm-index">{String(i+1).padStart(2,'0')}</span><span>{g.pages.length} {g.pages.length===1?'page':'pages'}</span></div>
     <h2>{g.title}</h2>
     <ul className="bs-sm-list">{pages.map(p=><li key={p.href}><Link href={canonicalHref(p.href)}><span>{p.label}</span><code>{canonicalHref(p.href)}</code></Link></li>)}</ul>
    </div>;})}
   </div>
   {q&&!shown&&<p className="bs-sm-empty">No page matches that filter.</p>}
  </div>
 </section>;
}

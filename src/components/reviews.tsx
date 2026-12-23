'use client';
import {useEffect,useLayoutEffect,useRef,useState,type ComponentProps} from 'react';
import {createPortal} from 'react-dom';
import {useApp} from './context';
import {ReviewsPage} from './reviews-module/page';

/* Review card in the first paint (2026-12-24).
   The home review list is a Shadow DOM: its stylesheet is a whole design system that must not leak into the workspace.
   Until now the shadow root was attached in a client effect, so the card popped in after hydration and a late
   stylesheet download. The server now ships the finished list inside a declarative shadow root
   (<template shadowrootmode>), which the HTML parser turns into a real shadow root before the first paint.
   On hydration React takes that same root over before the browser paints again: nothing appears late, nothing flashes.
   The stylesheet and its font are preloaded from app/layout. Do not move the list back to an effect-only mount. */
const REVIEWS_CSS_HREF='/reviews-assets/reviews.css?v=20261219-review-v5c';
const isServer=typeof window==='undefined';
const shadowProps={'shadowrootmode':'open'} as unknown as ComponentProps<'template'>;
/* Parser-inserted right after the shadow root exists. The theme is only known from localStorage (app/layout reads
   it before paint), so mirror it onto the server-rendered list. A no-op once React owns the list. It is shipped as
   inline HTML inside a hidden <span>: a <script> element created by React itself is never executed and is flagged. */
const THEME_SYNC="try{var h=document.currentScript.closest('[data-home-review-list]'),c=h&&h.shadowRoot&&h.shadowRoot.querySelector('.review-root');if(c)c.classList.toggle('dark',document.documentElement.dataset.theme==='dark')}catch(e){}";
const THEME_SYNC_HTML='<script>'+THEME_SYNC+'</scr'+'ipt>';

function attachReviewsShadow(el:HTMLDivElement){
 const root=el.shadowRoot??el.attachShadow({mode:'open'});
 let container=root.querySelector<HTMLDivElement>('.review-root');
 if(!container){
  const css=document.createElement('link');
  css.rel='stylesheet';
  css.href=REVIEWS_CSS_HREF;
  root.append(css);
  container=document.createElement('div');
  container.className='review-root';
  root.append(container);
 }
 return container;
}

export function Reviews(){return <ReviewsSurface/>}
export function HomeReviewList(){return <ReviewsSurface listOnly/>}

function ReviewsSurface({listOnly=false}:{listOnly?:boolean}){
 const {lang}=useApp();
 const host=useRef<HTMLDivElement>(null);
 const owner=useRef<HTMLDivElement|null>(null);
 const [mount,setMount]=useState<HTMLDivElement|null>(null);
 const [theme,setTheme]=useState('light');
 const list=<div className={'page page-overview'+(listOnly?' overview-list-only':'')}><ReviewsPage lang={lang} listOnly={listOnly}/></div>;

 useLayoutEffect(()=>{
  const el=host.current;
  if(!el)return;
  const fromServer=Boolean(el.shadowRoot); // declarative shadow root from the first document
  const container=attachReviewsShadow(el);
  if(owner.current===container)return; // React already owns this list (StrictMode replay, Fast Refresh)
  /* A server-rendered list is static markup: hand the container to React exactly once, before the browser paints
     again. Without a server-rendered list (client-side mount) keep the no-flash rule: wait for the stylesheet. */
  const takeOver=()=>{
   if(owner.current===container)return;
   container.replaceChildren();
   owner.current=container;
   setMount(container);
   setTheme(document.documentElement.dataset.theme==='dark'?'dark':'light');
  };
  const link=el.shadowRoot?.querySelector<HTMLLinkElement>('link[rel=stylesheet]')??null;
  if(fromServer||!link||link.sheet)takeOver();
  else{link.addEventListener('load',takeOver,{once:true});link.addEventListener('error',takeOver,{once:true});}
 },[]);

 useEffect(()=>{
  const sync=()=>setTheme(document.documentElement.dataset.theme==='dark'?'dark':'light');
  const observer=new MutationObserver(sync);
  observer.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  return()=>observer.disconnect();
 },[]);

 useEffect(()=>{
  if(mount){
   mount.classList.toggle('dark',theme==='dark');
   mount.lang=lang;
  }
 },[mount,theme,lang]);

 return (
  <div
   ref={host}
   data-home-review-list={listOnly?"" : undefined}
   style={listOnly?{minWidth:0,minHeight:0,height:'100%'}:{minWidth:0,height:'calc(100dvh - 56px)',minHeight:560}}
  >
   {isServer&&<template {...shadowProps}><link rel="stylesheet" href={REVIEWS_CSS_HREF}/><div className="review-root" lang={lang}>{list}</div></template>}
   <span hidden dangerouslySetInnerHTML={{__html:THEME_SYNC_HTML}}/>
   {mount&&createPortal(list,mount)}
  </div>
 );
}

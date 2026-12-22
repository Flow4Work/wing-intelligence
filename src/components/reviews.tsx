'use client';
import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {useApp} from './context';
import {ReviewsPage} from './reviews-module/page';
export function Reviews(){return <ReviewsSurface/>}
export function HomeReviewList(){return <ReviewsSurface listOnly/>}
function ReviewsSurface({listOnly=false}:{listOnly?:boolean}){
 const {lang}=useApp();
 const host=useRef<HTMLDivElement>(null);
 const [mount,setMount]=useState<HTMLDivElement|null>(null);
 const [theme,setTheme]=useState('light');
 useEffect(()=>{const el=host.current;if(!el)return;if(!document.getElementById('reviews-inter-font')){const font=document.createElement('style');font.id='reviews-inter-font';font.textContent="@font-face{font-family:ReviewsInter;src:url('/reviews-assets/inter-latin-wght-normal-Dx4kXJAl.woff2') format('woff2');font-weight:100 900;font-display:swap}";document.head.append(font);}const root=el.shadowRoot??el.attachShadow({mode:'open'});let container=root.querySelector<HTMLDivElement>('.review-root');if(!container){const css=document.createElement('link');css.rel='stylesheet';css.href='/reviews-assets/reviews.css?v=20261219-review-v5c';root.append(css);container=document.createElement('div');container.className='review-root';root.append(container);}setMount(container);const sync=()=>setTheme(document.documentElement.dataset.theme==='dark'?'dark':'light');sync();const observer=new MutationObserver(sync);observer.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});return()=>observer.disconnect();},[]);
 useEffect(()=>{if(mount){mount.classList.toggle('dark',theme==='dark');mount.lang=lang;}},[mount,theme,lang]);
 return <div ref={host} data-home-review-list={listOnly ? "" : undefined} style={listOnly?{minWidth:0,minHeight:0,height:"100%"}:{minWidth:0,height:'calc(100dvh - 56px)',minHeight:560}}>{mount&&createPortal(<div className={"page page-overview"+(listOnly?" overview-list-only":"")}><ReviewsPage lang={lang} listOnly={listOnly}/></div>,mount)}</div>;
}

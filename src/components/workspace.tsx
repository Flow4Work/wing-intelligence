'use client';
/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { CircleAlert, CalendarDays, ChevronDown, Search, Globe2, LayoutDashboard, Menu, Moon, Sun, X } from 'lucide-react';
import { WorkspaceSkeleton } from './workspace-skeleton';
import { Home } from './home';
import { Creators } from './directories';
import { GrowthResearch } from './growth-research';
import { growthTabs } from '@/lib/growth-research';
import { StrategyAgent } from './strategy-agent';
import { PublicReport } from './report';
import { Button, Empty, IconButton } from './ui';
import { Context, Modal, navItems } from './context';
import { ModalView } from './modals';
import { Fields, Kind, Lang, Workspace as WorkspaceData } from '@/lib/types';
import { t } from '@/lib/i18n';
import './sidebar-research.css';

async function request<T>(url:string,body?:Record<string,unknown>|FormData):Promise<T> {
 const response=await fetch(url,body===undefined?{cache:'no-store'}:body instanceof FormData?{method:'POST',body}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
 const parsed=await response.json().catch(()=>({}));
 if(!response.ok) throw Error(parsed.error||'serverError');
 return parsed as T;
}
let cachedWorkspace:WorkspaceData|null=null;
let cachedAt=0;
let workspaceEpoch=0;
let pendingWorkspace:Promise<WorkspaceData|null>|null=null;
function resetWorkspace(){workspaceEpoch++;cachedWorkspace=null;cachedAt=0;pendingWorkspace=null;}
function rememberWorkspace(value:WorkspaceData){resetWorkspace();cachedWorkspace=value;cachedAt=Date.now();}
function loadWorkspace(){if(pendingWorkspace)return pendingWorkspace;const epoch=workspaceEpoch;const task=request<WorkspaceData>('/api/workspace').then(value=>{if(epoch!==workspaceEpoch)return null;cachedWorkspace=value;cachedAt=Date.now();return value;}).catch(error=>{if(epoch!==workspaceEpoch)return null;throw error;}).finally(()=>{if(pendingWorkspace===task)pendingWorkspace=null;});pendingWorkspace=task;return task;}
const menuIcons=[LayoutDashboard,Globe2,CalendarDays];
function Brand(){
 const brand='Wing';
 const long=brand.length>13;
 return <div className="brand workspace-brand"><img src="/brand/agent-mochi.webp" alt="" width={28} height={28} className="workspace-brand-character" aria-hidden="true"/><div className="workspace-brand-copy"><div className="workspace-brand-name"><strong>{long?brand:brand+' Agent'}</strong></div><div className="workspace-brand-description">{long?"Agent · Leo's Portfolio":"Leo's Portfolio"}</div></div></div>;
}
function Login({lang,setLang,token,onSuccess}:{lang:Lang;setLang:(l:Lang)=>void;token?:string;onSuccess:()=>void}){
 const [name,setName]=useState(''),[code,setCode]=useState(''),[error,setError]=useState(''),[working,setWorking]=useState(false),[local,setLocal]=useState(false);
 useEffect(()=>{request<{local:boolean}>('/api/access').then(x=>setLocal(x.local)).catch(()=>{});},[]);
 const signIn=async (useLocal=false)=>{
  setWorking(true);setError('');
  try { await request('/api/access',{token:token||code,name,local:useLocal});onSuccess(); }
  catch(err){setError(t(lang,(err as Error).message));}
  finally{setWorking(false);}
 };
 const submit=(e:FormEvent)=>{e.preventDefault();void signIn();};
 return <main className="login-page"><div className="login-top"><Brand/><Button onClick={()=>setLang(lang==='en'?'ko':'en')}>{lang==='en'?'한국어':'English'}</Button></div>
  <section className="login-card">
   <h1>{t(lang,token?'Join workspace':'Sign in',token?'워크스페이스 참여':undefined)}</h1><p>{t(lang,token?'Set your display name to redeem this invitation.':'Use your workspace access code or invitation link.',token?'표시 이름을 입력해 초대를 수락하세요.':'워크스페이스 접근 코드 또는 초대 링크를 사용하세요.')}</p>
   <form onSubmit={submit} className="stack"><label className="field"><span>{t(lang,'Name')}</span><input value={name} onChange={e=>setName(e.target.value)} required={!!token} autoComplete="name"/></label>{!token&&<label className="field"><span>{t(lang,'Access code')}</span><input type="password" required value={code} onChange={e=>setCode(e.target.value)} autoComplete="current-password"/></label>}
    {error&&<p className="error" role="alert">{error}</p>}<Button variant="primary" type="submit" disabled={working}>{t(lang,working?'Loading':'Sign in')}</Button>
   </form>{local&&!token&&<Button onClick={()=>signIn(true)} disabled={working}>{t(lang,'Continue as local owner')}</Button>}
  </section></main>;
}
const LANG_COOKIE='wing-language';
export default function Workspace({initialLang='en',initialWorkspace=null,needsSession=true,initialError=''}:{initialLang?:Lang;initialWorkspace?:WorkspaceData|null;needsSession?:boolean;initialError?:string}){
 const router=useRouter();
 const pathname=usePathname()||'/';
 const [section,part]=pathname.split('/').filter(Boolean);
 useEffect(()=>{if(section==='settings')router.replace('/');},[section,router]);
 const isPublic=section==='shared', isJoining=section==='join';
 const [lang,setLanguage]=useState<Lang>(initialLang),[data,setData]=useState<WorkspaceData|null>(initialWorkspace),[error,setError]=useState(initialError),[modal,setModal]=useState<Modal|null>(null),[mobile,setMobile]=useState(false),[notice,setNotice]=useState('');
 const [researchExpanded,setResearchExpanded]=useState<{path:string;open:boolean}|null>(null);
 const researchActive=section==='market-research';
 const researchOpen=researchExpanded?.path===pathname?researchExpanded.open:researchActive;
 const [theme,setTheme]=useState<'light'|'dark'>('light');
 useEffect(()=>{const timer=window.setTimeout(()=>{const next=localStorage.getItem('wing-theme')==='dark'?'dark':'light';setTheme(next);document.documentElement.dataset.theme=next;},0);return()=>window.clearTimeout(timer);},[]);
 const toggleTheme=()=>{const next=theme==='light'?'dark':'light';setTheme(next);document.documentElement.dataset.theme=next;localStorage.setItem('wing-theme',next);};
 const changeLang=useCallback((next:Lang)=>{setLanguage(next);document.documentElement.lang=next;localStorage.setItem('wing-language',next);document.cookie=LANG_COOKIE+'='+next+';path=/;max-age=31536000;samesite=lax';},[]);
 const bootstrap=useCallback(()=>{
  setError('');
  if(cachedWorkspace){setData(cachedWorkspace);if(Date.now()-cachedAt<30000)return;}
  void loadWorkspace().then(value=>{if(value)setData(value);}).catch(e=>{if(!cachedWorkspace||e.message==='signInRequired'){resetWorkspace();setData(null);setError(e.message);}});
 },[]);
 useEffect(()=>{
  const flag=new URLSearchParams(location.search).get('lang');
  const first=window.setTimeout(()=>{
   let stored:string|null=null;
   try {stored=localStorage.getItem(LANG_COOKIE);} catch {}
   const next=isPublic&&flag?(flag==='ko'?'ko':'en'):(stored==='ko'||stored==='en'?stored:initialLang);
   setLanguage(next);document.documentElement.lang=next;
   if(!isPublic&&next!==initialLang)document.cookie=LANG_COOKIE+'='+next+';path=/;max-age=31536000;samesite=lax';
  },0);
  return()=>window.clearTimeout(first);
 },[initialLang,isPublic]);
 useEffect(()=>{
  if(isPublic||isJoining||initialError)return;
  if(!initialWorkspace){bootstrap();return;}
  if(needsSession)void request('/api/workspace?view=session').catch(()=>bootstrap());
 },[bootstrap,initialWorkspace,needsSession,initialError,isPublic,isJoining]);

 useEffect(()=>{if(!notice)return;const timer=setTimeout(()=>setNotice(''),4000);return()=>clearTimeout(timer);},[notice]);
 const mutate=async(body:Record<string,unknown>|FormData)=>{
  const result=await request<{id?:string;token?:string;workspace:WorkspaceData}>('/api/workspace',body);
  rememberWorkspace(result.workspace);setData(result.workspace);
  return result;
 };
 const save=(kind:Kind,fields:Fields,parent='',id?:string)=>mutate({action:'save',kind,fields,parent,id});
 const signOut=()=>{void request('/api/access',{action:'logout'}).then(()=>{resetWorkspace();setData(null);setError('signInRequired');}).catch(e=>setNotice(t(lang,e.message)));};
 const copy=async(value:string)=>{
  try{await navigator.clipboard.writeText(value);setNotice(t(lang,'Copied to clipboard','클립보드에 복사했습니다.'));}
  catch{setNotice(t(lang,'Clipboard unavailable. Select and copy the text.','클립보드를 사용할 수 없습니다. 텍스트를 직접 복사하세요.'));}
 };
 if(isPublic)return <PublicReport token={part||''} lang={lang} setLang={changeLang}/>;
 if(isJoining||error==='signInRequired')return <Login lang={lang} setLang={changeLang} token={isJoining?part:undefined} onSuccess={()=>{resetWorkspace();if(isJoining)router.push('/');else bootstrap();}}/>;
 const nav=navItems.find(([url])=>url==='/'+(section||'')), current=nav?.[1]||'Settings';
 const canEdit=data?.actor.role==='Owner'||data?.actor.role==='Editor';
 const canReview=data?.actor.role==='Owner'||data?.actor.role==='Reviewer';
 const context=data&&{lang,data,records:data.records,setLang:changeLang,dialog:setModal,save,mutate,toast:setNotice,canEdit,canReview,copy};
 return <div className="workspace">
  {mobile&&<button className="mobile-shade" aria-label={t(lang,'Close')} onClick={()=>setMobile(false)}/>}
  <aside className={`sidebar ${mobile?'mobile-open':''}`}>
   <Link href="/" className="brand-link" onClick={()=>setMobile(false)} aria-label={t(lang,'Home')}><Brand/></Link>
   <div className="sidebar-main">
    <nav aria-label={t(lang,'Workspace')} className="main-nav">{navItems.map(([url,label],i)=>{const Icon=menuIcons[i],active=current===label&&!(label==='Plan'&&researchActive);return <Link href={url} key={url} onClick={()=>setMobile(false)} aria-current={active?'page':undefined}><Icon size={18}/><span>{label==='Home'?t(lang,'Overview','개요'):label==='Plan'?t(lang,'Plan','계획'):t(lang,label)}</span></Link>;})}</nav>
   </div>
   <div className="sidebar-bottom"><nav className="main-nav util-nav research-side-nav" aria-label={t(lang,'Product Research','제품 리서치')}><button type="button" className="nav-button research-side-trigger" aria-expanded={researchOpen} aria-controls="research-side-links" onClick={()=>setResearchExpanded({path:pathname,open:!researchOpen})}><Search size={18}/><span>{t(lang,'Product Research','제품 리서치')}</span><ChevronDown size={14} className="research-side-chevron"/></button><div id="research-side-links" hidden={!researchOpen}>{growthTabs.map(([key,label,ko])=><Link href={'/market-research/'+key} key={key} aria-current={researchActive&&(part||'search')===key?'page':undefined} onClick={()=>{setResearchExpanded({path:'/market-research/'+key,open:true});setMobile(false);}}><span>{t(lang,label,ko)}</span></Link>)}</div></nav><nav aria-label={t(lang,'Preferences','환경 설정')} className="main-nav util-nav">
    <button type="button" className="nav-button" onClick={()=>changeLang(lang==='en'?'ko':'en')} aria-label={lang==='en'?'Switch to Korean':'Switch to English'}><span className="nav-language-icon"><img className="nav-language-flag" src={lang==='en'?'/brand/flag-us.svg':'/brand/flag-kr.svg'} alt="" width={18} height={12}/></span><span>{t(lang,'Language')}</span><span className="nav-hint language-value">{lang==='en'?'English':'한국어'}</span></button>
    <button type="button" className="nav-button" onClick={toggleTheme} aria-label={theme==='light'?t(lang,'Switch to dark mode','다크 모드로 전환'):t(lang,'Switch to light mode','라이트 모드로 전환')}>{theme==='light'?<Sun size={18}/>:<Moon size={18}/>}<span>{t(lang,'Appearance','화면 모드')}</span><span className="nav-hint">{theme==='light'?t(lang,'Light','라이트'):t(lang,'Dark','다크')}</span></button>
   </nav></div>
  </aside>
  <div className="workspace-body">
   <div className="mobile-topbar"><IconButton icon={Menu} label={t(lang,'Menu')} onClick={()=>setMobile(true)}/></div>
   {error?<main className="page-content"><Empty icon={CircleAlert} title={t(lang,error)}><Button onClick={bootstrap}>{t(lang,'Retry')}</Button></Empty></main>:context?<Context.Provider value={context}><main className="page-content" data-workspace-ready>
    {!section?<Home/>:section==='creator-scout'?<Creators key={section} tab={part} market="international"/>:section==='market-research'?<GrowthResearch key={part||'search'} tab={part}/>:section==='plan'?<StrategyAgent/>:section==='settings'?<Home/>:<Empty icon={CircleAlert} title={t(lang,'notFound')}/>}
   </main>{modal&&<ModalView modal={modal}/>}</Context.Provider>:<main className="page-content"><WorkspaceSkeleton section={section} part={part} lang={lang}/></main>}
  </div>
  {notice&&<div role="status" className="toast"><span>{notice}</span><IconButton icon={X} label={t(lang,'Close')} onClick={()=>setNotice('')}/></div>}
 </div>;
}

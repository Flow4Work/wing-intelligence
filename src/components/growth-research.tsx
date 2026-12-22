'use client';
import Link from 'next/link';
import {useEffect,useMemo,useRef,useState} from 'react';
import {ArrowDown,ArrowUp,ArrowUpRight,ChevronLeft,ChevronRight,Search,X} from 'lucide-react';
import {useApp} from './context';
import {growthModel,growthTabs,type GrowthTab,type Row} from '@/lib/growth-research';
import {fallbackReviews,type GrowthReviewData} from '@/lib/growth-evidence';
import './growth-research.css';

function read(row:Row,key:string):string|number|null{
 if(key==='name')return row.name;if(key==='group')return row.group;if(key==='source')return row.source;if(key==='date')return row.date.slice(0,10);if(key==='status')return row.status;return row.values[key]??null;
}
function display(value:string|number|null){return value===null||value===''?'—':typeof value==='number'?value.toLocaleString('en-US',{maximumFractionDigits:2}):value}
export function GrowthResearch({tab}:{tab?:string}){
 const {lang,records}=useApp(); const tr=(en:string,ko:string)=>lang==='ko'?ko:en;
 const active=growthTabs.find(t=>t[0]===tab)||growthTabs[0];const key:GrowthTab=active[0];
 const [reviews,setReviews]=useState<GrowthReviewData>(fallbackReviews);
 useEffect(()=>{const c=new AbortController();fetch('/api/growth-evidence',{signal:c.signal,cache:'no-store'}).then(r=>{if(!r.ok)throw Error();return r.json()}).then((j:GrowthReviewData)=>{if(Array.isArray(j.reviews)&&Array.isArray(j.ratings)){setReviews(j)}}).catch(()=>{});return()=>c.abort()},[]);
 const model=useMemo(()=>growthModel(key,records,reviews,lang),[key,records,reviews,lang]);
 const [query,setQuery]=useState(''),[group,setGroup]=useState(''),[scope,setScope]=useState(''),[page,setPage]=useState(0),[sort,setSort]=useState<{key:string;asc:boolean}|null>(null),[selected,setSelected]=useState<Row|null>(null);
 const dialog=useRef<HTMLDialogElement>(null);
 useEffect(()=>{if(selected&&!dialog.current?.open)dialog.current?.showModal()},[selected]);
 const close=()=>{dialog.current?.close();setSelected(null)};
 const counts=useMemo(()=>Object.entries(model.rows.reduce<Record<string,number>>((a,r)=>(a[r.group]=(a[r.group]||0)+1,a),{})).sort((a,b)=>b[1]-a[1]),[model.rows]);
 const scopes=key==='demand'?['Direct review','Direct mention','Adjacent market']:[];
 const filtered=useMemo(()=>{const q=query.trim().toLowerCase();const a=model.rows.filter(r=>(!group||r.group===group)&&(!scope||r.values.scope===scope)&&(!q||[r.name,r.group,r.source,r.detail,...Object.values(r.values)].join(' ').toLowerCase().includes(q)));if(!sort)return a;return a.sort((a,b)=>{const av=read(a,sort.key),bv=read(b,sort.key);if(av===null)return bv===null?0:1;if(bv===null)return -1;return (typeof av==='number'&&typeof bv==='number'?av-bv:String(av).localeCompare(String(bv),undefined,{numeric:true}))*(sort.asc?1:-1)})},[model.rows,group,scope,query,sort]);
 const limit=12,total=Math.max(1,Math.ceil(filtered.length/limit)),current=Math.min(page,total-1),rows=filtered.slice(current*limit,(current+1)*limit);
 const updateGroup=(g:string)=>{setGroup(group===g?'':g);setPage(0)};
 const setSorting=(k:string)=>{setSort(s=>({key:k,asc:s?.key===k?!s.asc:true}));setPage(0)};
 const max=Math.max(1,...model.chart.items.map(i=>i.value));
 const chartCanFilter=key!=='competitors'&&key!=='demand';
 const headings:[string,string,string][]=[['name','Name','이름'],...model.columns];
 return <div className="gr-page" data-growth-research={key}>
  <header className="gr-title"><h1>{tr('Product Research','제품 리서치')}</h1></header>
  <nav className="gr-tabs" aria-label={tr('Product research sections','제품 분석 메뉴')}>{growthTabs.map(([slug,en,ko])=><Link key={slug} href={'/market-research/'+slug} aria-current={key===slug?'page':undefined}>{tr(en,ko)}</Link>)}</nav>
  {model.metrics.length>0&&<section className="gr-kpis" aria-label={tr('Key metrics','핵심 지표')}>{model.metrics.map(([label,value,note])=><div key={label} className="gr-kpi"><span>{label}</span><strong>{display(value)}</strong><small>{note}</small></div>)}</section>}
  {key!=='search'&&key!=='opportunities'&&
   <section className="gr-panel"><div className="gr-panel-head"><h2>{model.chart.title}</h2><span>{model.chart.unit||tr('Records','건수')}</span></div>
    <div className="gr-chart">{model.chart.items.slice(0,8).map(({name,value})=><button type="button" className="gr-bar" key={name} disabled={!chartCanFilter} aria-pressed={chartCanFilter?group===name:undefined} onClick={()=>updateGroup(name)}><span title={name}>{name}</span><span className="gr-track"><i style={{width:100*value/max+'%'}}/></span><strong>{display(value)}</strong></button>)}{!model.chart.items.length&&<div className="gr-empty">{tr('No data','데이터 없음')}</div>}</div>
   </section>}
  <section className="gr-panel gr-library"><div className="gr-panel-head"><h2>{tr(active[1],active[2])}</h2><span>{filtered.length.toLocaleString()} / {model.rows.length.toLocaleString()} {tr('records','건')}</span></div>
   <div className="gr-tools"><label className="gr-search"><Search size={16}/><input aria-label={tr('Search records','데이터 검색')} placeholder={tr('Search records','데이터 검색')} value={query} onChange={e=>{setQuery(e.target.value);setPage(0)}}/>{query&&<button aria-label={tr('Clear search','검색 초기화')} onClick={()=>{setQuery('');setPage(0)}}><X size={14}/></button>}</label><div className="gr-filters"><button aria-pressed={!group} onClick={()=>{setGroup('');setPage(0)}}>{tr('All','전체')} <small>{model.rows.length}</small></button>{counts.map(([g,n])=><button key={g} aria-pressed={group===g} onClick={()=>updateGroup(g)}>{g} <small>{n}</small></button>)}</div></div>
   {!!scopes.length&&<div className="gr-scopes"><button aria-pressed={!scope} onClick={()=>{setScope('');setPage(0)}}>{tr('All sources','모든 출처')}</button>{scopes.map(s=><button key={s} aria-pressed={scope===s} onClick={()=>{setScope(scope===s?'':s);setPage(0)}}>{s}</button>)}</div>}
   <div className="gr-table-scroll"><table><thead><tr>{headings.map(([k,en,ko])=><th key={k} aria-sort={sort?.key===k?(sort.asc?'ascending':'descending'):'none'}><button onClick={()=>setSorting(k)}>{tr(en,ko)}{sort?.key===k?(sort.asc?<ArrowUp size={12}/>:<ArrowDown size={12}/>):null}</button></th>)}<th>{tr('Original','원본')}</th></tr></thead><tbody>{rows.map(r=><tr key={r.id}>{headings.map(([k])=><td key={k} className={k==='name'?'gr-name':read(r,k)===null?'gr-missing':''}>{k==='name'?<button onClick={()=>setSelected(r)}>{r.name}</button>:display(read(r,k))}</td>)}<td><a href={r.url} target="_blank" rel="noreferrer" aria-label={tr('Original source for ','원본: ')+r.name}><ArrowUpRight size={16}/></a></td></tr>)}{!rows.length&&<tr><td colSpan={headings.length+1} className="gr-empty">{tr('No matching records','일치하는 데이터가 없습니다.')}</td></tr>}</tbody></table></div>
   <footer className="gr-pagination"><span>{filtered.length?current*limit+1:0}–{Math.min((current+1)*limit,filtered.length)} / {filtered.length}</span><div><button aria-label={tr('Previous page','이전 페이지')} disabled={current===0} onClick={()=>setPage(current-1)}><ChevronLeft size={16}/></button><span>{current+1} / {total}</span><button aria-label={tr('Next page','다음 페이지')} disabled={current+1>=total} onClick={()=>setPage(current+1)}><ChevronRight size={16}/></button></div></footer>
  </section>
  <dialog ref={dialog} className="gr-dialog" onClose={()=>setSelected(null)} onClick={e=>{if(e.target===e.currentTarget)close()}}>{selected&&<div className="gr-dialog-body"><header><div><h2>{selected.name}</h2></div><button aria-label={tr('Close details','상세 닫기')} onClick={close}><X size={20}/></button></header><p>{selected.detail}</p><dl>{headings.filter(([k])=>k!=='name').map(([k,en,ko])=><div key={k}><dt>{tr(en,ko)}</dt><dd>{display(read(selected,k))}</dd></div>)}<div><dt>{tr('Source date','출처 날짜')}</dt><dd>{selected.date.slice(0,10)}</dd></div></dl>{selected.experiment&&<section className="gr-experiment"><h3>{tr('Experiment design','실험 설계')}</h3>{([['Audience','대상 고객','audience'],['Change','개선 내용','change'],['Primary KPI','핵심 KPI','kpi'],['Success criterion','성공 기준','success'],['Risk / guardrails','위험 및 가드레일','risk']] as const).map(([en,ko,k])=><div key={k}><strong>{tr(en,ko)}</strong><p>{selected.experiment![k]}</p></div>)}</section>}<div className="gr-links"><a href={selected.url} target="_blank" rel="noreferrer">{tr('Open original','원문 보기')} <ArrowUpRight size={15}/></a>{selected.links?.map((l,i)=><a key={i} href={l.url} target="_blank" rel="noreferrer">{l.name}<ArrowUpRight size={15}/></a>)}</div></div>}</dialog>
 </div>
}


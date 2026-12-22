'use client';
import type {Lang} from '@/lib/types';
import {t} from '@/lib/i18n';
import {kolTabs,settingsTabs} from './context';
import {growthTabs} from '@/lib/growth-research';

const Bar=({w='100%',h=12}:{w?:string;h?:number})=><span className="ws-sk-bar" style={{width:w,height:h}}/>;
const Rows=({count=6,table=false}:{count?:number;table?:boolean})=><div className={table?'ws-sk-rows ws-sk-table':'ws-sk-rows'}>{Array.from({length:count},(_,i)=><div className="ws-sk-row" key={i}><Bar w={table?'36px':'26px'} h={table?30:24}/><div className="ws-sk-row-copy"><Bar w={i%2?'68%':'86%'}/><Bar w="43%" h={8}/></div>{table&&<><Bar w="60%"/><Bar w="52%"/><Bar w="55%"/><Bar w="23px" h={23}/></>}</div>)}</div>;
const Chart=()=> <div className="ws-sk-chart"><div className="ws-sk-axis">{[0,1,2,3].map(i=><Bar key={i} w="22px" h={8}/>)}</div><div className="ws-sk-chart-area">{[0,1,2,3].map(i=><span key={i}/>)}<div className="ws-sk-chart-bars">{[32,49,40,63,46,72,58,80,65,73,54,68].map((n,i)=><i key={i} style={{height:n+'%'}}/>)}</div></div></div>;
const Card=({children,wide=false}:{children:React.ReactNode;wide?:boolean})=><section className={'ws-sk-card'+(wide?' ws-sk-wide':'')}><div className="ws-sk-card-head"><Bar w="42%" h={14}/><Bar w="48px" h={10}/></div>{children}</section>;
const Tiles=()=> <div className="ws-sk-tiles">{Array.from({length:4},(_,i)=><div key={i}><Bar w="65%" h={10}/><Bar w="76%" h={28}/><Bar w="85%" h={8}/></div>)}</div>;
const Tabs=({items,active,lang}:{items:readonly (readonly [string,string])[];active:string;lang:Lang})=><div className="ws-sk-tabs">{items.map(([key,label])=><span key={key} className={'ws-sk-tab'+(key===active?' ws-sk-tab-active':'')}>{t(lang,label)}</span>)}</div>;
const Tools=()=> <div className="ws-sk-tools"><Bar w="220px" h={34}/><Bar w="108px" h={34}/><Bar w="90px" h={34}/></div>;
const Flow=()=> <div className="ws-sk-flow">{Array.from({length:3},(_,i)=><div className="ws-sk-lane" key={i}><Bar w="74%" h={13}/>{Array.from({length:3},(_,j)=><div key={j}><Bar w="85%" h={10}/><Bar w="42%" h={8}/></div>)}</div>)}</div>;
const Timeline=()=> <div className="ws-sk-timeline">{Array.from({length:8},(_,i)=><div key={i}><Bar w="82%" h={10}/><div><Bar w={((i%3+2)*16)+'%'} h={13}/></div></div>)}</div>;
const researchTitles:Record<string,[string,string]>=Object.fromEntries(growthTabs.map(([key,en,ko])=>[key,[en,ko]]));

export function WorkspaceSkeleton({section='',part='',lang='en'}:{section?:string;part?:string;lang?:Lang}){
 const home=!section,kol=section==='kol-scouting'||section==='creator-scout',research=section==='market-research',settings=section==='settings',strategy=section==='plan';
 const rt=researchTitles[part||'search'];
 const title=home?t(lang,'Product Overview','제품 개요'):kol?(section==='creator-scout'?'Creator Scout':'Korea KOL'):strategy?t(lang,'Plan','계획'):research?(rt?t(lang,...rt):t(lang,'Product Research','제품 리서치')):settings?t(lang,'Settings'):t(lang,'Loading');
 return <div className={'ws-sk ws-sk-'+(home?'home':kol?'kol':strategy?'strategy':research?'research':settings?'settings':'other')} role="status" aria-live="polite" aria-busy="true" aria-label={lang==='ko'?'화면을 불러오는 중':'Loading workspace'}>
 <div className="ws-sk-heading"><h1>{title}</h1><span className="ws-sk-caption"><i/>{lang==='ko'?'불러오는 중':'Loading'}</span></div>
 <div aria-hidden="true">
 {home?<div className="ws-sk-grid"><Card><Tiles/><Chart/></Card><Card><Rows count={6}/></Card><Card><Rows count={3}/></Card><Card><Rows count={4} table/></Card><Card><Rows count={3}/></Card></div>:
 kol?<><Tabs items={kolTabs} active={part||'discover'} lang={lang}/><Tools/><section className="ws-sk-card ws-sk-list"><Rows count={12} table/></section></>:
 strategy?<div className="ws-sk-strategy-mid"><Card><Timeline/></Card><Card><Flow/><Rows count={2}/></Card></div>:
 research?<><Card>{part==='search'?<><Chart/><Tools/><Rows count={5} table/></>:part==='demand'?<><Rows count={4}/><Tools/><Rows count={4}/></>:part==='competitors'?<Rows count={8} table/>:<><Tools/><Rows count={7}/></>}</Card></>:
 settings?<><Tabs items={settingsTabs} active={!part||part==='integrations'?'integrations':'workspace'} lang={lang}/>{part&&part!=='integrations'?<Card><Rows count={4}/></Card>:<><Card><Rows count={4}/></Card><Card><Rows count={3}/></Card></>}</>:
 <Card><Rows count={5}/></Card>}
 </div></div>;
}
export function ReportSkeleton({lang='en'}:{lang?:Lang}){return <div className="ws-sk" role="status" aria-busy="true" aria-label={lang==='ko'?'보고서 불러오는 중':'Loading report'}><div aria-hidden="true"><Card><Tiles/><Rows count={4}/></Card></div></div>}

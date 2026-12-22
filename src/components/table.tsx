'use client';
import { useState, type ReactNode } from 'react';
import { Search, Inbox, SlidersHorizontal, Plus, ArrowUpRight, type LucideIcon } from 'lucide-react';
import { Entry } from '@/lib/types';
import { t } from '@/lib/i18n';
import { compareNumeric } from '@/lib/creators';
import { useApp } from './context';
import { Button, Choice, Empty, Pager } from './ui';
export type Column={label:string;render:(e:Entry)=>ReactNode;numeric?:boolean};
export function DataTable({items,columns,emptyTitle,emptyText,emptyIcon=Inbox,action,onOpen,filters=[],children,getHaystack,checked,toggle}:{items:Entry[];columns:Column[];emptyTitle:string;emptyText?:string;emptyIcon?:LucideIcon;action?:{label:string;onClick:()=>void};onOpen?:(e:Entry)=>void;filters?:{key:string;label:string;options:{value:string;label:string}[];matches?:(e:Entry,x:string)=>boolean}[];children?:ReactNode;getHaystack?:(e:Entry)=>string;checked?:string[];toggle?:(id:string)=>void}){
 const {lang}=useApp();
 const usefulFilters=filters.filter(f=>f.options.filter(o=>items.some(e=>f.matches?f.matches(e,o.value):e.fields[f.key]===o.value)).length>1);
 const [query,setQuery]=useState(''),[sort,setSort]=useState('recent'),[filter,setFilter]=useState<Record<string,string>>({}),[page,setPage]=useState(0);
 const filtered=items.filter(e=>(getHaystack?.(e)||Object.values(e.fields).join(' ')).toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())&&filters.every(f=>!filter[f.key]||filter[f.key]==='all'||(f.matches?f.matches(e,filter[f.key]):e.fields[f.key]===filter[f.key])));
 filtered.sort((a,b)=>sort==='name'?a.fields.name.localeCompare(b.fields.name):sort==='due'?(a.fields.due||'9999').localeCompare(b.fields.due||'9999'):sort==='recent'?b.updated.localeCompare(a.updated):compareNumeric(a.fields[sort],b.fields[sort]));
 const activePage=Math.min(page,Math.max(0,Math.ceil(filtered.length/10)-1));
 const pageItems=filtered.slice(activePage*10,activePage*10+10);
 const changed=!!query||Object.values(filter).some(v=>v!=='all');
 const sortOpts=[{value:'recent',label:t(lang,'Newest')},{value:'name',label:t(lang,'Name A–Z')},...(items.some(x=>x.kind==='task')?[{value:'due',label:t(lang,'Due date')}]:[]),...(items.some(x=>x.kind==='creator')?[{value:'subscribers',label:t(lang,'Subscribers')}]:[])];
 return <div className="data-view">
  <div className="table-toolbar"><label className="search-input"><Search size={16}/><input aria-label={t(lang,'Search')} placeholder={t(lang,'Search')} value={query} onChange={e=>{setQuery(e.target.value);setPage(0);}}/></label>
   <div className="filters">{usefulFilters.length>0&&<SlidersHorizontal size={15}/>}{usefulFilters.map(f=><Choice key={f.key} label={f.label} value={filter[f.key]||'all'} onChange={v=>{setFilter({...filter,[f.key]:v});setPage(0);}} options={[{value:'all',label:f.label},...f.options.filter(o=>items.some(e=>f.matches?f.matches(e,o.value):e.fields[f.key]===o.value))]}/>)}<Choice label={t(lang,'Sort','정렬')} value={sort} onChange={v=>{setSort(v);setPage(0);}} options={sortOpts}/>{changed&&<Button variant="ghost" onClick={()=>{setFilter({});setQuery('');setPage(0);}}>{t(lang,'Clear')}</Button>}{children}</div>
  </div>
  <div className={pageItems.length?"table-frame":"table-frame empty-table"}><div className="table-scroll"><table><thead><tr>{toggle&&<th className="select-col"><span className="sr-only">{t(lang,'Select creator')}</span></th>}{columns.map(c=><th key={c.label} className={c.numeric?'numeric':''}>{c.label}</th>)}{onOpen&&<th className="out-col"><span className="sr-only">{t(lang,'Open')}</span></th>}</tr></thead>
  <tbody>{pageItems.map(e=><tr key={e.id} className={onOpen?'action-row':''} onClick={onOpen?()=>onOpen(e):undefined}>
   {toggle&&<td className="select-col" onClick={e=>e.stopPropagation()}><input type="checkbox" aria-label={t(lang,'Select creator')+' '+e.fields.name} checked={checked?.includes(e.id)||false} onChange={()=>toggle(e.id)}/></td>}
   {columns.map((c,i)=><td key={c.label} className={c.numeric?'numeric':''}>{i===0&&onOpen?<button className="cell-button" onClick={ev=>{ev.stopPropagation();onOpen(e);}}>{c.render(e)}</button>:c.render(e)}</td>)}
   {onOpen&&<td className="out-col"><ArrowUpRight size={15}/></td>}</tr>)}</tbody></table></div>
   {!pageItems.length&&<Empty icon={emptyIcon} title={changed?t(lang,'No matching records'):emptyTitle} description={changed?t(lang,'Change the search or clear a filter.'):emptyText}>{action&&!changed&&<Button icon={Plus} onClick={action.onClick}>{action.label}</Button>}</Empty>}
   {filtered.length>10&&<Pager lang={lang} start={activePage*10+1} end={Math.min((activePage+1)*10,filtered.length)} total={filtered.length} onPrev={()=>setPage(activePage-1)} onNext={()=>setPage(activePage+1)}/>}
  </div>
 </div>;
}

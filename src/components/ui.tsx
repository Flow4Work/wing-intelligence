'use client';
/* eslint-disable @next/next/no-img-element */
import { ReactNode, useState, type ButtonHTMLAttributes } from 'react';
import Link from 'next/link';
import { Check, ChevronDown, ChevronLeft, ChevronRight, ArrowRight, X, FileText, ExternalLink, type LucideIcon } from 'lucide-react';
import { Checkbox, Dialog, Select } from 'radix-ui';
import { Avatar } from './affect/avatar-clean';
import { Badge } from './affect/badge-clean';
import { fmt, t } from '@/lib/i18n';
import { Entry, Fields, Lang, mediaLink } from '@/lib/types';
import { Field, optionsKo, sectionTitles } from '@/lib/forms';

export function Button({variant='secondary',icon:Icon,children,className='',...props}:ButtonHTMLAttributes<HTMLButtonElement>&{variant?:string;icon?:LucideIcon}) {
 return <button type="button" {...props} className={`button ${variant} ${className}`}>{Icon&&<Icon size={16} aria-hidden/>}{children}</button>;
}
export function IconButton({icon,label,...props}:ButtonHTMLAttributes<HTMLButtonElement>&{icon:LucideIcon;label:string}) {
 return <Button icon={icon} variant="ghost icon-button" title={label} aria-label={label} {...props}/>;
}
export function Status({lang,value}:{lang:Lang;value?:string}){
 if(!value) return <span className="muted">—</span>;
 const tones:Record<string,'info'|'warning'|'danger'>={'In Progress':'info','In Review':'warning','Pending':'warning','Rejected':'danger','Changes Requested':'warning','Authentication Error':'danger','Rate Limited':'warning'};
 return <Badge className="status" dot size="md" tone={tones[value]||'neutral'}>{t(lang,value)}</Badge>;
}
export function Face({name,src,size=32}:{name:string;src?:string;size?:20|24|32|40}){
 return <Avatar className="workspace-avatar" name={name} src={src?.startsWith('/')?src:mediaLink(src)} size={size}/>;
}
export function Picture({src,alt,className=''}:{src:string;alt:string;className?:string}){
 const [bad,setBad]=useState(false);
 if(!src||bad)return <div className={`image-placeholder ${className}`} aria-label={alt}><FileText size={20}/></div>;
 return <img src={src} alt={alt} className={className} loading="lazy" referrerPolicy="no-referrer" onError={()=>setBad(true)}/>;
}
export function External({url,children}:{url?:string;children?:ReactNode}){
 const link=mediaLink(url);
 return link?<a className="text-link" href={link} target="_blank" rel="noreferrer">{children||new URL(link).hostname}<ExternalLink size={13}/></a>:null;
}
export function Empty({icon:Icon,title,description,children,compact=false}:{icon:LucideIcon;title:string;description?:string;children?:ReactNode;compact?:boolean}){
 return <div className={`empty ${compact?'compact':''}`}><span className="empty-icon"><Icon size={19}/></span><div><strong>{title}</strong>{description&&<p>{description}</p>}</div>{children}</div>;
}
export function Section({title,icon:Icon,action,children,className=''}:{title:string;icon?:LucideIcon;action?:ReactNode;children:ReactNode;className?:string}){
 return <section className={`section ${className}`}><div className="section-head"><h2>{Icon&&<Icon size={17}/>} {title}</h2>{action}</div>{children}</section>;
}
export function PageHead({title,subtitle,action,children}:{title:string;subtitle?:string;action?:ReactNode;children?:ReactNode}){
 return <div className="page-head"><div>{children}<h1>{title}</h1>{subtitle&&<p>{subtitle}</p>}</div>{action&&<div className="page-actions">{action}</div>}</div>;
}
export function Choice({label,value,onChange,options,placeholder}:{label:string;value:string;onChange:(v:string)=>void;options:{value:string;label:string}[];placeholder?:string}){
 return <Select.Root value={value||undefined} onValueChange={onChange}>
  <Select.Trigger aria-label={label} className="choice"><Select.Value placeholder={placeholder||label}/><Select.Icon><ChevronDown size={14}/></Select.Icon></Select.Trigger>
  <Select.Portal><Select.Content className="choice-popup" position="popper" sideOffset={5}><Select.Viewport>
  {options.map(o=><Select.Item key={o.value} className="choice-item" value={o.value}><Select.ItemText>{o.label}</Select.ItemText><Select.ItemIndicator><Check size={14}/></Select.ItemIndicator></Select.Item>)}
  </Select.Viewport></Select.Content></Select.Portal>
 </Select.Root>;
}
export function Picker({lang,label,value,onChange,values}:{lang:Lang;label:string;value:string;onChange:(s:string)=>void;values:string[]}){
 return <Choice label={label} value={value} onChange={onChange} options={values.map(v=>({value:v,label:t(lang,v,optionsKo[v])}))}/>;
}
export function ToggleCheck({checked,onChange,label,id}:{checked:boolean;onChange:(v:boolean)=>void;label:string;id?:string}){
 return <Checkbox.Root className="check" aria-label={label} id={id} checked={checked} onCheckedChange={v=>onChange(v===true)}><Checkbox.Indicator><Check size={13}/></Checkbox.Indicator></Checkbox.Root>;
}
export function Overlay({title,close,lang,children,drawer=false,wide=false,compact=false}:{title:string;close:()=>void;lang:Lang;children:ReactNode;drawer?:boolean;wide?:boolean;compact?:boolean}){
 return <Dialog.Root open onOpenChange={open=>{if(!open)close();}}><Dialog.Portal>
  <Dialog.Overlay className="overlay-backdrop"/><Dialog.Content aria-describedby={undefined} className={`overlay-content ${drawer?'drawer':''} ${wide?'wide':''} ${compact?'kol-profile-dialog':''}`}>
   <div className="overlay-head"><Dialog.Title>{title}</Dialog.Title><Dialog.Close asChild><IconButton icon={X} label={t(lang,'Close')}/></Dialog.Close></div>
   <div className="overlay-body">{children}</div>
  </Dialog.Content>
 </Dialog.Portal></Dialog.Root>;
}
export function TabLinks({items}:{items:{href:string;label:string;active:boolean}[]}){
 return <nav className="tabs" aria-label={items.find(x=>x.active)?.label}>{items.map(x=><Link key={x.href} href={x.href} onClick={ev=>{if(x.href.startsWith('/kol-scouting')&&location.pathname.startsWith('/kol-scouting')&&!ev.ctrlKey&&!ev.metaKey&&!ev.shiftKey&&!ev.altKey){ev.preventDefault();if(location.pathname!==x.href)window.history.pushState(null,'',x.href)}}} aria-current={x.active?'page':undefined}>{x.label}</Link>)}</nav>;
}
export function Bar({done,total,label}:{done:number;total:number;label:string}){
 return total?<div className="bar-wrap"><progress aria-label={label} value={done} max={total}/><span>{done}/{total}</span></div>:<span className="muted">—</span>;
}
export function DateValue({value,lang}:{value?:string;lang:Lang}){return <span className="tabular">{fmt(lang,value)}</span>;}
export function FormFields({fields,values,records,lang,set,parent}:{fields:Field[];values:Fields;records:Entry[];lang:Lang;parent?:string;set:(name:string,value:string)=>void}){
 return <div className="form-grid">{fields.map(([key,en,ko,type,choices,required])=>{
  const label=t(lang,en,ko), value=values[key]||'', linked=type==='member'||type==='campaign'||type==='agency'||type==='task';
  const options=linked?records.filter(r=>r.kind===type&&(type!=='campaign'||r.fields.status!=='Archived')&&(type!=='task'||r.parent===(values.campaign||parent))).map(r=>({value:r.id,label:r.fields.name})):choices?.map(v=>({value:v,label:en==='Link expires in'?t(lang,v+' days',v+'일'):t(lang,v,optionsKo[v])}))||[];
  if(linked) options.unshift({value:'__empty',label:t(lang,'Unassigned')});
  return <div className={`field ${type==='multiline'?'full':''}`} key={key}>
   <label htmlFor={'field-'+key}>{label}{required&&<span aria-hidden> *</span>}</label>
   {type==='multiline'?<textarea id={'field-'+key} required={required} value={value} onChange={e=>set(key,e.target.value)} rows={3} maxLength={20000}/>:
    type==='choice'||linked?<Choice label={label} value={value} onChange={v=>set(key,v==='__empty'?'':v)} options={options} placeholder={t(lang,'Not entered')}/>:
    type==='checkbox'?<ToggleCheck id={'field-'+key} label={label} checked={value==='yes'} onChange={v=>set(key,v?'yes':'')}/>:
    <input id={'field-'+key} required={required} value={value} type={type||'text'} min={type==='number'?0:undefined} max={key==='fitScore'?100:undefined} step={type==='number'?'any':undefined} maxLength={500} onChange={e=>set(key,e.target.value)}/>}
  </div>;
 })}</div>;
}
export function ShareOptions({lang,value,onChange}:{lang:Lang;value:string;onChange:(value:string)=>void}){
 const selected=value.split(',').filter(Boolean);
 return <fieldset className="option-fieldset"><legend>{t(lang,'Include in report')}</legend><div className="form-grid">{Object.entries(sectionTitles).map(([id,title])=><label className="check-row" key={id}><ToggleCheck label={t(lang,title)} checked={selected.includes(id)} onChange={checked=>onChange((checked?[...selected,id]:selected.filter(x=>x!==id)).join(','))}/>{t(lang,title)}</label>)}</div></fieldset>;
}
export function Pager({lang,start,end,total,onPrev,onNext}:{lang:Lang;start:number;end:number;total:number;onPrev:()=>void;onNext:()=>void}){
 return <div className="pager"><span>{start}–{end} / {total}</span><div><IconButton icon={ChevronLeft} label={t(lang,'Previous')} disabled={start<=1} onClick={onPrev}/><IconButton icon={ChevronRight} label={t(lang,'Next')} disabled={end>=total} onClick={onNext}/></div></div>;
}
export function ActionLink({href,children}:{href:string;children:ReactNode}){return <Link className="action-link" href={href}>{children}<ArrowRight size={14}/></Link>;}

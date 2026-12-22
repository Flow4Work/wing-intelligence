'use client';
import {useEffect,useState,useId} from 'react';
import {Check,RefreshCw,ChevronRight,ExternalLink} from 'lucide-react';
import {useApp} from './context';
import {Dialog,DialogContent,DialogHeader,DialogTitle,DialogDescription,DialogTrigger} from '@/components/ui/dialog';
import {Button} from '@/components/ui/button';
import {mediaLink} from '@/lib/types';
import type {Proposal,Topic} from '@/lib/leo-review';
import s from './leo-review-dialog.module.css';
type Review=Proposal&{id:string;topic:Topic;created:string;choice:string;reason:string;decided:string;reviewer:string};
export function LeoReview({topic,question}:{topic:Topic;question:[string,string]}){
 const {lang,records,data}=useApp();const ko=lang==='ko';const tr=(en:string,kr:string)=>ko?kr:en;const id=useId();
 const [reviews,setReviews]=useState<Review[]>([]),[expanded,setExpanded]=useState(false),[choice,setChoice]=useState(''),[reason,setReason]=useState(''),[busy,setBusy]=useState(false),[loaded,setLoaded]=useState(false),[error,setError]=useState('');
 const owner=data.actor.role==='Owner';const kr=ko;const rtr=(en:string,krText:string)=>kr?krText:en;
 useEffect(()=>{let active=true;fetch('/api/leo-review',{cache:'no-store'}).then(async r=>{if(!r.ok)throw Error();return r.json()}).then(j=>{if(active){setReviews(j.reviews);setLoaded(true)}}).catch(()=>{if(active)setLoaded(true)});return()=>{active=false}},[]);
 const pending=reviews.find(r=>r.topic===topic&&!r.choice),latest=reviews.find(r=>r.topic===topic&&r.choice);
 async function act(body:Record<string,string>){setBusy(true);setError('');try{const r=await fetch('/api/leo-review',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});const j=await r.json();if(!r.ok)throw Error(j.error||'failed');setReviews(j.reviews);setChoice('');setReason('');}catch(e){setError(e instanceof Error?e.message:'failed')}finally{setBusy(false)}}
 if(!loaded||(!owner&&!pending&&!latest))return null;
 const title=question[ko?1:0];
 const display=pending||latest;
 const questionText=display?(kr?display.questionKo:display.questionEn):question[kr?1:0];
 return <Dialog open={expanded} onOpenChange={open=>{setExpanded(open);if(open&&!pending&&!latest&&owner&&!busy)void act({action:'generate',topic});}}>
 <DialogTrigger asChild><button type="button" className={s.trigger}><span>{title}</span><span className={s.triggerAction}>{latest&&!pending?tr('View decision','판단 보기'):tr('Ask Leo','Leo 판단')}</span><ChevronRight size={14}/></button></DialogTrigger>
 <DialogContent className={s.dialog}>
 <DialogHeader className={s.header}><DialogTitle>{questionText}</DialogTitle><DialogDescription>{rtr('Choose the hypothesis to validate with US/EU creators.','미국·유럽 제작자를 대상으로 검증할 가설을 선택하세요.')}</DialogDescription></DialogHeader>
 {busy&&!pending?<div className={s.loading}><RefreshCw size={17}/>{rtr('Preparing alternatives…','비교안 준비 중…')}</div>:pending?<>
 <div className={s.choices}>{(['A','B'] as const).map(k=>{const v=k==='A'?pending.a:pending.b;return <button type="button" className={s.option} aria-pressed={choice===k} disabled={!owner||busy} key={k} onClick={()=>setChoice(k)}><div className={s.optionTop}><span>{rtr('Option','안')} {k}</span><span className={s.radio}>{choice===k&&<Check size={14}/>}</span></div><strong>{kr?v.ko:v.en}</strong><div className={s.tradeoff}><span>{rtr('Rationale','선택 근거')}</span><p>{kr?v.whyKo:v.whyEn}</p></div></button>})}</div>
 {pending.sourceIds.length>0&&<div className={s.evidence}><strong>{rtr('Sources','근거 자료')}</strong>{pending.sourceIds.map(sid=>{const r=records.find(x=>x.id===sid);return r&&mediaLink(r.fields.url)?<a key={sid} href={mediaLink(r.fields.url)} target="_blank" rel="noreferrer" title={r.fields.name}><span>{r.fields.name}</span><ExternalLink size={12}/></a>:null})}</div>}
 {owner&&<div className={s.form}><label htmlFor={id+'-reason'}>{rtr('Reason for your decision','선택 이유')}</label><textarea id={id+'-reason'} value={reason} maxLength={1000} placeholder={rtr('What evidence would make this worth testing?','어떤 근거가 있어야 이 실험을 진행할 가치가 있나요?')} onChange={e=>setReason(e.target.value)} disabled={busy}/><div className={s.actions}><Button variant="outline" aria-pressed={choice==='Neither'} disabled={busy} onClick={()=>setChoice('Neither')}>{rtr('Neither works','둘 다 부적합')}</Button><Button className={s.save} disabled={busy||!choice||!reason.trim()} onClick={()=>act({action:'choose',id:pending.id,choice,reason})}>{rtr('Save decision','판단 저장')}</Button></div></div>}
 </>:latest?<div className={s.result}><span>{rtr('Saved decision','저장된 판단')}</span><strong>{latest.choice==='A'?(kr?latest.a.ko:latest.a.en):latest.choice==='B'?(kr?latest.b.ko:latest.b.en):rtr('Neither','둘 다 부적합')}</strong><p>{latest.reason}</p><div><span>{rtr('Suggested validation','검증 제안')}</span><p>{kr?latest.testKo:latest.testEn}</p></div>{owner&&<Button variant="outline" disabled={busy} onClick={()=>act({action:'generate',topic})}>{rtr('New comparison','새 비교안')}</Button>}</div>:null}
 {error&&<div className={s.error} role="alert">{rtr('Could not load or save the review.','비교안을 불러오거나 저장하지 못했습니다.')}{owner&&!pending&&<Button variant="outline" disabled={busy} onClick={()=>act({action:'generate',topic})}>{rtr('Retry','재시도')}</Button>}</div>}
 </DialogContent></Dialog>;
}

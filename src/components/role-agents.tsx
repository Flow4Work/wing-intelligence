'use client';

import {useEffect,useId,useRef,useState} from 'react';
import {ArrowUpRight,Copy,Sparkles} from 'lucide-react';
import {workflows,workflowForTask} from '@/lib/role-agent-model';
import {roleChannels} from '@/lib/role-channel-links';
import type {Task} from '@/lib/strategy-tasks';
import './role-agents.css';

export function RoleAgents({lang,task}:{lang:string;task?:Task}) {
  const ko=lang==='ko', locale=ko?1:0;
  const tr=(en:string, kr:string)=>ko?kr:en;
  const taskName=task?.[ko?'ko':'en'];
  const taskSteps=task?.[ko?'stepsKo':'steps'];
  const [selected,setSelected]=useState((task&&workflowForTask(task.id))?.id??workflows[0].id);
  const [context,setContext]=useState('');
  const [draft,setDraft]=useState('');
  const [status,setStatus]=useState('');
  const [busy,setBusy]=useState(false);
  const request=useRef<AbortController|null>(null);
  const workflowId=useId(),contextId=useId(),outputId=useId();
  const workflow=workflows.find(item=>item.id===selected)??workflows[0];
  useEffect(()=>()=>request.current?.abort(),[]);

  function makeDraft() {
    return [taskName||workflow.name[locale],
      ...(taskSteps?.length?[tr('Task steps','과제 실행 단계')+'\n'+taskSteps.map(step=>'• '+step).join('\n')]:[]),
      ...(context.trim()?[tr('Working inputs','입력 조건')+'\n'+context.trim()]:[]),
      tr('Execution','실행')+'\n'+workflow.steps[locale],
      tr('Measurement and next decision','측정과 다음 결정')+'\n'+workflow.measurement[locale],
    ].join('\n\n');
  }

  async function refine() {
    if(request.current) return;
    const controller=new AbortController();
    request.current=controller;
    const base=makeDraft();
    setBusy(true);
    setStatus('');
    try {
      const response=await fetch('/api/growth-agent-chat',{
        method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({intent:'workflow',lang,question:base.slice(0,1500)}),
        signal:AbortSignal.any([controller.signal,AbortSignal.timeout(33000)]),
      });
      if(!response.ok) throw new Error('Unavailable');
      const data: {answer?:unknown}=await response.json();
      if(typeof data.answer!=='string'||!data.answer.trim()) throw new Error('Empty draft');
      setDraft(data.answer);
    } catch {
      if(!controller.signal.aborted) {
        setDraft(base);
        setStatus(tr('Leo is unavailable. The draft is ready to edit.','Leo 연결이 지연되어 기본 초안을 열었습니다.'));
      }
    } finally {
      request.current=null;
      if(!controller.signal.aborted) setBusy(false);
    }
  }

  async function copyDraft() {
    try {
      await navigator.clipboard.writeText(draft);
      setStatus(tr('Draft copied','초안을 복사했습니다.'));
    } catch {
      setStatus(tr('Select the draft text to copy it.','초안 텍스트를 선택해 복사할 수 있습니다.'));
    }
  }

  return <div className="role-agents">
    {taskName&&<strong className="role-agent-task">{taskName}</strong>}
    <label htmlFor={workflowId}>{tr('Workflow','워크플로')}</label>
    <select id={workflowId} value={selected} disabled={busy} onChange={e=>{setSelected(e.target.value);setDraft('');setStatus('')}}>
      {workflows.map(item=><option value={item.id} key={item.id}>{item.name[locale]}</option>)}
    </select>
    <label htmlFor={contextId}>{tr('Audience, budget or constraints','대상, 예산 또는 제약 조건')}</label>
    <textarea id={contextId} rows={2} maxLength={320} value={context} disabled={busy} onChange={e=>setContext(e.target.value)}/>
    <div className="role-agent-actions">
      <button type="button" disabled={busy} onClick={()=>{setDraft(makeDraft());setStatus('')}}>{tr('Create draft','초안 만들기')}</button>
      <button type="button" disabled={busy} onClick={()=>void refine()}><Sparkles size={14}/>{busy?tr('Preparing draft…','초안 작성 중…'):tr('Refine with Leo','Leo로 다듬기')}</button>
    </div>
    {draft&&<>
      <div className="role-agent-actions role-agent-output">
        <label htmlFor={outputId}>{tr('Draft','초안')}</label>
        <button type="button" onClick={()=>void copyDraft()}><Copy size={14}/>{tr('Copy','복사')}</button>
      </div>
      <textarea id={outputId} rows={9} value={draft} onChange={e=>setDraft(e.target.value)}/>
    </>}
    {status&&<p className="role-agent-status" role="status">{status}</p>}
    <div className="role-agent-links" aria-label={tr('Workflow tools','워크플로 도구')}>
      {workflow.channels.map(key=>{const tool=roleChannels[key];return <a key={key} href={tool.url} target="_blank" rel="noreferrer">{tool.name}<ArrowUpRight size={13}/></a>})}
    </div>
  </div>;
}

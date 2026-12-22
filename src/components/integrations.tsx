'use client';
import {useEffect,useState} from 'react';
import {AlertCircle,BrainCircuit,Check,ChevronDown,ExternalLink,FileText,Globe2,KeyRound,RefreshCw,Search,UsersRound,Video} from 'lucide-react';
import {groupedProviders,stateLabels,type ConnectionInfo,type ConnectionState,type GroupId,type Provider} from '@/lib/integration-catalog';
import {profile} from '@/lib/portfolio-profile';
import {useApp} from './context';
import {Button,Status} from './ui';

const groupIcons:Record<GroupId,typeof BrainCircuit>={models:BrainCircuit,search:Search,extract:FileText,creator:UsersRound,regional:Globe2};
const statusLabel=(state:ConnectionState)=>stateLabels[state]?.[0]??'Not verified';

export function Integrations(){
 const {lang,data,mutate,toast}=useApp();const ko=lang==='ko',owner=data.actor.role==='Owner';const tr=(a:string,b:string)=>ko?b:a;
 const [info,setInfo]=useState<ConnectionInfo[]>([]),[opened,setOpened]=useState(''),[values,setValues]=useState<Record<string,string>>({}),[busy,setBusy]=useState(''),[message,setMessage]=useState<{id:string;ok:boolean;text:string}|null>(null);
 const groups=groupedProviders();
 const load=async()=>{try{const r=await fetch('/api/integrations',{cache:'no-store'});const j=await r.json();if(!r.ok)throw Error(j.error||'load');setInfo(j.connections);}catch{setMessage({id:'global',ok:false,text:tr('Unable to load connection settings.','연결 설정을 불러오지 못했습니다.')});}};
 useEffect(()=>{void load();},[ko]);
 const run=async(id:string,action:'test'|'save')=>{setBusy(id);setMessage(null);try{const r=await fetch('/api/integrations',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,action,values})});const j=await r.json();if(!r.ok)throw Error(j.error);setInfo(j.connections);setMessage({id,ok:true,text:action==='save'?tr('Connected and saved.','연결 확인 및 저장 완료'):tr('Connection verified.','연결 테스트 성공')});if(action==='save')setValues({});}catch(e){const code=(e as Error).message;const errors:Record<string,string>={missingCredentials:tr('Enter all required credentials.','필수 인증 정보를 입력하세요.'),invalid:tr('The provider rejected this key.','제공사가 이 키를 거부했습니다.'),quota:tr('Quota or billing limit reached.','할당량 또는 결제 한도에 도달했습니다.'),rate_limited:tr('Rate limited by the provider right now.','제공사 호출 한도에 걸렸습니다.'),unreachable:tr('Provider did not respond.','제공사가 응답하지 않았습니다.'),connectionFailed:tr('Provider unreachable. Try again.','API에 접속하지 못했습니다. 다시 시도하세요.'),rateLimited:tr('Too many checks. Wait a minute.','검사 요청이 너무 많습니다. 잠시 후 다시 시도하세요.')};setMessage({id,ok:false,text:errors[code]||tr('Connection failed: ','연결 실패: ')+code});}finally{setBusy('');}};
 const sync=async()=>{setBusy('sync');try{await mutate({action:'researchSync'});toast(tr('Data refreshed','데이터 갱신 완료'));}catch(e){toast((e as Error).message==='researchCooldown'?tr('Retry in five minutes.','5분 후 다시 시도하세요.'):tr('Refresh failed','갱신 실패'));}finally{setBusy('');}};
 const stateOf=(id:string):ConnectionInfo|undefined=>info.find(x=>x.id===id);
 const meta=(i?:ConnectionInfo)=>{if(!i?.verifiedAt)return '';const time=new Date(i.verifiedAt).toLocaleTimeString(ko?'ko-KR':'en-US',{hour:'2-digit',minute:'2-digit'});return ' · '+tr('checked','확인')+' '+time+(i.latencyMs?' · '+i.latencyMs+'ms':'')+(i.model?' · '+i.model:'');};
 return <div className="integration-settings">
  <div className="integration-toolbar"><div><h2>{tr('Data connections','데이터 연동')}</h2><span>{tr('Only the APIs this portfolio uses for '+profile.markets.join(' / ')+' are listed. Status comes from a real call.','이 포트폴리오가 '+profile.markets.join(' / ')+' 시장에서 실제로 쓰는 API만 표시합니다. 상태는 실제 호출 결과입니다.')}</span></div>{owner&&<Button icon={RefreshCw} disabled={!!busy} onClick={sync}>{busy==='sync'?tr('Refreshing…','갱신 중…'):tr('Refresh data','데이터 갱신')}</Button>}</div>
  {message?.id==='global'&&<p role="alert" className="error">{message.text}</p>}
  {groups.map(({group,en,ko:koLabel,items})=>{
   const Icon=groupIcons[group];
   return <section className="integration-group" key={group}><h3>{tr(en,koLabel)}</h3><div className="integration-panel">
    {items.map((p:Provider)=>{const i=stateOf(p.id),active=opened===p.id,state=i?.state??'no_key';return <div key={p.id} className="integration-entry">
     <div className="integration-line"><span className="integration-symbol"><Icon size={19}/></span>
      <div className="integration-copy"><strong>{tr(p.name,p.ko)}</strong><span>{tr(p.description,p.en)}{meta(i)}</span></div>
      <Status lang={lang} value={statusLabel(state)}/>
      {owner&&<Button variant="secondary" disabled={!!busy} aria-expanded={active} onClick={()=>{setOpened(active?'':p.id);setValues({});setMessage(null);}}>{active?tr('Close','닫기'):i?.configured?tr('Manage','관리'):tr('Connect','연결')}<ChevronDown size={14} className={active?'integration-rotate':''}/></Button>}
     </div>
     {active&&<div className="integration-editor">
      <div className="integration-editor-head"><span><KeyRound size={15}/> {i?.configured?tr('Existing credentials available. Leave blank to reuse.','기존 인증 정보 사용 가능. 변경하지 않으려면 비워두세요.'):tr('Enter provider credentials.','API 인증 정보를 입력하세요.')}</span><a href={p.url} target="_blank" rel="noreferrer">{tr('Get API key','API 발급')} <ExternalLink size={13}/></a></div>
      <div className="integration-fields">{p.keys.map((key,index)=><label key={key}>{p.labels[index]}<input type="password" autoComplete="new-password" spellCheck={false} value={values[key]||''} placeholder={i?.configured?tr('Saved / existing','기존 정보 유지'):p.labels[index]} onChange={e=>setValues(v=>({...v,[key]:e.target.value}))}/></label>)}</div>
      <div className="integration-editor-actions">{message?.id===p.id&&<span role="status" className={message.ok?'integration-ok':'error'}>{message.ok?<Check size={15}/>:<AlertCircle size={15}/>} {message.text}</span>}
       <div className="inline-actions"><Button disabled={!!busy} onClick={()=>run(p.id,'test')}>{tr('Test connection','연결 테스트')}</Button><Button variant="primary" disabled={!!busy} onClick={()=>run(p.id,'save')}>{busy===p.id?tr('Verifying…','검증 중…'):tr('Connect & save','연결 및 저장')}</Button></div>
      </div>
     </div>}
    </div>;})}
   </div></section>;
  })}
 </div>;
}

'use client';
import { useState } from 'react';
import { UserRound } from 'lucide-react';
import { Integrations } from './integrations';
import { t } from '@/lib/i18n';
import { settingsTabs,useApp } from './context';
import { Button, PageHead, Section, TabLinks } from './ui';
import styles from './settings.module.css';

export function Settings({tab='integrations',logout}:{tab?:string;logout:()=>void}){
 const {lang,data,setLang,mutate,toast}=useApp();
 const [name,setName]=useState(data.name),[busy,setBusy]=useState(false);
 const owner=data.actor.role==='Owner';
 const active=tab==='integrations'?'integrations':'workspace';
 return <div className={styles.settingsPage}>
 <PageHead title={t(lang,'Settings')}/>
 <TabLinks items={settingsTabs.map(([key,label])=>({href:'/settings'+(key==='integrations'?'':'/'+key),label:t(lang,label),active:active===key}))}/>
 <div className={styles.content}>
 {active==='integrations'?<Integrations/>:<div className={styles.general}>
 <Section title={t(lang,'Workspace')} icon={UserRound}>
 <div className={styles.rows}>
 <form className={styles.row} onSubmit={async e=>{e.preventDefault();setBusy(true);try{await mutate({action:'workspace',fields:{name:name.trim()}});toast(t(lang,'Workspace updated','워크스페이스를 수정했습니다.'));}catch(err){toast(t(lang,(err as Error).message));}finally{setBusy(false);}}}>
 <label htmlFor="workspace-name">{t(lang,'Workspace name','워크스페이스 이름')}</label>
 <div className={styles.actions}><input id="workspace-name" value={name} onChange={e=>setName(e.target.value)} required maxLength={100} readOnly={!owner}/>{owner&&<Button variant="primary" type="submit" disabled={busy||!name.trim()||name.trim()===data.name}>{t(lang,'Save')}</Button>}</div>
 </form>
 <div className={styles.row}><span>{t(lang,'Language')}</span><div className={styles.actions}><Button variant={lang==='en'?'primary':'secondary'} aria-pressed={lang==='en'} onClick={()=>setLang('en')}>English</Button><Button variant={lang==='ko'?'primary':'secondary'} aria-pressed={lang==='ko'} onClick={()=>setLang('ko')}>한국어</Button></div></div>
 <div className={styles.row}><span>{t(lang,'Default time zone','기본 시간대')}</span><strong>Asia/Seoul</strong></div>
 <div className={styles.row}><span>{t(lang,'Default currency','기본 통화')}</span><strong>USD</strong></div>
 </div></Section>
 <Section title={t(lang,'Account','계정')}><div className={styles.rows}><div className={styles.row}><span>{data.actor.name} / {t(lang,data.actor.role)}</span><Button onClick={logout}>{t(lang,'Sign out')}</Button></div></div></Section>
 </div>}
 </div>
 </div>;
}
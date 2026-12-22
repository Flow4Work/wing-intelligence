'use client';
import {Radio} from 'lucide-react';
import {Entry,Lang} from '@/lib/types';
import {fmt,t} from '@/lib/i18n';
import {kindTitles} from '@/lib/forms';
import {Empty} from './ui';
export function Activity({items,lang}:{items:Entry[];lang:Lang}){
 return items.length?<ol className="activity-list">{items.map(e=><li key={e.id}><span className="activity-mark"><Radio size={14}/></span><div><strong>{e.fields.target||t(lang,kindTitles[e.fields.kind as keyof typeof kindTitles]||'Record')}</strong><span>{e.fields.actor} · {t(lang,e.fields.action)}</span></div><time dateTime={e.created}>{fmt(lang,e.created)}</time></li>)}</ol>:<Empty icon={Radio} title={t(lang,'No updates yet')} description={t(lang,'Changes to campaigns and reviews will appear here.','캠페인과 검토의 변경 내역이 여기에 표시됩니다.')} compact/>;
}

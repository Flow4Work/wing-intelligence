'use client';
import {useApp} from './context';
import {TabLinks} from './ui';
import {t} from '@/lib/i18n';
import './research-shell.css';

export function ResearchNav({tab}:{tab?:string}){
 const {lang}=useApp();
 if(tab)return null;
 return <div className="research-nav"><TabLinks items={[{href:'/market-research',label:t(lang,'Overview','개요'),active:true}]}/></div>;
}

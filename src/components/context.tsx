'use client';
import {createContext,useContext} from 'react';
import { Entry, Fields, Kind, Lang, Workspace } from '@/lib/types';
export type Modal =
 {type:'form'; kind:Kind; parent?:string; entry?:Entry; preset?:Fields; title?:string}
 | {type:'detail';id:string}
 | {type:'delete';entry:Entry}
 | {type:'search'|'notifications'}
 | {type:'share-ready'|'invite-ready';url:string}
 | {type:'link';campaign?:string;target?:string}
 | {type:'compare';ids:string[]}
 | {type:'utm';entry?:Entry};
export type AppContext = {
 lang:Lang; data:Workspace; records:Entry[]; setLang:(lang:Lang)=>void; dialog:(m:Modal|null)=>void;
 save:(kind:Kind,fields:Fields,parent?:string,id?:string)=>Promise<{id?:string;token?:string}>;
 mutate:(body:Record<string,unknown>|FormData)=>Promise<{id?:string;token?:string}>;
 toast:(message:string)=>void; canEdit:boolean; canReview:boolean; copy:(text:string)=>Promise<void>;
};
export const Context=createContext<AppContext|null>(null);
export const useApp=()=>{const c=useContext(Context);if(!c)throw Error('Workspace context unavailable');return c;};
export const navItems=[['/','Home'],['/creator-scout','Creator Scout'],['/plan','Plan']] as const;
export const kolTabs=[['discover','Discover'],['shortlist','Shortlist'],['outreach','Outreach']] as const;
export const researchTabs=[['keywords','Keywords'],['communities','Communities'],['hot-deals','Pricing & Offers'],['competitors','Competitors'],['agencies','Growth Partners']] as const;
export const settingsTabs=[['integrations','Integrations'],['workspace','Workspace']] as const;

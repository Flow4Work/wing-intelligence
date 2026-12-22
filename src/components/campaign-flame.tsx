import type {Task} from '@/lib/strategy-tasks';
import type {CSSProperties} from 'react';
import './campaign-flame.css';

export function CampaignFlame({size=16,style}:{size?:number;style?:CSSProperties}){
 return <svg className="campaign-flame" width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false" style={style}>
  <path className="campaign-flame-outer" d="M13.5 1.8c.6 4.3-1.7 6.2-3.2 8.2-.9-1.1-1.2-2.4-1.2-3.8C5.9 9 3.8 12 4 15.3c.2 4.4 3.7 7 8 7s8-2.9 8-7.1c0-4.7-3.9-7.9-6.5-13.4Z" fill="#F0642B"/>
  <path className="campaign-flame-inner" d="M12.4 12.2c.5 2.1 3.7 3.9 3.7 6.1a4.1 4.1 0 0 1-8.2 0c0-2.1 2.6-4 4.5-6.1Z" fill="#FFD18A"/>
 </svg>;
}

export function CampaignLightning({size=16,style}:{size?:number;style?:CSSProperties}){
 return <svg className="campaign-lightning" width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false" style={style}>
  <path className="campaign-lightning-bolt" d="M13.8 1.8 4.7 13h6.1l-1 9.2L19.3 10h-6.4l.9-8.2Z" fill="#E5A21A" stroke="#C88810" strokeWidth=".65" strokeLinejoin="round"/>
  <path className="campaign-lightning-shine" d="m13.8 1.8-2.9 10h3.6L9.8 22.2l9.5-12.2h-6.4l.9-8.2Z" fill="#FFE29A"/>
 </svg>;
}

export function CampaignTaskIcon({task,size,style}:{task?:Task;size?:number;style?:CSSProperties}){
 if (task?.kind === 'campaign') return <CampaignFlame size={size} style={style}/>;
 if (task?.kind === 'experiment' || task?.id === 'g') return <CampaignLightning size={size} style={style}/>;
 return null;
}

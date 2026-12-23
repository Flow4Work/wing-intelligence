import { cookies, headers } from 'next/headers';
import { cookieName } from './session';
import type { Actor } from './types';
import { getActor, getDefaultActor, getWorkspace, isLocalHost, isPublicDemo } from './store';

async function readInitialWorkspace() {
 const jar=await cookies();
 const actor=getActor(jar.get(cookieName)?.value);
 if(actor)return {initialWorkspace:getWorkspace(actor),needsSession:false};

 const host=(await headers()).get('host')||'';
 const loopback=/^(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/i.exec(host)?.[1]?.toLowerCase();
 const role=loopback&&isLocalHost(loopback)?'Owner':isPublicDemo()?'Viewer':null;
 /* Public portfolio: always render the first document for the read-only viewer, even before any API request has
    created the Viewer member (a fresh serverless instance has none). Only the role is read; no session, no write. */
 const PUBLIC_VIEWER:Actor={id:'public-viewer',name:'Portfolio viewer',role:'Viewer'};
 const fallback=role&&(getDefaultActor(role)||(role==='Viewer'?PUBLIC_VIEWER:undefined));
 if(!role)return {initialError:'signInRequired'};
 return fallback?{initialWorkspace:getWorkspace(fallback),needsSession:true}:undefined;
}

export async function loadInitialWorkspace() {
 try {return await readInitialWorkspace();}
 catch(error){console.error(error);return {initialError:'serverError'};}
}

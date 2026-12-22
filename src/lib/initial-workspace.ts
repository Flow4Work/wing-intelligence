import { cookies, headers } from 'next/headers';
import { cookieName } from './session';
import { getActor, getDefaultActor, getWorkspace, isLocalHost, isPublicDemo } from './store';

async function readInitialWorkspace() {
 const jar=await cookies();
 const actor=getActor(jar.get(cookieName)?.value);
 if(actor)return {initialWorkspace:getWorkspace(actor),needsSession:false};

 const host=(await headers()).get('host')||'';
 const loopback=/^(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/i.exec(host)?.[1]?.toLowerCase();
 const role=loopback&&isLocalHost(loopback)?'Owner':isPublicDemo()?'Viewer':null;
 const fallback=role&&getDefaultActor(role);
 if(!role)return {initialError:'signInRequired'};
 return fallback?{initialWorkspace:getWorkspace(fallback),needsSession:true}:undefined;
}

export async function loadInitialWorkspace() {
 try {return await readInitialWorkspace();}
 catch(error){console.error(error);return {initialError:'serverError'};}
}

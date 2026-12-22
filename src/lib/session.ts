import { cookies } from 'next/headers';
import { access, getActor, isLocal, isPublicDemo, WorkspaceError } from './store';
export const cookieName='wing_6118_workspace';
export const sessionOptions=(request:Request)=>({httpOnly:true,secure:new URL(request.url).protocol==='https:',sameSite:'lax' as const,path:'/',maxAge:30*86400});
export async function requireActor(){
 const actor=getActor((await cookies()).get(cookieName)?.value);
 if(!actor) throw new WorkspaceError('signInRequired',401);
 return actor;
}
export async function bootstrap(request:Request){
 const jar=await cookies();
 const cookie=jar.get(cookieName);
 let actor=getActor(cookie?.value);
 if(!actor&&isLocal(request)) {
  const secret=access({local:true});
  jar.set(cookieName,secret,sessionOptions(request));
  actor=getActor(secret);
 }
 /* Public portfolio: a missing or stale session still resolves to the read-only viewer. */
 if(!actor&&isPublicDemo()) {
  const secret=access({viewer:true});
  jar.set(cookieName,secret,sessionOptions(request));
  actor=getActor(secret);
 }
 if(!actor) throw new WorkspaceError('signInRequired',401);
 return actor;
}
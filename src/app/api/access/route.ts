import { cookies } from 'next/headers';
import { access, checkOrigin, isLocal, logout, respondError, WorkspaceError } from '@/lib/store';
import { cookieName, sessionOptions } from '@/lib/session';
export async function POST(request:Request){
 try {
  checkOrigin(request);
  const body=await request.json();
  const jar=await cookies();
  if(body.action==='logout'){
   logout(jar.get(cookieName)?.value);
   jar.set(cookieName,'signed-out',sessionOptions(request));
  } else {
   if(body.token!==undefined && typeof body.token!=='string') throw new WorkspaceError('invalidAccess');
   if(body.name!==undefined && typeof body.name!=='string') throw new WorkspaceError('invalidAccess');
   const secret=access({local:body.local===true&&isLocal(request),token:body.token,name:body.name});
   jar.set(cookieName,secret,sessionOptions(request));
  }
  return Response.json({ok:true});
 } catch(error){return respondError(error);}
}
export async function GET(request:Request){return Response.json({local:isLocal(request)});}
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { resolve } from 'node:path';
import { addFile, checkOrigin, getWorkspace, latestAgentRuns, mutation, respondError, WorkspaceError } from '@/lib/store';
import { bootstrap, requireActor } from '@/lib/session';
export const dynamic='force-dynamic';
let researchStartedAt: string | undefined;
export async function GET(request:Request) {
 try {
  const actor=await bootstrap(request);
  const view=new URL(request.url).searchParams.get('view');
  if(view==='session')return Response.json({ok:true},{headers:{'Cache-Control':'private, no-store'}});
  const body=view==='agent-flow'
   ? { runs: latestAgentRuns(), researchStartedAt }
   : getWorkspace(actor);
  return Response.json(body,{headers:{'Cache-Control':'private, no-store'}});
 } catch(error) {return respondError(error);}
}
export async function POST(request:Request) {
 try {
  checkOrigin(request);
  const actor=await requireActor();
  if(request.headers.get('content-type')?.includes('multipart/form-data')){
   if(Number(request.headers.get('content-length'))>6*1024*1024) throw new WorkspaceError('fileSize',413);
   const body=await request.formData();
   const file=body.get('file');
   if(!(file instanceof File)) throw new WorkspaceError('invalidInput');
   const id=await addFile(actor,String(body.get('parent')||''),file);
   return Response.json({id,workspace:getWorkspace(actor)});
  }
  const body=await request.json();
  if(body.action==='researchSync')throw new WorkspaceError('researchFailed',502);
  const result=mutation(actor,body);
  return Response.json({...result,workspace:getWorkspace(actor)});
 } catch(error) {return respondError(error);}
}

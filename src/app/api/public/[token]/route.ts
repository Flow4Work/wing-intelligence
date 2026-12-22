import { getShared, respondError, WorkspaceError } from '@/lib/store';
export const dynamic='force-dynamic';
export async function GET(_:Request,{params}:{params:Promise<{token:string}>}){
 try {
  const report=getShared((await params).token);
  if(!report) throw new WorkspaceError('shareUnavailable',404);
  return Response.json(report,{headers:{'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer','X-Robots-Tag':'noindex, nofollow'}});
 } catch(error){return respondError(error);}
}
import { getFile, respondError, WorkspaceError } from '@/lib/store';
import { requireActor } from '@/lib/session';
export async function GET(_:Request,{params}:{params:Promise<{id:string}>}){
 try {
  await requireActor();
  const file=getFile((await params).id);
  if(!file) throw new WorkspaceError('notFound',404);
  return new Response(Uint8Array.from(file.content),{headers:{'Content-Type':'application/octet-stream','Content-Disposition':"attachment; filename*=UTF-8''"+encodeURIComponent(file.name).replace(/['()]/g,escape),'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
 } catch(error){return respondError(error);}
}
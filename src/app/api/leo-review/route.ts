import {checkOrigin,getWorkspace,respondError,WorkspaceError,listLeoReviews,insertLeoReview,chooseLeoReview} from '@/lib/store';
import {requireActor} from '@/lib/session';
import {generateLeoReview,topics,type Topic} from '@/lib/leo-review';
export const dynamic='force-dynamic';
let generation:{startedAt:string;model?:string}|undefined;
export async function GET(request:Request){try{
 await requireActor();
 const saved=listLeoReviews();
 const reviews=new URL(request.url).searchParams.get('view')==='agent-flow'
  ? saved.map(({id,created,decided,model,choice,questionEn,questionKo,topic})=>({id,created,decided,model,choice,questionEn,questionKo,topic}))
  : saved;
 return Response.json({reviews,generation},{headers:{'Cache-Control':'private, no-store'}});
}catch(e){return respondError(e);}}
export async function POST(request:Request){try{
 checkOrigin(request);const actor=await requireActor();const body=await request.json();
 if(body.action==='generate'){
  if(actor.role!=='Owner')throw new WorkspaceError('forbidden',403);
  if(!topics.includes(body.topic))throw new WorkspaceError('invalidInput');
  if(generation||listLeoReviews().some(r=>r.topic===body.topic&&!r.choice))throw new WorkspaceError('leoPending',409);
  const active:{startedAt:string;model?:string}={startedAt:new Date().toISOString()};
  generation=active;
  try{const proposal=await generateLeoReview(getWorkspace(actor).records,body.topic as Topic,model=>{active.model=model;});insertLeoReview(body.topic,proposal);}finally{generation=undefined;}
 }else if(body.action==='choose'){
  if(actor.role!=='Owner')throw new WorkspaceError('forbidden',403);
  if(typeof body.id!=='string'||!['A','B','Neither'].includes(body.choice)||typeof body.reason!=='string'||body.reason.trim().length<1||body.reason.length>1000)throw new WorkspaceError('invalidInput');
  chooseLeoReview(body.id,body.choice,body.reason.trim(),actor);
 }else throw new WorkspaceError('invalidInput');
 return Response.json({reviews:listLeoReviews()});
}catch(e){return respondError(e);}}

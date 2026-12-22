import {DatabaseSync} from 'node:sqlite';
import {resolve} from 'node:path';
import {bootstrap} from '@/lib/session';
import {respondError} from '@/lib/store';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const areas=['search','competitor','demand','channel','product','conversion','traffic','keyword_metrics','product_offer'];
const headers={'Cache-Control':'private, no-store'};
const internalFields = new Set(['verification', 'verificationNote', 'confidence', 'coverage', 'receipt', 'integrity', 'relevance', 'rawCells', 'sourceScope']);

function publishedPayload(payload: unknown) {
 return JSON.parse(String(payload), (key, value: unknown) => internalFields.has(key) ? undefined : value);
}
export async function GET(request:Request){
 try {
  await bootstrap(request);
  const q=new URL(request.url).searchParams,area=q.get('area'),status=q.get('verification');
  if(area&&!areas.includes(area)||status&&!['source_checked','inherited_verified'].includes(status))return Response.json({error:'invalid_filter'},{status:400,headers});
  const db=new DatabaseSync(resolve(process.env.INTEL_DB||'data/workspace.sqlite'),{readOnly:true});
  try{
   db.exec('PRAGMA busy_timeout=5000');
   if(!db.prepare("SELECT name FROM sqlite_master WHERE name='growth_research'").get())return Response.json({error:'research_not_collected'},{status:503,headers});
   if(!area){
    const counts=db.prepare('SELECT area,count(*) n FROM growth_research GROUP BY area').all();
    const demandThemes=db.prepare("SELECT json_extract(payload,'$.theme') theme,count(*) n FROM growth_research WHERE area='demand' GROUP BY theme ORDER BY n DESC").all();
    const keywordThemes=db.prepare("SELECT CASE WHEN lower(name) LIKE '%eligib%' OR lower(name) LIKE '%requirement%' THEN 'eligibility' WHEN lower(name) LIKE '%alternative%' THEN 'alternatives' WHEN lower(name) LIKE '%credit%' THEN 'credits' ELSE 'other' END theme,count(*) n FROM growth_research WHERE area='search' GROUP BY theme ORDER BY n DESC").all();
    const directCustomerThemes=db.prepare("SELECT json_extract(payload,'$.theme') theme,count(*) n FROM growth_research WHERE area='demand' AND json_extract(payload,'$.scope')='Direct' GROUP BY theme ORDER BY n DESC").all();
    const publicOffers=db.prepare("SELECT count(*) total,sum(CASE WHEN json_extract(payload,'$.opens') IS NOT NULL THEN 1 ELSE 0 END) withOpens,sum(CASE WHEN json_extract(payload,'$.eligibility') IS NOT NULL THEN 1 ELSE 0 END) withEligibility FROM growth_research WHERE area='product_offer'").get();
    const topOffers=db.prepare("SELECT name,json_extract(payload,'$.opens') opens,json_extract(payload,'$.eligibility') eligibility FROM growth_research WHERE area='product_offer' AND json_extract(payload,'$.opens') IS NOT NULL ORDER BY opens DESC LIMIT 10").all();
    const competitorScopes=db.prepare("SELECT json_extract(payload,'$.scope') scope,count(*) n FROM growth_research WHERE area='competitor' GROUP BY scope").all();
    const trafficComparison=db.prepare("SELECT name,url,payload FROM growth_research WHERE area='traffic' ORDER BY json_extract(payload,'$.monthlyVisits') DESC").all().map(r=>({name:r.name,url:r.url,...publishedPayload(r.payload)}));
    const keywordMetrics=db.prepare("SELECT name,url,payload FROM growth_research WHERE area='keyword_metrics' AND coalesce(json_extract(payload,'$.relevance'),'candidate')!='out_of_scope_or_ambiguous' ORDER BY json_extract(payload,'$.monthlySearches') DESC").all().map(r=>({name:r.name,url:r.url,...publishedPayload(r.payload)}));
    const channelCandidates=db.prepare("SELECT name,url FROM growth_research WHERE area='channel' AND verification='source_checked' ORDER BY name").all();
    return Response.json({counts,analysis:{directCustomerThemes,publicOffers,topOffers,demandThemes,keywordThemes,competitorScopes,channelCandidates,trafficComparison,keywordMetrics}},{headers});
   }
   const limit=Math.min(200,Math.max(1,Math.trunc(Number(q.get('limit')||50)||50))),offset=Math.min(1000000,Math.max(0,Math.trunc(Number(q.get('offset')||0)||0)));
   const where='area=?'+(status?' AND verification=?':''),args=status?[area,status]:[area];
   const total=db.prepare('SELECT count(*) n FROM growth_research WHERE '+where).get(...args)?.n;
   const records=db.prepare('SELECT id,area,name,url,payload FROM growth_research WHERE '+where+' ORDER BY CASE verification WHEN \'source_checked\' THEN 0 ELSE 1 END, name,id LIMIT ? OFFSET ?').all(...args,limit,offset).map(r=>({...r,payload:publishedPayload(r.payload)}));
   return Response.json({area,total,limit,offset,records},{headers});
  }finally{db.close();}
 }catch(e){return respondError(e);}
}

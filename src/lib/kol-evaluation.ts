import {evaluateKorea as evaluateInternational} from './creator-lane-international.ts';
import {evaluateKorea} from './creator-lane-korea.ts';
import type {Entry} from './types';
import {instagramFit} from './instagram-fit.ts';
import {evaluatePerks,perksProgram} from './creator-scoring.ts';
export const version='kol-v8-wing-korea';
export const criteria=[['타깃 적합도','Target fit',30],['콘텐츠 영향력','Content influence',25],['활용 적합도','Use-case fit',20],['협업 실행 가능성','Execution readiness',15],['신규 섭외 기회','New acquisition opportunity',10]] as const;
export const groups=[['게임 개발','Game development',/game dev|gamedev|unity|godot|unreal|roblox studio|game jam/i,'게임 제작 시연','Game creation demo'],['AI 제작','AI creation',/ai game|ai tools|vibe cod|prompt|generative ai/i,'AI 게임 제작','AI game creation'],['인디 게임','Indie games',/indie game|game design|playtest|prototype/i,'프로토타입 제작','Playable prototype'],['노코드','No-code',/no.code|low.code|gdevelop|rosebud/i,'노코드 튜토리얼','No-code tutorial']] as const;
const direct=/wing|\bpega\b/i;
const competitor=/rosebud|gdevelop|playdrop|astrocade|buildbox|remix\.gg/i;
const usage=/game (?:dev|design|maker|creation|generator|jam)|gamedev|playable|prototype|unity|godot|unreal|roblox studio|no.code|vibe cod/i;
export const numeric=(s?:string)=>s!=null&&s.trim()!==''&&Number.isFinite(+s)&&+s>=0?+s:null;
const round=(n:number)=>Math.round(n);
const validUrl=(s?:string)=>{try{const u=new URL(s||'');return ['https:','http:'].includes(u.protocol)&&!u.username&&!u.password}catch{return false}};
function evaluateRaw(e:Entry,videos:Entry[],now=Date.now()){
 const f=e.fields, own=videos.filter(v=>v.parent===e.id&&validUrl(v.fields.url)&&v.fields.name);
 const unique=[...new Map(own.map(v=>[v.fields.sourceId||v.fields.url,v])).values()];
 const recent=unique.filter(v=>{const t=Date.parse(v.fields.published);return t>=now-90*86400000&&t<=now-3*86400000&&numeric(v.fields.views)!==null&&!/live|라이브/i.test(v.fields.contentType||'')}).sort((a,b)=>Date.parse(b.fields.published)-Date.parse(a.fields.published));
 const long=recent.filter(v=>/long-form/i.test(v.fields.contentType||'')), short=recent.filter(v=>/shorts|short-form/i.test(v.fields.contentType||''));
 const unknown=recent.filter(v=>!long.includes(v)&&!short.includes(v));
 const sample=(long.length>=3?long:short.length>=3?short:unknown.length?unknown:long.length?long:short).slice(0,20);
 const format=sample.length?(long.includes(sample[0])?'Long-form':short.includes(sample[0])?'Shorts':'Unclassified'):'';
 const vals=sample.map(v=>numeric(v.fields.views)!).sort((a,b)=>a-b), n=vals.length,mid=Math.floor(n/2);
 const median=n?(n%2?vals[mid]:(vals[mid-1]+vals[mid])/2):null,avg=n?round(vals.reduce((a,b)=>a+b,0)/n):null,subs=numeric(f.subscribers);
 const ratio=median!==null&&subs!==null&&subs>0?median/subs:null;
 const last=unique.map(v=>v.fields.published).filter(x=>Number.isFinite(Date.parse(x))&&Date.parse(x)<=now).sort().at(-1)||f.lastPublished||'';
 const corpus=unique.filter(v=>Date.parse(v.fields.published)>=now-180*86400000&&Date.parse(v.fields.published)<=now);
 const titles=corpus.map(v=>v.fields.name), descriptions=corpus.map(v=>(v.fields.description||'').split(/\r?\n/).filter(line=>!/(https?:|구독|문의|협찬|이메일|쿠팡|파트너스)/i.test(line)).join(' ').slice(0,300)), counts=groups.map(g=>({g,n:titles.filter((t,i)=>g[2].test(t)||g[2].test(descriptions[i])&&usage.test(t)).length})).sort((a,b)=>b.n-a.n);
 const top=counts[0], group=top.n?top.g:null;
 const verified=unique.filter(v=>/YouTube Data API|oEmbed|official|public.*page/i.test((v.fields.source||'')+' '+(v.fields.metricsSource||'')));
 const hasDirect=verified.some(v=>direct.test(v.fields.name)), hasCompetitor=verified.some(v=>competitor.test(v.fields.name)&&!direct.test(v.fields.name));
 const related=verified.filter(v=>direct.test(v.fields.name)||competitor.test(v.fields.name)||usage.test(v.fields.name)).sort((a,b)=>Number(direct.test(b.fields.name))-Number(direct.test(a.fields.name))||Number(competitor.test(b.fields.name))-Number(competitor.test(a.fields.name))||Date.parse(b.fields.published)-Date.parse(a.fields.published));
 const uses=titles.filter((t,i)=>usage.test(t)||/회의록|녹음|전사|회의 기록|강의 기록|상담 기록|인터뷰 기록|음성 요약/i.test(descriptions[i])).length, topicShare=titles.length?top.n/titles.length:0;
 const target=group&&titles.length>=3?Math.min(30,round(10+12*topicShare+Math.min(8,uses*2))):null;
 const influence=n>=3&&ratio!==null&&format!=='Unclassified'?Math.min(25,round(Math.min(10,Math.log10(1+(median||0))*2.2)+Math.min(10,ratio*20)+(n>=8?5:3))):null;
 const use=related.length&&titles.length>=3?Math.min(20,round(6+Math.min(8,uses*2)+(hasDirect||hasCompetitor?4:0)+Math.min(2,related.length))):null;
 const execution=f.contact||f.email||f.contactAvailable||f.adExperience==='Yes'||f.publicPrice||f.quote?Math.min(15,(f.contact||f.email||f.contactAvailable?5:0)+(f.adExperience==='Yes'?5:0)+(f.publicPrice||f.quote?3:0)+(last&&Date.parse(last)>now-90*86400000?2:0)):null;
 const novelty=group&&titles.length>=3?Math.min(10,round((hasDirect?3:5)+Math.min(5,uses))):null;
 const parts=[target,influence,use,execution,novelty], coverage=parts.reduce<number>((s,x,i)=>s+(x===null?0:criteria[i][2]),0),earned=parts.reduce<number>((s,x)=>s+(x??0),0);
 const eligible=coverage>=85&&target!==null&&influence!==null&&use!==null;
 const score=eligible?Math.min(coverage===100?100:89,round(earned/coverage*100)):null;
 const reason=group&&titles.length>=3?(hasDirect?'Wing 콘텐츠 확인 · '+group[3]+' 제안':hasCompetitor?'경쟁 제품 경험 · 비교 리뷰 제안':uses?group[3]+' 제안 · 관련 영상 '+uses+'건':group[0]+' 콘텐츠 '+top.n+'건 · 활용 접점 확인 필요'):related.length?'관련 콘텐츠 '+related.length+'건 · 채널 분석 필요':'관련 콘텐츠 검증 필요';
 const reasonEn=group&&titles.length>=3?(hasDirect?'Wing content verified · '+group[4]:hasCompetitor?'Competitor content · comparison review':uses?group[4]+' proposal · '+uses+' relevant videos':group[1]+' content: '+top.n+' · use case needs review'):related.length?'Related content: '+related.length+' · channel analysis needed':'Content verification needed';
 if(f.platform==='Threads'||f.platform==='X'){
 const posts=unique.filter(v=>v.fields.source==='Apify public '+f.platform+' post'&&Date.parse(v.fields.published)>=now-180*86400000&&Date.parse(v.fields.published)<=now);
 const relevant=posts.filter(v=>direct.test(v.fields.description||v.fields.name)||competitor.test(v.fields.description||v.fields.name)||/(AI|Claude|Codex|GPT|Gemini).{0,45}(game|playable|prototype|coding)|game dev|gamedev|game jam|vibe cod|roblox studio|godot|unreal|unity|no.code/i.test(v.fields.description||v.fields.name));
 const evidence=[...relevant].sort((a,b)=>Number(direct.test(b.fields.description||b.fields.name))-Number(direct.test(a.fields.description||a.fields.name))||Date.parse(b.fields.published)-Date.parse(a.fields.published));
 const baseline=posts.filter(v=>v.fields.sampleType==='Timeline'&&Date.parse(v.fields.published)>=now-90*86400000&&Date.parse(v.fields.published)<=now-2*86400000&&numeric(v.fields.views)!==null).sort((a,b)=>Date.parse(b.fields.published)-Date.parse(a.fields.published)).slice(0,20);
 const vv=baseline.map(v=>numeric(v.fields.views)!).sort((a,b)=>a-b),nn=vv.length,mm=Math.floor(nn/2),md=nn?(nn%2?vv[mm]:(vv[mm-1]+vv[mm])/2):null,av=nn?round(vv.reduce((s,x)=>s+x,0)/nn):null,rr=md!==null&&subs!==null&&subs>0?md/subs:null;
 const dd=relevant.some(v=>direct.test(v.fields.description||v.fields.name)),cc=relevant.some(v=>competitor.test(v.fields.description||v.fields.name)),bio=f.biography||'';
 const g=groups.find(g=>g[2].test(bio))||groups.find(g=>relevant.some(v=>g[2].test(v.fields.description||v.fields.name)))||groups[0];
 const recentPosts=posts.filter(v=>v.fields.sampleType==='Timeline');
 const fit=relevant.length>=2&&recentPosts.length>=3?Math.min(30,14+Math.min(10,relevant.length*2)+(g[2].test(bio)?6:0)):null;
 const inf=nn>=3&&rr!==null?Math.min(25,round(Math.min(12,Math.log10(1+(md||0))*3)+Math.min(9,rr*12)+(nn>=8?4:2))):null;
 const useFit=relevant.length>=2?Math.min(20,9+Math.min(7,relevant.length*2)+(dd||cc?4:0)):null;
 const ready=f.status==='Verified'&&recentPosts.length>=3?Math.min(15,5+(f.contact||f.email||f.contactAvailable?4:0)+(posts.some(v=>v.fields.sponsored==='Yes')?4:0)+(last&&Date.parse(last)>now-30*86400000?2:0)):null;
 const newAudience=fit!==null?Math.min(10,(dd?5:7)+Math.min(3,relevant.length)):null;
 const ps=[fit,inf,useFit,ready,newAudience],cov=ps.reduce<number>((s,x,i)=>s+(x===null?0:criteria[i][2]),0),earn=ps.reduce<number>((s,x)=>s+(x??0),0);
 const sc=cov===100?earn:null;
 const qualified=f.socialVerified==='yes'&&relevant.length>0&&f.status==='Verified';
 const reason=dd?'Wing 관련 게시물 확인':cc?'경쟁 제품 관련 게시물 확인':g[0]+' 관련 게시물 확인';
 const reasonEn=dd?'Wing post verified':cc?'Competitor post verified':g[1]+' post verified';
 return {version,qualified,qualificationReason:qualified?'':'Public post not verified',category:g[0],categoryEn:g[1],method:g[3],methodEn:g[4],avg:av,median:md,ratio:rr,n:nn,format:'Social posts',last,subs,parts:ps,coverage:cov,earned:earn,score:sc,hasDirect:dd,hasCompetitor:cc,related:evidence.slice(0,3),reason:qualified?reason:'관련 게시물 검증 필요',reasonEn:qualified?reasonEn:'Content verification needed',valid:qualified,titles:posts.map(v=>v.fields.name).join(' ')};
 }
 if(f.platform==='Instagram'&&f.market==='KR'){const ig=instagramFit(e,videos,now);return {version,qualified:ig.qualified,qualificationReason:ig.why,category:ig.segment[0],categoryEn:ig.segment[1],method:ig.segment[2],methodEn:ig.segment[3],avg:ig.views.length?round(ig.views.reduce((sum,v)=>sum+(numeric(v.fields.views)??0),0)/ig.views.length):null,median:ig.median,ratio:ig.median!==null&&subs!==null&&subs>0?ig.median/subs:null,n:ig.views.length,format:'Instagram posts',last,subs,parts:ig.parts,coverage:ig.coverage,earned:ig.earned,score:ig.score,hasDirect:ig.directPosts.length>0,hasCompetitor:ig.competitorPosts.length>0,related:[...ig.directPosts,...ig.competitorPosts,...ig.usePosts,...ig.techPosts].filter((v,i,a)=>a.findIndex(x=>x.id===v.id)===i).slice(0,3),reason:ig.reason,reasonEn:ig.reasonEn,valid:validUrl(f.url)&&f.status==='Verified',titles:unique.map(v=>v.fields.name).join(' ')};}
 return {version,qualified:!!group,qualificationReason:group?'':'Game creation relevance unverified',category:group?.[0]||'분야 확인 필요',categoryEn:group?.[1]||'Category unverified',method:group?.[3]||'',methodEn:group?.[4]||'',avg,median,ratio,n,format,last,subs,parts,coverage,earned,score,hasDirect,hasCompetitor,related:related.slice(0,3),reason,reasonEn,valid:validUrl(f.url)&&f.status==='Verified',titles:unique.map(v=>v.fields.name).join(' ')};
}
export function audienceTier(subs:number|null){return subs===null?'unknown':subs>=1000000?'mega':subs>=100000?'macro':subs>=10000?'mid':'micro'}
export function audiencePoints(subs:number|null){return subs===null?null:subs>=1000000?10:subs>=500000?9:subs>=100000?8:subs>=50000?6:subs>=10000?4:subs>=1000?2:1}
const brandText=(v:Entry)=>[v.fields.name,v.fields.description,v.fields.sponsorshipEvidence].filter(Boolean).join(' ');
const brandHistory=direct;
const comparableHistory=competitor;
const paidEvidence=(v:Entry)=>/^yes$/i.test(v.fields.sponsored||'')||/#광고|#협찬|#제품제공|#제작지원|유료\s*광고|제품\s*협찬|paid partnership|paid promotion|#ad\b|#sponsored\b/i.test(brandText(v));
export function linkedCreatorVideos(e:Entry,records:Entry[]){
 const ids=new Set([e.id]);let changed=true;while(changed){changed=false;for(const r of records){if(r.kind!=='creator'||r.deleted||!r.fields.linkedCreatorId)continue;if(ids.has(r.id)||ids.has(r.fields.linkedCreatorId)){for(const id of [r.id,r.fields.linkedCreatorId])if(!ids.has(id)){ids.add(id);changed=true;}}}}
 return ids.size>1?records.filter(r=>r.kind==='video'&&ids.has(r.parent)&&r.parent!==e.id&&!r.deleted):[];
}
export function evaluate(e:Entry,videos:Entry[],now=Date.now(),linkedVideos:Entry[]=[]){
 if(e.fields.scoutProgram===perksProgram)return evaluatePerks(e,videos,now,linkedVideos);
 if(e.fields.market==='KR')return evaluateKorea(e,videos,now,linkedVideos);
 if(['US','CA','NL','GB','AU','NZ','IE'].includes(e.fields.market))return evaluateInternational(e,videos,now,linkedVideos);
 const own=[...new Map(videos.filter(v=>v.parent===e.id&&!v.deleted&&validUrl(v.fields.url)&&v.fields.name).map(v=>[v.fields.sourceId||v.fields.url,v])).values()];
 const history=[...new Map([...own,...linkedVideos.filter(v=>!v.deleted&&validUrl(v.fields.url)&&v.fields.name)].filter(v=>brandHistory.test(brandText(v))).map(v=>[v.fields.sourceId||v.fields.url,v])).values()];
 const paid=history.filter(paidEvidence);
 const recentPaid=paid.some(v=>!Number.isFinite(Date.parse(v.fields.published))||Date.parse(v.fields.published)>=now-365*86400000);
 const historyStatus=paid.length?'paid':history.length?'covered':'not-found';
 const cap=paid.length?(recentPaid?39:49):history.length?59:100;
 // Product-specific content cannot establish independent audience fit or inflate organic reach.
 const independent=own.filter(v=>!brandHistory.test(brandText(v))&&!comparableHistory.test(brandText(v)));
 const a=evaluateRaw(e,own,now), b=evaluateRaw(e,independent,now);
 const parts=[...b.parts];
 if(b.median!==null&&b.n>=3&&b.subs!==null&&b.subs>0&&b.parts[1]!==null){
  const m=b.median,r=b.ratio??0;
  const reach=m>=100000?15:m>=50000?13:m>=10000?11:m>=3000?8:m>=1000?6:m>=300?4:m>=100?2:m>0?1:0;
  const relative=m>=300&&b.subs>=1000?(r>=.5?6:r>=.2?5:r>=.1?4:r>=.05?3:r>=.02?2:r>0?1:0):0;
  parts[1]=reach+relative+(b.n>=10?4:b.n>=5?3:2);
 }else if(e.fields.platform==='Instagram'&&parts[1]!==null){parts[1]=Math.min(12,parts[1]);}
 // Contactability, recent activity and pricing transparency, not advertising history.
 const f=e.fields,active=b.last&&Date.parse(b.last)>=now-90*86400000;
 const contact=!!(f.contact||f.email||f.contactAvailable||f.bioContactAvailable||/[\w.+-]+@[\w.-]+\.[a-z]{2,}/i.test(f.biography||''));
 parts[3]=Math.min(15,(contact?6:0)+(active?5:0)+(f.publicPrice||f.quote?4:0));
 const reviewed=independent.filter(v=>Date.parse(v.fields.published)>=now-180*86400000&&Date.parse(v.fields.published)<=now);
 parts[4]=history.length?0:reviewed.length>=10?10:reviewed.length>=5?7:reviewed.length>=3?4:null;
 const coverage=parts.reduce<number>((sum,x,i)=>sum+(x===null?0:criteria[i][2]),0);
 const earned=parts.reduce<number>((sum,x)=>sum+(x??0),0);
 const eligible=b.valid&&b.qualified&&coverage>=85&&parts[0]!==null&&parts[1]!==null&&parts[2]!==null;
 const score=eligible?Math.min(cap,earned):null;
 const historyEn=paid.length?'Prior Wing sponsorship evidenced':history.length?'Prior Wing content found':'No Wing history found in collected content';
 const historyKo=paid.length?'기존 Wing 광고·협찬 근거 확인':history.length?'기존 Wing 콘텐츠 확인':'수집 자료에서 Wing 이력 미발견';
 const reasonEn=history.length?historyEn+' / Repeat outreach':b.reasonEn;
 const reason=history.length?historyKo+' / 재협업 검토':b.reason;
 const related=[...history,...b.related].filter((v,i,arr)=>arr.findIndex(x=>x.id===v.id)===i).slice(0,3);
 return {...a,parts,coverage,earned,score,historyStatus,historyEn,historyKo,cap,hasDirect:history.length>0,reason,reasonEn,related};
}
export function channelKey(e:Entry){const f=e.fields;if(f.channelId)return f.platform+'|'+f.channelId;try{const u=new URL(f.url);return f.platform+'|'+u.hostname.replace(/^www\./,'').toLowerCase()+u.pathname.replace(/\/+$/,'').toLowerCase()}catch{return e.id}}

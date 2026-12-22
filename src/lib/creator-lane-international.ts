import type {Entry} from './types';
const groupDefs=[
 ['AI 게임 빌딩','AI Game Building',/AI\s*게임|게임.{0,12}(?:AI|인공지능|바이브 코딩)|ai game|game generator|rosebud ai|(?:AI|Claude|Codex|GPT|Gemini).{0,40}(?:game|playable)|(?:game|playable).{0,40}(?:AI|Claude|Codex|GPT|Gemini)/i,'AI 게임 제작 시연','AI game creation demo'],
 ['게임 개발','Game Development',/게임\s*(?:개발|제작|만들기|만드는|프로그래밍|코딩)|유니티|언리얼|고도 엔진|게임잼|Unity|Godot|Unreal|Roblox Studio|GDevelop|game dev|gamedev|game jam|mak(?:e|ing) a game|build(?:ing)? (?:a |my )?game|game creation/i,'플레이 가능한 게임 제작','Playable game build'],
 ['인디 게임','Indie Games',/인디\s*게임|게임\s*기획|게임\s*리뷰|게임\s*분석|게임\s*디자인|indie game|game design|playtest|devlog/i,'인디 게임 프로토타입','Indie prototype challenge'],
 ['바이브 코딩·노코드','Vibe Coding / No-code',/바이브\s*코딩|노코드|로우코드|커서\s*AI|vibe coding|no.code|lovable|bolt\.new/i,'노코드 게임 제작','No-code game tutorial'],
 ['AI 도구·교육','AI Tools / Education',/생성형\s*AI|인공지능|AI\s*(?:툴|도구|활용|강의|교육|크리에이터|에이전트|코딩|영상|콘텐츠)|ChatGPT|Claude|Gemini|AI tools|AI coding|AI agent|generative AI/i,'AI 도구 활용 게임 제작','AI tools to playable game']
] as const;
const direct=/wing|씰\s*AI|실\s*AI/i;
const comp=/rosebud\s*ai|gdevelop|playdrop|astrocade|buildbox|remix\.gg/i;
const paid=/#광고|#협찬|유료\s*광고|제품\s*제공|paid partnership|paid promotion|#ad\b|#sponsored\b/i;
const build=/튜토리얼|실습|만들기|만드는|제작|개발|프로토타입|플레이테스트|강의|tutorial|prototype|build|workflow|game jam/i;
const hangul=/\p{Script=Hangul}/u;
const text=(v:Entry)=>[v.fields.name,v.fields.description].filter(Boolean).join(' ');
const num=(s?:string)=>s!=null&&s.trim()!==''&&Number.isFinite(+s)&&+s>=0?+s:null;
const median=(a:number[])=>{const s=[...a].sort((x,y)=>x-y);const i=Math.floor(s.length/2);return s.length?(s.length%2?s[i]:(s[i-1]+s[i])/2):null;};
const validUrl=(s?:string)=>{try{const u=new URL(s||'');return ['https:','http:'].includes(u.protocol)&&!u.username&&!u.password}catch{return false}};
export function evaluateKorea(e:Entry,videos:Entry[],now:number,linked:Entry[]){
 const f=e.fields,international=f.market!=='KR',language=(v:Entry)=>international?/[A-Za-z]{3}/.test(v.fields.name||'')&&!hangul.test(v.fields.name||''):hangul.test(text(v)),own=[...new Map(videos.filter(v=>!v.deleted&&v.parent===e.id&&validUrl(v.fields.url)&&v.fields.name).map(v=>[v.fields.sourceId||v.fields.url,v])).values()];
 const verified=own.filter(v=>v.fields.status==='Verified'&&!/search index/i.test(v.fields.source||''));
 const history=[...own,...linked].filter(v=>v.fields.status==='Verified'&&direct.test(text(v)));
 const sponsorship=history.filter(v=>v.fields.sponsored==='Yes'||paid.test(text(v)));
 const recentPaid=sponsorship.some(v=>!Number.isFinite(Date.parse(v.fields.published))||Date.parse(v.fields.published)>=now-365*86400000);
 const cap=sponsorship.length?(recentPaid?39:49):history.length?59:100;
 const independent=verified.filter(v=>!direct.test(text(v))&&!comp.test(text(v)));
 const candidates=own.filter(language);
 const fresh=independent.filter(v=>{const d=Date.parse(v.fields.published);return Number.isFinite(d)&&d>=now-180*86400000&&d<=now});
 const source=fresh.length?fresh:independent.length?independent:candidates;
 const groupScores=groupDefs.map((g,i)=>({g,i,n:source.filter(v=>g[2].test(v.fields.name||'')).length})).sort((a,b)=>b.n-a.n||a.i-b.i);
 const top=groupScores[0],g=top.n?top.g:groupDefs.find(x=>x[1]===f.category)||groupDefs[4];
 const relevant=fresh.filter(v=>(international?language(v):hangul.test(v.fields.name||''))&&groupDefs.some(g=>g[2].test(v.fields.name||'')));
 const tutorial=relevant.filter(v=>build.test(v.fields.name||''));
 const recent=independent.filter(v=>{const d=Date.parse(v.fields.published);return d>=now-90*86400000&&d<=now-2*86400000&&num(v.fields.views)!==null&&v.fields.sampleType==='Timeline'});
 const samples=recent.sort((a,b)=>Date.parse(b.fields.published)-Date.parse(a.fields.published)).slice(0,20),views=samples.map(v=>num(v.fields.views)!),md=median(views),avg=views.length?Math.round(views.reduce((s,v)=>s+v,0)/views.length):null,subs=num(f.subscribers),ratio=md!==null&&subs!==null&&subs>0?md/subs:null;
 const strong=g[1]==='AI Game Building'||g[1]==='Game Development', adjacent=g[1]==='AI Tools / Education';
 const target=relevant.length?Math.min(30,(strong?14:adjacent?6:10)+Math.min(10,relevant.length*3)+Math.min(6,Math.round(6*relevant.length/Math.max(1,fresh.length)))):null;
 const influence=md!==null&&views.length>=3?Math.min(25,(md>=100000?15:md>=50000?13:md>=10000?11:md>=3000?8:md>=1000?6:md>=300?4:md>0?2:0)+(ratio===null||md<300?0:subs!==null&&subs<1000&&md<1000?Math.min(2,ratio>=.5?6:ratio>=.2?5:ratio>=.1?4:ratio>=.05?3:ratio>0?1:0):ratio>=.5?6:ratio>=.2?5:ratio>=.1?4:ratio>=.05?3:ratio>0?1:0)+(views.length>=10?4:views.length>=5?3:2)):null;
 const use=relevant.length?Math.min(20,(strong?7:adjacent?3:5)+Math.min(10,tutorial.length*4)+Math.min(3,relevant.length)):null;
 const last=verified.map(v=>v.fields.published).filter(d=>Number.isFinite(Date.parse(d))&&Date.parse(d)<=now).sort().at(-1)||'';
 const active=last&&Date.parse(last)>=now-90*86400000;
 const contact=!!(f.contact||f.email||f.contactAvailable);
 const execution=f.status==='Verified'?(contact?6:0)+(active?5:0)+(f.publicPrice||f.quote?4:0):null;
 const reviewed=independent.filter(v=>Date.parse(v.fields.published)>=now-180*86400000&&Date.parse(v.fields.published)<=now&&v.fields.sampleType==='Timeline');
 const novelty=history.length?0:reviewed.length>=10?10:reviewed.length>=5?7:reviewed.length>=3?4:null;
 const parts=[target,influence,use,execution,novelty],weights=[30,25,20,15,10],coverage=parts.reduce<number>((s,v,i)=>s+(v===null?0:weights[i]),0)-(influence!==null&&ratio===null?6:0),earned=parts.reduce<number>((s,v)=>s+(v??0),0);
 const valid=f.status==='Verified'&&validUrl(f.url)&&f.excluded!=='yes';
 const qualified=candidates.some(v=>groupDefs.some(g=>g[2].test(v.fields.name||'')))||relevant.length>0;
 const score=valid&&(relevant.length>=2||(relevant.length===1&&strong&&tutorial.length===1))&&target!==null&&use!==null?Math.min(cap,influence===null?69:coverage<100?89:100,earned):null;
 const related=[...history,...relevant,...candidates].filter((v,i,a)=>a.findIndex(x=>x.id===v.id)===i).slice(0,3);
 const historyStatus=sponsorship.length?'paid':history.length?'covered':'not-found';
 const historyEn=sponsorship.length?'Prior Wing sponsorship evidenced':history.length?'Prior Wing content found':'No Wing history found in collected content';
 const historyKo=sponsorship.length?'기존 Wing 광고 근거 확인':history.length?'기존 Wing 콘텐츠 확인':'수집 자료에서 Wing 이력 미발견';
 const reasonEn=history.length?historyEn+' / Repeat outreach':relevant.length?g[4]+' / '+relevant.length+' verified posts'+(influence===null?' / Reach pending':''):valid?'Verified profile / recent relevant content not established':'Search candidate / verify profile and content';
 const reason=history.length?historyKo+' / 재협업 검토':relevant.length?g[3]+' / 검증 콘텐츠 '+relevant.length+'건'+(influence===null?' / 도달력 미확인':''):valid?'프로필 확인 / 최근 관련 콘텐츠 미확인':'검색 후보 / 프로필 및 콘텐츠 검증 필요';
 return {version:international?'kol-v9-wing-international':'kol-v8-wing-korea',qualified,qualificationReason:qualified?'':international?'Relevant English content not found':'Relevant Korean content not found',category:g[0],categoryEn:g[1],method:g[3],methodEn:g[4],avg,median:md,ratio,n:views.length,format:'Recent independent timeline',last,subs,parts,coverage,earned,score,hasDirect:history.length>0,hasCompetitor:verified.some(v=>comp.test(text(v))),related,reason,reasonEn,valid,titles:candidates.map(v=>v.fields.name).join(' '),historyStatus,historyEn,historyKo,cap};
}

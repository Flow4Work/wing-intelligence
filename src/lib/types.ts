export const kinds = ['campaign','task','localization','budget','metric','creator','video','outreach','keyword','community','deal','competitor','agency','milestone','asset','comment','decision','link','share','event','member','invite','integration','agentRun'] as const;
export type Kind = typeof kinds[number];
export type Fields = Record<string, string>;
export type Entry = { id:string; kind:Kind; parent:string; fields:Fields; created:string; updated:string; deleted?:boolean };
export type Role = 'Owner'|'Editor'|'Reviewer'|'Viewer';
export type Actor = {id:string; name:string; role:Role};
export type Workspace = { actor:Actor; name:string; records:Entry[] };
export type Lang = 'en'|'ko';
export const campaignStates = ['Draft','In Review','Approved','In Progress','Completed','Archived'];
export const taskStates = ['To Do','In Progress','In Review','Done'];
export const outreachStates = ['To Contact','Contacted','Replied','Negotiating','Confirmed','Declined','Published'];
export const roles = ['Owner','Editor','Reviewer','Viewer'];
export const researchKinds = ['keyword','community','deal','competitor','agency'] as const;
export const shareSections = ['objective','progress','milestones','tasks','localization','partners','budget','results','issues','nextSteps'] as const;
export const connections = ['NAVER API HUB','Naver Search Ads','Naver DataLab','YouTube Data API','Google Ads Transparency','Meta Ad Library','Firecrawl','LLM Provider','Serper','Jina Reader','NAVER Shopping','YouTube Public','Tavily','Exa','NAVER News','NAVER Cafe'];
export const productAssets:Record<string,string> = {};
export const mediaLink = (value?:string) => {
 try { const url = new URL(value || ''); return ['https:','http:'].includes(url.protocol) && !url.username && !url.password ? url.href : ''; } catch { return ''; }
};
export const getProgress = (r:Entry[],id:string) => {
 const all = r.filter(x=>x.kind==='task'&&x.parent===id);
 return {done:all.filter(x=>x.fields.status==='Done').length,total:all.length};
};
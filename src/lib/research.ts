export function parseTrend(raw?:string){
 return (raw||'').split(/\r?\n/).flatMap(line=>{
 const m=line.match(/^(\d{4}-\d{2}-\d{2}):\s*(\d+(?:\.\d+)?)$/);
 if(!m)return [];const value=Number(m[2]);const start=Date.parse(m[1]+'T00:00:00+09:00');
 return Number.isFinite(start)&&start+604800000<=Date.now()&&value>=0?[{date:m[1],value}]:[];
 }).sort((a,b)=>a.date.localeCompare(b.date));
}

import type { Entry } from './types';
function numeric(value?:string){
 if(value===undefined||value==='') return null;
 const number=Number(value);
 return Number.isFinite(number)?number:null;
}
// Missing metrics sort after measured values, following the existing KOL workspace.
export function compareNumeric(a?:string,b?:string,direction=-1){
 const left=numeric(a),right=numeric(b);
 if(left===null)return right===null?0:1;
 if(right===null)return -1;
 return (left-right)*direction;
}
export function creatorStats(records:Entry[],creator:Entry){
 const videos=records.filter(e=>e.kind==='video'&&e.parent===creator.id);
 const cutoff=Date.now()-90*86400000;
 const recent=videos.filter(e=>e.fields.contentType==='Long-form sample'&&e.fields.published&&Date.parse(e.fields.published)>=cutoff&&Date.parse(e.fields.published)<=Date.now());
 const views=recent.map(e=>numeric(e.fields.views)).filter((n):n is number=>n!==null).sort((a,b)=>a-b);
 const middle=Math.floor(views.length/2);
 const median=views.length?(views.length%2?views[middle]:(views[middle-1]+views[middle])/2):undefined;
 const average=numeric(creator.fields.averageViews)??undefined;
 const published=[...videos.map(x=>x.fields.published),creator.fields.lastPublished].filter(Boolean).sort().at(-1);
 return {videos,median,average,published,sample:views.length};
}
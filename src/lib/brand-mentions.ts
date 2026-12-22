import {mediaLink,type Entry} from './types';
const isMarket=(e:Entry)=>['community','video'].includes(e.kind)&&!!mediaLink(e.fields.url)&&e.fields.status==='Verified'&&['Direct','Adjacent'].includes(e.fields.sourceType)&&!e.fields.deleted&&(e.fields.researchProject==='wing'||/^wing(?:-|$)/.test(e.fields.collectionBatch||''));
export function globalMentions(records:Entry[]){return [...new Map(records.filter(isMarket).map(e=>[mediaLink(e.fields.url),e])).values()];}
export function globalVerifiedMentions(records:Entry[]){return globalMentions(records).filter(e=>e.fields.sourceType==='Direct');}
export const koreaMentions=globalVerifiedMentions;
export const koreaMarketMentions=globalMentions;

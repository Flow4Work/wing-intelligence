import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fallbackReviews,type GrowthReviewData} from '@/lib/growth-evidence';
export const dynamic='force-dynamic';
export const runtime='nodejs';
export async function GET(){
 const candidates=[resolve(process.cwd(),'public/data/reviews.json'),...(process.env.NODE_ENV==='development'?[resolve(process.cwd(),'../wing-reviews-6098/public/data/reviews.json')]:[])];
 let current:GrowthReviewData=fallbackReviews;
 for(const path of candidates)try{
  const raw=JSON.parse(await readFile(path,'utf8'));
  if(!Array.isArray(raw.reviews)||!Array.isArray(raw.ratings)||typeof raw.checkedAt!=='string'||raw.checkedAt<current.checkedAt)continue;
  const reviews=raw.reviews.filter((r:any)=>r.companyId==='wing'&&typeof r.url==='string'&&Array.isArray(r.titleI18n)&&Array.isArray(r.summary)).map((r:any)=>({id:r.id,topic:r.topic,url:r.url,rating:r.rating,titleI18n:r.titleI18n,summary:r.summary}));
  const ratings=raw.ratings.filter((r:any)=>r.companyId==='wing').map((r:any)=>({companyId:r.companyId,platform:r.platform,rating:r.rating,reviewCount:r.reviewCount,url:r.url,collectedAt:r.collectedAt}));
  if(reviews.length&&ratings.length)current={checkedAt:raw.checkedAt,reviews,ratings};
 }catch{}
 return Response.json(current,{headers:{'Cache-Control':'no-store'}});
}
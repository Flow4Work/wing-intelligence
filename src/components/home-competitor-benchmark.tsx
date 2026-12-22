import data from '../../public/data/growth-competitor-benchmark.json';
import s from './home-competitor-benchmark.module.css';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './ui/tooltip';

const compact=(n:number)=>Intl.NumberFormat('en-US',{notation:'compact',maximumFractionDigits:1}).format(n);

export function HomeCompetitorBenchmark({ko}:{ko:boolean}){
 const t=(en:string,kr:string)=>ko?kr:en;
 const base=data.rows.find(r=>r.name==='Wing')||data.rows[0]!;
 // Retain the existing AI access comparison set; direct perks data remains available elsewhere.
 const rows=data.rows.filter(r=>r.group!=='base'&&r.name!==base.name&&Number.isFinite(r.visits)).sort((a,b)=>b.visits-a.visits);
 const scale=Math.max(...rows.map(r=>Math.abs(Math.log2(r.visits/base.visits))),1);
 const searchLabel=t('Percentage of all visits that come from search engines.','전체 방문 중 검색 엔진을 통해 유입된 방문의 비율입니다.');
 return <section className={s.card} data-competitor-benchmark>
  <div className={s.header}><h2>{t('Competitor traffic','경쟁사 트래픽')}</h2><a className={s.source} href={base.source} target="_blank" rel="noreferrer"><img src="/brands/vaneform.png" width={12} height={12} alt=""/> Vaneform <span title={t('Traffic estimate','트래픽 추정치')}>{String((data as any).period||'').replace('-','.')} {t('Est.','추정')}</span></a></div>
  <div className={s.content}>
   <div className={s.summary}><span className={s.summaryLabel}>{t('Wing monthly visits','Wing 월간 방문')}</span><strong>{compact(base.visits)}</strong></div>
   <div className={s.chartWrap}>
    <div className={s.chart} aria-label={t('Logarithmic visit ratio versus Wing','Wing 대비 방문 배수 로그 척도')}>
     <div className={s.tableHead}><div className={s.colName}>{t('Platform','플랫폼')}</div>
     <div className={s.axis}><span title={t('Wing is the baseline; bars show logarithmic visit ratios.','Wing 기준 방문 배수의 로그 척도입니다.')}>{t('Baseline','자사 기준')}</span></div>
     <div className={s.colVisits}>{t('Visits','월간 방문')}</div>
     <div className={s.colDelta}>{t('Gap','차이')}</div>
     <div className={s.colSearch}><TooltipProvider delayDuration={150}><Tooltip><TooltipTrigger type="button" className={s.searchTrigger} aria-label={t('About search traffic share','검색 유입률 설명')}>{t('Search %','검색 유입률')}<svg aria-hidden="true" width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1"><circle cx="6" cy="6" r="5"/><path d="M6 5.3v3M6 3.3v.7" strokeLinecap="round"/></svg></TooltipTrigger><TooltipContent side="top" align="end" sideOffset={8} collisionPadding={12} className={s.searchTooltip}>
      <div className={s.tooltipTitle}>{t('Search traffic share','검색 유입 비중')}</div>
      <div className={s.tooltipDescription}>{searchLabel}</div>
      <div className={s.tooltipExample}>{t('25% = 1 in 4 visits from search.','25% = 방문 4건 중 1건이 검색 유입.')}</div>
      <div className={s.tooltipSource}>{t('Vaneform estimate, Nov 2026','Vaneform 추정치, 2026년 11월')}</div>
     </TooltipContent></Tooltip></TooltipProvider></div></div>
     <div className={s.rows}>
      {rows.map(r=>{
       const change=r.visits-base.visits,width=Math.abs(Math.log2(r.visits/base.visits))/scale*48;
       return <div className={s.row} key={r.name}>
        <a className={s.name} href={r.source} target="_blank" rel="noreferrer" title={r.name+' · Vaneform · '+String((data as any).period||'')+' · estimated'}>{r.name}</a>
        <div className={s.track} aria-hidden="true"><i style={{width:width+'%',left:change>=0?'50%':undefined,right:change<0?'50%':undefined}} data-positive={change>=0}/></div>
        <strong>{compact(r.visits)}</strong>
        <span className={s.difference} data-negative={change<0}>{change>0?'+':change<0?'−':''}{compact(Math.abs(change))}</span>
        <span className={s.secondary}>{r.search.toFixed(1)}%</span>
       </div>;
      })}
     </div>
    </div>
   </div>
   
  </div>
 </section>
}

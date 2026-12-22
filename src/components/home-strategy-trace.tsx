'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { initial, readStoredStrategyTasks, roadmapPhases, type Task } from '@/lib/strategy-tasks';
import shared from './home-dashboard.module.css';
import styles from './home-strategy-trace.module.css';

const defaultStart = '2027-01-11';
const startKey = 'wing-growth-strategy-start-date';
const startRevisionKey = 'wing-growth-strategy-start-revision-2027-01-11';
const phases = roadmapPhases;

function dateAt(start: string, day: number, ko: boolean) {
  const date = new Date(start + 'T12:00:00');
  date.setDate(date.getDate() + day - 1);
  return new Intl.DateTimeFormat(ko ? 'ko-KR' : 'en-US', { month: 'short', day: 'numeric' }).format(date);
}

export function HomeStrategyTrace({ ko }: { ko: boolean }) {
  const [tasks, setTasks] = useState(initial);
  const [start, setStart] = useState(defaultStart);
  const t = (en: string, kr: string) => ko ? kr : en;
  useEffect(() => {
    function read() {
      try {
        setTasks(readStoredStrategyTasks());
        const saved = localStorage.getItem(startKey);
        const valid = saved && /^\d{4}-\d{2}-\d{2}$/.test(saved) && Number.isFinite(Date.parse(saved + 'T12:00:00'));
        setStart(valid && localStorage.getItem(startRevisionKey) ? saved : defaultStart);
      } catch { /* Preserve last readable plan. */ }
    }
    read();
    window.addEventListener('storage', read);
    window.addEventListener('focus', read);
    document.addEventListener('visibilitychange', read);
    return () => {
      window.removeEventListener('storage', read);
      window.removeEventListener('focus', read);
      document.removeEventListener('visibilitychange', read);
    };
  }, []);

  const done = tasks.filter(task => task.done).length;
  const active = tasks.filter(task => !task.done && task.status === 'active').length;
  const groups = phases.map((phase, index) => {
    const list: Task[] = tasks.filter(task => (task.phase ?? Math.min(3, Math.floor((task.start - 1) / 30))) === index);
    const complete = list.filter(task => task.done).length;
    return {
      label: phase[ko ? 1 : 0],
      preparing: index === 0 && list.length > 0 && complete === 0,
      end: list.length ? Math.max(...list.map(task => task.end)) : null,
      percent: list.length ? Math.round(complete / list.length * 100) : null,
      details: list.map(task => ko ? task.ko : task.en).join('\n')
    };
  });
  const stats = [[t('Total tasks','전체 과제'), tasks.length], [t('Active','진행 중'), active], [t('Done','완료'), done]] as const;

  return <Card className={shared.card + ' ' + styles.plan} data-home-roadmap="" data-your-work="">
      <header className={styles.header}>
        <h2>{t('90-day growth plan','90일 성장 계획')}</h2>
      </header>
      <div className={styles.content}>
        <div className={styles.project}>
          <div className={styles.focus}>
            <span>{t('Current focus','현재 집중 과제')}</span>
            <h3>{groups[0].preparing ? t('Agent preparation','에이전트 준비') : (groups.find(g => g.percent !== null && g.percent < 100)?.label ?? t('Plan review','계획 검토'))}</h3>
          </div>
          <div className={styles.field}>
            <span>{t('90-day timeline','90일 일정')}</span>
            <strong>{dateAt(start,1,ko)} – {dateAt(start,90,ko)}</strong>
          </div>
          <Link href="/plan" className={styles.viewPlan}>{t('View plan','계획 보기')}<ArrowUpRight size={13} aria-hidden="true"/></Link>
        </div>
        <div className={styles.detail}>
          <div className={styles.milestones}>
            <h4>{t('Milestones','마일스톤')}</h4>
            <ul>{groups.map(group => <li key={group.label} title={group.details || undefined}>
              <div className={styles.milestoneLine}>
                <span>{group.label}</span>
                <time>{group.end === null ? '—' : dateAt(start,group.end,ko)}</time>
                <strong data-preparing={group.preparing || undefined}>{group.preparing ? t('Preparing','준비 중') : group.percent === null ? '—' : group.percent + '%'}</strong>
              </div>
              <div className={styles.progress} data-preparing={group.preparing || undefined} role="progressbar" aria-label={group.preparing ? group.label + ": " + t("Preparation underway; completion not measured","준비 진행 중, 완료율 미측정") : group.label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={group.preparing ? undefined : group.percent ?? undefined}><i style={{width:group.preparing ? "32%" : (group.percent ?? 0) + "%"}} /></div>
            </li>)}</ul>
          </div>
          <div className={styles.completion}>
            <span>{t('Task completion','과제 진행 현황')}</span>
            <dl>{stats.map(([label,value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
          </div>
        </div>
      </div>
    </Card>;
}

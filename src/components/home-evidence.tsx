import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import styles from './home-evidence.module.css';

const resources = [
  { href: '/market-research/keywords', en: 'Keyword research', ko: '키워드 조사' },
  { href: '/market-research/agencies', en: 'PR & agencies', ko: 'PR·대행사' },
];

export function HomeCampaignTools({ ko }: { ko: boolean }) {
  return (
    <nav className={styles.resources} aria-labelledby="home-campaign-resources" data-campaign-tools="">
      <h3 id="home-campaign-resources">{ko ? '캠페인 자료' : 'Campaign resources'}</h3>
      <ul role="list">
        {resources.map(({ href, en, ko: korean }) => (
          <li key={href}>
            <Link href={href}>{ko ? korean : en}<ArrowRight size={12} aria-hidden="true" /></Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}


import {generatedProfile} from './portfolio-profile.generated';

/* Portfolio profile: what this clone is for, and therefore which connections are relevant.
   The factory writes public/data/portfolio-profile.json and src/lib/portfolio-profile.generated.ts per company
   (markets, job role, features); values below are the fallback for a clone that has not been profiled yet.
   This module is imported by client components, so it must stay free of node:fs / node:path. */
export type MarketCode = 'KR' | 'US' | 'EU' | 'JP' | 'SEA' | 'GLOBAL';

export type PortfolioProfile = {
  brand: string;
  domain: string;
  markets: MarketCode[];
  jobRole: string;
  features: string[];
};

const base: PortfolioProfile = {
  brand: 'Wing',
  domain: 'wingassistant.com',
  markets: ['US', 'EU'],
  jobRole: '',
  features: ['ai-chat', 'ai-summary', 'judgement', 'creator-scout', 'keyword-research', 'source-extraction', 'traffic-estimate', 'competitor-benchmark'],
};

function override(): Partial<PortfolioProfile> {
  const raw = (generatedProfile || {}) as unknown as Partial<PortfolioProfile>;
  const markets = Array.isArray(raw.markets) ? raw.markets.filter((m): m is MarketCode => typeof m === 'string') : undefined;
  return { ...raw, ...(markets && markets.length ? { markets } : {}) };
}

export const profile: PortfolioProfile = { ...base, ...override() };

export function marketAllows(code: MarketCode): boolean {
  if (code === 'GLOBAL') return true;
  return profile.markets.includes(code);
}

export function hasFeature(id: string): boolean {
  return profile.features.includes(id);
}

export const showsKoreanProviders = (): boolean => marketAllows('KR');

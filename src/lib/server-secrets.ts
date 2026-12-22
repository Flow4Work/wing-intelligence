import 'server-only';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseEnv } from 'node:util';

/* Server-side only credential reader.
   Order: saved connections in data/integration-credentials.json (Owner-entered) > process.env > local dev env files.
   Nothing here is ever imported by a client component, logged, or returned by an API response. */
const DEV_FILES = [
  '../ai-instagram-agent/.env.local',
  '../reworkio-intelligence/research/.env',
  '../reworkio-intelligence/ai-engine/.env',
  '../core-makers/.env.local',
  '.env.local',
  '.env.development.local',
];

type Values = Record<string, string | undefined>;
let cached: { at: number; values: Values } | null = null;
let savedCache: { at: number; values: Record<string, Record<string, string>> } | null = null;

function devValues(): Values {
  const out: Values = {};
  if (process.env.NODE_ENV !== 'development' || process.env.VERCEL) return out;
  for (const file of DEV_FILES) {
    try {
      Object.assign(out, parseEnv(readFileSync(resolve(file), 'utf8')));
    } catch {
      /* a missing sibling env file is normal */
    }
  }
  return out;
}

function savedValuesAll(): Record<string, Record<string, string>> {
  if (savedCache && Date.now() - savedCache.at < 5000) return savedCache.values;
  let values: Record<string, Record<string, string>> = {};
  try {
    const raw = JSON.parse(readFileSync(resolve('data/integration-credentials.json'), 'utf8')) as Record<string, { values?: Record<string, string> }>;
    values = Object.fromEntries(Object.entries(raw).map(([id, row]) => [id, row?.values ?? {}]));
  } catch {
    values = {};
  }
  savedCache = { at: Date.now(), values };
  return values;
}

export function serverEnv(force = false): Values {
  if (!force && cached && Date.now() - cached.at < 30000) return cached.values;
  const values: Values = { ...devValues(), ...process.env };
  for (const [id, row] of Object.entries(savedValuesAll())) {
    for (const [key, value] of Object.entries(row)) if (value) values[key] = value;
  }
  cached = { at: Date.now(), values };
  return values;
}

export function savedConnection(id: string): { values: Record<string, string>; verifiedAt?: string } | null {
  try {
    const raw = JSON.parse(readFileSync(resolve('data/integration-credentials.json'), 'utf8')) as Record<string, { values?: Record<string, string>; verifiedAt?: string }>;
    const row = raw[id];
    if (!row?.values) return null;
    return { values: row.values, verifiedAt: row.verifiedAt };
  } catch {
    return null;
  }
}

/* Keys accepted under different legacy names, checked in order. */
export function credential(id: string, keyNames: string[]): Record<string, string> {
  const env = serverEnv();
  const saved = savedValuesAll()[id] ?? {};
  const out: Record<string, string> = {};
  for (const name of keyNames) {
    const value = saved[name] || env[name] || '';
    if (value) out[name] = value;
  }
  return out;
}

export function hasCredentials(id: string, keyNames: string[]): boolean {
  const found = credential(id, keyNames);
  return keyNames.every((name) => Boolean(found[name]));
}

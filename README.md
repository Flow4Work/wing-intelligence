# Wing Intelligence

A data-backed growth workspace built for the **Wing (Wing Assistant) - Product Manager - AI** role.

- Live demo: https://wing-intelligence.vercel.app
- Job posting: https://jobs.lever.co/getwingapp/aa0610df-7694-427f-b1bf-53b65df5cb2e

> Unofficial portfolio by Leo Park. Not affiliated with Wing or Wing Assistant. Built from public data only; all figures are public estimates and observations collected on 2026-12-22.

## What's inside

| Section | Contents |
| --- | --- |
| Overview | Monthly traffic estimate (106.2K visits, -12.5% MoM) with channel mix, 38 collected public reviews and their low-rating themes (billing and refunds recur), and competitor benchmarks across virtual-assistant services (Athena, Time Etc, Boldly, MyOutDesk, Zirtual, Prialto, MyTasker) |
| Creator Scout | 178 YouTube creators scored for outreach fit, based on 2,135 sampled uploads |
| Growth Research | Keyword search, market demand, channel opportunities and competitor intelligence built from the research snapshot (198 tracked keywords) |
| Plan | 90-day roadmap for the role in 18 tasks |

Wing Assistant provides businesses with managed, dedicated virtual assistants (from under $8/hr) and its own WorkSpace app for assigning and tracking work.

The live demo is read-only: every visitor gets a viewer session, with no sign-in and no access code. English is the default language; Korean is a toggle.

## Stack

Next.js 16 (App Router) - React 19 - TypeScript - Tailwind CSS 4 - SQLite (node:sqlite)

## Run locally

```bash
npm install
npm run dev     # http://127.0.0.1:6118
```
The database snapshot used by the demo lives in `seed/workspace.sqlite`.

## Notes on data and credentials

- No API keys or credentials live in this repository. Deployment-only settings are documented in `.env.example` and are set through the deployment platform's environment variables.
- Personal contact fields are stripped from viewer responses and from the published seed; the public demo shows aggregate and company data and public channel statistics only.
- Every metric is a public estimate (public review platforms, YouTube public stats, traffic estimates) and is labelled as such in the UI.
- AI-assisted features (Leo chat, the daily summary, review judgement) are closed to visitors on the public demo and run only where a model key is configured server side.

Rules for AI agents working in this repository: see `AGENTS.md`.
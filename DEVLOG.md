# Development Log — TokenTrim

Quick chronological development summary for TokenTrim (`https://tokentrim-lime.vercel.app`). For the full daily build log and detailed reflections, see [`BUILD_LOG.md`](./BUILD_LOG.md).

## Phase 1: Setup & Documentation Foundation
- Initialized the Next.js (App Router), TypeScript, Tailwind CSS, and Recharts repository structure on GitHub.
- Set up core project documentation at the repo root (`ARCHITECTURE.md`, `BUILD_LOG.md`, `CUSTOMER_CONVERSATIONS.md`, `GTM.md`, `LANDING_COPY.md`, `METRICS.md`, `MODEL_TIERS.md`, `PRICING_SOURCES.md`, `PROMPTS.md`, `RETRO.md`, `TESTS.md`, `UNIT_ECONOMICS.md`).
- Deployed TokenTrim to Vercel from `main` using `npm install --legacy-peer-deps` to keep peer dependencies consistent.

## Phase 2: Product & UI Polish
- Added the model comparison panel, visual cost breakdown bars, and page metadata to make token cost savings easy to inspect without login friction.

## Phase 3: CI Fixes, Visuals & Final Submission (2026-12-21)
- Added GitHub Actions workflow at `.github/workflows/ci.yml` on Node.js 22 (`lint`, `type-check`, and `vitest run`).
- Debugged initial CI failure (`Cannot find name 'LayoutProps'` in `src/app/layout.tsx`) on commit `4f2ee86`; fixed by running `npx next typegen` before `npx tsc --noEmit` (commit `7d53ac7`).
- Removed an accidentally nested `.github/.githu/...` duplicate workflow file so CI runs strictly from `.github/workflows/ci.yml` and passes green.
- Uploaded 3 live-app screenshots (`Screenshot 2026-12-21 133743.png`, `134316.png`, `134626.png`) to the repo root.
- Updated `README.md` with the live URL, demo video link, screenshot embeds, quick-start/deploy steps, environment-variable guidance, and 5 key trade-off decisions.

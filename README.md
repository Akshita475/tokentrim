# TokenTrim

Stop overpaying for LLM tokens. TokenTrim is a Next.js and TypeScript web app that estimates and compares monthly and annual LLM inference spend across OpenAI, Anthropic, and Google models from a sample prompt and monthly traffic volume.

**Live Demo:** https://tokentrim-lime.vercel.app  
**Repository:** https://github.com/Akshita475/tokentrim

## Features

- **Quick Demo Presets:** Switch between *Support Ticket Triage*, *PR Code Review*, and *Doc Summarizer* with a live input token estimate.
- **Cost Analysis API (`/api/analyze`):** Calculates current spend, lowest-cost alternative savings, and annual projection from prompt tokens, expected output tokens, and monthly requests.
- **Model Comparison:** Compares GPT-4o, GPT-4o mini, Claude 3.5 Sonnet, Claude 3.5 Haiku, Gemini 2.5 Pro, and Gemini 2.5 Flash.
- **Visual Breakdown & Controls:** Monthly Cost Breakdown bars with **Copy Report**, plus Provider, Tier, and Sort filters on the comparison table.
- **Unit Tests:** Vitest unit tests covering the token estimator logic.

## Tech Stack

- Next.js (`16.5.1`)
- TypeScript
- CSS
- Vitest

## Local Development

```bash
git clone [https://github.com/Akshita475/tokentrim.git](https://github.com/Akshita475/tokentrim.git)
cd tokentrim
npm install --legacy-peer-deps
npm run dev
```

Open `http://localhost:3000` in your browser.

> **Note:** `--legacy-peer-deps` is required due to a peer dependency conflict between `vitest` and `@types/node`. The same install command is configured on Vercel.

## Scripts

- `npm run dev` — Start the development server
- `npm run build` — Build for production
- `npm run start` — Run the production build locally

## Project Documentation

- `ARCHITECTURE.md` — Application architecture
- `BUILD_LOG.md` — Build log and iteration notes
- `CUSTOMER_CONVERSATIONS.md` — Customer discovery notes
- `GTM.md` — Go-to-market plan
- `LANDING_COPY.md` — Landing page copy
- `METRICS.md` — Tracking metrics
- `MODEL_TIERS.md` — Model tier definitions
- `PRICING_SOURCES.md` — Pricing sources and references
- `PROMPTS.md` — Prompt templates
- `RETRO.md` — Retrospective notes
- `TESTS.md` — Testing documentation
- `UNIT_ECONOMICS.md` — Unit economics analysis

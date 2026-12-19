"use client";

import { useState } from "react";
import { Zap } from "lucide-react";
import { PromptInputPanel } from "../components/PromptInputPanel";
import { CostComparisonPanel } from "../components/CostComparisonPanel";
import type { EstimateResult } from "../lib/estimator";

export default function HomePage() {
  const [result, setResult] = useState<EstimateResult | null>(null);

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100">
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
        <header className="mb-8">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
            <Zap className="h-3.5 w-3.5" />
            TokenTrim LLM Cost Estimator
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Stop overpaying for LLM tokens.
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-400 sm:text-base">
            Estimate monthly inference spend across OpenAI, Anthropic, and
            Google models and spot lower-cost alternatives instantly.
          </p>
        </header>

        <PromptInputPanel onResult={setResult} />

        {result ? <CostComparisonPanel result={result} /> : null}
      </div>
    </main>
  );
}
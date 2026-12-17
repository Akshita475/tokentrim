"use client";

import { useState } from "react";
import { TrendingDown, Zap } from "lucide-react";
import { PromptInputPanel } from "../components/PromptInputPanel";
import type { EstimateResult } from "../lib/estimator";

function formatUsd(value: number): string {
  if (!Number.isFinite(value)) return "$0.00";
  if (Math.abs(value) > 0 && Math.abs(value) < 0.01) {
    return `$${value.toFixed(4)}`;
  }
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export default function HomePage() {
  const [result, setResult] = useState<EstimateResult | null>(null);
  const bestAlternative = result?.alternatives[0] ?? null;

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100">
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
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

        {result ? (
          <section className="mt-6 rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                  Current Monthly Cost ({result.currentModel.model.name})
                </p>
                <p className="mt-1 text-2xl font-bold text-white">
                  {formatUsd(result.currentModel.monthlyCost)}
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  {result.estimatedInputTokens.toLocaleString("en-US")} input +{" "}
                  {result.expectedOutputTokens.toLocaleString("en-US")} output
                  tokens / request
                </p>
              </div>

              {bestAlternative ? (
                <div className="rounded-xl border border-slate-700 bg-slate-950/80 px-4 py-3">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-400">
                    <TrendingDown className="h-3.5 w-3.5" />
                    Lowest-Cost Option: {bestAlternative.model.name}
                  </div>
                  {bestAlternative.monthlySavings > 0 ? (
                    <p className="mt-1 text-lg font-bold text-emerald-300">
                      Save {formatUsd(bestAlternative.monthlySavings)}/mo (
                      {bestAlternative.savingsPercent.toFixed(1)}%)
                    </p>
                  ) : (
                    <p className="mt-1 text-sm font-medium text-slate-300">
                      Already on the lowest-cost model for this workload.
                    </p>
                  )}
                </div>
              ) : null}
            </div>
          </section>
        ) : null}
      </div>
    </main>
  );
}
"use client";

import { useMemo, useState } from "react";
import {
  ArrowUpDown,
  BarChart3,
  Check,
  Copy,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import type { EstimateResult, ModelCostBreakdown } from "../lib/estimator";
import type { ModelConfig, ModelTier } from "../lib/models";

interface CostComparisonPanelProps {
  result: EstimateResult;
}

type ProviderFilter = "All" | ModelConfig["provider"];
type TierFilter = "All" | ModelTier;
type SortMode = "cost" | "savings" | "context";

const PROVIDERS: ProviderFilter[] = ["All", "OpenAI", "Anthropic", "Google"];
const TIERS: TierFilter[] = ["All", "fast", "balanced", "flagship"];

const TIER_LABELS: Record<ModelTier, string> = {
  flagship: "Flagship",
  balanced: "Balanced",
  fast: "Fast",
};

const TIER_STYLES: Record<ModelTier, string> = {
  flagship: "border-amber-500/30 bg-amber-500/10 text-amber-300",
  balanced: "border-sky-500/30 bg-sky-500/10 text-sky-300",
  fast: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
};

const PROVIDER_STYLES: Record<ModelConfig["provider"], string> = {
  OpenAI: "text-slate-200",
  Anthropic: "text-orange-300",
  Google: "text-blue-300",
};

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

function formatPerRequest(value: number): string {
  if (!Number.isFinite(value) || value === 0) return "$0.00";
  if (value < 0.001) return `$${value.toFixed(6)}`;
  if (value < 0.01) return `$${value.toFixed(5)}`;
  if (value < 1) return `$${value.toFixed(4)}`;
  return formatUsd(value);
}

function formatContext(tokens: number): string {
  if (tokens >= 1_000_000) {
    const millions = tokens / 1_000_000;
    return `${Number.isInteger(millions) ? millions : millions.toFixed(1)}M`;
  }
  return `${Math.round(tokens / 1_000)}k`;
}

function formatTokenCount(count: number): string {
  if (count >= 1_000_000_000) return `${(count / 1_000_000_000).toFixed(2)}B`;
  if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(1)}M`;
  if (count >= 1_000) return `${(count / 1_000).toFixed(1)}k`;
  return count.toLocaleString("en-US");
}

function isSameCost(a: number, b: number): boolean {
  return Math.abs(a - b) <= 0.0001;
}

export function CostComparisonPanel({ result }: CostComparisonPanelProps) {
  const [providerFilter, setProviderFilter] = useState<ProviderFilter>("All");
  const [tierFilter, setTierFilter] = useState<TierFilter>("All");
  const [sortMode, setSortMode] = useState<SortMode>("cost");
  const [copied, setCopied] = useState(false);

  const currentId = result.currentModel.model.id;

  const allModels = useMemo<ModelCostBreakdown[]>(() => {
    return [result.currentModel, ...result.alternatives].sort(
      (a, b) => a.monthlyCost - b.monthlyCost
    );
  }, [result]);

  const minMonthlyCost = allModels[0]?.monthlyCost ?? 0;
  const maxMonthlyCost = allModels[allModels.length - 1]?.monthlyCost ?? 0;

  const lowestCostAlternatives = useMemo(() => {
    const bestAltCost = result.alternatives[0]?.monthlyCost;
    if (bestAltCost === undefined) return [];
    return result.alternatives.filter((item) =>
      isSameCost(item.monthlyCost, bestAltCost)
    );
  }, [result.alternatives]);

  const bestAlternative = lowestCostAlternatives[0] ?? null;
  const hasLowerCostOption =
    bestAlternative !== null && bestAlternative.monthlySavings > 0.0001;
  const hasTiedLowestOption =
    bestAlternative !== null &&
    Math.abs(bestAlternative.monthlySavings) <= 0.0001;

  const estimatedRequests =
    result.currentModel.costPerRequest > 0
      ? Math.round(
          result.currentModel.monthlyCost / result.currentModel.costPerRequest
        )
      : 0;
  const tokensPerRequest =
    result.estimatedInputTokens + result.expectedOutputTokens;
  const totalMonthlyTokens = estimatedRequests * tokensPerRequest;

  const filteredModels = useMemo(() => {
    const filtered = allModels.filter((item) => {
      if (providerFilter !== "All" && item.model.provider !== providerFilter) {
        return false;
      }
      if (tierFilter !== "All" && item.model.tier !== tierFilter) {
        return false;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortMode === "savings") {
        return b.monthlySavings - a.monthlySavings;
      }
      if (sortMode === "context") {
        return (
          b.model.contextWindow - a.model.contextWindow ||
          a.monthlyCost - b.monthlyCost
        );
      }
      return a.monthlyCost - b.monthlyCost;
    });
  }, [allModels, providerFilter, tierFilter, sortMode]);

  async function handleCopyReport() {
    const lines = [
      "TokenTrim LLM Cost Report",
      `Workload: ${result.estimatedInputTokens} input + ${result.expectedOutputTokens} output tokens/req (~${estimatedRequests.toLocaleString("en-US")} req/mo)`,
      `Current Model: ${result.currentModel.model.name} — ${formatUsd(result.currentModel.monthlyCost)}/mo`,
      "",
      "Model Comparison (sorted by monthly cost):",
      ...allModels.map((item) => {
        const tag = item.model.id === currentId ? " [CURRENT]" : "";
        const diff =
          item.model.id === currentId
            ? "Baseline"
            : item.monthlySavings > 0.0001
              ? `Save ${formatUsd(item.monthlySavings)}/mo (${item.savingsPercent.toFixed(1)}%)`
              : Math.abs(item.monthlySavings) <= 0.0001
                ? "Same cost"
                : `+${formatUsd(Math.abs(item.monthlySavings))}/mo higher`;
        return `- ${item.model.name} (${item.model.provider})${tag}: ${formatUsd(item.monthlyCost)}/mo | ${diff}`;
      }),
    ];

    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="mt-6 space-y-6">
      {/* KPI Summary Cards */}
      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
          <p className="text-xs font-medium tracking-wider text-slate-400">
            <span className="uppercase">Current Monthly Cost</span> (
            {result.currentModel.model.name})
          </p>
          <p className="mt-2 text-2xl font-bold tabular-nums text-white">
            {formatUsd(result.currentModel.monthlyCost)}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            {formatPerRequest(result.currentModel.costPerRequest)} / request •{" "}
            {result.estimatedInputTokens.toLocaleString("en-US")} in +{" "}
            {result.expectedOutputTokens.toLocaleString("en-US")} out
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-500/25 bg-slate-900/70 p-5">
          <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-400">
            <TrendingDown className="h-3.5 w-3.5" />
            {hasLowerCostOption
              ? `Best Savings: ${lowestCostAlternatives
                  .map((item) => item.model.name)
                  .join(" / ")}`
              : hasTiedLowestOption
                ? "Tied for Lowest Cost"
                : "Lowest-Cost Model Active"}
          </div>
          {hasLowerCostOption && bestAlternative ? (
            <>
              <p className="mt-2 text-2xl font-bold tabular-nums text-emerald-300">
                Save {formatUsd(bestAlternative.monthlySavings)}/mo
              </p>
              <p className="mt-1 text-xs text-emerald-400/90">
                {bestAlternative.savingsPercent.toFixed(1)}% lower • ~
                {formatUsd(bestAlternative.monthlySavings * 12)}/yr saved
              </p>
            </>
          ) : hasTiedLowestOption && bestAlternative ? (
            <>
              <p className="mt-2 text-lg font-bold text-slate-100">
                {formatUsd(result.currentModel.monthlyCost)}/mo
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Matches {bestAlternative.model.name} (
                {formatContext(bestAlternative.model.contextWindow)} context)
              </p>
            </>
          ) : (
            <>
              <p className="mt-2 text-lg font-bold text-slate-100">
                Already optimal
              </p>
              <p className="mt-1 text-xs text-slate-400">
                No cheaper option among the tracked models.
              </p>
            </>
          )}
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Projected Annual Spend
          </p>
          <p className="mt-2 text-2xl font-bold tabular-nums text-white">
            {formatUsd(result.currentModel.monthlyCost * 12)}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            ~{estimatedRequests.toLocaleString("en-US")} req/mo •{" "}
            {formatTokenCount(totalMonthlyTokens)} tokens/mo
          </p>
        </div>
      </section>

      {/* Visual Cost Comparison Bars */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-emerald-400" />
            <h2 className="text-base font-semibold text-white">
              Monthly Cost Breakdown
            </h2>
          </div>
          <button
            type="button"
            onClick={handleCopyReport}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-slate-500 hover:text-white"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy Report
              </>
            )}
          </button>
        </div>

        <div className="space-y-3.5">
          {allModels.map((item) => {
            const isCurrent = item.model.id === currentId;
            const isLowest = isSameCost(item.monthlyCost, minMonthlyCost);
            const isMoreExpensive = item.monthlySavings < -0.0001;
            const widthPercent =
              maxMonthlyCost > 0
                ? Math.max(2, (item.monthlyCost / maxMonthlyCost) * 100)
                : 0;

            const barColor = isCurrent
              ? "bg-sky-400"
              : isLowest
                ? "bg-emerald-400"
                : isMoreExpensive
                  ? "bg-rose-400/75"
                  : "bg-emerald-500/75";

            return (
              <div key={item.model.id} className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-slate-100">
                      {item.model.name}
                    </span>
                    <span
                      className={`text-[11px] font-medium ${PROVIDER_STYLES[item.model.provider]}`}
                    >
                      {item.model.provider}
                    </span>
                    {isCurrent ? (
                      <span className="rounded-full border border-sky-400/40 bg-sky-500/15 px-2 py-0.5 text-[10px] font-semibold text-sky-300">
                        Current
                      </span>
                    ) : null}
                    {isLowest ? (
                      <span className="rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                        Lowest
                      </span>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-2 tabular-nums">
                    <span className="font-semibold text-white">
                      {formatUsd(item.monthlyCost)}/mo
                    </span>
                    {!isCurrent ? (
                      item.monthlySavings > 0.0001 ? (
                        <span className="text-emerald-400">
                          (-{item.savingsPercent.toFixed(1)}%)
                        </span>
                      ) : Math.abs(item.monthlySavings) <= 0.0001 ? (
                        <span className="text-slate-400">(0.0%)</span>
                      ) : (
                        <span className="text-rose-300">
                          (+{Math.abs(item.savingsPercent).toFixed(1)}%)
                        </span>
                      )
                    ) : null}
                  </div>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-950">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                    style={{ width: `${widthPercent}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Detailed Comparison Table */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-white">
              Side-by-Side Model Comparison
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Pricing shown per 1M input / output tokens across OpenAI,
              Anthropic, and Google.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" />
            <label htmlFor="sort-models" className="sr-only">
              Sort models
            </label>
            <select
              id="sort-models"
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value as SortMode)}
              className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-200 focus:border-emerald-500 focus:outline-none"
            >
              <option value="cost">Sort: Lowest Cost</option>
              <option value="savings">Sort: Biggest Savings</option>
              <option value="context">Sort: Largest Context</option>
            </select>
          </div>
        </div>

        {/* Filter Pills */}
        <div className="mb-4 flex flex-wrap items-center gap-x-5 gap-y-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-[11px] font-medium text-slate-400">
              Provider:
            </span>
            {PROVIDERS.map((provider) => (
              <button
                key={provider}
                type="button"
                onClick={() => setProviderFilter(provider)}
                className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                  providerFilter === provider
                    ? "border-emerald-400/50 bg-emerald-500/15 text-emerald-300"
                    : "border-slate-700 bg-slate-950/60 text-slate-400 hover:border-slate-500 hover:text-slate-200"
                }`}
              >
                {provider}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-[11px] font-medium text-slate-400">
              Tier:
            </span>
            {TIERS.map((tier) => (
              <button
                key={tier}
                type="button"
                onClick={() => setTierFilter(tier)}
                className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                  tierFilter === tier
                    ? "border-emerald-400/50 bg-emerald-500/15 text-emerald-300"
                    : "border-slate-700 bg-slate-950/60 text-slate-400 hover:border-slate-500 hover:text-slate-200"
                }`}
              >
                {tier === "All" ? "All" : TIER_LABELS[tier]}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-800">
          <table className="w-full min-w-[680px] border-collapse text-left text-xs">
            <thead className="bg-slate-950/90 text-[11px] uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-4 py-3 font-medium">Model</th>
                <th className="px-3 py-3 font-medium">Tier</th>
                <th className="px-3 py-3 font-medium">Context</th>
                <th className="px-3 py-3 font-medium">Rate / 1M (In / Out)</th>
                <th className="px-3 py-3 text-right font-medium">Per Req</th>
                <th className="px-3 py-3 text-right font-medium">Monthly</th>
                <th className="px-4 py-3 text-right font-medium">
                  vs. Current
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80 bg-slate-900/40">
              {filteredModels.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-8 text-center text-slate-400"
                  >
                    No models match the selected filters.
                  </td>
                </tr>
              ) : (
                filteredModels.map((item) => {
                  const isCurrent = item.model.id === currentId;
                  const isLowest = isSameCost(item.monthlyCost, minMonthlyCost);

                  return (
                    <tr
                      key={item.model.id}
                      className={`transition hover:bg-slate-800/40 ${
                        isCurrent ? "bg-sky-500/5" : ""
                      }`}
                    >
                      <td className="px-4 py-3.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-semibold text-white">
                            {item.model.name}
                          </span>
                          <span
                            className={`text-[11px] ${PROVIDER_STYLES[item.model.provider]}`}
                          >
                            {item.model.provider}
                          </span>
                          {isCurrent ? (
                            <span className="rounded-full border border-sky-400/40 bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-sky-300">
                              Current
                            </span>
                          ) : null}
                          {isLowest ? (
                            <span className="rounded-full border border-emerald-400/40 bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                              Lowest
                            </span>
                          ) : null}
                        </div>
                        <p className="mt-0.5 text-[11px] text-slate-400">
                          {item.model.bestFor}
                        </p>
                      </td>
                      <td className="px-3 py-3.5">
                        <span
                          className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold ${TIER_STYLES[item.model.tier]}`}
                        >
                          {TIER_LABELS[item.model.tier]}
                        </span>
                      </td>
                      <td className="px-3 py-3.5 tabular-nums text-slate-300">
                        {formatContext(item.model.contextWindow)}
                      </td>
                      <td className="px-3 py-3.5 tabular-nums text-slate-300">
                        ${item.model.inputCostPer1M.toFixed(2)} / $
                        {item.model.outputCostPer1M.toFixed(2)}
                      </td>
                      <td className="px-3 py-3.5 text-right tabular-nums text-slate-300">
                        {formatPerRequest(item.costPerRequest)}
                      </td>
                      <td className="px-3 py-3.5 text-right font-semibold tabular-nums text-white">
                        {formatUsd(item.monthlyCost)}
                      </td>
                      <td className="px-4 py-3.5 text-right tabular-nums">
                        {isCurrent ? (
                          <span className="font-medium text-sky-300">
                            Baseline
                          </span>
                        ) : item.monthlySavings > 0.0001 ? (
                          <div className="inline-flex flex-col items-end">
                            <span className="inline-flex items-center gap-1 font-semibold text-emerald-300">
                              <TrendingDown className="h-3 w-3" />
                              Save {formatUsd(item.monthlySavings)}
                            </span>
                            <span className="text-[11px] text-emerald-400/80">
                              {item.savingsPercent.toFixed(1)}% less
                            </span>
                          </div>
                        ) : Math.abs(item.monthlySavings) <= 0.0001 ? (
                          <span className="text-slate-300">Same cost</span>
                        ) : (
                          <div className="inline-flex flex-col items-end">
                            <span className="inline-flex items-center gap-1 font-medium text-rose-300">
                              <TrendingUp className="h-3 w-3" />+
                              {formatUsd(Math.abs(item.monthlySavings))}
                            </span>
                            <span className="text-[11px] text-rose-400/80">
                              {Math.abs(item.savingsPercent).toFixed(1)}% higher
                            </span>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
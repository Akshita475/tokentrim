"use client";

import { useMemo, useState, type FormEvent } from "react";
import {
  AlertCircle,
  Calculator,
  Loader2,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { MODELS, type ModelTier } from "../lib/models";
import { estimateTokens, type EstimateResult } from "../lib/estimator";

interface PromptInputPanelProps {
  onResult: (result: EstimateResult) => void;
}

interface PresetScenario {
  label: string;
  promptText: string;
  expectedOutputTokens: string;
  monthlyRequests: string;
  currentModelId: string;
}

interface ApiErrorPayload {
  error?: string;
  issues?: { field?: string; message?: string }[];
}

const PRESETS: PresetScenario[] = [
  {
    label: "Support Ticket Triage",
    promptText:
      "Read this customer support ticket, identify urgency (low/medium/high), extract order ID if mentioned, and draft a concise 3-line reply acknowledging the issue and next step.",
    expectedOutputTokens: "180",
    monthlyRequests: "50000",
    currentModelId: "gpt-4o",
  },
  {
    label: "PR Code Review",
    promptText:
      "Review the following TypeScript diff for potential null-reference bugs, missing edge-case checks, unnecessary re-renders, and security issues. Return structured bullet points.",
    expectedOutputTokens: "450",
    monthlyRequests: "12000",
    currentModelId: "claude-3-5-sonnet",
  },
  {
    label: "Doc Summarizer",
    promptText:
      "Summarize the attached product policy document into 5 executive takeaways, list open risks, and highlight any compliance deadlines with owner roles.",
    expectedOutputTokens: "320",
    monthlyRequests: "20000",
    currentModelId: "gemini-2-5-pro",
  },
];

const TIER_STYLES: Record<ModelTier, { label: string; className: string }> = {
  flagship: {
    label: "Flagship",
    className: "bg-amber-500/10 text-amber-300 border-amber-500/30",
  },
  balanced: {
    label: "Balanced",
    className: "bg-sky-500/10 text-sky-300 border-sky-500/30",
  },
  fast: {
    label: "Fast",
    className: "bg-emerald-500/10 text-emerald-300 border-emerald-500/30",
  },
};

export function PromptInputPanel({ onResult }: PromptInputPanelProps) {
  const [promptText, setPromptText] = useState(PRESETS[0].promptText);
  const [outputTokensInput, setOutputTokensInput] = useState(
    PRESETS[0].expectedOutputTokens
  );
  const [monthlyRequestsInput, setMonthlyRequestsInput] = useState(
    PRESETS[0].monthlyRequests
  );
  const [currentModelId, setCurrentModelId] = useState(
    PRESETS[0].currentModelId
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const liveInputTokens = useMemo(
    () => estimateTokens(promptText),
    [promptText]
  );

  const selectedModel = useMemo(
    () => MODELS.find((m) => m.id === currentModelId) ?? MODELS[0],
    [currentModelId]
  );

  const applyPreset = (preset: PresetScenario) => {
    setPromptText(preset.promptText);
    setOutputTokensInput(preset.expectedOutputTokens);
    setMonthlyRequestsInput(preset.monthlyRequests);
    setCurrentModelId(preset.currentModelId);
    setError(null);
  };

  const handleReset = () => {
    setPromptText("");
    setOutputTokensInput("200");
    setMonthlyRequestsInput("10000");
    setCurrentModelId("gpt-4o");
    setError(null);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    const cleanedPrompt = promptText.trim();
    const expectedOutputTokens = Number.parseInt(outputTokensInput, 10);
    const monthlyRequests = Number.parseInt(monthlyRequestsInput, 10);

    if (!cleanedPrompt) {
      setError("Please enter a prompt template to estimate tokens.");
      return;
    }
    if (
      !Number.isFinite(expectedOutputTokens) ||
      expectedOutputTokens < 10 ||
      expectedOutputTokens > 100_000
    ) {
      setError("Expected output tokens must be between 10 and 100,000.");
      return;
    }
    if (
      !Number.isFinite(monthlyRequests) ||
      monthlyRequests < 1 ||
      monthlyRequests > 100_000_000
    ) {
      setError("Monthly requests must be between 1 and 100,000,000.");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          promptText: cleanedPrompt,
          expectedOutputTokens,
          monthlyRequests,
          currentModelId,
        }),
      });

      const payload: unknown = await response.json().catch(() => null);

      if (!response.ok) {
        const errData = (payload ?? {}) as ApiErrorPayload;
        const issueMessage = errData.issues?.[0]?.message;
        setError(
          issueMessage ||
            errData.error ||
            `Analysis failed (HTTP ${response.status}).`
        );
        return;
      }

      onResult(payload as EstimateResult);
    } catch {
      setError("Network error while calling /api/analyze. Try again.");
    } finally {
      setLoading(false);
    }
  };

  const tierStyle = TIER_STYLES[selectedModel.tier];

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 shadow-xl backdrop-blur"
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-100">
            Workload Configuration
          </h2>
          <p className="text-sm text-slate-400">
            Paste a sample prompt and monthly traffic to estimate LLM spend.
          </p>
        </div>

        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-slate-700 hover:text-white"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset
        </button>
      </div>

      {/* Quick Presets */}
      <div className="mb-5">
        <div className="mb-2 flex items-center gap-1.5 text-xs font-medium text-slate-400">
          <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
          Quick Demo Presets
        </div>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => applyPreset(preset)}
              className="rounded-full border border-slate-700 bg-slate-950/70 px-3 py-1 text-xs font-medium text-slate-300 transition hover:border-emerald-500/50 hover:text-emerald-300"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Prompt Input */}
      <div className="mb-5">
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <label
            htmlFor="promptText"
            className="text-sm font-medium text-slate-200"
          >
            Prompt Template
          </label>
          <span className="text-xs font-medium text-emerald-400">
            ~{liveInputTokens.toLocaleString("en-US")} input tokens
          </span>
        </div>
        <textarea
          id="promptText"
          rows={5}
          value={promptText}
          onChange={(e) => setPromptText(e.target.value)}
          placeholder="Paste your system prompt or typical user query..."
          className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-3 text-sm text-slate-100 placeholder-slate-500 outline-none transition focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
        />
      </div>

      {/* Numeric Parameters */}
      <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="expectedOutputTokens"
            className="mb-1.5 block text-sm font-medium text-slate-200"
          >
            Expected Output Tokens / Request
          </label>
          <input
            id="expectedOutputTokens"
            type="number"
            min={10}
            max={100000}
            value={outputTokensInput}
            onChange={(e) => setOutputTokensInput(e.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-100 outline-none transition focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
          />
          <p className="mt-1 text-xs text-slate-500">Range: 10 – 100,000</p>
        </div>

        <div>
          <label
            htmlFor="monthlyRequests"
            className="mb-1.5 block text-sm font-medium text-slate-200"
          >
            Monthly Requests
          </label>
          <input
            id="monthlyRequests"
            type="number"
            min={1}
            max={100000000}
            value={monthlyRequestsInput}
            onChange={(e) => setMonthlyRequestsInput(e.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-100 outline-none transition focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
          />
          <p className="mt-1 text-xs text-slate-500">
            Range: 1 – 100,000,000
          </p>
        </div>
      </div>

      {/* Current Model Picker */}
      <div className="mb-5">
        <label
          htmlFor="currentModelId"
          className="mb-1.5 block text-sm font-medium text-slate-200"
        >
          Current Production Model
        </label>
        <select
          id="currentModelId"
          value={currentModelId}
          onChange={(e) => setCurrentModelId(e.target.value)}
          className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-100 outline-none transition focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
        >
          {MODELS.map((model) => (
            <option key={model.id} value={model.id}>
              {model.name} ({model.provider}) — ${model.inputCostPer1M}/$
              {model.outputCostPer1M} per 1M tokens
            </option>
          ))}
        </select>

        <div className="mt-2.5 flex flex-wrap items-center gap-2 rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-2 text-xs text-slate-400">
          <span
            className={`rounded-full border px-2 py-0.5 font-medium ${tierStyle.className}`}
          >
            {tierStyle.label}
          </span>
          <span>
            Context: {(selectedModel.contextWindow / 1000).toLocaleString("en-US")}
            k tokens
          </span>
          <span className="text-slate-600">•</span>
          <span>{selectedModel.bestFor}</span>
        </div>
      </div>

      {error ? (
        <div className="mb-4 flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-sm text-red-300">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}

      <button
        type="submit"
        disabled={loading}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {loading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Calculating Costs...
          </>
        ) : (
          <>
            <Calculator className="h-4 w-4" />
            Analyze Token Costs
          </>
        )}
      </button>
    </form>
  );
}
export type ModelTier = "flagship" | "balanced" | "fast";

export interface ModelConfig {
  id: string;
  name: string;
  provider: "OpenAI" | "Anthropic" | "Google";
  tier: ModelTier;
  /** USD per 1M input tokens */
  inputCostPer1M: number;
  /** USD per 1M output tokens */
  outputCostPer1M: number;
  contextWindow: number;
  bestFor: string;
}

export const MODELS: ModelConfig[] = [
  {
    id: "gpt-4o",
    name: "GPT-4o",
    provider: "OpenAI",
    tier: "flagship",
    inputCostPer1M: 2.5,
    outputCostPer1M: 10.0,
    contextWindow: 128_000,
    bestFor: "Complex reasoning and multimodal tasks",
  },
  {
    id: "gpt-4o-mini",
    name: "GPT-4o mini",
    provider: "OpenAI",
    tier: "fast",
    inputCostPer1M: 0.15,
    outputCostPer1M: 0.6,
    contextWindow: 128_000,
    bestFor: "High-volume classification, extraction, and summaries",
  },
  {
    id: "claude-3-5-sonnet",
    name: "Claude 3.5 Sonnet",
    provider: "Anthropic",
    tier: "flagship",
    inputCostPer1M: 3.0,
    outputCostPer1M: 15.0,
    contextWindow: 200_000,
    bestFor: "Code generation and nuanced writing",
  },
  {
    id: "claude-3-5-haiku",
    name: "Claude 3.5 Haiku",
    provider: "Anthropic",
    tier: "fast",
    inputCostPer1M: 0.8,
    outputCostPer1M: 4.0,
    contextWindow: 200_000,
    bestFor: "Fast support replies and lightweight workflows",
  },
  {
    id: "gemini-2-5-pro",
    name: "Gemini 2.5 Pro",
    provider: "Google",
    tier: "balanced",
    inputCostPer1M: 1.25,
    outputCostPer1M: 10.0,
    contextWindow: 1_000_000,
    bestFor: "Long-context analysis and technical docs",
  },
  {
    id: "gemini-2-5-flash",
    name: "Gemini 2.5 Flash",
    provider: "Google",
    tier: "fast",
    inputCostPer1M: 0.15,
    outputCostPer1M: 0.6,
    contextWindow: 1_000_000,
    bestFor: "Low-latency, cost-sensitive production traffic",
  },
];

export function getModelById(id: string): ModelConfig | undefined {
  return MODELS.find((m) => m.id === id);
}
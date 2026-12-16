import { z } from "zod";
import { MODELS, ModelConfig, getModelById } from "./models";

export const EstimateInputSchema = z.object({
  promptText: z.string().min(1, "Prompt cannot be empty"),
  expectedOutputTokens: z.number().int().min(10).max(100_000),
  monthlyRequests: z.number().int().min(1).max(100_000_000),
  currentModelId: z.string(),
});

export type EstimateInput = z.infer<typeof EstimateInputSchema>;

export interface ModelCostBreakdown {
  model: ModelConfig;
  costPerRequest: number;
  monthlyCost: number;
  monthlySavings: number;
  savingsPercent: number;
}

export interface EstimateResult {
  estimatedInputTokens: number;
  expectedOutputTokens: number;
  currentModel: ModelCostBreakdown;
  alternatives: ModelCostBreakdown[];
}

/**
 * Rough token estimate (~4 characters per token for English text).
 */
export function estimateTokens(text: string): number {
  const cleaned = text.trim();
  if (!cleaned) return 0;
  return Math.max(1, Math.ceil(cleaned.length / 4));
}

export function calculateRequestCost(
  inputTokens: number,
  outputTokens: number,
  model: ModelConfig
): number {
  const inputCost = (inputTokens / 1_000_000) * model.inputCostPer1M;
  const outputCost = (outputTokens / 1_000_000) * model.outputCostPer1M;
  return inputCost + outputCost;
}

export function analyzeTokenCosts(rawInput: EstimateInput): EstimateResult {
  const parsed = EstimateInputSchema.parse(rawInput);
  const current = getModelById(parsed.currentModelId);

  if (!current) {
    throw new Error(`Unknown model id: ${parsed.currentModelId}`);
  }

  const estimatedInputTokens = estimateTokens(parsed.promptText);
  const currentPerReq = calculateRequestCost(
    estimatedInputTokens,
    parsed.expectedOutputTokens,
    current
  );
  const currentMonthly = currentPerReq * parsed.monthlyRequests;

  const currentModel: ModelCostBreakdown = {
    model: current,
    costPerRequest: currentPerReq,
    monthlyCost: currentMonthly,
    monthlySavings: 0,
    savingsPercent: 0,
  };

  const alternatives: ModelCostBreakdown[] = MODELS.filter(
    (m) => m.id !== current.id
  )
    .map((model) => {
      const costPerRequest = calculateRequestCost(
        estimatedInputTokens,
        parsed.expectedOutputTokens,
        model
      );
      const monthlyCost = costPerRequest * parsed.monthlyRequests;
      const monthlySavings = currentMonthly - monthlyCost;
      const savingsPercent =
        currentMonthly > 0 ? (monthlySavings / currentMonthly) * 100 : 0;

      return {
        model,
        costPerRequest,
        monthlyCost,
        monthlySavings,
        savingsPercent,
      };
    })
    .sort((a, b) => a.monthlyCost - b.monthlyCost);

  return {
    estimatedInputTokens,
    expectedOutputTokens: parsed.expectedOutputTokens,
    currentModel,
    alternatives,
  };
}
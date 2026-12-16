import { describe, expect, it } from "vitest";
import {
  analyzeTokenCosts,
  calculateRequestCost,
  estimateTokens,
} from "./estimator";
import { getModelById } from "./models";

describe("estimateTokens", () => {
  it("returns 0 for empty or whitespace-only text", () => {
    expect(estimateTokens("")).toBe(0);
    expect(estimateTokens("   ")).toBe(0);
  });

  it("estimates ~1 token per 4 characters", () => {
    expect(estimateTokens("hello world!")).toBe(3); // 12 chars -> 3 tokens
  });
});

describe("calculateRequestCost", () => {
  it("calculates input + output cost accurately", () => {
    const gpt4o = getModelById("gpt-4o")!;
    // 1M input ($2.50) + 1M output ($10.00) = $12.50
    const cost = calculateRequestCost(1_000_000, 1_000_000, gpt4o);
    expect(cost).toBeCloseTo(12.5, 4);
  });
});

describe("analyzeTokenCosts", () => {
  it("returns cheaper alternatives sorted by monthly cost", () => {
    const result = analyzeTokenCosts({
      promptText: "Summarize this customer support ticket in 3 bullet points.",
      expectedOutputTokens: 200,
      monthlyRequests: 10_000,
      currentModelId: "gpt-4o",
    });

    expect(result.estimatedInputTokens).toBeGreaterThan(0);
    expect(result.alternatives.length).toBeGreaterThan(0);
    expect(result.alternatives[0].monthlyCost).toBeLessThan(
      result.currentModel.monthlyCost
    );
    expect(result.alternatives[0].monthlySavings).toBeGreaterThan(0);
  });

  it("throws on unknown model id", () => {
    expect(() =>
      analyzeTokenCosts({
        promptText: "Hello",
        expectedOutputTokens: 100,
        monthlyRequests: 100,
        currentModelId: "non-existent-model",
      })
    ).toThrow("Unknown model id");
  });
});
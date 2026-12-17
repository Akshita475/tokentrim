import { NextRequest, NextResponse } from "next/server";
import { EstimateInputSchema, analyzeTokenCosts } from "../../../lib/estimator";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = EstimateInputSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid input",
          issues: parsed.error.issues.map((issue) => ({
            field: issue.path.map(String).join("."),
            message: issue.message,
          })),
        },
        { status: 400 }
      );
    }

    const result = analyzeTokenCosts(parsed.data);
    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to analyze token costs";
    const status = message.startsWith("Unknown model id") ? 404 : 400;

    return NextResponse.json({ error: message }, { status });
  }
}
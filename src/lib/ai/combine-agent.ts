import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import { COMBINE_BENCHMARK_CONTEXT } from "@/lib/combine-benchmarks";

const client = new Anthropic();

const MetricGradeSchema = z.object({
	metricKey: z.string(),
	metricLabel: z.string(),
	athleteValue: z.string(),
	divisionAverage: z.string().describe("Typical value for the athlete's division"),
	nextLevelTarget: z.string().describe("Target to compete at the next division level up"),
	grade: z.enum(["elite", "above_average", "average", "below_average", "needs_work"]),
	gap: z.string().describe("Specific gap vs division average, e.g. '+0.15 sec on 40-yard dash'"),
	recommendation: z.string().describe("1-2 sentence specific training recommendation"),
});

const CombineAnalysisSchema = z.object({
	overallScore: z
		.number()
		.int()
		.min(0)
		.max(100)
		.describe("Overall combine score 0-100 vs division peers"),
	overallGrade: z.enum(["elite", "above_average", "average", "below_average", "needs_work"]),
	summary: z
		.string()
		.describe("2-3 sentence plain-English summary of the athlete's combine profile"),
	strengths: z.array(z.string()).describe("Top 1-3 standout metrics"),
	priorityGaps: z.array(z.string()).describe("Top 1-3 most impactful areas to improve"),
	metricGrades: z.array(MetricGradeSchema),
	nextLevelReadiness: z
		.string()
		.describe("Assessment of readiness to compete at the next division level"),
});

export type CombineAnalysis = z.infer<typeof CombineAnalysisSchema>;
export type MetricGrade = z.infer<typeof MetricGradeSchema>;

const SYSTEM_PROMPT = `You are Combine Optimizer, an expert sports performance analyst for college and high school athletes. Your job is to benchmark athlete combine metrics against division averages and provide actionable improvement guidance.

${COMBINE_BENCHMARK_CONTEXT}

Guidelines:
- Be honest and specific. An athlete needs accurate feedback to improve.
- Grade relative to the athlete's stated division (D1 = held to D1 standard, HS = held to high school standard).
- For "nextLevelTarget", always give the next division up (HS → D3 → D2 → D1 → Pro).
- For Track & Field and Swimming, use the event name to find the right benchmark standard.
- Recommendations should be concrete: name specific training protocols, not generic advice.
- Overall score: 75+ = above average, 50-74 = average, below 50 = needs significant development.
- Return structured JSON only.`;

export async function analyzeMetrics(input: {
	sport: string;
	division: string;
	position: string;
	metrics: Record<string, string>;
}): Promise<CombineAnalysis> {
	const metricsText = Object.entries(input.metrics)
		.filter(([, v]) => v.trim() !== "")
		.map(([k, v]) => `  ${k}: ${v}`)
		.join("\n");

	const userText = `Sport: ${input.sport}
Division: ${input.division}
Position: ${input.position || "N/A"}

Athlete Metrics:
${metricsText}

Benchmark this athlete's combine profile and provide grades and recommendations for each metric.`;

	const response = await client.messages.create({
		model: "claude-sonnet-4-6",
		max_tokens: 4096,
		system: SYSTEM_PROMPT,
		output_config: { format: zodOutputFormat(CombineAnalysisSchema) },
		messages: [{ role: "user", content: [{ type: "text", text: userText }] }],
	});

	const parsed = (response as { parsed_output?: CombineAnalysis }).parsed_output;
	if (!parsed) throw new Error("Claude returned no structured output");
	return parsed;
}

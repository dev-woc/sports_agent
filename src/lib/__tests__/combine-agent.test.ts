import { describe, expect, it, vi } from "vitest";

vi.mock("@anthropic-ai/sdk", () => {
	const mockCreate = vi.fn().mockResolvedValue({
		parsed_output: {
			overallScore: 72,
			overallGrade: "average",
			summary: "Solid athlete with above-average speed but needs strength development.",
			strengths: ["40-yard dash", "agility"],
			priorityGaps: ["bench press", "vertical jump"],
			metricGrades: [
				{
					metricKey: "fortyYardDash",
					metricLabel: "40-Yard Dash",
					athleteValue: "4.55 sec",
					divisionAverage: "4.65 sec",
					nextLevelTarget: "4.45 sec",
					grade: "above_average",
					gap: "0.10 sec faster than D2 average",
					recommendation: "Maintain speed work with weekly sprint sessions at 95% effort.",
				},
			],
			nextLevelReadiness: "Ready to compete at D1 level with strength improvements.",
		},
	});
	return {
		default: class {
			messages = { create: mockCreate };
		},
	};
});

import { analyzeMetrics } from "../ai/combine-agent";

describe("analyzeMetrics", () => {
	it("returns structured analysis with metric grades", async () => {
		const result = await analyzeMetrics({
			sport: "Football",
			division: "D2",
			position: "WR",
			metrics: { fortyYardDash: "4.55", verticalJump: "30" },
		});
		expect(result.overallScore).toBe(72);
		expect(result.overallGrade).toBe("average");
		expect(result.metricGrades).toHaveLength(1);
		expect(result.metricGrades[0].grade).toBe("above_average");
		expect(result.strengths).toContain("40-yard dash");
	});

	it("includes nextLevelReadiness in the response", async () => {
		const result = await analyzeMetrics({
			sport: "Football",
			division: "D2",
			position: "WR",
			metrics: { fortyYardDash: "4.55" },
		});
		expect(result.nextLevelReadiness).toBeTruthy();
		expect(typeof result.nextLevelReadiness).toBe("string");
	});

	it("returns priorityGaps as an array", async () => {
		const result = await analyzeMetrics({
			sport: "Football",
			division: "D2",
			position: "WR",
			metrics: { fortyYardDash: "4.55" },
		});
		expect(Array.isArray(result.priorityGaps)).toBe(true);
		expect(result.priorityGaps.length).toBeGreaterThan(0);
	});
});

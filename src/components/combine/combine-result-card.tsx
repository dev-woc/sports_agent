import type { CombineAnalysis, MetricGrade } from "@/lib/ai/combine-agent";

const GRADE_COLORS: Record<string, string> = {
	elite: "text-green-600 bg-green-50",
	above_average: "text-blue-600 bg-blue-50",
	average: "text-yellow-600 bg-yellow-50",
	below_average: "text-orange-600 bg-orange-50",
	needs_work: "text-red-600 bg-red-50",
};

const GRADE_LABELS: Record<string, string> = {
	elite: "Elite",
	above_average: "Above Avg",
	average: "Average",
	below_average: "Below Avg",
	needs_work: "Needs Work",
};

function GradeBadge({ grade }: { grade: string }) {
	return (
		<span
			className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${GRADE_COLORS[grade] ?? "text-gray-600 bg-gray-50"}`}
		>
			{GRADE_LABELS[grade] ?? grade}
		</span>
	);
}

function MetricRow({ metric }: { metric: MetricGrade }) {
	return (
		<div className="rounded-lg border bg-background p-4 space-y-2">
			<div className="flex items-center justify-between">
				<span className="font-medium text-sm">{metric.metricLabel}</span>
				<GradeBadge grade={metric.grade} />
			</div>
			<div className="grid grid-cols-3 gap-2 text-xs text-muted-foreground">
				<div>
					<div className="font-medium text-foreground">{metric.athleteValue}</div>
					<div>Your value</div>
				</div>
				<div>
					<div className="font-medium text-foreground">{metric.divisionAverage}</div>
					<div>Div. avg</div>
				</div>
				<div>
					<div className="font-medium text-foreground">{metric.nextLevelTarget}</div>
					<div>Next level</div>
				</div>
			</div>
			{metric.gap && <p className="text-xs text-muted-foreground border-t pt-2">{metric.gap}</p>}
			<p className="text-xs">{metric.recommendation}</p>
		</div>
	);
}

export function CombineResultCard({ analysis }: { analysis: CombineAnalysis }) {
	return (
		<div className="space-y-6">
			<div className="rounded-xl border bg-card p-6">
				<div className="flex items-start justify-between">
					<div className="space-y-1">
						<h2 className="text-xl font-bold">Combine Score: {analysis.overallScore}/100</h2>
						<GradeBadge grade={analysis.overallGrade} />
					</div>
				</div>
				<p className="mt-3 text-sm text-muted-foreground">{analysis.summary}</p>

				{analysis.strengths.length > 0 && (
					<div className="mt-4">
						<p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1">
							Strengths
						</p>
						<ul className="space-y-1">
							{analysis.strengths.map((s) => (
								<li key={s} className="text-sm flex items-center gap-2">
									<span className="text-green-500">✓</span> {s}
								</li>
							))}
						</ul>
					</div>
				)}

				{analysis.priorityGaps.length > 0 && (
					<div className="mt-4">
						<p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1">
							Priority Improvements
						</p>
						<ul className="space-y-1">
							{analysis.priorityGaps.map((g) => (
								<li key={g} className="text-sm flex items-center gap-2">
									<span className="text-orange-500">↑</span> {g}
								</li>
							))}
						</ul>
					</div>
				)}

				<div className="mt-4 rounded-lg bg-muted/50 p-3">
					<p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1">
						Next Level Readiness
					</p>
					<p className="text-sm">{analysis.nextLevelReadiness}</p>
				</div>
			</div>

			{analysis.metricGrades.length > 0 && (
				<div>
					<h3 className="font-semibold mb-3">Metric Breakdown</h3>
					<div className="space-y-3">
						{analysis.metricGrades.map((m) => (
							<MetricRow key={m.metricKey} metric={m} />
						))}
					</div>
				</div>
			)}
		</div>
	);
}

import Link from "next/link";
import type { CombineResult } from "@/types";

type CombineResultSummary = Omit<CombineResult, "analysisJson" | "metricsJson">;

function scoreColor(score: number): string {
	if (score >= 75) return "text-green-600";
	if (score >= 50) return "text-yellow-600";
	return "text-red-600";
}

export function CombineHistoryList({ results }: { results: CombineResultSummary[] }) {
	if (results.length === 0) return null;

	return (
		<div>
			<h2 className="text-lg font-semibold mb-3">Past Sessions</h2>
			<div className="space-y-2">
				{results.map((result) => (
					<Link
						key={result.id}
						href={`/combine/${result.id}`}
						className="flex items-center justify-between rounded-lg border bg-card p-4 transition-colors hover:bg-muted/50"
					>
						<div>
							<p className="font-medium text-sm">
								{result.sport} · {result.division}
								{result.position && ` · ${result.position}`}
							</p>
							<p className="text-xs text-muted-foreground">
								{new Date(result.createdAt).toLocaleDateString("en-US", {
									month: "short",
									day: "numeric",
									year: "numeric",
								})}
							</p>
						</div>
						<div className={`text-xl font-bold ${scoreColor(result.overallScore)}`}>
							{result.overallScore}
							<span className="text-xs text-muted-foreground font-normal">/100</span>
						</div>
					</Link>
				))}
			</div>
		</div>
	);
}

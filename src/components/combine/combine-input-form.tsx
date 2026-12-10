"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
	COMBINE_METRICS_BY_SPORT,
	type CombineMetricField,
	DEFAULT_COMBINE_METRICS,
} from "@/lib/validations";
import type { AthleteProfile } from "@/types";

export function CombineInputForm({ athleteProfile }: { athleteProfile: AthleteProfile }) {
	const router = useRouter();
	const [metrics, setMetrics] = useState<Record<string, string>>({});
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);

	const metricFields: CombineMetricField[] =
		COMBINE_METRICS_BY_SPORT[athleteProfile.sport] ?? DEFAULT_COMBINE_METRICS;

	function setMetric(key: string, value: string) {
		setMetrics((prev) => ({ ...prev, [key]: value }));
	}

	async function handleSubmit(e: React.FormEvent) {
		e.preventDefault();
		const filledCount = Object.values(metrics).filter((v) => v.trim() !== "").length;
		if (filledCount === 0) {
			setError("Enter at least one metric to analyze.");
			return;
		}
		setLoading(true);
		setError(null);

		const res = await fetch("/api/combine", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({
				sport: athleteProfile.sport,
				division: athleteProfile.division,
				position: athleteProfile.position,
				metrics,
			}),
		});

		if (!res.ok) {
			const data = await res.json().catch(() => ({}));
			setError(data.error ?? "Something went wrong.");
			setLoading(false);
			return;
		}

		const { result } = await res.json();
		router.push(`/combine/${result.id}`);
	}

	return (
		<form onSubmit={handleSubmit} className="space-y-6 rounded-xl border bg-card p-6">
			<div className="space-y-1">
				<p className="text-sm text-muted-foreground">
					Sport: <span className="font-medium text-foreground">{athleteProfile.sport}</span> ·
					Division: <span className="font-medium text-foreground">{athleteProfile.division}</span>
					{athleteProfile.position && (
						<>
							{" "}
							· Position:{" "}
							<span className="font-medium text-foreground">{athleteProfile.position}</span>
						</>
					)}
				</p>
				<p className="text-xs text-muted-foreground">
					Enter the metrics you have. Leave others blank.
				</p>
			</div>

			<div className="grid gap-4 sm:grid-cols-2">
				{metricFields.map((field) => (
					<div key={field.key} className="space-y-1">
						<Label htmlFor={field.key}>
							{field.label}
							{field.unit && (
								<span className="ml-1 text-xs text-muted-foreground">({field.unit})</span>
							)}
						</Label>
						<Input
							id={field.key}
							type="text"
							placeholder={field.placeholder}
							value={metrics[field.key] ?? ""}
							onChange={(e) => setMetric(field.key, e.target.value)}
						/>
					</div>
				))}
			</div>

			{error && <p className="text-sm text-red-600">{error}</p>}

			<Button type="submit" disabled={loading} className="w-full">
				{loading ? "Analyzing..." : "Run Combine Analysis"}
			</Button>
		</form>
	);
}

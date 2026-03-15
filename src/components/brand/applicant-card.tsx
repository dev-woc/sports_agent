"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { AthleteProfile, DealApplication, Profile } from "@/types";

type ApplicantWithProfile = DealApplication & {
	profile: Profile & { athleteProfile: AthleteProfile | null };
};

const SCORE_COLOR = (score: number) => {
	if (score >= 80) return "text-green-600";
	if (score >= 60) return "text-yellow-600";
	return "text-orange-600";
};

const STATUS_STYLES: Record<string, string> = {
	pending: "bg-muted text-muted-foreground",
	accepted: "bg-green-100 text-green-700",
	rejected: "bg-red-100 text-red-700",
};

export function ApplicantCard({ applicant }: { applicant: ApplicantWithProfile }) {
	const [status, setStatus] = useState(applicant.status);
	const [loading, setLoading] = useState(false);
	const athlete = applicant.profile.athleteProfile;
	const matchReasons: string[] = (() => {
		try {
			return JSON.parse(applicant.matchReasons);
		} catch {
			return [];
		}
	})();

	async function updateStatus(newStatus: "accepted" | "rejected") {
		setLoading(true);
		try {
			const res = await fetch(`/api/brand/applications/${applicant.id}`, {
				method: "PATCH",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ status: newStatus }),
			});
			if (res.ok) setStatus(newStatus);
		} finally {
			setLoading(false);
		}
	}

	return (
		<div className="flex flex-col gap-4 rounded-xl border bg-card p-5">
			<div className="flex items-start justify-between gap-2">
				<div>
					<p className="font-semibold">{applicant.profile.displayName || applicant.profile.slug}</p>
					{athlete && (
						<p className="text-sm text-muted-foreground">
							{athlete.sport} · {athlete.school} · {athlete.division} · {athlete.state}
						</p>
					)}
				</div>
				<div className="flex flex-col items-end gap-1 shrink-0">
					<span className={`text-lg font-bold ${SCORE_COLOR(applicant.matchScore)}`}>
						{applicant.matchScore}
						<span className="text-xs font-normal text-muted-foreground">/100</span>
					</span>
					<span
						className={`rounded-full px-2 py-0.5 text-xs font-medium capitalize ${STATUS_STYLES[status] ?? STATUS_STYLES.pending}`}
					>
						{status}
					</span>
				</div>
			</div>

			{athlete && (athlete.socialInstagram || athlete.socialTiktok || athlete.socialTwitter) && (
				<div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
					{athlete.socialInstagram && <span>IG: {athlete.socialInstagram}</span>}
					{athlete.socialTiktok && <span>TT: {athlete.socialTiktok}</span>}
					{athlete.socialTwitter && <span>X: {athlete.socialTwitter}</span>}
				</div>
			)}

			{matchReasons.length > 0 && (
				<ul className="space-y-1">
					{matchReasons.slice(0, 3).map((reason, i) => (
						// biome-ignore lint/suspicious/noArrayIndexKey: static list
						<li key={i} className="flex items-start gap-1.5 text-xs text-muted-foreground">
							<span className="mt-0.5 text-green-500">&#10003;</span>
							{reason}
						</li>
					))}
				</ul>
			)}

			{status === "pending" && (
				<div className="flex gap-2">
					<Button
						size="sm"
						className="flex-1"
						onClick={() => updateStatus("accepted")}
						disabled={loading}
					>
						Accept
					</Button>
					<Button
						size="sm"
						variant="outline"
						className="flex-1"
						onClick={() => updateStatus("rejected")}
						disabled={loading}
					>
						Reject
					</Button>
				</div>
			)}
		</div>
	);
}

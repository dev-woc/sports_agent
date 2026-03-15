"use client";

import Link from "next/link";
import { useState } from "react";
import type { BrandCampaign } from "@/types";

type CampaignWithCount = BrandCampaign & { applicantCount: number };

const CATEGORY_LABELS: Record<string, string> = {
	nutrition: "Nutrition",
	apparel: "Apparel",
	equipment: "Equipment",
	fitness: "Fitness",
	health_wellness: "Health & Wellness",
	food_beverage: "Food & Beverage",
	local_business: "Local Business",
	media: "Media",
};

function CampaignRow({ campaign }: { campaign: CampaignWithCount }) {
	const [isActive, setIsActive] = useState(campaign.isActive);
	const [toggling, setToggling] = useState(false);

	async function handleToggle() {
		setToggling(true);
		try {
			const res = await fetch(`/api/brand/campaigns/${campaign.id}`, {
				method: "PATCH",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ isActive: !isActive }),
			});
			if (res.ok) setIsActive((v) => !v);
		} finally {
			setToggling(false);
		}
	}

	return (
		<div className="flex flex-col gap-3 rounded-xl border bg-card p-5 sm:flex-row sm:items-start sm:justify-between">
			<div className="flex-1 space-y-1.5">
				<div className="flex items-center gap-2 flex-wrap">
					<h3 className="font-semibold">{campaign.campaignTitle}</h3>
					<span
						className={`rounded-full px-2 py-0.5 text-xs font-medium ${
							isActive ? "bg-green-100 text-green-700" : "bg-muted text-muted-foreground"
						}`}
					>
						{isActive ? "Active" : "Paused"}
					</span>
				</div>
				<div className="flex items-center gap-2 flex-wrap">
					<span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-medium">
						{CATEGORY_LABELS[campaign.productCategory] ?? campaign.productCategory}
					</span>
					<span className="text-xs text-muted-foreground">{campaign.budgetRange}</span>
				</div>
				{campaign.description && (
					<p className="text-sm text-muted-foreground line-clamp-2">{campaign.description}</p>
				)}
			</div>
			<div className="flex items-center gap-2 sm:flex-col sm:items-end">
				<Link
					href={`/brand/campaigns/${campaign.id}/applicants`}
					className="rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors hover:bg-muted"
				>
					{campaign.applicantCount} applicant{campaign.applicantCount !== 1 ? "s" : ""}
				</Link>
				<button
					type="button"
					onClick={handleToggle}
					disabled={toggling}
					className="rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors hover:bg-muted disabled:opacity-50"
				>
					{toggling ? "..." : isActive ? "Pause" : "Activate"}
				</button>
			</div>
		</div>
	);
}

export function CampaignList({ campaigns }: { campaigns: CampaignWithCount[] }) {
	if (campaigns.length === 0) {
		return (
			<div className="rounded-xl border bg-card p-8 text-center">
				<h2 className="text-lg font-semibold">No campaigns yet</h2>
				<p className="mt-2 text-sm text-muted-foreground">
					Post your first campaign to start matching with athletes.
				</p>
				<Link
					href="/brand/campaigns/new"
					className="mt-4 inline-block rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
				>
					Post Campaign
				</Link>
			</div>
		);
	}

	return (
		<div className="space-y-3">
			{campaigns.map((campaign) => (
				<CampaignRow key={campaign.id} campaign={campaign} />
			))}
		</div>
	);
}

export const dynamic = "force-dynamic";

import { and, eq } from "drizzle-orm";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ApplicantCard } from "@/components/brand/applicant-card";
import { auth } from "@/lib/auth/server";
import { db } from "@/lib/db";
import { brandCampaigns, brandProfiles, dealApplications, profiles } from "@/lib/db/schema";

export default async function ApplicantsPage({ params }: { params: Promise<{ id: string }> }) {
	const { data: session } = await auth.getSession();
	if (!session?.user) redirect("/login");

	const { id } = await params;

	const profile = await db.query.profiles.findFirst({
		where: eq(profiles.userId, session.user.id),
	});
	if (!profile) redirect("/brand/onboarding");

	const brandProfile = await db.query.brandProfiles.findFirst({
		where: eq(brandProfiles.profileId, profile.id),
	});
	if (!brandProfile) redirect("/brand/onboarding");

	const campaign = await db.query.brandCampaigns.findFirst({
		where: and(eq(brandCampaigns.id, id), eq(brandCampaigns.createdByProfileId, profile.id)),
	});
	if (!campaign) redirect("/brand/campaigns");

	const applicants = await db.query.dealApplications.findMany({
		where: eq(dealApplications.campaignId, id),
		with: {
			profile: {
				with: { athleteProfile: true },
			},
		},
	});

	return (
		<div className="mx-auto max-w-4xl space-y-6 px-4 py-8">
			<div className="flex items-center justify-between">
				<div>
					<Link
						href="/brand/campaigns"
						className="mb-1 inline-block text-sm text-muted-foreground hover:text-foreground"
					>
						← My Campaigns
					</Link>
					<h1 className="text-2xl font-bold">{campaign.campaignTitle}</h1>
					<p className="mt-1 text-sm text-muted-foreground">
						{applicants.length} applicant{applicants.length !== 1 ? "s" : ""}
					</p>
				</div>
			</div>

			{applicants.length === 0 ? (
				<div className="rounded-xl border bg-card p-8 text-center">
					<h2 className="text-lg font-semibold">No applicants yet</h2>
					<p className="mt-2 text-sm text-muted-foreground">
						Athletes will appear here once they apply to your campaign.
					</p>
				</div>
			) : (
				<div className="grid gap-4 sm:grid-cols-2">
					{applicants.map((applicant) => (
						<ApplicantCard key={applicant.id} applicant={applicant} />
					))}
				</div>
			)}
		</div>
	);
}

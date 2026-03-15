export const dynamic = "force-dynamic";

import { eq } from "drizzle-orm";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CampaignList } from "@/components/brand/campaign-list";
import { auth } from "@/lib/auth/server";
import { db } from "@/lib/db";
import { brandCampaigns, brandProfiles, profiles } from "@/lib/db/schema";

export default async function BrandCampaignsPage() {
	const { data: session } = await auth.getSession();
	if (!session?.user) redirect("/login");

	const profile = await db.query.profiles.findFirst({
		where: eq(profiles.userId, session.user.id),
	});
	if (!profile) redirect("/brand/onboarding");

	const brandProfile = await db.query.brandProfiles.findFirst({
		where: eq(brandProfiles.profileId, profile.id),
	});
	if (!brandProfile) redirect("/brand/onboarding");

	const rawCampaigns = await db.query.brandCampaigns.findMany({
		where: eq(brandCampaigns.createdByProfileId, profile.id),
		with: { applications: { columns: { id: true } } },
	});

	const campaigns = rawCampaigns.map(({ applications, ...c }) => ({
		...c,
		applicantCount: applications.length,
	}));

	return (
		<div className="mx-auto max-w-4xl space-y-6 px-4 py-8">
			<div className="flex items-center justify-between">
				<div>
					<h1 className="text-2xl font-bold">My Campaigns</h1>
					<p className="mt-1 text-sm text-muted-foreground">
						{brandProfile.brandName} · {campaigns.length} campaign
						{campaigns.length !== 1 ? "s" : ""}
					</p>
				</div>
				<Link
					href="/brand/campaigns/new"
					className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
				>
					Post Campaign
				</Link>
			</div>
			<CampaignList campaigns={campaigns} />
		</div>
	);
}

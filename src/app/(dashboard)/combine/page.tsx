export const dynamic = "force-dynamic";

import { desc, eq } from "drizzle-orm";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CombineHistoryList } from "@/components/combine/combine-history-list";
import { CombineInputForm } from "@/components/combine/combine-input-form";
import { auth } from "@/lib/auth/server";
import { db } from "@/lib/db";
import { athleteProfiles, combineResults, profiles } from "@/lib/db/schema";

export default async function CombinePage() {
	const { data: session } = await auth.getSession();
	if (!session?.user) redirect("/login");

	const profile = await db.query.profiles.findFirst({
		where: eq(profiles.userId, session.user.id),
	});

	const athleteProfile = profile
		? await db.query.athleteProfiles.findFirst({
				where: eq(athleteProfiles.profileId, profile.id),
			})
		: null;

	const history = profile
		? await db.query.combineResults.findMany({
				where: eq(combineResults.profileId, profile.id),
				columns: { analysisJson: false, metricsJson: false },
				orderBy: [desc(combineResults.createdAt)],
			})
		: [];

	return (
		<div className="mx-auto max-w-3xl space-y-8 px-4 py-8">
			<div>
				<h1 className="text-2xl font-bold">Combine Optimizer</h1>
				<p className="mt-1 text-sm text-muted-foreground">
					Enter your measurables to see how you stack up against your division and what it takes to
					compete at the next level.
				</p>
			</div>

			{!athleteProfile ? (
				<div className="rounded-xl border bg-card p-8 text-center">
					<h2 className="text-lg font-semibold">Complete your athlete profile first</h2>
					<p className="mt-2 text-sm text-muted-foreground">
						We use your sport and division from your profile to benchmark your metrics.
					</p>
					<Link
						href="/onboarding"
						className="mt-4 inline-block rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
					>
						Complete Profile
					</Link>
				</div>
			) : (
				<CombineInputForm athleteProfile={athleteProfile} />
			)}

			<CombineHistoryList results={history} />
		</div>
	);
}

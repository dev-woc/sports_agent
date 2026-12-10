export const dynamic = "force-dynamic";

import { and, eq } from "drizzle-orm";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CombineResultCard } from "@/components/combine/combine-result-card";
import type { CombineAnalysis } from "@/lib/ai/combine-agent";
import { auth } from "@/lib/auth/server";
import { db } from "@/lib/db";
import { combineResults, profiles } from "@/lib/db/schema";

export default async function CombineResultPage({ params }: { params: Promise<{ id: string }> }) {
	const { data: session } = await auth.getSession();
	if (!session?.user) redirect("/login");

	const { id } = await params;

	const profile = await db.query.profiles.findFirst({
		where: eq(profiles.userId, session.user.id),
	});
	if (!profile) redirect("/combine");

	const result = await db.query.combineResults.findFirst({
		where: and(eq(combineResults.id, id), eq(combineResults.profileId, profile.id)),
	});
	if (!result) redirect("/combine");

	const analysis: CombineAnalysis = JSON.parse(result.analysisJson);

	return (
		<div className="mx-auto max-w-3xl space-y-8 px-4 py-8">
			<div className="flex items-center gap-3">
				<Link
					href="/combine"
					className="text-sm text-muted-foreground hover:text-foreground transition-colors"
				>
					← Back
				</Link>
				<div>
					<h1 className="text-2xl font-bold">Combine Analysis</h1>
					<p className="text-sm text-muted-foreground">
						{result.sport} · {result.division}
						{result.position && ` · ${result.position}`} ·{" "}
						{new Date(result.createdAt).toLocaleDateString("en-US", {
							month: "long",
							day: "numeric",
							year: "numeric",
						})}
					</p>
				</div>
			</div>

			<CombineResultCard analysis={analysis} />
		</div>
	);
}

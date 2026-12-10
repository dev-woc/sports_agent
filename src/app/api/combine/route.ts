export const dynamic = "force-dynamic";

import { desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import type { z } from "zod";
import { analyzeMetrics } from "@/lib/ai/combine-agent";
import { auth } from "@/lib/auth/server";
import { db } from "@/lib/db";
import { combineResults, profiles } from "@/lib/db/schema";
import { combineRateLimiter } from "@/lib/rate-limit";
import { combineSubmitSchema } from "@/lib/validations";

export async function GET(request: Request) {
	const ip = request.headers.get("x-forwarded-for") ?? "anonymous";
	const { success } = combineRateLimiter.check(ip);
	if (!success) return NextResponse.json({ error: "Too many requests" }, { status: 429 });

	const { data: session } = await auth.getSession();
	if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

	const profile = await db.query.profiles.findFirst({
		where: eq(profiles.userId, session.user.id),
	});
	if (!profile) return NextResponse.json({ results: [] });

	const results = await db.query.combineResults.findMany({
		where: eq(combineResults.profileId, profile.id),
		orderBy: [desc(combineResults.createdAt)],
		columns: { analysisJson: false, metricsJson: false },
	});

	return NextResponse.json({ results });
}

export async function POST(request: Request) {
	const ip = request.headers.get("x-forwarded-for") ?? "anonymous";
	const { success } = combineRateLimiter.check(ip);
	if (!success) return NextResponse.json({ error: "Too many requests" }, { status: 429 });

	const { data: session } = await auth.getSession();
	if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

	const profile = await db.query.profiles.findFirst({
		where: eq(profiles.userId, session.user.id),
	});
	if (!profile) return NextResponse.json({ error: "Profile not found" }, { status: 404 });

	let body: z.infer<typeof combineSubmitSchema>;
	try {
		body = combineSubmitSchema.parse(await request.json());
	} catch {
		return NextResponse.json({ error: "Invalid input" }, { status: 400 });
	}

	const filledMetrics = Object.entries(body.metrics).filter(([, v]) => v.trim() !== "");
	if (filledMetrics.length === 0) {
		return NextResponse.json({ error: "Enter at least one metric" }, { status: 400 });
	}

	let analysis: Awaited<ReturnType<typeof analyzeMetrics>>;
	try {
		analysis = await analyzeMetrics({
			sport: body.sport,
			division: body.division,
			position: body.position ?? "",
			metrics: body.metrics,
		});
	} catch (err) {
		console.error("[combine-optimizer] AI analysis failed:", err);
		return NextResponse.json({ error: "Analysis failed. Please try again." }, { status: 500 });
	}

	const [result] = await db
		.insert(combineResults)
		.values({
			profileId: profile.id,
			sport: body.sport,
			division: body.division,
			position: body.position ?? "",
			metricsJson: JSON.stringify(body.metrics),
			analysisJson: JSON.stringify(analysis),
			overallScore: analysis.overallScore,
		})
		.returning();

	return NextResponse.json({ result: { ...result, analysis } }, { status: 201 });
}

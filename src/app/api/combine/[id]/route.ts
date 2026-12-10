export const dynamic = "force-dynamic";

import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/server";
import { db } from "@/lib/db";
import { combineResults, profiles } from "@/lib/db/schema";
import { combineRateLimiter } from "@/lib/rate-limit";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
	const ip = request.headers.get("x-forwarded-for") ?? "anonymous";
	const { success } = combineRateLimiter.check(ip);
	if (!success) return NextResponse.json({ error: "Too many requests" }, { status: 429 });

	const { data: session } = await auth.getSession();
	if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

	const { id } = await params;

	const profile = await db.query.profiles.findFirst({
		where: eq(profiles.userId, session.user.id),
	});
	if (!profile) return NextResponse.json({ error: "Not found" }, { status: 404 });

	const result = await db.query.combineResults.findFirst({
		where: and(eq(combineResults.id, id), eq(combineResults.profileId, profile.id)),
	});
	if (!result) return NextResponse.json({ error: "Not found" }, { status: 404 });

	const analysis = JSON.parse(result.analysisJson);
	const metrics = JSON.parse(result.metricsJson);
	return NextResponse.json({ result: { ...result, analysis, metrics } });
}

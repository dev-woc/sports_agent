export const dynamic = "force-dynamic";

import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/server";
import { db } from "@/lib/db";
import { brandCampaigns, brandProfiles, profiles } from "@/lib/db/schema";
import { brandRateLimiter } from "@/lib/rate-limit";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
	const ip = request.headers.get("x-forwarded-for") ?? "anonymous";
	const { success } = brandRateLimiter.check(ip);
	if (!success) return NextResponse.json({ error: "Too many requests" }, { status: 429 });

	const { data: session } = await auth.getSession();
	if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

	const { id } = await params;

	const profile = await db.query.profiles.findFirst({
		where: eq(profiles.userId, session.user.id),
	});
	if (!profile) return NextResponse.json({ error: "Profile not found" }, { status: 404 });

	const brandProfile = await db.query.brandProfiles.findFirst({
		where: eq(brandProfiles.profileId, profile.id),
	});
	if (!brandProfile) return NextResponse.json({ error: "Not a brand account" }, { status: 403 });

	const campaign = await db.query.brandCampaigns.findFirst({
		where: and(eq(brandCampaigns.id, id), eq(brandCampaigns.createdByProfileId, profile.id)),
	});
	if (!campaign) return NextResponse.json({ error: "Campaign not found" }, { status: 404 });

	const body = await request.json();
	const isActive = typeof body.isActive === "boolean" ? body.isActive : !campaign.isActive;

	const [updated] = await db
		.update(brandCampaigns)
		.set({ isActive })
		.where(eq(brandCampaigns.id, id))
		.returning();

	return NextResponse.json({ campaign: updated });
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
	const ip = request.headers.get("x-forwarded-for") ?? "anonymous";
	const { success } = brandRateLimiter.check(ip);
	if (!success) return NextResponse.json({ error: "Too many requests" }, { status: 429 });

	const { data: session } = await auth.getSession();
	if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

	const { id } = await params;

	const profile = await db.query.profiles.findFirst({
		where: eq(profiles.userId, session.user.id),
	});
	if (!profile) return NextResponse.json({ error: "Profile not found" }, { status: 404 });

	const campaign = await db.query.brandCampaigns.findFirst({
		where: and(eq(brandCampaigns.id, id), eq(brandCampaigns.createdByProfileId, profile.id)),
	});
	if (!campaign) return NextResponse.json({ error: "Campaign not found" }, { status: 404 });

	await db.delete(brandCampaigns).where(eq(brandCampaigns.id, id));

	return new NextResponse(null, { status: 204 });
}

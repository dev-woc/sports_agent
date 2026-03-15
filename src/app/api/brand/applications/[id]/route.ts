export const dynamic = "force-dynamic";

import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/server";
import { db } from "@/lib/db";
import { brandCampaigns, brandProfiles, dealApplications, profiles } from "@/lib/db/schema";
import { brandRateLimiter } from "@/lib/rate-limit";

const VALID_STATUSES = ["pending", "accepted", "rejected"] as const;
type ApplicationStatus = (typeof VALID_STATUSES)[number];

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

	const application = await db.query.dealApplications.findFirst({
		where: eq(dealApplications.id, id),
	});
	if (!application) return NextResponse.json({ error: "Application not found" }, { status: 404 });

	// Verify the application's campaign belongs to this brand
	const campaign = await db.query.brandCampaigns.findFirst({
		where: and(
			eq(brandCampaigns.id, application.campaignId),
			eq(brandCampaigns.createdByProfileId, profile.id),
		),
	});
	if (!campaign) return NextResponse.json({ error: "Not authorized" }, { status: 403 });

	const body = await request.json();
	const status = body.status as ApplicationStatus;
	if (!VALID_STATUSES.includes(status)) {
		return NextResponse.json({ error: "Invalid status" }, { status: 400 });
	}

	const [updated] = await db
		.update(dealApplications)
		.set({ status })
		.where(eq(dealApplications.id, id))
		.returning();

	return NextResponse.json({ application: updated });
}

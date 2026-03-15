export const dynamic = "force-dynamic";

import { desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/server";
import { db } from "@/lib/db";
import { brandCampaigns, brandProfiles, profiles } from "@/lib/db/schema";
import { brandRateLimiter } from "@/lib/rate-limit";
import { campaignCreateSchema } from "@/lib/validations";

export async function GET(request: Request) {
	const ip = request.headers.get("x-forwarded-for") ?? "anonymous";
	const { success } = brandRateLimiter.check(ip);
	if (!success) return NextResponse.json({ error: "Too many requests" }, { status: 429 });

	const { data: session } = await auth.getSession();
	if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

	const profile = await db.query.profiles.findFirst({
		where: eq(profiles.userId, session.user.id),
	});
	if (!profile) return NextResponse.json({ error: "Profile not found" }, { status: 404 });

	const brandProfile = await db.query.brandProfiles.findFirst({
		where: eq(brandProfiles.profileId, profile.id),
	});
	if (!brandProfile) {
		return NextResponse.json({ error: "Brand profile not found" }, { status: 404 });
	}

	const campaigns = await db.query.brandCampaigns.findMany({
		where: eq(brandCampaigns.createdByProfileId, profile.id),
		with: { applications: { columns: { id: true } } },
		orderBy: [desc(brandCampaigns.createdAt)],
	});

	const campaignsWithCounts = campaigns.map(({ applications, ...c }) => ({
		...c,
		applicantCount: applications.length,
	}));

	return NextResponse.json({ campaigns: campaignsWithCounts });
}

export async function POST(request: Request) {
	const ip = request.headers.get("x-forwarded-for") ?? "anonymous";
	const { success } = brandRateLimiter.check(ip);
	if (!success) return NextResponse.json({ error: "Too many requests" }, { status: 429 });

	const { data: session } = await auth.getSession();
	if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

	const profile = await db.query.profiles.findFirst({
		where: eq(profiles.userId, session.user.id),
	});
	if (!profile) return NextResponse.json({ error: "Profile not found" }, { status: 404 });

	const brandProfile = await db.query.brandProfiles.findFirst({
		where: eq(brandProfiles.profileId, profile.id),
	});
	if (!brandProfile) {
		return NextResponse.json({ error: "Complete brand onboarding first" }, { status: 400 });
	}

	const body = await request.json();
	const result = campaignCreateSchema.safeParse(body);
	if (!result.success) {
		return NextResponse.json({ error: "Invalid request", details: result.error }, { status: 400 });
	}

	const {
		campaignTitle,
		description,
		productCategory,
		budgetRange,
		geographyStates,
		sportPreferences,
		divisionPreferences,
	} = result.data;

	const [campaign] = await db
		.insert(brandCampaigns)
		.values({
			brandName: brandProfile.brandName,
			campaignTitle,
			description,
			productCategory,
			budgetRange,
			geographyStates,
			sportPreferences,
			divisionPreferences,
			isActive: true,
			createdByProfileId: profile.id,
		})
		.returning();

	return NextResponse.json({ campaign }, { status: 201 });
}

export const dynamic = "force-dynamic";

import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/server";
import { db } from "@/lib/db";
import { brandProfiles, profiles } from "@/lib/db/schema";
import { brandRateLimiter } from "@/lib/rate-limit";
import { brandProfileSchema } from "@/lib/validations";

export async function GET(request: Request) {
	const ip = request.headers.get("x-forwarded-for") ?? "anonymous";
	const { success } = brandRateLimiter.check(ip);
	if (!success) return NextResponse.json({ error: "Too many requests" }, { status: 429 });

	const { data: session } = await auth.getSession();
	if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

	const profile = await db.query.profiles.findFirst({
		where: eq(profiles.userId, session.user.id),
	});
	if (!profile) return NextResponse.json({ brandProfile: null });

	const brandProfile = await db.query.brandProfiles.findFirst({
		where: eq(brandProfiles.profileId, profile.id),
	});

	return NextResponse.json({ brandProfile: brandProfile ?? null });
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

	const existing = await db.query.brandProfiles.findFirst({
		where: eq(brandProfiles.profileId, profile.id),
	});
	if (existing) return NextResponse.json({ error: "Brand already onboarded" }, { status: 409 });

	const body = await request.json();
	const result = brandProfileSchema.safeParse(body);
	if (!result.success) {
		return NextResponse.json({ error: "Invalid request", details: result.error }, { status: 400 });
	}

	const { brandName, website, contactEmail, description, productCategory } = result.data;

	const [brandProfile] = await db
		.insert(brandProfiles)
		.values({
			profileId: profile.id,
			brandName,
			website: website ?? "",
			contactEmail: contactEmail ?? "",
			description: description ?? "",
			productCategory,
		})
		.returning();

	return NextResponse.json({ brandProfile }, { status: 201 });
}

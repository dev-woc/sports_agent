import { describe, expect, test } from "vitest";
import { brandProfileSchema, campaignCreateSchema } from "../validations";

describe("brandProfileSchema", () => {
	const valid = {
		brandName: "ProFit Nutrition",
		productCategory: "nutrition",
		website: "https://profitnuts.com",
		contactEmail: "hello@profitnuts.com",
		description: "We make protein bars.",
	};

	test("accepts valid brand profile", () => {
		expect(brandProfileSchema.safeParse(valid).success).toBe(true);
	});

	test("rejects empty brand name", () => {
		expect(brandProfileSchema.safeParse({ ...valid, brandName: "" }).success).toBe(false);
	});

	test("rejects missing product category", () => {
		expect(brandProfileSchema.safeParse({ ...valid, productCategory: "" }).success).toBe(false);
	});

	test("rejects invalid website URL", () => {
		expect(brandProfileSchema.safeParse({ ...valid, website: "not-a-url" }).success).toBe(false);
	});

	test("accepts empty website", () => {
		expect(brandProfileSchema.safeParse({ ...valid, website: "" }).success).toBe(true);
	});

	test("rejects invalid email", () => {
		expect(brandProfileSchema.safeParse({ ...valid, contactEmail: "not-an-email" }).success).toBe(
			false,
		);
	});

	test("accepts empty email", () => {
		expect(brandProfileSchema.safeParse({ ...valid, contactEmail: "" }).success).toBe(true);
	});

	test("rejects description over 500 chars", () => {
		expect(brandProfileSchema.safeParse({ ...valid, description: "a".repeat(501) }).success).toBe(
			false,
		);
	});

	test("website and email are optional", () => {
		const { website: _, contactEmail: __, ...minimal } = valid;
		expect(brandProfileSchema.safeParse(minimal).success).toBe(true);
	});
});

describe("campaignCreateSchema", () => {
	const valid = {
		campaignTitle: "Campus Brand Ambassador",
		description: "Promote our pre-workout to your teammates.",
		productCategory: "nutrition",
		budgetRange: "$300-$500/month",
		geographyStates: "ALL",
		sportPreferences: "ALL",
		divisionPreferences: "ALL",
	};

	test("accepts valid campaign", () => {
		expect(campaignCreateSchema.safeParse(valid).success).toBe(true);
	});

	test("rejects empty title", () => {
		expect(campaignCreateSchema.safeParse({ ...valid, campaignTitle: "" }).success).toBe(false);
	});

	test("rejects empty description", () => {
		expect(campaignCreateSchema.safeParse({ ...valid, description: "" }).success).toBe(false);
	});

	test("rejects invalid product category", () => {
		expect(
			campaignCreateSchema.safeParse({ ...valid, productCategory: "invalid_cat" }).success,
		).toBe(false);
	});

	test("rejects empty budget range", () => {
		expect(campaignCreateSchema.safeParse({ ...valid, budgetRange: "" }).success).toBe(false);
	});

	test("accepts specific state targeting", () => {
		expect(campaignCreateSchema.safeParse({ ...valid, geographyStates: "CA,TX,FL" }).success).toBe(
			true,
		);
	});

	test("accepts specific sport targeting", () => {
		expect(
			campaignCreateSchema.safeParse({ ...valid, sportPreferences: "Football,Baseball" }).success,
		).toBe(true);
	});

	test("accepts specific division targeting", () => {
		expect(campaignCreateSchema.safeParse({ ...valid, divisionPreferences: "D1,D2" }).success).toBe(
			true,
		);
	});

	test("rejects title over 100 chars", () => {
		expect(
			campaignCreateSchema.safeParse({ ...valid, campaignTitle: "a".repeat(101) }).success,
		).toBe(false);
	});

	test("rejects description over 1000 chars", () => {
		expect(
			campaignCreateSchema.safeParse({ ...valid, description: "a".repeat(1001) }).success,
		).toBe(false);
	});

	test("accepts all valid product categories", () => {
		const cats = [
			"nutrition",
			"apparel",
			"equipment",
			"fitness",
			"health_wellness",
			"food_beverage",
			"local_business",
			"media",
		];
		for (const productCategory of cats) {
			expect(campaignCreateSchema.safeParse({ ...valid, productCategory }).success).toBe(true);
		}
	});
});

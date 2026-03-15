import { z } from "zod";

export const RESERVED_SLUGS = [
	"login",
	"signup",
	"editor",
	"analytics",
	"settings",
	"api",
	"admin",
	"about",
	"help",
	"support",
	"terms",
	"privacy",
	"auth",
	"dashboard",
	"account",
	"profile",
	"public",
	"static",
	"assets",
	"images",
	"favicon",
];

export const slugSchema = z
	.string()
	.min(3, "Username must be at least 3 characters")
	.max(30, "Username must be at most 30 characters")
	.regex(
		/^[a-z0-9][a-z0-9-]*[a-z0-9]$/,
		"Username must be lowercase alphanumeric with hyphens, cannot start or end with a hyphen",
	)
	.refine((val) => !RESERVED_SLUGS.includes(val), "This username is reserved");

export const profileSchema = z.object({
	displayName: z.string().max(50, "Name must be at most 50 characters"),
	bio: z.string().max(160, "Bio must be at most 160 characters"),
	avatarUrl: z.string().url("Must be a valid URL").or(z.literal("")),
});

export const slugCheckSchema = z.object({
	slug: z.string().min(1),
});

export const PRODUCT_CATEGORIES = [
	"nutrition",
	"apparel",
	"equipment",
	"fitness",
	"health_wellness",
	"food_beverage",
	"local_business",
	"media",
] as const;
export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number];

export const brandProfileSchema = z.object({
	brandName: z.string().min(1, "Brand name is required").max(100),
	website: z.string().url("Must be a valid URL").or(z.literal("")).optional().default(""),
	contactEmail: z.string().email("Must be a valid email").or(z.literal("")).optional().default(""),
	description: z.string().max(500, "Description too long").optional().default(""),
	productCategory: z.string().min(1, "Category is required"),
});

export const campaignCreateSchema = z.object({
	campaignTitle: z.string().min(1, "Title is required").max(100),
	description: z.string().min(1, "Description is required").max(1000),
	productCategory: z.enum(PRODUCT_CATEGORIES, { message: "Invalid category" }),
	budgetRange: z.string().min(1, "Budget is required").max(50),
	geographyStates: z.string().min(1).default("ALL"),
	sportPreferences: z.string().min(1).default("ALL"),
	divisionPreferences: z.string().min(1).default("ALL"),
});

export const contractSubmitSchema = z.object({
	fileName: z.string().max(255).optional().default(""),
	rawText: z.string().max(200_000).optional().default(""),
});

export const DIVISIONS = ["D1", "D2", "D3", "NAIA", "NJCAA", "High School"] as const;
export type Division = (typeof DIVISIONS)[number];

export const athleteProfileSchema = z.object({
	sport: z.string().min(1, "Sport is required"),
	position: z.string().optional().default(""),
	school: z.string().min(1, "School is required").max(100, "School name too long"),
	division: z.enum(DIVISIONS, { message: "Invalid division" }),
	state: z.string().length(2, "Must be a valid 2-letter state code"),
	gradYear: z.number().int().min(2025).max(2032),
	eligibilityStatus: z.string().min(1, "Eligibility status is required"),
	nilEligible: z.boolean().optional().default(false),
	socialInstagram: z.string().optional().default(""),
	socialTiktok: z.string().optional().default(""),
	socialTwitter: z.string().optional().default(""),
});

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

export type CombineMetricField = {
	key: string;
	label: string;
	unit: string;
	placeholder: string;
};

export const COMBINE_METRICS_BY_SPORT: Record<string, CombineMetricField[]> = {
	Football: [
		{ key: "fortyYardDash", label: "40-Yard Dash", unit: "sec", placeholder: "4.50" },
		{ key: "verticalJump", label: "Vertical Jump", unit: "in", placeholder: "32" },
		{ key: "broadJump", label: "Broad Jump", unit: "in", placeholder: "115" },
		{ key: "benchPress225", label: "Bench Press (225 lbs reps)", unit: "reps", placeholder: "20" },
		{ key: "twentyYardShuttle", label: "20-Yard Shuttle", unit: "sec", placeholder: "4.20" },
		{ key: "threeCone", label: "3-Cone Drill", unit: "sec", placeholder: "6.90" },
		{ key: "height", label: "Height", unit: "in", placeholder: "72" },
		{ key: "weight", label: "Weight", unit: "lbs", placeholder: "215" },
	],
	"Men's Basketball": [
		{ key: "standingVertical", label: "Standing Vertical", unit: "in", placeholder: "28" },
		{ key: "maxVertical", label: "Max Vertical", unit: "in", placeholder: "34" },
		{ key: "wingspan", label: "Wingspan", unit: "in", placeholder: "78" },
		{ key: "standingReach", label: "Standing Reach", unit: "in", placeholder: "96" },
		{ key: "laneAgility", label: "Lane Agility Drill", unit: "sec", placeholder: "11.0" },
		{ key: "threeQuarterSprint", label: "3/4 Court Sprint", unit: "sec", placeholder: "3.2" },
		{ key: "height", label: "Height (no shoes)", unit: "in", placeholder: "76" },
		{ key: "weight", label: "Weight", unit: "lbs", placeholder: "195" },
	],
	"Women's Basketball": [
		{ key: "standingVertical", label: "Standing Vertical", unit: "in", placeholder: "24" },
		{ key: "maxVertical", label: "Max Vertical", unit: "in", placeholder: "29" },
		{ key: "wingspan", label: "Wingspan", unit: "in", placeholder: "72" },
		{ key: "laneAgility", label: "Lane Agility Drill", unit: "sec", placeholder: "11.5" },
		{ key: "threeQuarterSprint", label: "3/4 Court Sprint", unit: "sec", placeholder: "3.5" },
		{ key: "height", label: "Height (no shoes)", unit: "in", placeholder: "70" },
		{ key: "weight", label: "Weight", unit: "lbs", placeholder: "165" },
	],
	Baseball: [
		{ key: "sixtyYardDash", label: "60-Yard Dash", unit: "sec", placeholder: "6.8" },
		{ key: "exitVelocity", label: "Exit Velocity", unit: "mph", placeholder: "95" },
		{ key: "armVelocity", label: "Arm Velocity", unit: "mph", placeholder: "88" },
		{ key: "popTime", label: "Pop Time (catchers)", unit: "sec", placeholder: "2.0" },
		{ key: "height", label: "Height", unit: "in", placeholder: "72" },
		{ key: "weight", label: "Weight", unit: "lbs", placeholder: "195" },
	],
	Softball: [
		{ key: "sixtyYardDash", label: "60-Yard Dash", unit: "sec", placeholder: "7.5" },
		{ key: "exitVelocity", label: "Exit Velocity", unit: "mph", placeholder: "72" },
		{ key: "pitchVelocity", label: "Pitch Velocity", unit: "mph", placeholder: "60" },
		{ key: "armVelocity", label: "Arm Velocity", unit: "mph", placeholder: "65" },
		{ key: "height", label: "Height", unit: "in", placeholder: "66" },
		{ key: "weight", label: "Weight", unit: "lbs", placeholder: "150" },
	],
	"Men's Soccer": [
		{ key: "fortyMeterSprint", label: "40m Sprint", unit: "sec", placeholder: "5.0" },
		{ key: "yoyoTest", label: "Yo-Yo Test (level)", unit: "level", placeholder: "19" },
		{ key: "tAgilityTest", label: "T-Agility Test", unit: "sec", placeholder: "9.5" },
		{ key: "height", label: "Height", unit: "in", placeholder: "70" },
		{ key: "weight", label: "Weight", unit: "lbs", placeholder: "165" },
	],
	"Women's Soccer": [
		{ key: "fortyMeterSprint", label: "40m Sprint", unit: "sec", placeholder: "5.5" },
		{ key: "yoyoTest", label: "Yo-Yo Test (level)", unit: "level", placeholder: "17" },
		{ key: "tAgilityTest", label: "T-Agility Test", unit: "sec", placeholder: "10.0" },
		{ key: "height", label: "Height", unit: "in", placeholder: "65" },
		{ key: "weight", label: "Weight", unit: "lbs", placeholder: "135" },
	],
	Wrestling: [
		{ key: "weightClass", label: "Weight Class", unit: "lbs", placeholder: "165" },
		{ key: "bodyWeight", label: "Actual Body Weight", unit: "lbs", placeholder: "162" },
		{ key: "benchPress", label: "1RM Bench Press", unit: "lbs", placeholder: "215" },
		{ key: "squat", label: "1RM Squat", unit: "lbs", placeholder: "315" },
		{ key: "verticalJump", label: "Vertical Jump", unit: "in", placeholder: "24" },
	],
	"Track & Field": [
		{
			key: "primaryEvent",
			label: "Primary Event",
			unit: "event",
			placeholder: "100m, High Jump, Shot Put, etc.",
		},
		{
			key: "personalRecord",
			label: "Personal Record",
			unit: "time/dist",
			placeholder: "10.85 or 6.8m",
		},
		{ key: "secondaryEvent", label: "Secondary Event (optional)", unit: "event", placeholder: "" },
		{ key: "secondaryPR", label: "Secondary PR (optional)", unit: "time/dist", placeholder: "" },
		{ key: "height", label: "Height", unit: "in", placeholder: "72" },
		{ key: "weight", label: "Weight", unit: "lbs", placeholder: "165" },
	],
	Swimming: [
		{
			key: "primaryStroke",
			label: "Primary Stroke/Event",
			unit: "event",
			placeholder: "100 Freestyle, 200 Butterfly, etc.",
		},
		{ key: "personalRecord", label: "Personal Record", unit: "time", placeholder: "47.50" },
		{ key: "secondaryEvent", label: "Secondary Event (optional)", unit: "event", placeholder: "" },
		{ key: "secondaryPR", label: "Secondary PR (optional)", unit: "time", placeholder: "" },
	],
	Volleyball: [
		{ key: "standingReach", label: "Standing Reach", unit: "in", placeholder: "96" },
		{ key: "blockJump", label: "Block Jump Reach", unit: "in", placeholder: "118" },
		{ key: "attackJump", label: "Attack Jump Reach", unit: "in", placeholder: "120" },
		{ key: "approachJump", label: "Approach Vertical", unit: "in", placeholder: "24" },
		{ key: "height", label: "Height", unit: "in", placeholder: "72" },
		{ key: "weight", label: "Weight", unit: "lbs", placeholder: "170" },
	],
};

export const DEFAULT_COMBINE_METRICS: CombineMetricField[] = [
	{ key: "height", label: "Height", unit: "in", placeholder: "70" },
	{ key: "weight", label: "Weight", unit: "lbs", placeholder: "175" },
	{ key: "fortyYardDash", label: "40-Yard Dash", unit: "sec", placeholder: "4.8" },
	{ key: "verticalJump", label: "Vertical Jump", unit: "in", placeholder: "28" },
];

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

export const combineSubmitSchema = z.object({
	sport: z.string().min(1, "Sport is required"),
	division: z.enum(DIVISIONS, { message: "Invalid division" }),
	position: z.string().optional().default(""),
	metrics: z.record(z.string(), z.string()),
});

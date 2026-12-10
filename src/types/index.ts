import type { InferSelectModel } from "drizzle-orm";
import type {
	athleteProfiles,
	brandCampaigns,
	brandProfiles,
	combineResults,
	contractReviews,
	dealApplications,
	profiles,
} from "@/lib/db/schema";

export type Profile = InferSelectModel<typeof profiles>;
export type AthleteProfile = InferSelectModel<typeof athleteProfiles>;
export type BrandProfile = InferSelectModel<typeof brandProfiles>;
export type ContractReview = InferSelectModel<typeof contractReviews>;
export type BrandCampaign = InferSelectModel<typeof brandCampaigns>;
export type DealApplication = InferSelectModel<typeof dealApplications>;
export type CombineResult = InferSelectModel<typeof combineResults>;

# Feature: Brand Onboarding & Campaign Management

The following plan should be complete, but validate documentation and codebase patterns before implementing.

Pay special attention to the existing `athleteProfiles` / `profiles` pattern — the brand flow mirrors it exactly. Import types from `@/types`, schemas from `@/lib/validations`, and rate limiters from `@/lib/rate-limit`.

## Feature Description

Self-serve brand onboarding and campaign management portal. A brand user signs up with the existing auth flow, completes a brand profile (brand name, website, category, contact email), then creates and manages NIL campaigns. Athletes can already apply to campaigns; this gives brands a UI to create those campaigns, track applicants, and update campaign status.

## User Story

As a brand/sponsor
I want to create an account, describe my brand, and post NIL campaigns with targeting criteria
So that I can find matched athletes and manage deal applications without contacting the platform directly

## Problem Statement

All `brandCampaigns` rows are seeded manually — there is no way for a real brand to self-onboard, create campaigns, or see who has applied. The matching engine works but has no input surface for brands.

## Solution Statement

Add a `brandProfiles` table (mirrors `athleteProfiles`), add `createdByProfileId` to `brandCampaigns` so campaigns are owned, build a 2-step brand onboarding wizard, a campaign creation form, a campaign list dashboard, and an applicants view per campaign.

## Feature Metadata

**Feature Type**: New Capability
**Estimated Complexity**: Medium
**Primary Systems Affected**: DB schema, API routes, brand UI pages
**Dependencies**: None new — uses existing Drizzle, Neon Auth, shadcn/ui, Zod v4

---

## CONTEXT REFERENCES

### Relevant Codebase Files — READ THESE BEFORE IMPLEMENTING

- `src/lib/db/schema.ts` (lines 1–139) — All table definitions and relations. Mirror `athleteProfiles` for `brandProfiles`. Add `createdByProfileId` to `brandCampaigns`.
- `src/lib/validations.ts` (lines 55–67) — `athleteProfileSchema` pattern to mirror for `brandProfileSchema` and `campaignCreateSchema`. Uses Zod v4 (`zod@4.3.6`).
- `src/types/index.ts` — `InferSelectModel` pattern. Add `BrandProfile` type here.
- `src/app/api/onboarding/route.ts` — Full pattern for GET (check existing) + POST (create) API route with rate limiting, auth, Zod parse, Drizzle insert.
- `src/app/(onboarding)/onboarding/page.tsx` + `src/components/onboarding/onboarding-wizard.tsx` — Multi-step wizard pattern with `useState` steps, inline validation, and `router.push` on completion.
- `src/app/(dashboard)/layout.tsx` — Dashboard layout pattern with sticky header and nav links.
- `src/app/(dashboard)/deals/page.tsx` — SSR page pattern: auth check → DB query → pass data to client component.
- `src/app/api/deals/[id]/apply/route.ts` — Dynamic route pattern with `params: Promise<{ id: string }>` and `await params`.
- `src/lib/rate-limit.ts` — `createRateLimiter(maxRequests, windowMs)`. Add `brandRateLimiter` here.
- `src/components/deals/campaign-card.tsx` — Card UI pattern and `CATEGORY_LABELS` mapping (reuse).
- `src/lib/db/seed.ts` — All valid `productCategory` and `geographyStates`/`sportPreferences` values for reference.
- `src/lib/sports-data.ts` — `SPORTS`, `US_STATES` — reuse in campaign targeting form.

### New Files to Create

- `src/lib/db/schema.ts` — UPDATE (add `brandProfiles` table + `createdByProfileId` on `brandCampaigns`)
- `src/lib/validations.ts` — UPDATE (add `brandProfileSchema`, `campaignCreateSchema`)
- `src/types/index.ts` — UPDATE (add `BrandProfile` type)
- `src/lib/rate-limit.ts` — UPDATE (add `brandRateLimiter`)
- `src/app/api/brand/onboarding/route.ts` — GET + POST brand profile
- `src/app/api/brand/campaigns/route.ts` — GET list + POST create campaign
- `src/app/api/brand/campaigns/[id]/route.ts` — PATCH (toggle active) + DELETE campaign
- `src/app/api/brand/campaigns/[id]/applicants/route.ts` — GET applicants for a campaign
- `src/app/(brand)/layout.tsx` — Brand portal layout (own route group, own nav)
- `src/app/(brand)/brand/onboarding/page.tsx` — Brand onboarding page
- `src/app/(brand)/brand/campaigns/page.tsx` — Campaign list dashboard (SSR)
- `src/app/(brand)/brand/campaigns/new/page.tsx` — Campaign creation page
- `src/app/(brand)/brand/campaigns/[id]/applicants/page.tsx` — Applicants view (SSR)
- `src/components/brand/brand-onboarding-wizard.tsx` — 2-step wizard client component
- `src/components/brand/campaign-form.tsx` — Campaign creation/edit form client component
- `src/components/brand/campaign-list.tsx` — Campaign list client component
- `src/components/brand/applicant-card.tsx` — Applicant card for brand view

### Patterns to Follow

**Route group layout** — mirror `src/app/(dashboard)/layout.tsx`: `export const dynamic = "force-dynamic"`, auth check with `auth.getSession()`, redirect to `/login` if not authed.

**API route pattern** (from `src/app/api/onboarding/route.ts`):
```typescript
export const dynamic = "force-dynamic";
// 1. rate limit check
// 2. auth.getSession() → 401 if no session
// 3. db.query.profiles.findFirst({ where: eq(profiles.userId, session.user.id) })
// 4. domain-specific logic + Zod parse
// 5. db.insert().values().returning()
// 6. NextResponse.json({ ... }, { status: 201 })
```

**Dynamic params** (from `src/app/api/deals/[id]/apply/route.ts`):
```typescript
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
```

**Multi-step wizard** (from `src/components/onboarding/onboarding-wizard.tsx`):
- `useState` for `step` (1..N), field values, `error`, `isLoading`
- `useEffect` to check if already onboarded → redirect
- Step progress bar with `h-2 w-8 rounded-full bg-primary / bg-muted`
- `Card > CardHeader > CardContent` layout from shadcn
- Native `<select>` uses `SELECT_CLASS` constant for consistent styling
- Error displayed as `<p className="text-sm text-red-600">{error}</p>`

**SELECT_CLASS constant** (copy from onboarding-wizard.tsx):
```typescript
const SELECT_CLASS = "flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50";
```

**Zod v4 schema** (from `src/lib/validations.ts`) — import `z` from `"zod"`, use `.optional().default("")` pattern.

**Drizzle schema** (from `src/lib/db/schema.ts`):
```typescript
uuid("id").defaultRandom().primaryKey()
timestamp("created_at", { withTimezone: true }).defaultNow().notNull()
.references(() => profiles.id, { onDelete: "cascade" })
```

**Relations** — always add both directions in the relations block at bottom of schema.ts.

**CATEGORY_LABELS** — defined in `src/components/deals/campaign-card.tsx`. Import or re-export from there rather than duplicating.

---

## IMPLEMENTATION PLAN

### Phase 1: Schema & Types

Extend the DB with `brandProfiles` table and add `createdByProfileId` to `brandCampaigns`. Update types and validations.

### Phase 2: API Layer

Four route files covering brand onboarding check/create, campaign CRUD, and applicant listing.

### Phase 3: UI — Onboarding & Campaign Creation

Brand onboarding wizard (2 steps) and campaign creation form.

### Phase 4: UI — Dashboard & Applicants

Campaign list dashboard and per-campaign applicants view.

---

## STEP-BY-STEP TASKS

### UPDATE `src/lib/db/schema.ts`

- **ADD** `brandProfiles` table after `dealApplications`:
  ```typescript
  export const brandProfiles = pgTable(
    "brand_profiles",
    {
      id: uuid("id").defaultRandom().primaryKey(),
      profileId: uuid("profile_id")
        .notNull()
        .unique()
        .references(() => profiles.id, { onDelete: "cascade" }),
      brandName: text("brand_name").notNull(),
      website: text("website").notNull().default(""),
      contactEmail: text("contact_email").notNull().default(""),
      description: text("description").notNull().default(""),
      productCategory: text("product_category").notNull().default(""),
      createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
      updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    },
    (t) => [uniqueIndex("idx_brand_profiles_profile_id").on(t.profileId)],
  );
  ```
- **ADD** `createdByProfileId` column to `brandCampaigns`:
  ```typescript
  createdByProfileId: uuid("created_by_profile_id").references(() => profiles.id, { onDelete: "set null" }),
  ```
  Place after `isActive`, before `createdAt`. This is nullable (no `.notNull()`) so existing seed rows remain valid.
- **ADD** relations for `brandProfiles`:
  ```typescript
  export const brandProfilesRelations = relations(brandProfiles, ({ one }) => ({
    profile: one(profiles, { fields: [brandProfiles.profileId], references: [profiles.id] }),
  }));
  ```
- **UPDATE** `brandCampaignsRelations` to include:
  ```typescript
  createdBy: one(profiles, { fields: [brandCampaigns.createdByProfileId], references: [profiles.id] }),
  ```
- **UPDATE** `profilesRelations` to include `brandProfile: one(brandProfiles)`.
- **VALIDATE**: `npx drizzle-kit push` — must complete with no errors

### UPDATE `src/lib/validations.ts`

- **ADD** `brandProfileSchema`:
  ```typescript
  export const brandProfileSchema = z.object({
    brandName: z.string().min(1, "Brand name is required").max(100),
    website: z.string().url("Must be a valid URL").or(z.literal("")).optional().default(""),
    contactEmail: z.string().email("Must be a valid email").or(z.literal("")).optional().default(""),
    description: z.string().max(500, "Description too long").optional().default(""),
    productCategory: z.string().min(1, "Category is required"),
  });
  ```
- **ADD** `PRODUCT_CATEGORIES` constant (used in both API validation and form):
  ```typescript
  export const PRODUCT_CATEGORIES = [
    "nutrition", "apparel", "equipment", "fitness",
    "health_wellness", "food_beverage", "local_business", "media",
  ] as const;
  export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number];
  ```
- **ADD** `campaignCreateSchema`:
  ```typescript
  export const campaignCreateSchema = z.object({
    campaignTitle: z.string().min(1, "Title is required").max(100),
    description: z.string().min(1, "Description is required").max(1000),
    productCategory: z.enum(PRODUCT_CATEGORIES, { message: "Invalid category" }),
    budgetRange: z.string().min(1, "Budget is required").max(50),
    geographyStates: z.string().min(1).default("ALL"),   // "ALL" or comma-separated state codes
    sportPreferences: z.string().min(1).default("ALL"),  // "ALL" or comma-separated sports
    divisionPreferences: z.string().min(1).default("ALL"), // "ALL" or comma-separated divisions
  });
  ```
- **VALIDATE**: `npx biome check src/lib/validations.ts`

### UPDATE `src/types/index.ts`

- **ADD** import for `brandProfiles` and export `BrandProfile` type:
  ```typescript
  import type { brandProfiles } from "@/lib/db/schema";
  export type BrandProfile = InferSelectModel<typeof brandProfiles>;
  ```
- **VALIDATE**: `npx tsc --noEmit`

### UPDATE `src/lib/rate-limit.ts`

- **ADD** `brandRateLimiter` export:
  ```typescript
  export const brandRateLimiter = createRateLimiter(30, 60_000);
  ```
- **VALIDATE**: `npx biome check src/lib/rate-limit.ts`

### CREATE `src/app/api/brand/onboarding/route.ts`

- **IMPLEMENT** GET — check if `brandProfiles` row exists for the current user's `profile.id`. Return `{ brandProfile: ... | null }`.
- **IMPLEMENT** POST — parse body with `brandProfileSchema`, insert into `brandProfiles`, return 201.
- **PATTERN**: Mirror `src/app/api/onboarding/route.ts` exactly — same rate limiter (`brandRateLimiter`), auth check, profile lookup, conflict check (409 if already onboarded), Zod parse, insert.
- **GOTCHA**: Brand profile is linked via `profiles.id` (UUID), NOT `profiles.userId` (text). Look up profile first.
- **VALIDATE**: `curl -X GET http://localhost:3000/api/brand/onboarding` → 401

### CREATE `src/app/api/brand/campaigns/route.ts`

- **IMPLEMENT** GET — require auth + brand profile. Return all `brandCampaigns` where `createdByProfileId = profile.id`, ordered by `createdAt` desc. Include count of applications per campaign using a subquery or separate query.
- **IMPLEMENT** POST — require auth + brand profile. Parse body with `campaignCreateSchema`. Insert into `brandCampaigns` with `createdByProfileId = profile.id`, `isActive = true`. Return 201.
- **RATE LIMIT**: Use `brandRateLimiter`.
- **VALIDATE**: `npx tsc --noEmit`

### CREATE `src/app/api/brand/campaigns/[id]/route.ts`

- **IMPLEMENT** PATCH — toggle `isActive` boolean. Verify campaign's `createdByProfileId === profile.id` before updating (ownership check). Body: `{ isActive: boolean }`.
- **IMPLEMENT** DELETE — soft-delete by setting `isActive = false` OR hard delete if preferred. Ownership check required. Return 204.
- **PATTERN**: Dynamic params from `src/app/api/deals/[id]/apply/route.ts` — `params: Promise<{ id: string }>`.
- **VALIDATE**: `npx tsc --noEmit`

### CREATE `src/app/api/brand/campaigns/[id]/applicants/route.ts`

- **IMPLEMENT** GET — require auth + brand profile. Verify campaign ownership. Query `dealApplications` joined with `profiles` and `athleteProfiles` where `campaignId = id`. Return list of applicants with their athlete data, matchScore, matchReasons, status.
- **QUERY PATTERN**:
  ```typescript
  const applicants = await db.query.dealApplications.findMany({
    where: eq(dealApplications.campaignId, id),
    with: {
      profile: { with: { athleteProfile: true } },
    },
  });
  ```
- **VALIDATE**: `npx tsc --noEmit`

### CREATE `src/app/(brand)/layout.tsx`

- **IMPLEMENT** brand portal layout with sticky header, nav links to `/brand/campaigns` and `/brand/campaigns/new`.
- **PATTERN**: Mirror `src/app/(dashboard)/layout.tsx` exactly — `export const dynamic = "force-dynamic"`, `auth.getSession()`, redirect to `/login` if unauthenticated.
- **NAV LINKS**: "My Campaigns" → `/brand/campaigns`, "Post Campaign" → `/brand/campaigns/new`.
- **VALIDATE**: Page renders without error at `/brand/campaigns`

### CREATE `src/components/brand/brand-onboarding-wizard.tsx`

- **IMPLEMENT** 2-step client wizard:
  - Step 1: Brand name (required), product category (required select), website (optional)
  - Step 2: Contact email (optional), description (optional textarea)
- **PATTERN**: Mirror `OnboardingWizard` — `useState` for step/fields/error/isLoading, `useEffect` to check existing brand profile and redirect to `/brand/campaigns` if exists, step progress dots, `Card > CardHeader > CardContent`, `SELECT_CLASS` for select, `Button` for navigation.
- **ON SUBMIT**: POST to `/api/brand/onboarding`, on success `router.push("/brand/campaigns")`.
- **VALIDATE**: Wizard renders and submits without TS errors

### CREATE `src/app/(brand)/brand/onboarding/page.tsx`

```typescript
import { BrandOnboardingWizard } from "@/components/brand/brand-onboarding-wizard";

export default function BrandOnboardingPage() {
  return (
    <div className="flex min-h-[calc(100vh-57px)] items-center justify-center px-4 py-12">
      <BrandOnboardingWizard />
    </div>
  );
}
```

### CREATE `src/components/brand/campaign-form.tsx`

- **IMPLEMENT** campaign creation form (client component):
  - Fields: campaignTitle (Input), description (Textarea), productCategory (select from `PRODUCT_CATEGORIES`), budgetRange (Input, e.g. "$500-$1,000/month"), geographyStates (multi-select or "ALL" toggle), sportPreferences (multi-select or "ALL" toggle), divisionPreferences (checkboxes or "ALL" toggle)
  - **Geography**: Radio "All States" vs "Specific States" — if specific, show a multi-select using `US_STATES` from `@/lib/sports-data`.
  - **Sports**: Radio "All Sports" vs "Specific Sports" — if specific, show checkboxes from `SPORTS`.
  - **Divisions**: Radio "All Divisions" vs "Specific" — checkboxes from `DIVISIONS`.
  - **ON SUBMIT**: POST to `/api/brand/campaigns`. On success, `router.push("/brand/campaigns")`.
- **IMPORTS**: `SPORTS`, `US_STATES` from `@/lib/sports-data`; `DIVISIONS`, `PRODUCT_CATEGORIES` from `@/lib/validations`; `Input`, `Button`, `Label`, `Textarea` from `@/components/ui/...`
- **GOTCHA**: Serialize multi-selects as comma-separated strings to match the `geographyStates`/`sportPreferences` DB columns (e.g., `"CA,TX,FL"` or `"ALL"`).

### CREATE `src/app/(brand)/brand/campaigns/new/page.tsx`

```typescript
import { CampaignForm } from "@/components/brand/campaign-form";

export default function NewCampaignPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 py-8">
      <div>
        <h1 className="text-2xl font-bold">Post a Campaign</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Describe your brand and what you're looking for in an athlete partner.
        </p>
      </div>
      <CampaignForm />
    </div>
  );
}
```

### CREATE `src/components/brand/campaign-list.tsx`

- **IMPLEMENT** client component receiving `campaigns: (BrandCampaign & { applicantCount: number })[]`
- Each campaign row: title, category badge, budget, active/inactive toggle (PATCH `/api/brand/campaigns/[id]`), "View Applicants" link → `/brand/campaigns/[id]/applicants`, applicant count badge.
- Empty state: "No campaigns yet. Post your first campaign →" link to `/brand/campaigns/new`.
- **PATTERN**: Card-based list similar to `contract-review-list.tsx` pattern.

### CREATE `src/app/(brand)/brand/campaigns/page.tsx`

- **IMPLEMENT** SSR page:
  1. `auth.getSession()` → redirect `/login` if unauthenticated
  2. Look up `profile` + `brandProfile` — redirect to `/brand/onboarding` if no brand profile
  3. Fetch campaigns with applicant counts via `db.query.brandCampaigns.findMany` with `where: eq(brandCampaigns.createdByProfileId, profile.id)` + separate counts query
  4. Render `<CampaignList campaigns={...} />`
- **PATTERN**: Mirror `src/app/(dashboard)/deals/page.tsx`

### CREATE `src/components/brand/applicant-card.tsx`

- **IMPLEMENT** client component showing an athlete applicant:
  - Athlete name (from `profile.displayName`), sport, school, division, state, social handles
  - Match score badge (reuse `SCORE_COLOR` logic from `campaign-card.tsx`)
  - Match reasons list (up to 3)
  - Status badge: "Pending" / "Accepted" / "Rejected"
  - Action buttons: "Accept" / "Reject" (PATCH to a new route or reuse campaign route)

### CREATE `src/app/(brand)/brand/campaigns/[id]/applicants/page.tsx`

- **IMPLEMENT** SSR page:
  1. Auth + brand profile check
  2. Verify campaign ownership
  3. Fetch applicants via `db.query.dealApplications.findMany` with `{ with: { profile: { with: { athleteProfile: true } } } }`
  4. Render list of `<ApplicantCard>` components
- **PATTERN**: `params: Promise<{ id: string }>` — await params before use (Next.js 15+ requirement)

### UPDATE `src/app/(dashboard)/layout.tsx`

- **ADD** "Brand Portal" nav link → `/brand/campaigns` so logged-in brands can navigate there from the athlete dashboard header.
- **GOTCHA**: This is optional — only add if it doesn't clutter the UI. Consider role-based rendering once roles are added.

---

## TESTING STRATEGY

### Unit Tests

- `src/lib/__tests__/brand-validations.test.ts` — test `brandProfileSchema` and `campaignCreateSchema` happy paths and edge cases (missing required fields, invalid category, invalid URL).
- **PATTERN**: Mirror `src/lib/__tests__/validations.test.ts`.

### Integration Tests (Manual)

1. Sign up as a new user → navigate to `/brand/onboarding` → complete 2-step wizard → redirected to `/brand/campaigns`
2. From `/brand/campaigns`, click "Post Campaign" → fill form with "ALL" targeting → submit → campaign appears in list
3. Post campaign with specific state (CA) and sport (Football) → verify in DB
4. From `/deals` page as an athlete matching the campaign → apply → navigate to `/brand/campaigns/[id]/applicants` → athlete appears

### Edge Cases

- Brand attempts to access `/brand/campaigns` without completing brand onboarding → redirect to `/brand/onboarding`
- Brand attempts to PATCH/DELETE a campaign they don't own → 403
- Brand posts campaign with no `createdByProfileId` (seed data) — doesn't appear in brand dashboard (expected)
- Athlete with `nilEligible: false` still can't apply to campaigns (existing hard filter — no change needed)

---

## VALIDATION COMMANDS

### Level 1: Schema Migration
```bash
npx drizzle-kit push
```

### Level 2: Type Check
```bash
npx tsc --noEmit
```

### Level 3: Lint
```bash
npx biome check src/
```

### Level 4: Unit Tests
```bash
npx vitest run src/lib/__tests__/brand-validations.test.ts
```

### Level 5: Full Test Suite
```bash
npm run test:run
```

### Level 6: Dev Server Smoke Test
```bash
npm run dev
# Then manually verify:
# GET  /brand/onboarding  → wizard renders
# POST /api/brand/onboarding → creates brand profile
# GET  /brand/campaigns   → redirects to onboarding if no brand profile, else shows list
# POST /api/brand/campaigns → creates campaign, appears in list
# GET  /brand/campaigns/[id]/applicants → shows applicants
```

---

## ACCEPTANCE CRITERIA

- [ ] Brand can sign up with existing auth and complete 2-step brand onboarding wizard
- [ ] Brand is redirected to `/brand/campaigns` after onboarding
- [ ] Brand can create a campaign with all targeting fields (geo, sport, division)
- [ ] Campaigns created by a brand appear only in that brand's dashboard
- [ ] Brand can toggle a campaign active/inactive
- [ ] Brand can view athletes who applied to each campaign with match scores
- [ ] Athletes can still apply to brand-created campaigns from the `/deals` page
- [ ] Schema migration (`drizzle-kit push`) completes without errors
- [ ] Existing seed campaigns (no `createdByProfileId`) remain unaffected
- [ ] All API routes return 401 for unauthenticated requests
- [ ] All API routes return 403/404 for cross-brand access attempts
- [ ] `npx tsc --noEmit` passes with zero errors
- [ ] `npx biome check src/` passes with zero errors
- [ ] Unit tests for schemas pass

---

## COMPLETION CHECKLIST

- [ ] `drizzle-kit push` ran successfully after schema changes
- [ ] All 4 API route files created and typed correctly
- [ ] Brand onboarding wizard navigates through 2 steps and submits
- [ ] Campaign form correctly serializes multi-selects to comma-separated strings
- [ ] Campaign list shows applicant counts
- [ ] Applicants page shows athlete details + match scores
- [ ] Existing athlete flow (`/deals`, `/contracts`) unaffected
- [ ] Full test suite passes

---

## NOTES

**No new auth roles needed for MVP**: Brand users use the same auth as athletes. The `brandProfiles` table is the discriminator — if a user has a `brandProfile`, they're a brand. Role-based routing can be layered on later.

**Existing seed data**: The 10 seed campaigns have `createdByProfileId = null`. They will NOT appear in any brand's dashboard (correct — they're platform-seeded). They continue to appear in athlete match feeds as before.

**`createdByProfileId` nullable**: Set as nullable (no `.notNull()`) specifically to preserve seed data compatibility. When filtering the brand dashboard, always filter `where: eq(brandCampaigns.createdByProfileId, profile.id)` — null rows are excluded automatically by Drizzle's equality filter.

**Multi-select serialization**: `geographyStates`, `sportPreferences`, `divisionPreferences` are stored as comma-separated strings (`"CA,TX"`) or `"ALL"`. The `passesHardFilters` function in `matching-agent.ts` already handles this format — no changes needed there.

**Confidence Score**: 9/10 — schema pattern is a direct mirror of existing athlete flow, all API patterns are established, UI wizard pattern is fully documented above.

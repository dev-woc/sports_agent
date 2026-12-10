# Feature: Combine Optimizer

The following plan should be complete, but validate documentation and codebase patterns before implementing.

Pay special attention to naming of existing utils, types, and models. Import from the right files.

## Feature Description

Combine Optimizer is a sport-specific performance benchmarking tool. Athletes input their measurables and combine metrics; Claude compares them against division-level averages (D1/D2/D3/NAIA/NJCAA/HS) and flags gaps, highlights strengths, and provides actionable recommendations. Results are persisted per athlete so they can track progress over time.

## User Story

As a college or high school athlete
I want to input my sport-specific performance metrics and receive AI-powered benchmarking against division averages
So that I can understand where I stand relative to my peers and identify what to improve to compete at the next level

## Problem Statement

Athletes have no easy way to understand how their physical measurables compare to their division or the next division up. Scouts and coaches use combine data to make recruitment decisions, but athletes only find out they're undersized or slow when they're passed over — not early enough to improve.

## Solution Statement

A form-driven flow where the athlete selects their sport (pre-filled from onboarding profile), inputs their combine metrics, and Claude returns a structured benchmarking report: per-metric grade, gap to division average, and specific training recommendations. Results are saved per-athlete for progress tracking.

## Feature Metadata

**Feature Type**: New Capability
**Estimated Complexity**: Medium
**Primary Systems Affected**: DB schema, AI agents, API routes, dashboard pages, nav
**Dependencies**: `@anthropic-ai/sdk` (already installed), Drizzle ORM (already installed)

---

## CONTEXT REFERENCES

### Relevant Codebase Files — READ THESE BEFORE IMPLEMENTING

- `src/lib/ai/contract-agent.ts` — **Primary pattern to mirror**: zodOutputFormat, client init, system prompt, async export function, typed return
- `src/lib/ai/matching-agent.ts` — Secondary AI agent pattern; shows how to use DB queries + Claude together
- `src/app/api/contracts/route.ts` — **Primary API route pattern**: dynamic export, rate limiter, auth check, profile lookup, JSON insert + returning
- `src/app/(dashboard)/contracts/page.tsx` — **Primary page pattern**: SSR auth, DB query, two child components
- `src/app/(dashboard)/layout.tsx` — Nav links live here; add "Combine" link
- `src/lib/db/schema.ts` — Schema patterns: uuid PK, timestamps with withTimezone, cascade FK, indexes. Must add `combineResults` table here
- `src/lib/rate-limit.ts` — `createRateLimiter(n, windowMs)`. Add `combineRateLimiter` here.
- `src/lib/validations.ts` — Zod v4 schemas. Add `combineMetricsSchema` here.
- `src/lib/sports-data.ts` — `SPORTS_AND_POSITIONS` map and `SPORTS` array; use to drive dynamic metric fields
- `src/types/index.ts` — `InferSelectModel<typeof table>` types; add `CombineResult` here
- `src/lib/__tests__/contract-agent.test.ts` — **Test pattern to mirror**: vi.mock anthropic, describe/it/expect, test happy path + error path
- `src/components/contracts/contract-upload-form.tsx` — Client component form pattern: useState, fetch POST, router.push on success
- `src/components/deals/match-feed.tsx` — Empty state + onboarding gate pattern for athlete-gated features

### New Files to Create

- `src/lib/combine-benchmarks.ts` — Static benchmark data per sport/division; fed into AI prompt
- `src/lib/ai/combine-agent.ts` — Claude agent: CombineAnalysisSchema + analyzeMetrics()
- `src/app/api/combine/route.ts` — POST (run analysis + persist) and GET (fetch history)
- `src/app/(dashboard)/combine/page.tsx` — SSR page: auth + profile + history fetch
- `src/app/(dashboard)/combine/[id]/page.tsx` — Result detail page
- `src/components/combine/combine-input-form.tsx` — Client form, dynamic fields by sport
- `src/components/combine/combine-result-card.tsx` — Displays metric grades and recommendations
- `src/components/combine/combine-history-list.tsx` — List of past sessions (mirrors contract-review-list)
- `src/lib/__tests__/combine-agent.test.ts` — Unit tests for the AI agent

### Relevant Documentation — READ BEFORE IMPLEMENTING

- `@anthropic-ai/sdk` zodOutputFormat pattern: already in use at `src/lib/ai/contract-agent.ts:3` — mirror exactly
- Drizzle `pgTable` / `relations` pattern: `src/lib/db/schema.ts:1-170` — all new table definitions go in the same file
- Zod v4 syntax (project uses Zod 4): `src/lib/validations.ts` — note `z.enum(ARRAY)` not `z.enum(...ARRAY)`

### Patterns to Follow

**AI Agent Pattern** (from `contract-agent.ts`):
```typescript
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";

const client = new Anthropic(); // reads ANTHROPIC_API_KEY from env

const OutputSchema = z.object({ ... });
export type OutputType = z.infer<typeof OutputSchema>;

const SYSTEM_PROMPT = `...`;

export async function agentFunction(input: {...}): Promise<OutputType> {
  const response = await client.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 4096,
    system: SYSTEM_PROMPT,
    output_config: { format: zodOutputFormat(OutputSchema) },
    messages: [{ role: "user", content: [{ type: "text", text: `...` }] }],
  });
  const parsed = (response as { parsed_output?: OutputType }).parsed_output;
  if (!parsed) throw new Error("Claude returned no structured output");
  return parsed;
}
```

**API Route Pattern** (from `contracts/route.ts`):
```typescript
export const dynamic = "force-dynamic"; // MUST be first line

import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/server";
import { db } from "@/lib/db";
import { combineRateLimiter } from "@/lib/rate-limit";

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for") ?? "anonymous";
  const { success } = combineRateLimiter.check(ip);
  if (!success) return NextResponse.json({ error: "Too many requests" }, { status: 429 });

  const { data: session } = await auth.getSession();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const profile = await db.query.profiles.findFirst({
    where: eq(profiles.userId, session.user.id),
  });
  if (!profile) return NextResponse.json({ error: "Profile not found" }, { status: 404 });

  // ... business logic ...

  const [result] = await db.insert(combineResults).values({...}).returning();
  return NextResponse.json({ result: { ...result, analysis } }, { status: 201 });
}
```

**SSR Page Pattern** (from `contracts/page.tsx`):
```typescript
export const dynamic = "force-dynamic";

export default async function CombinePage() {
  const { data: session } = await auth.getSession();
  if (!session?.user) redirect("/login");

  const profile = await db.query.profiles.findFirst({ ... });
  const athleteProfile = profile ? await db.query.athleteProfiles.findFirst({ ... }) : null;
  const history = profile ? await db.query.combineResults.findMany({ ... }) : [];

  return (
    <div className="mx-auto max-w-3xl space-y-8 px-4 py-8">
      ...
    </div>
  );
}
```

**Schema Pattern** (from `schema.ts`):
```typescript
export const combineResults = pgTable("combine_results", {
  id: uuid("id").defaultRandom().primaryKey(),
  profileId: uuid("profile_id").notNull().references(() => profiles.id, { onDelete: "cascade" }),
  sport: text("sport").notNull(),
  division: text("division").notNull(),
  position: text("position").notNull().default(""),
  metricsJson: text("metrics_json").notNull().default("{}"),
  analysisJson: text("analysis_json").notNull().default("{}"),
  overallScore: integer("overall_score").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [index("idx_combine_results_profile_id").on(t.profileId)]);
```

**Naming Conventions**:
- Files: kebab-case (`combine-agent.ts`, `combine-input-form.tsx`)
- Exports: camelCase functions, PascalCase components/types
- DB columns: camelCase in Drizzle (`profileId`), snake_case in Postgres (`profile_id`)
- Zod schemas: camelCase (`combineMetricsSchema`)

**Error Handling**: Wrap AI calls in try/catch, return `{ error: "...", status: 500 }` — no re-throws to client

**Zod v4 GOTCHA**: This project uses Zod 4 (`"zod": "^4.3.6"`). Syntax differences from v3:
- Use `z.string().optional()` not `z.optional(z.string())`
- `z.enum(CONST_ARRAY)` still works the same way

---

## IMPLEMENTATION PLAN

### Phase 1: Foundation — Data Layer

Define the DB schema, types, validations, and benchmark data.

**Tasks:**
- Add `combineResults` table to schema.ts with relations
- Add `CombineResult` type to types/index.ts
- Add `combineMetricsSchema` + `COMBINE_METRICS_BY_SPORT` to validations.ts
- Add `combineRateLimiter` to rate-limit.ts
- Create `src/lib/combine-benchmarks.ts` with static benchmark data
- Run `npx drizzle-kit push` to apply schema to Neon DB

### Phase 2: Core Implementation — AI Agent

Build the Claude-powered analysis engine.

**Tasks:**
- Create `src/lib/ai/combine-agent.ts` with `CombineAnalysisSchema` and `analyzeMetrics()`
- Write unit tests in `src/lib/__tests__/combine-agent.test.ts`

### Phase 3: API Layer

Build the REST endpoints.

**Tasks:**
- Create `src/app/api/combine/route.ts` with GET + POST handlers
- POST: validate input → call AI agent → insert DB → return result
- GET: return athlete's past results (paginated, latest first)
- Add `[id]` route at `src/app/api/combine/[id]/route.ts` for single result

### Phase 4: UI Layer

Build the page, form, and result display components.

**Tasks:**
- Create `src/components/combine/combine-input-form.tsx` — dynamic fields by sport
- Create `src/components/combine/combine-result-card.tsx` — per-metric grades + recommendations
- Create `src/components/combine/combine-history-list.tsx` — past sessions list
- Create `src/app/(dashboard)/combine/page.tsx` — SSR page with form + history
- Create `src/app/(dashboard)/combine/[id]/page.tsx` — detail view for past result
- Update `src/app/(dashboard)/layout.tsx` — add "Combine" nav link

---

## STEP-BY-STEP TASKS

### Task 1: UPDATE `src/lib/db/schema.ts` — Add combineResults table

- **ADD** after the `brandProfiles` table definition:
```typescript
export const combineResults = pgTable(
  "combine_results",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    profileId: uuid("profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    sport: text("sport").notNull(),
    division: text("division").notNull(),
    position: text("position").notNull().default(""),
    metricsJson: text("metrics_json").notNull().default("{}"),
    analysisJson: text("analysis_json").notNull().default("{}"),
    overallScore: integer("overall_score").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("idx_combine_results_profile_id").on(t.profileId)],
);
```
- **ADD** `combineResultsRelations` after the `dealApplicationsRelations`:
```typescript
export const combineResultsRelations = relations(combineResults, ({ one }) => ({
  profile: one(profiles, { fields: [combineResults.profileId], references: [profiles.id] }),
}));
```
- **UPDATE** `profilesRelations` to include `combineResults: many(combineResults)` in the `many` destructure
- **PATTERN**: `src/lib/db/schema.ts:56-114` (contractReviews + dealApplications table pattern)
- **VALIDATE**: `npx drizzle-kit push` (confirm no errors, table created in Neon)

---

### Task 2: UPDATE `src/types/index.ts` — Add CombineResult type

- **ADD** `combineResults` to the import from `@/lib/db/schema`
- **ADD** `export type CombineResult = InferSelectModel<typeof combineResults>;`
- **PATTERN**: `src/types/index.ts:1-16`
- **VALIDATE**: `npx tsc --noEmit`

---

### Task 3: UPDATE `src/lib/rate-limit.ts` — Add combineRateLimiter

- **ADD** at bottom:
```typescript
export const combineRateLimiter = createRateLimiter(10, 60_000);
```
- **PATTERN**: `src/lib/rate-limit.ts:29-33`
- **VALIDATE**: `npx tsc --noEmit`

---

### Task 4: UPDATE `src/lib/validations.ts` — Add combine schemas

- **ADD** the COMBINE_METRICS_BY_SPORT constant defining which metrics each sport uses:

```typescript
// Keys are metric identifiers, values are display labels and units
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
    { key: "primaryEvent", label: "Primary Event", unit: "event", placeholder: "100m, High Jump, Shot Put, etc." },
    { key: "personalRecord", label: "Personal Record", unit: "time/dist", placeholder: "10.85 or 6.8m" },
    { key: "secondaryEvent", label: "Secondary Event (optional)", unit: "event", placeholder: "" },
    { key: "secondaryPR", label: "Secondary PR (optional)", unit: "time/dist", placeholder: "" },
    { key: "height", label: "Height", unit: "in", placeholder: "72" },
    { key: "weight", label: "Weight", unit: "lbs", placeholder: "165" },
  ],
  Swimming: [
    { key: "primaryStroke", label: "Primary Stroke/Event", unit: "event", placeholder: "100 Freestyle, 200 Butterfly, etc." },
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

// Fallback for sports not in the map above
export const DEFAULT_COMBINE_METRICS: CombineMetricField[] = [
  { key: "height", label: "Height", unit: "in", placeholder: "70" },
  { key: "weight", label: "Weight", unit: "lbs", placeholder: "175" },
  { key: "fortyYardDash", label: "40-Yard Dash", unit: "sec", placeholder: "4.8" },
  { key: "verticalJump", label: "Vertical Jump", unit: "in", placeholder: "28" },
];

export const combineSubmitSchema = z.object({
  sport: z.string().min(1, "Sport is required"),
  division: z.enum(DIVISIONS, { message: "Invalid division" }),
  position: z.string().optional().default(""),
  metrics: z.record(z.string(), z.string()),
});
```
- **IMPORTS**: `z` is already imported; import `DIVISIONS` from within the same file (it's already defined there)
- **GOTCHA**: `DIVISIONS` is defined in the same `validations.ts` file — reference it directly, don't re-import
- **VALIDATE**: `npx tsc --noEmit`

---

### Task 5: CREATE `src/lib/combine-benchmarks.ts` — Benchmark data for AI prompt

```typescript
// Division benchmark data embedded into the AI system prompt.
// Values are typical ranges for each division level.
// Claude uses these as context for benchmarking athlete metrics.

export const COMBINE_BENCHMARK_CONTEXT = `
## Division Benchmark Reference

### Football (NFL Combine / College Averages)
| Metric | D1 Elite | D1 Avg | D2 | D3/NAIA | HS Elite |
|--------|----------|--------|-----|---------|----------|
| 40-Yard Dash (QB) | <4.55 | 4.65 | 4.75 | 4.90 | 4.90 |
| 40-Yard Dash (WR/CB) | <4.40 | 4.45 | 4.55 | 4.65 | 4.65 |
| 40-Yard Dash (RB) | <4.45 | 4.52 | 4.60 | 4.72 | 4.72 |
| 40-Yard Dash (OL/DL) | <4.80 | 5.05 | 5.20 | 5.40 | 5.35 |
| Vertical Jump | >36" | 33" | 31" | 28" | 30" |
| Broad Jump | >130" | 122" | 116" | 108" | 112" |
| Bench Press (225) | >25 reps | 20 reps | 17 reps | 14 reps | 15 reps |
| 20-Yard Shuttle | <4.10 | 4.25 | 4.35 | 4.50 | 4.45 |
| 3-Cone | <6.70 | 6.90 | 7.10 | 7.35 | 7.20 |

### Men's Basketball (NBA Combine / College Averages)
| Metric | NBA-Level | D1 Elite | D1 Avg | D2 | D3/NAIA |
|--------|-----------|----------|--------|-----|---------|
| Standing Vertical | >30" | 28" | 26" | 24" | 22" |
| Max Vertical | >37" | 34" | 31" | 28" | 25" |
| Lane Agility | <10.5s | 10.8s | 11.2s | 11.6s | 12.0s |
| 3/4 Court Sprint | <3.0s | 3.1s | 3.2s | 3.4s | 3.6s |

### Women's Basketball
| Metric | WNBA-Level | D1 Elite | D1 Avg | D2 | D3/NAIA |
|--------|-----------|----------|--------|-----|---------|
| Standing Vertical | >26" | 24" | 22" | 20" | 18" |
| Max Vertical | >32" | 29" | 27" | 24" | 22" |
| Lane Agility | <11.0s | 11.4s | 11.8s | 12.2s | 12.8s |

### Baseball (MLB Scout / College Averages)
| Metric | MLB-Level | D1 Elite | D1 Avg | D2 | D3/NAIA |
|--------|-----------|----------|--------|-----|---------|
| 60-Yard Dash | <6.5s | 6.6s | 6.85s | 7.1s | 7.4s |
| Exit Velocity (OF) | >105 mph | 95 mph | 88 mph | 82 mph | 76 mph |
| Exit Velocity (IF) | >100 mph | 90 mph | 84 mph | 78 mph | 72 mph |
| Arm Velocity (OF) | >92 mph | 87 mph | 82 mph | 75 mph | 68 mph |
| Pop Time (C) | <1.90s | 1.95s | 2.0s | 2.1s | 2.2s |

### Softball (NPF / College Averages)
| Metric | Elite | D1 Avg | D2 | D3/NAIA |
|--------|-------|--------|-----|---------|
| 60-Yard Dash | <7.0s | 7.2s | 7.5s | 7.8s |
| Exit Velocity | >78 mph | 72 mph | 66 mph | 60 mph |
| Pitch Velocity | >67 mph | 63 mph | 58 mph | 53 mph |

### Soccer (MLS / College Averages)
| Metric | Pro-Level | D1 Elite | D1 Avg | D2 | D3/NAIA |
|--------|-----------|----------|--------|-----|---------|
| 40m Sprint | <4.8s | 5.0s | 5.2s | 5.4s | 5.7s |
| Yo-Yo Test | Level 21+ | Level 20 | Level 18 | Level 16 | Level 14 |
| T-Agility | <8.5s | 9.2s | 9.6s | 10.0s | 10.5s |

### Track & Field
Compare to NCAA qualifying standards and state championship averages for the specific event.
Use USATF Junior/Senior standards as benchmarks where relevant.

### Swimming
Compare to NCAA B-cut (D2/D3 invitation) and A-cut (D1 invitation) standards for the specific event.

### Wrestling
Evaluate relative strength (bench / body weight ratio >1.3x is excellent for D1; squat / body weight >2.0x excellent).
Cardio capacity and weight management are key differentiators at the D1 level.

### Volleyball
| Metric | Pro-Level | D1 Elite | D1 Avg | D2 | D3/NAIA |
|--------|-----------|----------|--------|-----|---------|
| Block Jump Reach | 122"+ | 118" | 114" | 110" | 106" |
| Attack Jump Reach | 124"+ | 120" | 116" | 112" | 108" |
| Approach Vertical | 28"+ | 24" | 22" | 20" | 18" |
`;
```
- **VALIDATE**: `npx tsc --noEmit`

---

### Task 6: CREATE `src/lib/ai/combine-agent.ts` — Claude AI agent

```typescript
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import { COMBINE_BENCHMARK_CONTEXT } from "@/lib/combine-benchmarks";

const client = new Anthropic();

const MetricGradeSchema = z.object({
  metricKey: z.string(),
  metricLabel: z.string(),
  athleteValue: z.string(),
  divisionAverage: z.string().describe("Typical value for the athlete's division"),
  nextLevelTarget: z.string().describe("Target to compete at the next division level up"),
  grade: z.enum(["elite", "above_average", "average", "below_average", "needs_work"]),
  gap: z.string().describe("Specific gap vs division average, e.g. '+0.15 sec on 40-yard dash'"),
  recommendation: z.string().describe("1-2 sentence specific training recommendation"),
});

const CombineAnalysisSchema = z.object({
  overallScore: z.number().int().min(0).max(100).describe("Overall combine score 0-100 vs division peers"),
  overallGrade: z.enum(["elite", "above_average", "average", "below_average", "needs_work"]),
  summary: z.string().describe("2-3 sentence plain-English summary of the athlete's combine profile"),
  strengths: z.array(z.string()).describe("Top 1-3 standout metrics"),
  priorityGaps: z.array(z.string()).describe("Top 1-3 most impactful areas to improve"),
  metricGrades: z.array(MetricGradeSchema),
  nextLevelReadiness: z.string().describe("Assessment of readiness to compete at the next division level"),
});

export type CombineAnalysis = z.infer<typeof CombineAnalysisSchema>;
export type MetricGrade = z.infer<typeof MetricGradeSchema>;

const SYSTEM_PROMPT = `You are Combine Optimizer, an expert sports performance analyst for college and high school athletes. Your job is to benchmark athlete combine metrics against division averages and provide actionable improvement guidance.

${COMBINE_BENCHMARK_CONTEXT}

Guidelines:
- Be honest and specific. An athlete needs accurate feedback to improve.
- Grade relative to the athlete's stated division (D1 = held to D1 standard, HS = held to high school standard).
- For "nextLevelTarget", always give the next division up (HS → D3 → D2 → D1 → Pro).
- For Track & Field and Swimming, use the event name to find the right benchmark standard.
- Recommendations should be concrete: name specific training protocols, not generic advice.
- Overall score: 75+ = above average, 50-74 = average, below 50 = needs significant development.
- Return structured JSON only.`;

export async function analyzeMetrics(input: {
  sport: string;
  division: string;
  position: string;
  metrics: Record<string, string>;
}): Promise<CombineAnalysis> {
  const metricsText = Object.entries(input.metrics)
    .filter(([, v]) => v.trim() !== "")
    .map(([k, v]) => `  ${k}: ${v}`)
    .join("\n");

  const userText = `Sport: ${input.sport}
Division: ${input.division}
Position: ${input.position || "N/A"}

Athlete Metrics:
${metricsText}

Benchmark this athlete's combine profile and provide grades and recommendations for each metric.`;

  const response = await client.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 4096,
    system: SYSTEM_PROMPT,
    output_config: { format: zodOutputFormat(CombineAnalysisSchema) },
    messages: [{ role: "user", content: [{ type: "text", text: userText }] }],
  });

  const parsed = (response as { parsed_output?: CombineAnalysis }).parsed_output;
  if (!parsed) throw new Error("Claude returned no structured output");
  return parsed;
}
```
- **PATTERN**: `src/lib/ai/contract-agent.ts:1-103` — mirror exactly
- **VALIDATE**: `npx tsc --noEmit`

---

### Task 7: CREATE `src/lib/__tests__/combine-agent.test.ts` — Unit tests

```typescript
import { describe, expect, it, vi } from "vitest";

vi.mock("@anthropic-ai/sdk", () => {
  const mockCreate = vi.fn().mockResolvedValue({
    parsed_output: {
      overallScore: 72,
      overallGrade: "average",
      summary: "Solid athlete with above-average speed but needs strength development.",
      strengths: ["40-yard dash", "agility"],
      priorityGaps: ["bench press", "vertical jump"],
      metricGrades: [
        {
          metricKey: "fortyYardDash",
          metricLabel: "40-Yard Dash",
          athleteValue: "4.55 sec",
          divisionAverage: "4.65 sec",
          nextLevelTarget: "4.45 sec",
          grade: "above_average",
          gap: "0.10 sec faster than D2 average",
          recommendation: "Maintain speed work with weekly sprint sessions at 95% effort.",
        },
      ],
      nextLevelReadiness: "Ready to compete at D1 level with strength improvements.",
    },
  });
  return {
    default: class {
      messages = { create: mockCreate };
    },
  };
});

// Import AFTER mock is set up
import { analyzeMetrics } from "../ai/combine-agent";

describe("analyzeMetrics", () => {
  it("returns structured analysis with metric grades", async () => {
    const result = await analyzeMetrics({
      sport: "Football",
      division: "D2",
      position: "WR",
      metrics: { fortyYardDash: "4.55", verticalJump: "30" },
    });
    expect(result.overallScore).toBe(72);
    expect(result.overallGrade).toBe("average");
    expect(result.metricGrades).toHaveLength(1);
    expect(result.metricGrades[0].grade).toBe("above_average");
    expect(result.strengths).toContain("40-yard dash");
  });

  it("throws when Claude returns no parsed output", async () => {
    const { default: Anthropic } = await import("@anthropic-ai/sdk");
    // biome-ignore lint/suspicious/noExplicitAny: test override
    (Anthropic as any).prototype.messages = {
      create: vi.fn().mockResolvedValue({ parsed_output: undefined }),
    };
    // Re-require to pick up new mock — just test that error propagates
    await expect(
      analyzeMetrics({ sport: "Football", division: "D1", position: "QB", metrics: {} }),
    ).rejects.toThrow();
  });
});
```
- **PATTERN**: `src/lib/__tests__/contract-agent.test.ts:1-45`
- **VALIDATE**: `npx vitest run src/lib/__tests__/combine-agent.test.ts`

---

### Task 8: CREATE `src/app/api/combine/route.ts` — API endpoints

```typescript
export const dynamic = "force-dynamic";

import { desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { analyzeMetrics } from "@/lib/ai/combine-agent";
import { auth } from "@/lib/auth/server";
import { db } from "@/lib/db";
import { combineResults, profiles } from "@/lib/db/schema";
import { combineRateLimiter } from "@/lib/rate-limit";
import { combineSubmitSchema } from "@/lib/validations";

export async function GET(request: Request) {
  const ip = request.headers.get("x-forwarded-for") ?? "anonymous";
  const { success } = combineRateLimiter.check(ip);
  if (!success) return NextResponse.json({ error: "Too many requests" }, { status: 429 });

  const { data: session } = await auth.getSession();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const profile = await db.query.profiles.findFirst({
    where: eq(profiles.userId, session.user.id),
  });
  if (!profile) return NextResponse.json({ results: [] });

  const results = await db.query.combineResults.findMany({
    where: eq(combineResults.profileId, profile.id),
    orderBy: [desc(combineResults.createdAt)],
    columns: { analysisJson: false, metricsJson: false },
  });

  return NextResponse.json({ results });
}

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for") ?? "anonymous";
  const { success } = combineRateLimiter.check(ip);
  if (!success) return NextResponse.json({ error: "Too many requests" }, { status: 429 });

  const { data: session } = await auth.getSession();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const profile = await db.query.profiles.findFirst({
    where: eq(profiles.userId, session.user.id),
  });
  if (!profile) return NextResponse.json({ error: "Profile not found" }, { status: 404 });

  let body: z.infer<typeof combineSubmitSchema>;
  try {
    body = combineSubmitSchema.parse(await request.json());
  } catch {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  // Require at least one non-empty metric
  const filledMetrics = Object.entries(body.metrics).filter(([, v]) => v.trim() !== "");
  if (filledMetrics.length === 0) {
    return NextResponse.json({ error: "Enter at least one metric" }, { status: 400 });
  }

  let analysis: Awaited<ReturnType<typeof analyzeMetrics>>;
  try {
    analysis = await analyzeMetrics({
      sport: body.sport,
      division: body.division,
      position: body.position ?? "",
      metrics: body.metrics,
    });
  } catch (err) {
    console.error("[combine-optimizer] AI analysis failed:", err);
    return NextResponse.json({ error: "Analysis failed. Please try again." }, { status: 500 });
  }

  const [result] = await db
    .insert(combineResults)
    .values({
      profileId: profile.id,
      sport: body.sport,
      division: body.division,
      position: body.position ?? "",
      metricsJson: JSON.stringify(body.metrics),
      analysisJson: JSON.stringify(analysis),
      overallScore: analysis.overallScore,
    })
    .returning();

  return NextResponse.json({ result: { ...result, analysis } }, { status: 201 });
}
```
- **PATTERN**: `src/app/api/contracts/route.ts:1-96`
- **VALIDATE**: `npx tsc --noEmit`

---

### Task 9: CREATE `src/app/api/combine/[id]/route.ts` — Single result endpoint

```typescript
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
```
- **PATTERN**: `src/app/api/contracts/[id]/route.ts` — mirror the params pattern (Next.js 16 uses async params)
- **GOTCHA**: Next.js 16 App Router — `params` is a `Promise<{id: string}>`, must `await params`
- **VALIDATE**: `npx tsc --noEmit`

---

### Task 10: CREATE `src/components/combine/combine-input-form.tsx` — Client form

```typescript
"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  COMBINE_METRICS_BY_SPORT,
  DEFAULT_COMBINE_METRICS,
  type CombineMetricField,
} from "@/lib/validations";
import type { AthleteProfile } from "@/types";

export function CombineInputForm({ athleteProfile }: { athleteProfile: AthleteProfile }) {
  const router = useRouter();
  const [metrics, setMetrics] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const metricFields: CombineMetricField[] =
    COMBINE_METRICS_BY_SPORT[athleteProfile.sport] ?? DEFAULT_COMBINE_METRICS;

  function setMetric(key: string, value: string) {
    setMetrics((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const filledCount = Object.values(metrics).filter((v) => v.trim() !== "").length;
    if (filledCount === 0) {
      setError("Enter at least one metric to analyze.");
      return;
    }
    setLoading(true);
    setError(null);

    const res = await fetch("/api/combine", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sport: athleteProfile.sport,
        division: athleteProfile.division,
        position: athleteProfile.position,
        metrics,
      }),
    });

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Something went wrong.");
      setLoading(false);
      return;
    }

    const { result } = await res.json();
    router.push(`/combine/${result.id}`);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 rounded-xl border bg-card p-6">
      <div className="space-y-1">
        <p className="text-sm text-muted-foreground">
          Sport: <span className="font-medium text-foreground">{athleteProfile.sport}</span> ·
          Division: <span className="font-medium text-foreground">{athleteProfile.division}</span>
          {athleteProfile.position && (
            <> · Position: <span className="font-medium text-foreground">{athleteProfile.position}</span></>
          )}
        </p>
        <p className="text-xs text-muted-foreground">Enter the metrics you have. Leave others blank.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {metricFields.map((field) => (
          <div key={field.key} className="space-y-1">
            <Label htmlFor={field.key}>
              {field.label}
              {field.unit && (
                <span className="ml-1 text-xs text-muted-foreground">({field.unit})</span>
              )}
            </Label>
            <Input
              id={field.key}
              type="text"
              placeholder={field.placeholder}
              value={metrics[field.key] ?? ""}
              onChange={(e) => setMetric(field.key, e.target.value)}
            />
          </div>
        ))}
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <Button type="submit" disabled={loading} className="w-full">
        {loading ? "Analyzing..." : "Run Combine Analysis"}
      </Button>
    </form>
  );
}
```
- **PATTERN**: `src/components/contracts/contract-upload-form.tsx`
- **VALIDATE**: `npx tsc --noEmit`

---

### Task 11: CREATE `src/components/combine/combine-result-card.tsx` — Result display

```typescript
import type { CombineAnalysis, MetricGrade } from "@/lib/ai/combine-agent";

const GRADE_COLORS: Record<string, string> = {
  elite: "text-green-600 bg-green-50",
  above_average: "text-blue-600 bg-blue-50",
  average: "text-yellow-600 bg-yellow-50",
  below_average: "text-orange-600 bg-orange-50",
  needs_work: "text-red-600 bg-red-50",
};

const GRADE_LABELS: Record<string, string> = {
  elite: "Elite",
  above_average: "Above Avg",
  average: "Average",
  below_average: "Below Avg",
  needs_work: "Needs Work",
};

function GradeBadge({ grade }: { grade: string }) {
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${GRADE_COLORS[grade] ?? "text-gray-600 bg-gray-50"}`}>
      {GRADE_LABELS[grade] ?? grade}
    </span>
  );
}

function MetricRow({ metric }: { metric: MetricGrade }) {
  return (
    <div className="rounded-lg border bg-background p-4 space-y-2">
      <div className="flex items-center justify-between">
        <span className="font-medium text-sm">{metric.metricLabel}</span>
        <GradeBadge grade={metric.grade} />
      </div>
      <div className="grid grid-cols-3 gap-2 text-xs text-muted-foreground">
        <div>
          <div className="font-medium text-foreground">{metric.athleteValue}</div>
          <div>Your value</div>
        </div>
        <div>
          <div className="font-medium text-foreground">{metric.divisionAverage}</div>
          <div>Div. avg</div>
        </div>
        <div>
          <div className="font-medium text-foreground">{metric.nextLevelTarget}</div>
          <div>Next level</div>
        </div>
      </div>
      {metric.gap && (
        <p className="text-xs text-muted-foreground border-t pt-2">{metric.gap}</p>
      )}
      <p className="text-xs">{metric.recommendation}</p>
    </div>
  );
}

export function CombineResultCard({ analysis }: { analysis: CombineAnalysis }) {
  return (
    <div className="space-y-6">
      {/* Header score */}
      <div className="rounded-xl border bg-card p-6">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-xl font-bold">Combine Score: {analysis.overallScore}/100</h2>
            <GradeBadge grade={analysis.overallGrade} />
          </div>
        </div>
        <p className="mt-3 text-sm text-muted-foreground">{analysis.summary}</p>

        {analysis.strengths.length > 0 && (
          <div className="mt-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1">
              Strengths
            </p>
            <ul className="space-y-1">
              {analysis.strengths.map((s) => (
                <li key={s} className="text-sm flex items-center gap-2">
                  <span className="text-green-500">✓</span> {s}
                </li>
              ))}
            </ul>
          </div>
        )}

        {analysis.priorityGaps.length > 0 && (
          <div className="mt-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1">
              Priority Improvements
            </p>
            <ul className="space-y-1">
              {analysis.priorityGaps.map((g) => (
                <li key={g} className="text-sm flex items-center gap-2">
                  <span className="text-orange-500">↑</span> {g}
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-4 rounded-lg bg-muted/50 p-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1">
            Next Level Readiness
          </p>
          <p className="text-sm">{analysis.nextLevelReadiness}</p>
        </div>
      </div>

      {/* Per-metric breakdown */}
      {analysis.metricGrades.length > 0 && (
        <div>
          <h3 className="font-semibold mb-3">Metric Breakdown</h3>
          <div className="space-y-3">
            {analysis.metricGrades.map((m) => (
              <MetricRow key={m.metricKey} metric={m} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
```
- **VALIDATE**: `npx tsc --noEmit`

---

### Task 12: CREATE `src/components/combine/combine-history-list.tsx` — Past sessions

```typescript
import Link from "next/link";
import type { CombineResult } from "@/types";

const GRADE_COLORS: Record<number, string> = {};

function scoreColor(score: number): string {
  if (score >= 75) return "text-green-600";
  if (score >= 50) return "text-yellow-600";
  return "text-red-600";
}

export function CombineHistoryList({ results }: { results: CombineResult[] }) {
  if (results.length === 0) return null;

  return (
    <div>
      <h2 className="text-lg font-semibold mb-3">Past Sessions</h2>
      <div className="space-y-2">
        {results.map((result) => (
          <Link
            key={result.id}
            href={`/combine/${result.id}`}
            className="flex items-center justify-between rounded-lg border bg-card p-4 transition-colors hover:bg-muted/50"
          >
            <div>
              <p className="font-medium text-sm">
                {result.sport} · {result.division}
                {result.position && ` · ${result.position}`}
              </p>
              <p className="text-xs text-muted-foreground">
                {new Date(result.createdAt).toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })}
              </p>
            </div>
            <div className={`text-xl font-bold ${scoreColor(result.overallScore)}`}>
              {result.overallScore}
              <span className="text-xs text-muted-foreground font-normal">/100</span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
```
- **PATTERN**: `src/components/contracts/contract-review-list.tsx`
- **VALIDATE**: `npx tsc --noEmit`

---

### Task 13: CREATE `src/app/(dashboard)/combine/page.tsx` — Main combine page

```typescript
export const dynamic = "force-dynamic";

import { desc, eq } from "drizzle-orm";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CombineHistoryList } from "@/components/combine/combine-history-list";
import { CombineInputForm } from "@/components/combine/combine-input-form";
import { auth } from "@/lib/auth/server";
import { db } from "@/lib/db";
import { athleteProfiles, combineResults, profiles } from "@/lib/db/schema";

export default async function CombinePage() {
  const { data: session } = await auth.getSession();
  if (!session?.user) redirect("/login");

  const profile = await db.query.profiles.findFirst({
    where: eq(profiles.userId, session.user.id),
  });

  const athleteProfile = profile
    ? await db.query.athleteProfiles.findFirst({
        where: eq(athleteProfiles.profileId, profile.id),
      })
    : null;

  const history =
    profile
      ? await db.query.combineResults.findMany({
          where: eq(combineResults.profileId, profile.id),
          columns: { analysisJson: false, metricsJson: false },
          orderBy: [desc(combineResults.createdAt)],
        })
      : [];

  return (
    <div className="mx-auto max-w-3xl space-y-8 px-4 py-8">
      <div>
        <h1 className="text-2xl font-bold">Combine Optimizer</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Enter your measurables to see how you stack up against your division and what it takes to
          compete at the next level.
        </p>
      </div>

      {!athleteProfile ? (
        <div className="rounded-xl border bg-card p-8 text-center">
          <h2 className="text-lg font-semibold">Complete your athlete profile first</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            We use your sport and division from your profile to benchmark your metrics.
          </p>
          <Link
            href="/onboarding"
            className="mt-4 inline-block rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
          >
            Complete Profile
          </Link>
        </div>
      ) : (
        <CombineInputForm athleteProfile={athleteProfile} />
      )}

      <CombineHistoryList results={history} />
    </div>
  );
}
```
- **PATTERN**: `src/app/(dashboard)/contracts/page.tsx:1-39`
- **VALIDATE**: `npx tsc --noEmit`

---

### Task 14: CREATE `src/app/(dashboard)/combine/[id]/page.tsx` — Result detail page

```typescript
export const dynamic = "force-dynamic";

import { and, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import Link from "next/link";
import { CombineResultCard } from "@/components/combine/combine-result-card";
import type { CombineAnalysis } from "@/lib/ai/combine-agent";
import { auth } from "@/lib/auth/server";
import { db } from "@/lib/db";
import { combineResults, profiles } from "@/lib/db/schema";

export default async function CombineResultPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { data: session } = await auth.getSession();
  if (!session?.user) redirect("/login");

  const { id } = await params;

  const profile = await db.query.profiles.findFirst({
    where: eq(profiles.userId, session.user.id),
  });
  if (!profile) redirect("/combine");

  const result = await db.query.combineResults.findFirst({
    where: and(eq(combineResults.id, id), eq(combineResults.profileId, profile.id)),
  });
  if (!result) redirect("/combine");

  const analysis: CombineAnalysis = JSON.parse(result.analysisJson);

  return (
    <div className="mx-auto max-w-3xl space-y-8 px-4 py-8">
      <div className="flex items-center gap-3">
        <Link
          href="/combine"
          className="text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          ← Back
        </Link>
        <div>
          <h1 className="text-2xl font-bold">Combine Analysis</h1>
          <p className="text-sm text-muted-foreground">
            {result.sport} · {result.division}
            {result.position && ` · ${result.position}`} ·{" "}
            {new Date(result.createdAt).toLocaleDateString("en-US", {
              month: "long",
              day: "numeric",
              year: "numeric",
            })}
          </p>
        </div>
      </div>

      <CombineResultCard analysis={analysis} />
    </div>
  );
}
```
- **PATTERN**: `src/app/(dashboard)/contracts/[id]/page.tsx`
- **GOTCHA**: `params` is async in Next.js 16 — must `await params`
- **VALIDATE**: `npx tsc --noEmit`

---

### Task 15: UPDATE `src/app/(dashboard)/layout.tsx` — Add Combine nav link

- **ADD** "Combine Optimizer" link after "NIL Deals" in the nav:
```tsx
<Link href="/combine" className="font-medium transition-colors hover:text-primary">
  Combine
</Link>
```
- **PATTERN**: `src/app/(dashboard)/layout.tsx:25-33`
- **VALIDATE**: Visual check — nav shows "Contract Guard · NIL Deals · Combine · Brand Portal"

---

### Task 16: RUN DB migration

- **EXECUTE**: `npx drizzle-kit push`
- **VALIDATE**: Confirm `combine_results` table created with all columns and index

---

## TESTING STRATEGY

### Unit Tests

**Framework**: Vitest (already configured at `vitest.config.mts`)
**Pattern**: Mock `@anthropic-ai/sdk` with `vi.mock`, test exported agent function in isolation

```
src/lib/__tests__/combine-agent.test.ts
```

Test cases:
- Happy path: returns valid `CombineAnalysis` with correct score and metric grades
- Error path: throws when `parsed_output` is undefined
- Filters empty metrics (doesn't pass blank fields to Claude)

### Integration Tests

Manual via curl after `npm run dev`:
```bash
# Requires auth cookie — use browser DevTools to get session cookie, then:
curl -X POST http://localhost:3000/api/combine \
  -H "Content-Type: application/json" \
  -H "Cookie: __Secure-neon-auth.session_token=<token>" \
  -d '{"sport":"Football","division":"D2","position":"WR","metrics":{"fortyYardDash":"4.55","verticalJump":"30"}}'
```

### Edge Cases

- Athlete with no matching sport in `COMBINE_METRICS_BY_SPORT` → falls back to `DEFAULT_COMBINE_METRICS`
- All metric fields blank → client-side validation error, no API call
- Only 1 metric filled → valid, Claude benchmarks what it has
- Track & Field event with text PR value (e.g., "10.85") → Claude handles units contextually
- Non-athlete user (brand account) → no `athleteProfile`, shows onboarding gate

---

## VALIDATION COMMANDS

### Level 1: Type Check
```bash
npx tsc --noEmit
```

### Level 2: Lint
```bash
npx biome check .
```

### Level 3: Unit Tests
```bash
npx vitest run src/lib/__tests__/combine-agent.test.ts
```

### Level 4: Full Test Suite
```bash
npm run test:run
```

### Level 5: DB Migration
```bash
npx drizzle-kit push
```

### Level 6: Dev Server Smoke Test
```bash
npm run dev
# Navigate to http://localhost:3000/combine
# Verify: page loads, form renders with sport-specific fields, back button works
```

---

## ACCEPTANCE CRITERIA

- [ ] Combine Optimizer page accessible at `/combine` in the dashboard nav
- [ ] Form shows sport-specific metric fields based on athlete's onboarding profile
- [ ] Athletes without a profile see an onboarding gate (not a broken form)
- [ ] Submitting metrics calls Claude and returns a structured report
- [ ] Report displays: overall score/grade, strengths, priority gaps, per-metric grades with division averages and next-level targets
- [ ] Result is persisted to `combine_results` table and appears in history list
- [ ] History links navigate to `/combine/[id]` detail page
- [ ] Rate limiter enforced at 10 requests/minute per IP
- [ ] `npx tsc --noEmit` passes with zero errors
- [ ] `npx biome check .` passes with zero errors
- [ ] `npx vitest run` passes all tests including new combine-agent tests
- [ ] `npx drizzle-kit push` confirms `combine_results` table is created

---

## COMPLETION CHECKLIST

- [ ] Tasks 1–16 completed in order
- [ ] Each task validated immediately after completion
- [ ] DB migration applied successfully
- [ ] All validation commands pass
- [ ] Manual smoke test on dev server
- [ ] All acceptance criteria met

---

## NOTES

**Benchmark data approach**: Benchmarks are embedded in the system prompt rather than stored in a separate database table. This is the right MVP tradeoff — Claude already has strong sports combine knowledge; the embedded table anchors it to specific division averages without requiring a complex benchmarks management system.

**Metrics flexibility**: For Track & Field and Swimming, athletes enter their event name as a text field alongside their PR. Claude interprets the event context correctly (e.g., "100 Freestyle: 47.50" vs "100m Hurdles: 13.8"). This is better than trying to enumerate every event variant in a dropdown.

**No streaming**: Unlike a chat interface, combine analysis returns as a single structured response. No streaming needed — the form shows a loading state while the `analyzeMetrics()` call completes (~3–8 seconds).

**Future**: When Stripe billing is added, combine runs can be gated (e.g., 3/month free, unlimited Pro).

**Confidence Score: 8.5/10** — All patterns are direct mirrors of existing working code. The main risk is the dynamic metric form (sport-specific fields) which requires careful TypeScript typing of the `COMBINE_METRICS_BY_SPORT` map, but the schema is simple and well-defined.

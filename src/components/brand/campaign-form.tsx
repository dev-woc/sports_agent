"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { SPORTS, US_STATES } from "@/lib/sports-data";
import { DIVISIONS, PRODUCT_CATEGORIES } from "@/lib/validations";

const SELECT_CLASS =
	"flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50";

const CATEGORY_LABELS: Record<string, string> = {
	nutrition: "Nutrition",
	apparel: "Apparel",
	equipment: "Equipment",
	fitness: "Fitness",
	health_wellness: "Health & Wellness",
	food_beverage: "Food & Beverage",
	local_business: "Local Business",
	media: "Media",
};

export function CampaignForm() {
	const router = useRouter();
	const [campaignTitle, setCampaignTitle] = useState("");
	const [description, setDescription] = useState("");
	const [productCategory, setProductCategory] = useState("");
	const [budgetRange, setBudgetRange] = useState("");
	const [geoAll, setGeoAll] = useState(true);
	const [selectedStates, setSelectedStates] = useState<string[]>([]);
	const [sportsAll, setSportsAll] = useState(true);
	const [selectedSports, setSelectedSports] = useState<string[]>([]);
	const [divisionsAll, setDivisionsAll] = useState(true);
	const [selectedDivisions, setSelectedDivisions] = useState<string[]>([]);
	const [error, setError] = useState<string | null>(null);
	const [isLoading, setIsLoading] = useState(false);

	function toggleState(code: string) {
		setSelectedStates((prev) =>
			prev.includes(code) ? prev.filter((s) => s !== code) : [...prev, code],
		);
	}

	function toggleSport(sport: string) {
		setSelectedSports((prev) =>
			prev.includes(sport) ? prev.filter((s) => s !== sport) : [...prev, sport],
		);
	}

	function toggleDivision(div: string) {
		setSelectedDivisions((prev) =>
			prev.includes(div) ? prev.filter((d) => d !== div) : [...prev, div],
		);
	}

	async function handleSubmit(e: React.FormEvent) {
		e.preventDefault();
		if (!campaignTitle.trim()) {
			setError("Campaign title is required");
			return;
		}
		if (!description.trim()) {
			setError("Description is required");
			return;
		}
		if (!productCategory) {
			setError("Product category is required");
			return;
		}
		if (!budgetRange.trim()) {
			setError("Budget range is required");
			return;
		}
		if (!geoAll && selectedStates.length === 0) {
			setError("Select at least one state or choose All States");
			return;
		}
		if (!sportsAll && selectedSports.length === 0) {
			setError("Select at least one sport or choose All Sports");
			return;
		}
		if (!divisionsAll && selectedDivisions.length === 0) {
			setError("Select at least one division or choose All Divisions");
			return;
		}

		setIsLoading(true);
		setError(null);

		try {
			const res = await fetch("/api/brand/campaigns", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					campaignTitle: campaignTitle.trim(),
					description: description.trim(),
					productCategory,
					budgetRange: budgetRange.trim(),
					geographyStates: geoAll ? "ALL" : selectedStates.join(","),
					sportPreferences: sportsAll ? "ALL" : selectedSports.join(","),
					divisionPreferences: divisionsAll ? "ALL" : selectedDivisions.join(","),
				}),
			});
			if (!res.ok) {
				const data = await res.json();
				setError(data.error ?? "Something went wrong. Please try again.");
				return;
			}
			router.push("/brand/campaigns");
		} catch {
			setError("Network error. Please try again.");
		} finally {
			setIsLoading(false);
		}
	}

	return (
		<form onSubmit={handleSubmit} className="space-y-8">
			{/* Basic info */}
			<div className="space-y-4">
				<div className="space-y-2">
					<Label>Campaign Title</Label>
					<Input
						value={campaignTitle}
						onChange={(e) => setCampaignTitle(e.target.value)}
						placeholder="e.g. Campus Brand Ambassador"
					/>
				</div>
				<div className="space-y-2">
					<Label>Description</Label>
					<Textarea
						value={description}
						onChange={(e) => setDescription(e.target.value)}
						placeholder="Describe the campaign, what you're asking athletes to do, and any requirements..."
						rows={4}
						maxLength={1000}
					/>
					<p className="text-xs text-muted-foreground text-right">{description.length}/1000</p>
				</div>
				<div className="space-y-2">
					<Label>Product Category</Label>
					<select
						className={SELECT_CLASS}
						value={productCategory}
						onChange={(e) => setProductCategory(e.target.value)}
					>
						<option value="">Select category...</option>
						{PRODUCT_CATEGORIES.map((cat) => (
							<option key={cat} value={cat}>
								{CATEGORY_LABELS[cat] ?? cat}
							</option>
						))}
					</select>
				</div>
				<div className="space-y-2">
					<Label>Budget Range</Label>
					<Input
						value={budgetRange}
						onChange={(e) => setBudgetRange(e.target.value)}
						placeholder="e.g. $500-$1,000/month"
					/>
				</div>
			</div>

			{/* Geography targeting */}
			<div className="space-y-3">
				<Label>Geography</Label>
				<div className="flex gap-4">
					<label className="flex items-center gap-2 text-sm cursor-pointer">
						<input
							type="radio"
							checked={geoAll}
							onChange={() => setGeoAll(true)}
							className="accent-primary"
						/>
						All States
					</label>
					<label className="flex items-center gap-2 text-sm cursor-pointer">
						<input
							type="radio"
							checked={!geoAll}
							onChange={() => setGeoAll(false)}
							className="accent-primary"
						/>
						Specific States
					</label>
				</div>
				{!geoAll && (
					<div className="max-h-48 overflow-y-auto rounded-md border p-3 grid grid-cols-2 gap-1.5 sm:grid-cols-3">
						{US_STATES.map((s) => (
							<label key={s.code} className="flex items-center gap-2 text-sm cursor-pointer">
								<input
									type="checkbox"
									checked={selectedStates.includes(s.code)}
									onChange={() => toggleState(s.code)}
									className="accent-primary"
								/>
								{s.name}
							</label>
						))}
					</div>
				)}
			</div>

			{/* Sport targeting */}
			<div className="space-y-3">
				<Label>Sports</Label>
				<div className="flex gap-4">
					<label className="flex items-center gap-2 text-sm cursor-pointer">
						<input
							type="radio"
							checked={sportsAll}
							onChange={() => setSportsAll(true)}
							className="accent-primary"
						/>
						All Sports
					</label>
					<label className="flex items-center gap-2 text-sm cursor-pointer">
						<input
							type="radio"
							checked={!sportsAll}
							onChange={() => setSportsAll(false)}
							className="accent-primary"
						/>
						Specific Sports
					</label>
				</div>
				{!sportsAll && (
					<div className="max-h-48 overflow-y-auto rounded-md border p-3 grid grid-cols-2 gap-1.5">
						{SPORTS.map((sport) => (
							<label key={sport} className="flex items-center gap-2 text-sm cursor-pointer">
								<input
									type="checkbox"
									checked={selectedSports.includes(sport)}
									onChange={() => toggleSport(sport)}
									className="accent-primary"
								/>
								{sport}
							</label>
						))}
					</div>
				)}
			</div>

			{/* Division targeting */}
			<div className="space-y-3">
				<Label>Divisions</Label>
				<div className="flex gap-4">
					<label className="flex items-center gap-2 text-sm cursor-pointer">
						<input
							type="radio"
							checked={divisionsAll}
							onChange={() => setDivisionsAll(true)}
							className="accent-primary"
						/>
						All Divisions
					</label>
					<label className="flex items-center gap-2 text-sm cursor-pointer">
						<input
							type="radio"
							checked={!divisionsAll}
							onChange={() => setDivisionsAll(false)}
							className="accent-primary"
						/>
						Specific Divisions
					</label>
				</div>
				{!divisionsAll && (
					<div className="flex flex-wrap gap-3 rounded-md border p-3">
						{DIVISIONS.map((div) => (
							<label key={div} className="flex items-center gap-2 text-sm cursor-pointer">
								<input
									type="checkbox"
									checked={selectedDivisions.includes(div)}
									onChange={() => toggleDivision(div)}
									className="accent-primary"
								/>
								{div}
							</label>
						))}
					</div>
				)}
			</div>

			{error && <p className="text-sm text-red-600">{error}</p>}

			<Button type="submit" className="w-full" disabled={isLoading}>
				{isLoading ? "Posting..." : "Post Campaign"}
			</Button>
		</form>
	);
}

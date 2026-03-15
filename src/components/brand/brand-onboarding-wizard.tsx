"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { PRODUCT_CATEGORIES } from "@/lib/validations";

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

export function BrandOnboardingWizard() {
	const router = useRouter();
	const [step, setStep] = useState(1);
	const [brandName, setBrandName] = useState("");
	const [productCategory, setProductCategory] = useState("");
	const [website, setWebsite] = useState("");
	const [contactEmail, setContactEmail] = useState("");
	const [description, setDescription] = useState("");
	const [error, setError] = useState<string | null>(null);
	const [isLoading, setIsLoading] = useState(false);

	useEffect(() => {
		fetch("/api/brand/onboarding")
			.then((r) => r.json())
			.then((data) => {
				if (data.brandProfile) router.push("/brand/campaigns");
			})
			.catch(() => {});
	}, [router]);

	function handleNextFromStep1() {
		if (!brandName.trim()) {
			setError("Brand name is required");
			return;
		}
		if (!productCategory) {
			setError("Please select a product category");
			return;
		}
		setError(null);
		setStep(2);
	}

	async function handleFinish(e: React.FormEvent) {
		e.preventDefault();
		setIsLoading(true);
		setError(null);
		try {
			const res = await fetch("/api/brand/onboarding", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					brandName: brandName.trim(),
					productCategory,
					website: website.trim(),
					contactEmail: contactEmail.trim(),
					description: description.trim(),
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

	const stepTitles = ["Tell us about your brand", "Contact & details"];
	const stepDescriptions = [
		"We'll use this to match you with the right athletes.",
		"Optional — helps athletes know who they're working with.",
	];

	return (
		<Card className="w-full max-w-lg">
			<CardHeader>
				<div className="flex gap-2 justify-center mb-2">
					{[1, 2].map((s) => (
						<div
							key={s}
							className={`h-2 w-8 rounded-full transition-colors ${s <= step ? "bg-primary" : "bg-muted"}`}
						/>
					))}
				</div>
				<p className="text-xs font-medium text-muted-foreground text-center tracking-wide uppercase">
					Step {step} of 2
				</p>
				<CardTitle className="text-2xl">{stepTitles[step - 1]}</CardTitle>
				<CardDescription>{stepDescriptions[step - 1]}</CardDescription>
			</CardHeader>
			<CardContent>
				{step === 1 && (
					<div className="space-y-6">
						<div className="space-y-2">
							<Label>Brand Name</Label>
							<Input
								value={brandName}
								onChange={(e) => setBrandName(e.target.value)}
								placeholder="e.g. ProFit Nutrition"
							/>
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
							<Label>Website (optional)</Label>
							<Input
								value={website}
								onChange={(e) => setWebsite(e.target.value)}
								placeholder="https://yourbrand.com"
								type="url"
							/>
						</div>
						{error && <p className="text-sm text-red-600">{error}</p>}
						<Button className="w-full" onClick={handleNextFromStep1}>
							Next
						</Button>
					</div>
				)}

				{step === 2 && (
					<form onSubmit={handleFinish} className="space-y-6">
						<div className="space-y-2">
							<Label>Contact Email (optional)</Label>
							<Input
								value={contactEmail}
								onChange={(e) => setContactEmail(e.target.value)}
								placeholder="partnerships@yourbrand.com"
								type="email"
							/>
						</div>
						<div className="space-y-2">
							<Label>Brand Description (optional)</Label>
							<Textarea
								value={description}
								onChange={(e) => setDescription(e.target.value)}
								placeholder="Tell athletes what your brand is about and what you're looking for..."
								rows={4}
								maxLength={500}
							/>
							<p className="text-xs text-muted-foreground text-right">{description.length}/500</p>
						</div>
						{error && <p className="text-sm text-red-600">{error}</p>}
						<div className="flex gap-2">
							<Button
								type="button"
								variant="outline"
								className="w-full"
								onClick={() => {
									setError(null);
									setStep(1);
								}}
							>
								Back
							</Button>
							<Button type="submit" className="w-full" disabled={isLoading}>
								{isLoading ? "Saving..." : "Finish"}
							</Button>
						</div>
					</form>
				)}
			</CardContent>
		</Card>
	);
}

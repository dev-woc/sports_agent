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

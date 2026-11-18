import type { Metadata } from "next";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { many } from "@/lib/db";
import { NewListingForm } from "@/components/new-listing-form";

export const metadata: Metadata = { title: "Post new scrap" };
export const dynamic = "force-dynamic";

export default async function NewListingPage() {
  const user = await requireRole("user");
  const rates = await many<{ category: string; rate_per_kg: number }>(
    "SELECT category, rate_per_kg FROM material_rates",
  );

  return (
    <div className="space-y-6">
      <div>
        <Link href="/my-listings" className="text-sm font-medium text-stone-500 hover:text-stone-800">
          ← My scrap
        </Link>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-stone-900">Post new scrap</h1>
        <p className="mt-1 text-sm text-stone-600">
          The more accurate the details, the better the bids you&apos;ll get.
        </p>
      </div>

      <NewListingForm rates={rates} defaultCity={user.city} defaultAddress={user.address} />
    </div>
  );
}

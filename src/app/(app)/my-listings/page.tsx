import type { Metadata } from "next";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { many } from "@/lib/db";
import { inr, kg, timeAgo } from "@/lib/format";
import { categoryMeta } from "@/lib/categories";
import { ListingStatus } from "@/components/status";
import { EmptyState } from "@/components/ui";

export const metadata: Metadata = { title: "My scrap" };
export const dynamic = "force-dynamic";

type Row = {
  id: number;
  title: string;
  category: string;
  weight_kg: number;
  status: string;
  created_at: string;
  image: string | null;
  bids: number;
  best_bid: number | null;
  agreed_amount: number | null;
};

const FILTERS = [
  { key: "all", label: "All" },
  { key: "open", label: "Accepting bids" },
  { key: "assigned", label: "Scheduled" },
  { key: "completed", label: "Completed" },
] as const;

export default async function MyListingsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const user = await requireRole("user");
  const { status } = await searchParams;
  const filter = FILTERS.some((f) => f.key === status) ? (status as string) : "all";

  const rows = await many<Row>(
    `SELECT l.id, l.title, l.category, l.weight_kg, l.status, l.created_at, l.image, l.agreed_amount,
            (SELECT COUNT(*) FROM bids b WHERE b.listing_id = l.id AND b.status = 'pending') AS bids,
            (SELECT MAX(amount) FROM bids b WHERE b.listing_id = l.id AND b.status <> 'withdrawn') AS best_bid
     FROM listings l
     WHERE l.seller_id = ? ${filter === "all" ? "" : "AND l.status = ?"}
     ORDER BY l.created_at DESC`,
    filter === "all" ? [user.id] : [user.id, filter],
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-stone-900">My scrap</h1>
          <p className="mt-1 text-sm text-stone-600">
            {rows.length} listing{rows.length === 1 ? "" : "s"} · everything you&apos;ve put up for sale
          </p>
        </div>
        <Link href="/my-listings/new" className="btn-primary">Post new scrap</Link>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {FILTERS.map((f) => (
          <Link
            key={f.key}
            href={f.key === "all" ? "/my-listings" : `/my-listings?status=${f.key}`}
            className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition ${
              filter === f.key
                ? "bg-stone-900 text-white"
                : "border border-stone-200 bg-white text-stone-600 hover:border-stone-300"
            }`}
          >
            {f.label}
          </Link>
        ))}
      </div>

      {rows.length === 0 ? (
        <EmptyState
          emoji="♻️"
          title={filter === "all" ? "You haven't posted any scrap yet" : "Nothing here"}
          description="Post a listing and kabadiwalas in your city will start bidding."
          action={<Link href="/my-listings/new" className="btn-primary">Post your first listing</Link>}
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {rows.map((l) => {
            const meta = categoryMeta(l.category);
            return (
              <Link
                key={l.id}
                href={`/my-listings/${l.id}`}
                className="card group overflow-hidden transition hover:border-brand-300"
              >
                <div className="flex gap-4 p-4">
                  {l.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={l.image} alt="" className="size-16 shrink-0 rounded-xl object-cover" />
                  ) : (
                    <span className="grid size-16 shrink-0 place-items-center rounded-xl bg-stone-100 text-2xl">
                      {meta.emoji}
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="line-clamp-2 font-semibold text-stone-900 group-hover:text-brand-700">
                        {l.title}
                      </p>
                      <ListingStatus status={l.status} />
                    </div>
                    <p className="mt-1 text-xs text-stone-500">
                      {meta.label} · {kg(Number(l.weight_kg))} · {timeAgo(l.created_at)}
                    </p>
                    <p className="mt-2 text-sm">
                      {l.status === "open" ? (
                        Number(l.bids) > 0 ? (
                          <span className="font-semibold text-brand-700">
                            {l.bids} bid{Number(l.bids) === 1 ? "" : "s"} waiting
                            {l.best_bid != null && <span className="font-normal text-stone-500"> · best {inr(Number(l.best_bid))}</span>}
                          </span>
                        ) : (
                          <span className="text-stone-500">Waiting for the first bid…</span>
                        )
                      ) : l.status === "assigned" ? (
                        <span className="text-amber-700">Pickup scheduled · {inr(Number(l.agreed_amount ?? 0))}</span>
                      ) : l.status === "completed" ? (
                        <span className="text-stone-600">Sold for {inr(Number(l.agreed_amount ?? 0))}</span>
                      ) : (
                        <span className="text-stone-400">Cancelled</span>
                      )}
                    </p>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

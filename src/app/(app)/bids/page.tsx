import type { Metadata } from "next";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { many } from "@/lib/db";
import { inr, kg, timeAgo } from "@/lib/format";
import { categoryMeta } from "@/lib/categories";
import { BidStatus, ListingStatus } from "@/components/status";
import { EmptyState } from "@/components/ui";
import { withdrawBidAction } from "@/app/actions/bids";
import { SubmitButton } from "@/components/submit-button";

export const metadata: Metadata = { title: "My bids" };
export const dynamic = "force-dynamic";

type Row = {
  id: number;
  amount: number;
  status: string;
  message: string | null;
  created_at: string;
  listing_id: number;
  listing_status: string;
  title: string;
  category: string;
  weight_kg: number;
  city: string;
  seller_name: string;
  agreed_amount: number | null;
};

export default async function BidsPage() {
  const user = await requireRole("kabadiwala");

  const bids = await many<Row>(
    `SELECT b.id, b.amount, b.status, b.message, b.created_at,
            l.id AS listing_id, l.status AS listing_status, l.title, l.category,
            l.weight_kg, l.city, l.agreed_amount, u.name AS seller_name
     FROM bids b
     JOIN listings l ON l.id = b.listing_id
     JOIN users u ON u.id = l.seller_id
     WHERE b.buyer_id = ?
     ORDER BY CASE b.status WHEN 'accepted' THEN 0 WHEN 'pending' THEN 1 ELSE 2 END, b.created_at DESC`,
    [user.id],
  );

  const won = bids.filter((b) => b.status === "accepted");
  const pending = bids.filter((b) => b.status === "pending");
  const closed = bids.filter((b) => b.status === "rejected" || b.status === "withdrawn");

  return (
    <div className="space-y-7">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-stone-900">My bids</h1>
        <p className="mt-1 text-sm text-stone-600">
          {pending.length} pending · {won.length} accepted · {closed.length} closed
        </p>
      </div>

      {won.length > 0 && (
        <section>
          <h2 className="mb-3 font-semibold text-stone-900">Won pickups</h2>
          <div className="space-y-2.5">
            {won.map((b) => {
              const meta = categoryMeta(b.category);
              return (
                <div key={b.id} className="card flex flex-wrap items-center gap-3 border-brand-300 p-4">
                  <span className="grid size-10 place-items-center rounded-xl bg-brand-50 text-lg">{meta.emoji}</span>
                  <div className="min-w-0 flex-1">
                    <Link href={`/market/${b.listing_id}`} className="font-semibold text-stone-900 hover:text-brand-700">
                      {b.title}
                    </Link>
                    <p className="text-xs text-stone-500">
                      {meta.label} · {kg(Number(b.weight_kg))} · {b.city} · seller {b.seller_name}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-stone-900">{inr(Number(b.amount))}</span>
                    <ListingStatus status={b.listing_status} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <section>
        <h2 className="mb-3 font-semibold text-stone-900">Pending bids</h2>
        {pending.length === 0 ? (
          <EmptyState
            emoji="🤝"
            title="No pending bids"
            description="Browse the marketplace and place your first bid of the day."
            action={<Link href="/market" className="btn-primary">Go to marketplace</Link>}
          />
        ) : (
          <div className="card divide-y divide-stone-100">
            {pending.map((b) => {
              const meta = categoryMeta(b.category);
              return (
                <div key={b.id} className="flex flex-wrap items-center gap-3 p-4">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-stone-100 text-lg">{meta.emoji}</span>
                  <div className="min-w-0 flex-1">
                    <Link href={`/market/${b.listing_id}`} className="font-medium text-stone-900 hover:text-brand-700">
                      {b.title}
                    </Link>
                    <p className="text-xs text-stone-500">
                      {kg(Number(b.weight_kg))} · {b.city} · bid {timeAgo(b.created_at)}
                    </p>
                  </div>
                  <span className="font-semibold text-stone-900">{inr(Number(b.amount))}</span>
                  <BidStatus status={b.status} />
                  <form action={withdrawBidAction}>
                    <input type="hidden" name="bid_id" value={b.id} />
                    <SubmitButton className="btn-ghost px-3 py-1.5 text-xs" pendingText="…">
                      Withdraw
                    </SubmitButton>
                  </form>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {closed.length > 0 && (
        <section>
          <h2 className="mb-3 font-semibold text-stone-900">Closed</h2>
          <div className="card divide-y divide-stone-100">
            {closed.map((b) => (
              <div key={b.id} className="flex items-center justify-between gap-3 p-4 text-sm">
                <div className="min-w-0">
                  <p className="truncate text-stone-700">{b.title}</p>
                  <p className="text-xs text-stone-500">{inr(Number(b.amount))} · {timeAgo(b.created_at)}</p>
                </div>
                <BidStatus status={b.status} />
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

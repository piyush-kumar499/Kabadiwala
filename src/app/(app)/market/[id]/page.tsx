import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { many, one } from "@/lib/db";
import { inr, kg, timeAgo } from "@/lib/format";
import { categoryMeta } from "@/lib/categories";
import { ListingStatus } from "@/components/status";
import { BidForm } from "@/components/bid-form";
import { Avatar } from "@/components/ui";

export const dynamic = "force-dynamic";

type Listing = {
  id: number;
  seller_id: number;
  title: string;
  category: string;
  description: string | null;
  weight_kg: number;
  expected_price: number | null;
  address: string;
  city: string;
  pincode: string | null;
  pickup_notes: string | null;
  image: string | null;
  status: string;
  accepted_bid_id: number | null;
  buyer_id: number | null;
  agreed_amount: number | null;
  created_at: string;
  seller_name: string;
  seller_phone: string | null;
};

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const listing = await one<{ title: string }>("SELECT title FROM listings WHERE id = ?", [Number(id)]);
  return { title: listing?.title ?? "Listing" };
}

export default async function MarketListingPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireRole("kabadiwala");
  const { id } = await params;
  const listingId = Number(id);
  if (!Number.isFinite(listingId)) notFound();

  const listing = await one<Listing>(
    `SELECT l.*, u.name AS seller_name, u.phone AS seller_phone
     FROM listings l JOIN users u ON u.id = l.seller_id
     WHERE l.id = ?`,
    [listingId],
  );
  if (!listing) notFound();

  const [myBid, bidCount, rateRow] = await Promise.all([
    one<{ id: number; amount: number; status: string; message: string | null }>(
      "SELECT id, amount, status, message FROM bids WHERE listing_id = ? AND buyer_id = ?",
      [listingId, user.id],
    ),
    one<{ n: number; best: number | null }>(
      `SELECT COUNT(*) AS n, MAX(amount) AS best FROM bids
       WHERE listing_id = ? AND status <> 'withdrawn'`,
      [listingId],
    ),
    one<{ rate_per_kg: number }>("SELECT rate_per_kg FROM material_rates WHERE category = ?", [listing.category]),
  ]);

  const meta = categoryMeta(listing.category);
  const isMine = listing.buyer_id === user.id;
  const isOwner = listing.seller_id === user.id;
  const rate = Number(rateRow?.rate_per_kg ?? 0);

  const canBid = listing.status === "open" && !isOwner && user.verified;
  const disabledReason = isOwner
    ? "This is your own listing."
    : !user.verified
      ? "Your account is pending verification, so bidding is disabled."
      : "This listing is no longer accepting bids.";

  const showAddress = isMine && listing.status !== "open";

  return (
    <div className="space-y-6">
      <Link href="/market" className="text-sm font-medium text-stone-500 hover:text-stone-800">
        ← Marketplace
      </Link>

      <div className="grid gap-5 lg:grid-cols-[1.3fr_0.7fr] lg:items-start">
        <div className="card overflow-hidden">
          {listing.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={listing.image} alt="" className="h-72 w-full object-cover" />
          ) : (
            <div className="grid h-48 place-items-center bg-gradient-to-br from-brand-50 to-sand-100 text-6xl">
              {meta.emoji}
            </div>
          )}
          <div className="p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h1 className="text-xl font-bold tracking-tight text-stone-900">{listing.title}</h1>
                <p className="mt-1 text-sm text-stone-500">
                  {meta.emoji} {meta.label} · posted {timeAgo(listing.created_at)}
                </p>
              </div>
              <ListingStatus status={listing.status} />
            </div>

            {listing.description && (
              <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-stone-700">{listing.description}</p>
            )}

            <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-stone-100 pt-4 text-sm sm:grid-cols-4">
              <div>
                <dt className="text-xs uppercase tracking-wide text-stone-500">Weight</dt>
                <dd className="mt-0.5 font-semibold text-stone-900">{kg(Number(listing.weight_kg))}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-stone-500">Expected</dt>
                <dd className="mt-0.5 font-semibold text-stone-900">
                  {listing.expected_price ? inr(Number(listing.expected_price)) : "Open"}
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-stone-500">Bids</dt>
                <dd className="mt-0.5 font-semibold text-stone-900">{Number(bidCount?.n ?? 0)}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-stone-500">Market rate</dt>
                <dd className="mt-0.5 font-semibold text-brand-700">{inr(rate)}/kg</dd>
              </div>
            </dl>

            <div className="mt-5 border-t border-stone-100 pt-4 text-sm">
              <p className="text-xs uppercase tracking-wide text-stone-500">Pickup area</p>
              {showAddress ? (
                <>
                  <p className="mt-1 text-stone-800">
                    {listing.address}, {listing.city}
                    {listing.pincode ? ` – ${listing.pincode}` : ""}
                  </p>
                  {listing.pickup_notes && <p className="mt-1 text-xs text-stone-500">Note: {listing.pickup_notes}</p>}
                </>
              ) : (
                <p className="mt-1 text-stone-800">📍 {listing.city}</p>
              )}
              {!showAddress && (
                <p className="mt-1.5 text-xs text-stone-500">
                  The full address and seller contact are shared once your bid is accepted.
                </p>
              )}
            </div>

            <div className="mt-5 flex items-center gap-2.5 border-t border-stone-100 pt-4">
              <Avatar name={listing.seller_name} className="size-8 text-[10px]" />
              <div>
                <p className="text-sm font-medium text-stone-800">{listing.seller_name}</p>
                <p className="text-xs text-stone-500">
                  {showAddress && listing.seller_phone ? `📞 ${listing.seller_phone}` : "Seller"}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-4 lg:sticky lg:top-24">
          <div className="card p-5">
            <h2 className="font-semibold text-stone-900">
              {myBid?.status === "accepted" ? "Your bid was accepted" : myBid ? "Your bid" : "Place a bid"}
            </h2>

            {myBid && (
              <div className="mt-3 flex items-center justify-between rounded-xl bg-stone-50 px-3.5 py-3 text-sm">
                <span className="text-stone-600">Current</span>
                <span className="font-bold text-stone-900">{inr(Number(myBid.amount))}</span>
              </div>
            )}

            {myBid?.status === "accepted" && (
              <div className="mt-3 rounded-xl border border-brand-200 bg-brand-50 p-3.5 text-sm text-brand-900">
                <p className="font-semibold">Pickup confirmed</p>
                <p className="mt-1 text-brand-800">
                  Coordinate with {listing.seller_name}
                  {listing.seller_phone ? ` at ${listing.seller_phone}` : ""} and collect from{" "}
                  {listing.address}, {listing.city}.
                </p>
                <p className="mt-2 font-semibold">Pay the seller {inr(Number(listing.agreed_amount ?? myBid.amount))} and ask them to confirm pickup.</p>
              </div>
            )}

            {myBid?.status === "rejected" && (
              <div className="mt-3 rounded-xl bg-stone-100 p-3.5 text-sm text-stone-600">
                The seller picked another bid. Better luck on the next one.
              </div>
            )}

            <div className="mt-4">
              {myBid?.status === "accepted" ? null : (
                <BidForm
                  listingId={listing.id}
                  weightKg={Number(listing.weight_kg)}
                  ratePerKg={rate}
                  disabled={!canBid}
                  disabledReason={disabledReason}
                  existing={myBid && myBid.status !== "withdrawn" ? myBid : null}
                />
              )}
            </div>
          </div>

          <div className="card p-5">
            <h3 className="text-sm font-semibold text-stone-900">Bidding tips</h3>
            <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-stone-600">
              <li>· Account for transport and sorting cost before bidding.</li>
              <li>· Mixed loads cost more to process — bid lower.</li>
              <li>· Sellers pick fast. Most bids are decided within 24 hours.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

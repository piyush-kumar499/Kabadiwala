import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { many, one } from "@/lib/db";
import { inr, kg, shortDate, timeAgo } from "@/lib/format";
import { categoryMeta } from "@/lib/categories";
import { BidStatus, ListingStatus } from "@/components/status";
import { acceptBidAction, cancelListingAction, confirmPickupAction } from "@/app/actions/listings";
import { SubmitButton } from "@/components/submit-button";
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
  agreed_amount: number | null;
  buyer_id: number | null;
  completed_at: string | null;
  created_at: string;
};

type Bid = {
  id: number;
  amount: number;
  message: string | null;
  status: string;
  created_at: string;
  buyer_name: string;
  shop_name: string | null;
  buyer_city: string | null;
  buyer_phone: string | null;
  buyer_verified: number;
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const listing = await one<{ title: string }>("SELECT title FROM listings WHERE id = ?", [Number(id)]);
  return { title: listing?.title ?? "Listing" };
}

export default async function ListingDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireRole("user");
  const { id } = await params;
  const listingId = Number(id);
  if (!Number.isFinite(listingId)) notFound();

  const listing = await one<Listing>("SELECT * FROM listings WHERE id = ?", [listingId]);
  if (!listing || listing.seller_id !== user.id) notFound();

  const bids = await many<Bid>(
    `SELECT b.id, b.amount, b.message, b.status, b.created_at,
            u.name AS buyer_name, u.shop_name, u.city AS buyer_city, u.phone AS buyer_phone,
            u.verified AS buyer_verified
     FROM bids b JOIN users u ON u.id = b.buyer_id
     WHERE b.listing_id = ?
     ORDER BY CASE b.status WHEN 'accepted' THEN 0 WHEN 'pending' THEN 1 ELSE 2 END, b.amount DESC`,
    [listingId],
  );

  const meta = categoryMeta(listing.category);
  const acceptedBid = bids.find((b) => b.status === "accepted");
  const pendingBids = bids.filter((b) => b.status === "pending");
  const isOpen = listing.status === "open";

  return (
    <div className="space-y-6">
      <Link href="/my-listings" className="text-sm font-medium text-stone-500 hover:text-stone-800">
        ← My scrap
      </Link>

      <div className="grid gap-5 lg:grid-cols-[1.3fr_0.7fr] lg:items-start">
        <div className="card overflow-hidden">
          {listing.image && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={listing.image} alt="" className="h-64 w-full object-cover" />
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
              <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-stone-700">
                {listing.description}
              </p>
            )}

            <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-stone-100 pt-4 text-sm sm:grid-cols-3">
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
                <dt className="text-xs uppercase tracking-wide text-stone-500">Best offer</dt>
                <dd className="mt-0.5 font-semibold text-brand-700">
                  {acceptedBid
                    ? inr(Number(acceptedBid.amount))
                    : bids.length
                      ? inr(Math.max(...bids.filter((b) => b.status !== "withdrawn").map((b) => Number(b.amount))))
                      : "—"}
                </dd>
              </div>
            </dl>

            <div className="mt-5 border-t border-stone-100 pt-4">
              <p className="text-xs uppercase tracking-wide text-stone-500">Pickup</p>
              <p className="mt-1 text-sm text-stone-700">
                {listing.address}, {listing.city}
                {listing.pincode ? ` – ${listing.pincode}` : ""}
              </p>
              {listing.pickup_notes && (
                <p className="mt-1 text-xs text-stone-500">Note: {listing.pickup_notes}</p>
              )}
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="card p-5">
            <h2 className="font-semibold text-stone-900">Status</h2>
            <ol className="mt-3 space-y-3 text-sm">
              {[
                { label: "Posted", done: true },
                { label: "Bids received", done: bids.length > 0 },
                { label: "Bid accepted", done: listing.status !== "open" && listing.status !== "cancelled" },
                { label: "Scrap collected & paid", done: listing.status === "completed" },
              ].map((s) => (
                <li key={s.label} className="flex items-center gap-2.5">
                  <span
                    className={`grid size-5 place-items-center rounded-full text-[10px] font-bold ${
                      s.done ? "bg-brand-600 text-white" : "bg-stone-200 text-stone-500"
                    }`}
                  >
                    {s.done ? "✓" : ""}
                  </span>
                  <span className={s.done ? "font-medium text-stone-800" : "text-stone-500"}>{s.label}</span>
                </li>
              ))}
            </ol>

            {listing.status === "assigned" && (
              <form action={confirmPickupAction} className="mt-4">
                <input type="hidden" name="listing_id" value={listing.id} />
                <SubmitButton className="btn-primary w-full" pendingText="Confirming…">
                  Confirm pickup & credit {inr(Number(listing.agreed_amount ?? 0))}
                </SubmitButton>
                <p className="mt-2 text-xs text-stone-500">
                  Only confirm once the kabadiwala has collected the scrap and paid you.
                </p>
              </form>
            )}

            {listing.status === "completed" && listing.completed_at && (
              <p className="mt-4 rounded-xl bg-brand-50 px-3.5 py-3 text-sm text-brand-800">
                Completed on {shortDate(listing.completed_at)} · {inr(Number(listing.agreed_amount ?? 0))} credited to
                your wallet.
              </p>
            )}

            {(isOpen || listing.status === "assigned") && (
              <form action={cancelListingAction} className="mt-3">
                <input type="hidden" name="listing_id" value={listing.id} />
                <SubmitButton className="btn-danger w-full" pendingText="Cancelling…">
                  {listing.status === "assigned" ? "Cancel pickup" : "Withdraw listing"}
                </SubmitButton>
              </form>
            )}
          </div>

          {acceptedBid && (
            <div className="card p-5">
              <h2 className="font-semibold text-stone-900">Accepted kabadiwala</h2>
              <div className="mt-3 flex items-center gap-3">
                <Avatar name={acceptedBid.buyer_name} />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-stone-900">{acceptedBid.buyer_name}</p>
                  <p className="truncate text-xs text-stone-500">{acceptedBid.shop_name ?? "Kabadiwala"}</p>
                </div>
                <span className="ml-auto text-sm font-bold text-brand-700">{inr(Number(acceptedBid.amount))}</span>
              </div>
              {acceptedBid.buyer_phone && (
                <a
                  href={`tel:${acceptedBid.buyer_phone}`}
                  className="btn-ghost mt-3 w-full"
                >
                  📞 Call {acceptedBid.buyer_phone}
                </a>
              )}
            </div>
          )}
        </div>
      </div>

      <section>
        <div className="mb-3 flex items-end justify-between">
          <h2 className="font-semibold text-stone-900">
            Bids <span className="font-normal text-stone-500">({bids.length})</span>
          </h2>
          {isOpen && pendingBids.length > 0 && (
            <p className="text-xs text-stone-500">Accepting a bid cancels all others.</p>
          )}
        </div>

        {bids.length === 0 ? (
          <div className="card px-6 py-12 text-center">
            <p className="text-2xl">⏳</p>
            <p className="mt-2 font-semibold text-stone-800">No bids yet</p>
            <p className="mt-1 text-sm text-stone-500">
              Kabadiwalas in {listing.city} are usually quick. Most listings get their first bid within a few hours.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {bids.map((b) => {
              const best = isOpen && b.status === "pending" && b.amount === Math.max(...pendingBids.map((p) => Number(p.amount)));
              return (
                <div
                  key={b.id}
                  className={`card flex flex-wrap items-center gap-3 p-4 ${
                    best ? "border-brand-400 ring-2 ring-brand-500/10" : ""
                  }`}
                >
                  <Avatar name={b.buyer_name} className="size-10" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-stone-900">{b.buyer_name}</p>
                      {b.shop_name && <span className="text-xs text-stone-500">· {b.shop_name}</span>}
                      {b.buyer_verified ? (
                        <span className="chip bg-brand-50 text-brand-700">Verified</span>
                      ) : (
                        <span className="chip bg-amber-50 text-amber-700">Unverified</span>
                      )}
                      {best && <span className="chip bg-brand-600 text-white">Best price</span>}
                    </div>
                    <p className="mt-1 text-xs text-stone-500">
                      {b.buyer_city ?? "—"} · bid {timeAgo(b.created_at)}
                    </p>
                    {b.message && <p className="mt-1.5 text-sm italic text-stone-600">“{b.message}”</p>}
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <p className="text-lg font-bold text-stone-900">{inr(Number(b.amount))}</p>
                      <p className="text-[11px] text-stone-500">
                        ≈ {inr(Number(b.amount) / Number(listing.weight_kg))}/kg
                      </p>
                    </div>
                    {b.status === "pending" && isOpen ? (
                      <form action={acceptBidAction}>
                        <input type="hidden" name="listing_id" value={listing.id} />
                        <input type="hidden" name="bid_id" value={b.id} />
                        <SubmitButton className="btn-primary px-3.5 py-2" pendingText="Accepting…">
                          Accept
                        </SubmitButton>
                      </form>
                    ) : (
                      <BidStatus status={b.status} />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

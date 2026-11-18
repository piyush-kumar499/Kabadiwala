import type { Metadata } from "next";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { many } from "@/lib/db";
import { inr, kg, timeAgo } from "@/lib/format";
import { CATEGORIES, categoryMeta } from "@/lib/categories";
import { EmptyState } from "@/components/ui";

export const metadata: Metadata = { title: "Marketplace" };
export const dynamic = "force-dynamic";

type Row = {
  id: number;
  title: string;
  category: string;
  weight_kg: number;
  city: string;
  image: string | null;
  expected_price: number | null;
  created_at: string;
  bids: number;
  my_bid: number | null;
  my_bid_status: string | null;
};

export default async function MarketPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; city?: string; q?: string }>;
}) {
  const user = await requireRole("kabadiwala");
  const { category, city, q } = await searchParams;

  const cat = CATEGORIES.some((c) => c.value === category) ? category : undefined;
  const cityFilter = city?.trim() || undefined;
  const search = q?.trim() || undefined;

  const where: string[] = ["l.status = 'open'", "l.seller_id <> ?"];
  const args: unknown[] = [user.id];
  if (cat) {
    where.push("l.category = ?");
    args.push(cat);
  }
  if (cityFilter) {
    where.push("LOWER(l.city) = LOWER(?)");
    args.push(cityFilter);
  }
  if (search) {
    where.push("(LOWER(l.title) LIKE ? OR LOWER(l.description) LIKE ?)");
    args.push(`%${search.toLowerCase()}%`, `%${search.toLowerCase()}%`);
  }

  const rows = await many<Row>(
    `SELECT l.id, l.title, l.category, l.weight_kg, l.city, l.image, l.expected_price, l.created_at,
            (SELECT COUNT(*) FROM bids b WHERE b.listing_id = l.id AND b.status <> 'withdrawn') AS bids,
            (SELECT amount FROM bids b WHERE b.listing_id = l.id AND b.buyer_id = ?) AS my_bid,
            (SELECT status FROM bids b WHERE b.listing_id = l.id AND b.buyer_id = ?) AS my_bid_status
     FROM listings l
     WHERE ${where.join(" AND ")}
     ORDER BY l.created_at DESC
     LIMIT 60`,
    [user.id, user.id, ...args],
  );

  const cities = await many<{ city: string }>(
    "SELECT DISTINCT city FROM listings WHERE status = 'open' ORDER BY city",
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-stone-900">Marketplace</h1>
        <p className="mt-1 text-sm text-stone-600">
          {rows.length} open listing{rows.length === 1 ? "" : "s"}
          {cityFilter ? ` in ${cityFilter}` : ""} · bid on what you can collect
        </p>
        {!user.verified && (
          <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-sm text-amber-800">
            Your account is awaiting verification. You can browse now — bidding unlocks once our team
            approves your shop.
          </p>
        )}
      </div>

      <form className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-end" method="get">
        <div className="flex-1">
          <label htmlFor="q" className="label">Search</label>
          <input id="q" name="q" defaultValue={q ?? ""} className="input" placeholder="newspaper, battery, fan…" />
        </div>
        <div>
          <label htmlFor="city" className="label">City</label>
          <select id="city" name="city" defaultValue={cityFilter ?? ""} className="input min-w-40">
            <option value="">All cities</option>
            {cities.map((c) => (
              <option key={c.city} value={c.city}>{c.city}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="category" className="label">Material</label>
          <select id="category" name="category" defaultValue={cat ?? ""} className="input min-w-44">
            <option value="">All materials</option>
            {CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>{c.label}</option>
            ))}
          </select>
        </div>
        <button type="submit" className="btn-primary">Apply</button>
      </form>

      {rows.length === 0 ? (
        <EmptyState
          emoji="🔍"
          title="Nothing matches that"
          description="Try a different city or material, or clear the filters."
          action={<Link href="/market" className="btn-ghost">Clear filters</Link>}
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map((l) => {
            const meta = categoryMeta(l.category);
            return (
              <Link
                key={l.id}
                href={`/market/${l.id}`}
                className="card group overflow-hidden transition hover:border-brand-300 hover:shadow-md"
              >
                {l.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={l.image} alt="" className="h-36 w-full object-cover" />
                ) : (
                  <div className="grid h-36 place-items-center bg-gradient-to-br from-brand-50 to-sand-100 text-4xl">
                    {meta.emoji}
                  </div>
                )}
                <div className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <p className="line-clamp-2 font-semibold text-stone-900 group-hover:text-brand-700">{l.title}</p>
                  </div>
                  <p className="mt-1.5 text-xs text-stone-500">
                    {meta.label} · {kg(Number(l.weight_kg))}
                  </p>
                  <div className="mt-3 flex items-center justify-between border-t border-stone-100 pt-3">
                    <div>
                      <p className="text-[11px] uppercase tracking-wide text-stone-500">Expected</p>
                      <p className="text-sm font-semibold text-stone-900">
                        {l.expected_price ? inr(Number(l.expected_price)) : "Open"}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[11px] uppercase tracking-wide text-stone-500">Bids</p>
                      <p className="text-sm font-semibold text-stone-900">{Number(l.bids)}</p>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-between text-xs">
                    <span className="text-stone-500">📍 {l.city} · {timeAgo(l.created_at)}</span>
                    {l.my_bid != null && l.my_bid_status !== "withdrawn" && (
                      <span className="chip bg-brand-50 text-brand-700">Your bid {inr(Number(l.my_bid))}</span>
                    )}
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

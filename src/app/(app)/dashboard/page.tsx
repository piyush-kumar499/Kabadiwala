import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { many, one } from "@/lib/db";
import { inr, kg, timeAgo } from "@/lib/format";
import { categoryMeta } from "@/lib/categories";
import { ListingStatus } from "@/components/status";
import { EmptyState } from "@/components/ui";

export const metadata: Metadata = { title: "Dashboard" };
export const dynamic = "force-dynamic";

type ListingRow = {
  id: number;
  title: string;
  category: string;
  weight_kg: number;
  city: string;
  status: string;
  created_at: string;
  bids: number;
  best_bid: number | null;
};

function StatCard({
  label,
  value,
  hint,
  tone = "default",
}: {
  label: string;
  value: string;
  hint?: string;
  tone?: "default" | "brand";
}) {
  return (
    <div className="card p-5">
      <p className="text-xs font-medium uppercase tracking-wide text-stone-500">{label}</p>
      <p className={`mt-2 text-2xl font-bold tracking-tight ${tone === "brand" ? "text-brand-700" : "text-stone-900"}`}>
        {value}
      </p>
      {hint && <p className="mt-1 text-xs text-stone-500">{hint}</p>}
    </div>
  );
}

export default async function DashboardPage() {
  const user = await requireUser();

  const balanceRow = await one<{ balance: number }>(
    `SELECT COALESCE(SUM(amount),0) AS balance FROM transactions
     WHERE user_id = ? AND status <> 'rejected'`,
    [user.id],
  );
  const balance = Number(balanceRow?.balance ?? 0);

  if (user.role === "admin") {
    const [counts, pendingWithdrawals] = await Promise.all([
      one<{ users: number; kabadiwalas: number; open: number; open_bids: number; payouts: number }>(
        `SELECT
           (SELECT COUNT(*) FROM users) AS users,
           (SELECT COUNT(*) FROM users WHERE role = 'kabadiwala') AS kabadiwalas,
           (SELECT COUNT(*) FROM listings WHERE status = 'open') AS open,
           (SELECT COUNT(*) FROM bids WHERE status = 'pending') AS open_bids,
           (SELECT COUNT(*) FROM withdrawals WHERE status = 'pending') AS payouts`,
      ),
      many<{ id: number; name: string; amount: number; account: string; created_at: string }>(
        `SELECT w.id, u.name, w.amount, w.account, w.created_at
         FROM withdrawals w JOIN users u ON u.id = w.user_id
         WHERE w.status = 'pending' ORDER BY w.created_at LIMIT 5`,
      ),
    ]);

    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold tracking-tight text-stone-900">Admin overview</h1>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Total users" value={String(counts?.users ?? 0)} />
          <StatCard label="Kabadiwalas" value={String(counts?.kabadiwalas ?? 0)} />
          <StatCard label="Open listings" value={String(counts?.open ?? 0)} hint={`${counts?.open_bids ?? 0} pending bids`} />
          <StatCard label="Pending payouts" value={String(counts?.payouts ?? 0)} tone="brand" />
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-stone-900">Withdrawals waiting</h2>
            <Link href="/admin" className="text-sm font-semibold text-brand-700">Manage →</Link>
          </div>
          <div className="mt-3 divide-y divide-stone-100">
            {pendingWithdrawals.length === 0 && (
              <p className="py-6 text-center text-sm text-stone-500">Nothing pending. 🎉</p>
            )}
            {pendingWithdrawals.map((w) => (
              <div key={w.id} className="flex items-center justify-between py-3 text-sm">
                <div>
                  <p className="font-medium text-stone-800">{w.name}</p>
                  <p className="text-xs text-stone-500">{w.account} · {timeAgo(w.created_at)}</p>
                </div>
                <span className="font-semibold text-stone-900">{inr(Number(w.amount))}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (user.role === "kabadiwala") {
    const [open, myBids, won, verified] = await Promise.all([
      many<ListingRow>(
        `SELECT l.id, l.title, l.category, l.weight_kg, l.city, l.status, l.created_at,
                (SELECT COUNT(*) FROM bids b WHERE b.listing_id = l.id AND b.status <> 'withdrawn') AS bids,
                NULL AS best_bid
         FROM listings l
         WHERE l.status = 'open' AND l.seller_id <> ?
           AND NOT EXISTS (SELECT 1 FROM bids b WHERE b.listing_id = l.id AND b.buyer_id = ?)
         ORDER BY l.created_at DESC LIMIT 5`,
        [user.id, user.id],
      ),
      one<{ n: number; amount: number }>(
        `SELECT COUNT(*) AS n, COALESCE(SUM(amount),0) AS amount FROM bids
         WHERE buyer_id = ? AND status = 'pending'`,
        [user.id],
      ),
      many<ListingRow>(
        `SELECT l.id, l.title, l.category, l.weight_kg, l.city, l.status, l.created_at,
                l.agreed_amount AS best_bid, 0 AS bids
         FROM listings l WHERE l.buyer_id = ? AND l.status IN ('assigned','completed')
         ORDER BY l.created_at DESC LIMIT 5`,
        [user.id],
      ),
      one<{ total: number; mine: number }>(
        `SELECT (SELECT COUNT(*) FROM listings WHERE status IN ('assigned','completed') AND buyer_id = ?) AS mine,
                (SELECT COUNT(*) FROM listings WHERE status = 'assigned') AS total`,
        [user.id],
      ),
    ]);

    return (
      <div className="space-y-7">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-stone-900">
              Namaste, {user.name.split(" ")[0]}
            </h1>
            <p className="mt-1 text-sm text-stone-600">
              {user.verified ? (
                <>Your shop <strong className="font-semibold">{user.shop_name}</strong> is verified — you can bid freely.</>
              ) : (
                <span className="text-amber-700">
                  Your shop is pending verification. You cannot bid yet — we usually verify within a day.
                </span>
              )}
            </p>
          </div>
          <Link href="/market" className="btn-primary">Browse marketplace</Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Open bids" value={String(Number(myBids?.n ?? 0))} hint="waiting on sellers" />
          <StatCard label="Bid value" value={inr(Number(myBids?.amount ?? 0))} />
          <StatCard label="Pickups won" value={String(Number(verified?.mine ?? 0))} />
          <StatCard label="Wallet" value={inr(balance)} tone="brand" />
        </div>

        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold text-stone-900">New listings you haven&apos;t bid on</h2>
            <Link href="/market" className="text-sm font-semibold text-brand-700">See all →</Link>
          </div>
          {open.length === 0 ? (
            <EmptyState
              emoji="🔍"
              title="No fresh listings right now"
              description="New scrap gets posted through the day. Check back in a while."
            />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {open.map((l) => {
                const meta = categoryMeta(l.category);
                return (
                  <Link key={l.id} href={`/market/${l.id}`} className="card group p-4 transition hover:border-brand-300">
                    <div className="flex items-start gap-3">
                      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-stone-100 text-lg">{meta.emoji}</span>
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-stone-900 group-hover:text-brand-700">{l.title}</p>
                        <p className="mt-0.5 text-xs text-stone-500">
                          {meta.label} · {kg(Number(l.weight_kg))} · {l.city}
                        </p>
                      </div>
                    </div>
                    <p className="mt-3 text-xs text-stone-500">
                      {Number(l.bids)} bid{Number(l.bids) === 1 ? "" : "s"} · posted {timeAgo(l.created_at)}
                    </p>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        {won.length > 0 && (
          <section>
            <h2 className="mb-3 font-semibold text-stone-900">Your pickups</h2>
            <div className="card divide-y divide-stone-100">
              {won.map((l) => (
                <div key={l.id} className="flex items-center justify-between gap-3 p-4">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-stone-900">{l.title}</p>
                    <p className="text-xs text-stone-500">{kg(Number(l.weight_kg))} · {l.city}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <span className="text-sm font-semibold text-stone-900">{inr(Number(l.best_bid ?? 0))}</span>
                    <ListingStatus status={l.status} />
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    );
  }

  // Seller
  const [stats, recent] = await Promise.all([
    one<{ open: number; assigned: number; completed: number; bids: number; total_earned: number }>(
      `SELECT
         (SELECT COUNT(*) FROM listings WHERE seller_id = ? AND status = 'open') AS open,
         (SELECT COUNT(*) FROM listings WHERE seller_id = ? AND status = 'assigned') AS assigned,
         (SELECT COUNT(*) FROM listings WHERE seller_id = ? AND status = 'completed') AS completed,
         (SELECT COUNT(*) FROM bids b JOIN listings l ON l.id = b.listing_id
           WHERE l.seller_id = ? AND b.status = 'pending') AS bids,
         (SELECT COALESCE(SUM(amount),0) FROM transactions WHERE user_id = ? AND kind = 'sale') AS total_earned`,
      [user.id, user.id, user.id, user.id, user.id],
    ),
    many<ListingRow>(
      `SELECT l.id, l.title, l.category, l.weight_kg, l.city, l.status, l.created_at,
              (SELECT COUNT(*) FROM bids b WHERE b.listing_id = l.id AND b.status = 'pending') AS bids,
              (SELECT MAX(amount) FROM bids b WHERE b.listing_id = l.id AND b.status <> 'withdrawn') AS best_bid
       FROM listings l WHERE l.seller_id = ?
       ORDER BY l.created_at DESC LIMIT 6`,
      [user.id],
    ),
  ]);

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-stone-900">
            Namaste, {user.name.split(" ")[0]}
          </h1>
          <p className="mt-1 text-sm text-stone-600">
            {Number(stats?.bids ?? 0) > 0
              ? `You have ${stats?.bids} bid${Number(stats?.bids) === 1 ? "" : "s"} waiting for your decision.`
              : "Post your scrap and let kabadiwalas compete for it."}
          </p>
        </div>
        <Link href="/my-listings/new" className="btn-primary">
          <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2.4}>
            <path d="M12 5v14M5 12h14" strokeLinecap="round" />
          </svg>
          Post new scrap
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Wallet balance" value={inr(balance)} tone="brand" hint="withdraw any time" />
        <StatCard label="Live listings" value={String(Number(stats?.open ?? 0))} />
        <StatCard label="Pickups scheduled" value={String(Number(stats?.assigned ?? 0))} />
        <StatCard
          label="Total earned"
          value={inr(Number(stats?.total_earned ?? 0))}
          hint={`${stats?.completed ?? 0} completed sale${Number(stats?.completed ?? 0) === 1 ? "" : "s"}`}
        />
      </div>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-semibold text-stone-900">Your recent listings</h2>
          <Link href="/my-listings" className="text-sm font-semibold text-brand-700">See all →</Link>
        </div>
        {recent.length === 0 ? (
          <EmptyState
            emoji="♻️"
            title="Nothing posted yet"
            description="Old newspapers, a dead battery, that broken fan — it all has value."
            action={<Link href="/my-listings/new" className="btn-primary">Post your first listing</Link>}
          />
        ) : (
          <div className="card divide-y divide-stone-100">
            {recent.map((l) => {
              const meta = categoryMeta(l.category);
              return (
                <Link
                  key={l.id}
                  href={`/my-listings/${l.id}`}
                  className="flex items-center gap-3 p-4 transition hover:bg-stone-50/70"
                >
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-stone-100 text-lg">{meta.emoji}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-stone-900">{l.title}</p>
                    <p className="text-xs text-stone-500">
                      {kg(Number(l.weight_kg))} · {timeAgo(l.created_at)}
                      {Number(l.bids) > 0 && (
                        <span className="ml-1 font-semibold text-brand-700">· {l.bids} new bid{Number(l.bids) === 1 ? "" : "s"}</span>
                      )}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <ListingStatus status={l.status} />
                    {l.best_bid != null && l.status === "open" && (
                      <p className="mt-1 text-xs text-stone-500">best {inr(Number(l.best_bid))}</p>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

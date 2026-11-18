import type { Metadata } from "next";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { many } from "@/lib/db";
import { inr, kg, shortDate, timeAgo } from "@/lib/format";
import { categoryMeta } from "@/lib/categories";
import { ListingStatus } from "@/components/status";
import { SubmitButton } from "@/components/submit-button";
import { resolveWithdrawalAction, updateRateAction } from "@/app/actions/admin";

export const metadata: Metadata = { title: "Admin" };
export const dynamic = "force-dynamic";

export default async function AdminPage() {
  await requireRole("admin");

  const [stats, withdrawals, rates, listings] = await Promise.all([
    many<{ users: number; kabadiwalas: number; listings: number; completed: number; volume: number }>(
      `SELECT
         (SELECT COUNT(*) FROM users WHERE role = 'user') AS users,
         (SELECT COUNT(*) FROM users WHERE role = 'kabadiwala') AS kabadiwalas,
         (SELECT COUNT(*) FROM listings) AS listings,
         (SELECT COUNT(*) FROM listings WHERE status = 'completed') AS completed,
         (SELECT COALESCE(SUM(amount),0) FROM transactions WHERE kind = 'sale') AS volume`,
    ),
    many<{ id: number; amount: number; method: string; account: string; created_at: string; name: string; email: string }>(
      `SELECT w.id, w.amount, w.method, w.account, w.created_at, u.name, u.email
       FROM withdrawals w JOIN users u ON u.id = w.user_id
       WHERE w.status = 'pending' ORDER BY w.created_at`,
    ),
    many<{ category: string; rate_per_kg: number; updated_at: string }>(
      "SELECT category, rate_per_kg, updated_at FROM material_rates ORDER BY category",
    ),
    many<{
      id: number;
      title: string;
      category: string;
      weight_kg: number;
      city: string;
      status: string;
      created_at: string;
      seller_name: string;
      bids: number;
    }>(
      `SELECT l.id, l.title, l.category, l.weight_kg, l.city, l.status, l.created_at,
              u.name AS seller_name,
              (SELECT COUNT(*) FROM bids b WHERE b.listing_id = l.id) AS bids
       FROM listings l JOIN users u ON u.id = l.seller_id
       ORDER BY l.created_at DESC LIMIT 12`,
    ),
  ]);

  const s = stats[0];

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-stone-900">Admin</h1>
          <p className="mt-1 text-sm text-stone-600">Operate the marketplace — payouts, rates and listings.</p>
        </div>
        <Link href="/admin/users" className="btn-ghost">Manage users</Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {[
          { label: "Sellers", value: String(s?.users ?? 0) },
          { label: "Kabadiwalas", value: String(s?.kabadiwalas ?? 0) },
          { label: "Listings", value: String(s?.listings ?? 0) },
          { label: "Completed", value: String(s?.completed ?? 0) },
          { label: "Gross sales", value: inr(Number(s?.volume ?? 0)) },
        ].map((k) => (
          <div key={k.label} className="card p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-stone-500">{k.label}</p>
            <p className="mt-1.5 text-xl font-bold text-stone-900">{k.value}</p>
          </div>
        ))}
      </div>

      <section className="card p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-stone-900">Payout queue</h2>
          <span className="chip bg-amber-50 text-amber-700">{withdrawals.length} pending</span>
        </div>
        {withdrawals.length === 0 ? (
          <p className="py-8 text-center text-sm text-stone-500">No payouts waiting. 🎉</p>
        ) : (
          <div className="mt-3 divide-y divide-stone-100">
            {withdrawals.map((w) => (
              <div key={w.id} className="flex flex-wrap items-center gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-stone-900">
                    {w.name} <span className="font-normal text-stone-500">· {w.email}</span>
                  </p>
                  <p className="text-xs text-stone-500">
                    {w.method.toUpperCase()} · {w.account} · requested {timeAgo(w.created_at)}
                  </p>
                </div>
                <span className="text-base font-bold text-stone-900">{inr(Number(w.amount))}</span>
                <div className="flex gap-2">
                  <form action={resolveWithdrawalAction}>
                    <input type="hidden" name="withdrawal_id" value={w.id} />
                    <input type="hidden" name="decision" value="paid" />
                    <SubmitButton className="btn-primary px-3 py-1.5 text-xs" pendingText="…">Mark paid</SubmitButton>
                  </form>
                  <form action={resolveWithdrawalAction}>
                    <input type="hidden" name="withdrawal_id" value={w.id} />
                    <input type="hidden" name="decision" value="rejected" />
                    <SubmitButton className="btn-danger px-3 py-1.5 text-xs" pendingText="…">Reject</SubmitButton>
                  </form>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="grid gap-5 lg:grid-cols-[0.8fr_1.2fr] lg:items-start">
        <section className="card p-5">
          <h2 className="font-semibold text-stone-900">Material rates</h2>
          <p className="mt-1 text-xs text-stone-500">Used for estimates on the landing page and listings.</p>
          <div className="mt-3 space-y-2">
            {rates.map((r) => {
              const meta = categoryMeta(r.category);
              return (
                <form key={r.category} action={updateRateAction} className="flex items-center gap-2">
                  <input type="hidden" name="category" value={r.category} />
                  <span className="w-6 text-center">{meta.emoji}</span>
                  <span className="flex-1 truncate text-sm text-stone-700">{meta.label}</span>
                  <input
                    name="rate_per_kg"
                    type="number"
                    min="0"
                    step="0.5"
                    defaultValue={Number(r.rate_per_kg)}
                    className="input w-24 px-2 py-1.5 text-right text-sm"
                    aria-label={`${meta.label} rate per kg`}
                  />
                  <SubmitButton className="btn-ghost px-2.5 py-1.5 text-xs" pendingText="…">Save</SubmitButton>
                </form>
              );
            })}
          </div>
        </section>

        <section className="card p-5">
          <h2 className="font-semibold text-stone-900">Latest listings</h2>
          <div className="mt-3 divide-y divide-stone-100">
            {listings.length === 0 && <p className="py-6 text-center text-sm text-stone-500">No listings yet.</p>}
            {listings.map((l) => {
              const meta = categoryMeta(l.category);
              return (
                <div key={l.id} className="flex items-center gap-3 py-2.5">
                  <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-stone-100 text-sm">{meta.emoji}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-stone-800">{l.title}</p>
                    <p className="truncate text-xs text-stone-500">
                      {l.seller_name} · {kg(Number(l.weight_kg))} · {l.city} · {Number(l.bids)} bids · {shortDate(l.created_at)}
                    </p>
                  </div>
                  <ListingStatus status={l.status} />
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}

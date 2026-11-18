import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { many, one } from "@/lib/db";
import { inr, shortDate } from "@/lib/format";
import { WithdrawForm } from "@/components/withdraw-form";

export const metadata: Metadata = { title: "Wallet" };
export const dynamic = "force-dynamic";

type Tx = {
  id: number;
  kind: string;
  amount: number;
  status: string;
  note: string | null;
  created_at: string;
};

type Withdrawal = {
  id: number;
  amount: number;
  method: string;
  account: string;
  status: string;
  created_at: string;
  processed_at: string | null;
};

const KIND_LABEL: Record<string, string> = {
  sale: "Scrap sale",
  withdrawal: "Withdrawal",
  refund: "Refund",
  adjustment: "Adjustment",
};

export default async function WalletPage() {
  const user = await requireUser();

  const [txs, withdrawals, totals] = await Promise.all([
    many<Tx>(
      `SELECT id, kind, amount, status, note, created_at FROM transactions
       WHERE user_id = ? ORDER BY created_at DESC, id DESC LIMIT 60`,
      [user.id],
    ),
    many<Withdrawal>(
      `SELECT id, amount, method, account, status, created_at, processed_at FROM withdrawals
       WHERE user_id = ? ORDER BY created_at DESC LIMIT 20`,
      [user.id],
    ),
    one<{ balance: number; earned: number; withdrawn: number; pending: number }>(
      `SELECT
         COALESCE(SUM(CASE WHEN status <> 'rejected' THEN amount ELSE 0 END), 0) AS balance,
         COALESCE(SUM(CASE WHEN kind = 'sale' THEN amount ELSE 0 END), 0) AS earned,
         COALESCE(SUM(CASE WHEN kind = 'withdrawal' AND status = 'completed' THEN -amount ELSE 0 END), 0) AS withdrawn,
         COALESCE(SUM(CASE WHEN kind = 'withdrawal' AND status = 'pending' THEN -amount ELSE 0 END), 0) AS pending
       FROM transactions WHERE user_id = ?`,
      [user.id],
    ),
  ]);

  const balance = Number(totals?.balance ?? 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-stone-900">Wallet</h1>
        <p className="mt-1 text-sm text-stone-600">Money from completed sales lands here. Withdraw to UPI or bank.</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr] lg:items-start">
        <div className="space-y-4">
          <div className="relative overflow-hidden rounded-2xl bg-brand-800 p-6 text-white">
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_100%_at_90%_0%,rgba(123,215,165,0.35),transparent)]"
            />
            <p className="relative text-xs font-medium uppercase tracking-[0.18em] text-brand-300">Available balance</p>
            <p className="relative mt-2 text-4xl font-bold tracking-tight">{inr(balance)}</p>
            <div className="relative mt-6 grid grid-cols-3 gap-3 border-t border-white/15 pt-4 text-xs">
              <div>
                <p className="text-brand-300">Earned</p>
                <p className="mt-0.5 text-sm font-semibold">{inr(Number(totals?.earned ?? 0))}</p>
              </div>
              <div>
                <p className="text-brand-300">Withdrawn</p>
                <p className="mt-0.5 text-sm font-semibold">{inr(Number(totals?.withdrawn ?? 0))}</p>
              </div>
              <div>
                <p className="text-brand-300">In process</p>
                <p className="mt-0.5 text-sm font-semibold">{inr(Number(totals?.pending ?? 0))}</p>
              </div>
            </div>
          </div>

          <div className="card p-5">
            <h2 className="font-semibold text-stone-900">Transaction history</h2>
            {txs.length === 0 ? (
              <p className="py-8 text-center text-sm text-stone-500">
                No transactions yet.{" "}
                {user.role === "user" && (
                  <Link href="/my-listings/new" className="font-semibold text-brand-700">Post your first listing →</Link>
                )}
              </p>
            ) : (
              <div className="mt-3 divide-y divide-stone-100">
                {txs.map((t) => {
                  const credit = Number(t.amount) > 0;
                  return (
                    <div key={t.id} className="flex items-center justify-between gap-3 py-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-stone-800">
                          {KIND_LABEL[t.kind] ?? t.kind}
                          {t.status === "pending" && (
                            <span className="ml-2 chip bg-amber-50 text-amber-700">Pending</span>
                          )}
                          {t.status === "rejected" && (
                            <span className="ml-2 chip bg-stone-100 text-stone-500">Rejected</span>
                          )}
                        </p>
                        <p className="truncate text-xs text-stone-500">
                          {t.note ?? "—"} · {shortDate(t.created_at)}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 text-sm font-semibold ${
                          t.status === "rejected"
                            ? "text-stone-400 line-through"
                            : credit
                              ? "text-brand-700"
                              : "text-stone-700"
                        }`}
                      >
                        {credit ? "+" : "−"}
                        {inr(Math.abs(Number(t.amount)))}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="space-y-4">
          <div className="card p-5">
            <h2 className="font-semibold text-stone-900">Withdraw money</h2>
            <div className="mt-3">
              <WithdrawForm balance={balance} />
            </div>
          </div>

          {withdrawals.length > 0 && (
            <div className="card p-5">
              <h2 className="font-semibold text-stone-900">Withdrawal requests</h2>
              <div className="mt-3 divide-y divide-stone-100">
                {withdrawals.map((w) => (
                  <div key={w.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                    <div className="min-w-0">
                      <p className="font-medium text-stone-800">{inr(Number(w.amount))}</p>
                      <p className="truncate text-xs text-stone-500">
                        {w.method.toUpperCase()} · {w.account} · {shortDate(w.created_at)}
                      </p>
                    </div>
                    <span
                      className={`chip shrink-0 ${
                        w.status === "paid"
                          ? "bg-brand-50 text-brand-700"
                          : w.status === "rejected"
                            ? "bg-red-50 text-red-700"
                            : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      {w.status === "paid" ? "Paid" : w.status === "rejected" ? "Rejected" : "Processing"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

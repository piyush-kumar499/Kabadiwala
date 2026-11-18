import type { Metadata } from "next";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { many } from "@/lib/db";
import { inr, shortDate } from "@/lib/format";
import { setVerifiedAction } from "@/app/actions/admin";
import { SubmitButton } from "@/components/submit-button";
import { Avatar } from "@/components/ui";

export const metadata: Metadata = { title: "Users" };
export const dynamic = "force-dynamic";

type Row = {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  role: string;
  city: string | null;
  shop_name: string | null;
  verified: number;
  created_at: string;
  listings: number;
  bids: number;
  balance: number;
};

const ROLE_STYLE: Record<string, string> = {
  user: "bg-stone-100 text-stone-600",
  kabadiwala: "bg-brand-50 text-brand-700",
  admin: "bg-sky-50 text-sky-700",
};

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string }>;
}) {
  await requireRole("admin");
  const { role } = await searchParams;
  const filter = ["user", "kabadiwala", "admin"].includes(role ?? "") ? role : undefined;

  const users = await many<Row>(
    `SELECT u.id, u.name, u.email, u.phone, u.role, u.city, u.shop_name, u.verified, u.created_at,
            (SELECT COUNT(*) FROM listings l WHERE l.seller_id = u.id) AS listings,
            (SELECT COUNT(*) FROM bids b WHERE b.buyer_id = u.id) AS bids,
            (SELECT COALESCE(SUM(amount),0) FROM transactions t
              WHERE t.user_id = u.id AND t.status <> 'rejected') AS balance
     FROM users u
     ${filter ? "WHERE u.role = ?" : ""}
     ORDER BY (u.role = 'kabadiwala' AND u.verified = 0) DESC, u.created_at DESC
     LIMIT 200`,
    filter ? [filter] : [],
  );

  const tabs = [
    { key: "", label: "Everyone" },
    { key: "user", label: "Sellers" },
    { key: "kabadiwala", label: "Kabadiwalas" },
    { key: "admin", label: "Admins" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <Link href="/admin" className="text-sm font-medium text-stone-500 hover:text-stone-800">← Admin</Link>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-stone-900">Users</h1>
        <p className="mt-1 text-sm text-stone-600">
          Verify kabadiwalas so they can start bidding. Unverified buyers are listed first.
        </p>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {tabs.map((t) => (
          <Link
            key={t.key}
            href={t.key ? `/admin/users?role=${t.key}` : "/admin/users"}
            className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition ${
              (filter ?? "") === t.key
                ? "bg-stone-900 text-white"
                : "border border-stone-200 bg-white text-stone-600 hover:border-stone-300"
            }`}
          >
            {t.label}
          </Link>
        ))}
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full min-w-[760px] text-sm">
          <thead>
            <tr className="border-b border-stone-200 bg-stone-50/80 text-left text-xs uppercase tracking-wide text-stone-500">
              <th className="px-4 py-3 font-semibold">User</th>
              <th className="px-4 py-3 font-semibold">Role</th>
              <th className="px-4 py-3 font-semibold">Activity</th>
              <th className="px-4 py-3 text-right font-semibold">Wallet</th>
              <th className="px-4 py-3 font-semibold">Joined</th>
              <th className="px-4 py-3 text-right font-semibold">Action</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-b border-stone-100 last:border-0">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2.5">
                    <Avatar name={u.name} className="size-8 text-[10px]" />
                    <div className="min-w-0">
                      <p className="truncate font-medium text-stone-900">{u.name}</p>
                      <p className="truncate text-xs text-stone-500">
                        {u.email}
                        {u.phone ? ` · ${u.phone}` : ""}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <span className={`chip ${ROLE_STYLE[u.role] ?? ROLE_STYLE.user}`}>
                    {u.role === "kabadiwala" ? (u.shop_name ?? "Kabadiwala") : u.role}
                  </span>
                  {u.role === "kabadiwala" && (
                    <span className={`ml-1.5 chip ${u.verified ? "bg-brand-100 text-brand-800" : "bg-amber-100 text-amber-800"}`}>
                      {u.verified ? "Verified" : "Pending"}
                    </span>
                  )}
                </td>
                <td className="px-4 py-3 text-xs text-stone-600">
                  {u.city ?? "—"}
                  <br />
                  <span className="text-stone-400">
                    {Number(u.listings)} listings · {Number(u.bids)} bids
                  </span>
                </td>
                <td className="px-4 py-3 text-right font-semibold text-stone-800">
                  {inr(Number(u.balance))}
                </td>
                <td className="px-4 py-3 text-xs text-stone-500">{shortDate(u.created_at)}</td>
                <td className="px-4 py-3 text-right">
                  {u.role === "kabadiwala" ? (
                    <form action={setVerifiedAction} className="inline-flex">
                      <input type="hidden" name="user_id" value={u.id} />
                      <input type="hidden" name="verified" value={u.verified ? "0" : "1"} />
                      <SubmitButton
                        className={`${u.verified ? "btn-ghost" : "btn-primary"} px-3 py-1.5 text-xs`}
                        pendingText="…"
                      >
                        {u.verified ? "Revoke" : "Verify"}
                      </SubmitButton>
                    </form>
                  ) : (
                    <span className="text-xs text-stone-400">—</span>
                  )}
                </td>
              </tr>
            ))}
            {users.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-stone-500">No users found.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { Logo } from "@/components/logo";
import { Avatar } from "@/components/ui";
import { logoutAction } from "@/app/actions/auth";
import { one } from "@/lib/db";
import { inr } from "@/lib/format";
import type { Role } from "@/lib/session";

export const dynamic = "force-dynamic";

const NAV: Record<Role, Array<{ href: string; label: string }>> = {
  user: [
    { href: "/dashboard", label: "Overview" },
    { href: "/my-listings", label: "My scrap" },
    { href: "/wallet", label: "Wallet" },
  ],
  kabadiwala: [
    { href: "/dashboard", label: "Overview" },
    { href: "/market", label: "Marketplace" },
    { href: "/bids", label: "My bids" },
    { href: "/wallet", label: "Wallet" },
  ],
  admin: [
    { href: "/admin", label: "Admin" },
    { href: "/admin/users", label: "Users" },
    { href: "/wallet", label: "Wallet" },
  ],
};

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) return null;

  const balanceRow = await one<{ balance: number }>(
    `SELECT COALESCE(SUM(amount),0) AS balance
     FROM transactions WHERE user_id = ? AND status <> 'rejected'`,
    [user.id],
  );
  const balance = Number(balanceRow?.balance ?? 0);
  const nav = NAV[user.role];

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-40 border-b border-stone-200/80 bg-sand-50/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 sm:px-5">
          <Logo href="/dashboard" />

          <nav className="hidden items-center gap-1 md:flex">
            {nav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium text-stone-600 transition hover:bg-stone-100 hover:text-stone-900"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            <Link
              href="/wallet"
              className="hidden items-center gap-1.5 rounded-full border border-brand-200 bg-brand-50 px-3 py-1.5 text-sm font-semibold text-brand-800 transition hover:bg-brand-100 sm:inline-flex"
            >
              <span className="text-[11px] uppercase tracking-wide text-brand-600">Wallet</span>
              {inr(balance)}
            </Link>
            <div className="flex items-center gap-2.5 rounded-full border border-stone-200 bg-white py-1 pl-1 pr-1 sm:pr-3">
              <Avatar name={user.name} className="size-7 text-[10px]" />
              <span className="hidden text-sm font-medium text-stone-700 sm:block">{user.name.split(" ")[0]}</span>
            </div>
            <form action={logoutAction}>
              <button
                type="submit"
                title="Log out"
                className="grid size-9 place-items-center rounded-full border border-stone-200 bg-white text-stone-500 transition hover:border-stone-300 hover:text-stone-800"
              >
                <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={1.8}>
                  <path d="M15 12H4m0 0 3.5-3.5M4 12l3.5 3.5" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M10 5h7a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3h-7" strokeLinecap="round" />
                </svg>
              </button>
            </form>
          </div>
        </div>

        {/* Mobile nav */}
        <nav className="flex gap-1 overflow-x-auto border-t border-stone-200/70 px-3 py-2 md:hidden">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium text-stone-600 hover:bg-stone-100"
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-5 sm:py-10">{children}</main>
    </div>
  );
}

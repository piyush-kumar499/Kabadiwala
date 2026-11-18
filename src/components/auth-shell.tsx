import Link from "next/link";
import { Logo } from "@/components/logo";
import { CATEGORIES } from "@/lib/categories";

export function AuthShell({
  children,
  title,
  subtitle,
  footer,
}: {
  children: React.ReactNode;
  title: string;
  subtitle: string;
  footer: React.ReactNode;
}) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.1fr_0.9fr]">
      <div className="flex flex-col justify-center px-5 py-10 sm:px-10 lg:px-16">
        <div className="mx-auto w-full max-w-md">
          <Logo />
          <h1 className="mt-9 text-2xl font-bold tracking-tight text-stone-900">{title}</h1>
          <p className="mt-1.5 text-sm text-stone-600">{subtitle}</p>
          <div className="mt-7">{children}</div>
          <div className="mt-6 text-sm text-stone-600">{footer}</div>
        </div>
      </div>

      <aside className="relative hidden overflow-hidden bg-brand-900 p-12 lg:flex lg:flex-col lg:justify-between">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(70%_60%_at_80%_0%,rgba(67,189,128,0.35),transparent_70%)]"
        />
        <div className="relative">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-300">
            Kabadiwala marketplace
          </p>
          <p className="mt-5 max-w-sm text-2xl font-semibold leading-snug text-white">
            The honest price for your scrap — decided by the people who actually buy it.
          </p>
        </div>

        <div className="relative space-y-3">
          {[
            { t: "Transparent bidding", d: "Every offer is visible. No under-the-table pricing." },
            { t: "Verified buyers", d: "Kabadiwalas are checked by our team before they can bid." },
            { t: "Wallet payouts", d: "Withdraw to UPI or bank within two working days." },
          ].map((f) => (
            <div key={f.t} className="rounded-xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm">
              <p className="text-sm font-semibold text-white">{f.t}</p>
              <p className="mt-0.5 text-xs text-brand-200">{f.d}</p>
            </div>
          ))}
        </div>

        <div className="relative flex flex-wrap gap-2">
          {CATEGORIES.slice(0, 6).map((c) => (
            <span key={c.value} className="rounded-full border border-white/15 px-2.5 py-1 text-[11px] text-brand-100">
              {c.emoji} {c.label}
            </span>
          ))}
        </div>
      </aside>
    </div>
  );
}

export function AuthFooterLink({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} className="font-semibold text-brand-700 hover:text-brand-800">
      {label}
    </Link>
  );
}

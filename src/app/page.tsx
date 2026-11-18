import Link from "next/link";
import { Logo } from "@/components/logo";
import { AnnouncementBanner } from "@/components/announcement-banner";
import { CATEGORIES, categoryMeta } from "@/lib/categories";
import { many, one } from "@/lib/db";
import { inr } from "@/lib/format";

export const dynamic = "force-dynamic";

type Rate = { category: string; rate_per_kg: number };

export default async function HomePage() {
  const [rates, stats] = await Promise.all([
    many<Rate>("SELECT category, rate_per_kg FROM material_rates ORDER BY rate_per_kg DESC"),
    one<{ sellers: number; pickups: number; kg: number; paid: number }>(
      `SELECT
         (SELECT COUNT(*) FROM users WHERE role = 'user') AS sellers,
         (SELECT COUNT(*) FROM listings WHERE status = 'completed') AS pickups,
         (SELECT COALESCE(SUM(weight_kg),0) FROM listings WHERE status = 'completed') AS kg,
         (SELECT COALESCE(SUM(amount),0) FROM transactions WHERE kind = 'sale') AS paid`,
    ),
  ]);

  const rateMap = new Map(rates.map((r) => [r.category, Number(r.rate_per_kg)]));
  const totalPaid = Number(stats?.paid ?? 0);

  return (
    <div className="min-h-dvh">
      <AnnouncementBanner />

      <header className="sticky top-0 z-40 border-b border-stone-200/70 bg-sand-50/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
          <Logo />
          <nav className="hidden items-center gap-7 text-sm font-medium text-stone-600 md:flex">
            <a href="#how" className="transition hover:text-brand-700">How it works</a>
            <a href="#rates" className="transition hover:text-brand-700">Today&apos;s rates</a>
            <a href="#categories" className="transition hover:text-brand-700">What we buy</a>
          </nav>
          <div className="flex items-center gap-2">
            <Link href="/login" className="btn-ghost hidden sm:inline-flex">Log in</Link>
            <Link href="/register" className="btn-primary">Start selling</Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60%_60%_at_50%_-10%,#d6f5e0_0%,transparent_70%)]"
        />
        <div className="mx-auto grid max-w-6xl items-center gap-14 px-5 py-16 md:grid-cols-[1.05fr_0.95fr] md:py-24">
          <div>
            <span className="chip bg-white text-brand-700 ring-1 ring-brand-200">
              <span className="size-1.5 rounded-full bg-brand-500" />
              Verified kabadiwalas · Cash-free payouts
            </span>
            <h1 className="mt-5 text-4xl font-extrabold leading-[1.08] tracking-tight text-stone-900 md:text-6xl">
              Ghar ka kabaad,
              <br />
              <span className="text-brand-600">seedha wallet mein.</span>
            </h1>
            <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-stone-600 md:text-base">
              Post your junk in 60 seconds. Nearby kabadiwalas send you price bids. Accept the best
              one, they pick it up from your door, and the money is credited to your Kabadiwala
              wallet the moment you confirm the pickup.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href="/register" className="btn-primary px-6 py-3 text-[15px]">
                Sell my scrap
                <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2.4}>
                  <path d="M5 12h13M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </Link>
              <Link href="/register?role=kabadiwala" className="btn-ghost px-6 py-3 text-[15px]">
                I&apos;m a kabadiwala
              </Link>
            </div>
            <dl className="mt-10 grid max-w-lg grid-cols-3 gap-4 border-t border-stone-200 pt-6">
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-stone-500">Scrap recycled</dt>
                <dd className="mt-1 text-xl font-bold text-stone-900">
                  {Number(stats?.kg ?? 0).toLocaleString("en-IN")} kg
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-stone-500">Pickups done</dt>
                <dd className="mt-1 text-xl font-bold text-stone-900">{Number(stats?.pickups ?? 0)}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-stone-500">Paid out</dt>
                <dd className="mt-1 text-xl font-bold text-brand-700">{inr(totalPaid)}</dd>
              </div>
            </dl>
          </div>

          {/* Phone-ish preview card */}
          <div className="relative mx-auto w-full max-w-sm">
            <div className="absolute -inset-6 -z-10 rounded-[2rem] bg-gradient-to-br from-brand-200/60 via-sand-200/40 to-transparent blur-2xl" />
            <div className="card overflow-hidden p-0">
              <div className="flex items-center justify-between border-b border-stone-100 bg-white px-5 py-4">
                <span className="text-sm font-semibold text-stone-800">Bids on your listing</span>
                <span className="chip bg-brand-50 text-brand-700">3 offers</span>
              </div>
              <div className="space-y-3 bg-sand-50/70 p-4">
                {[
                  { name: "Khan Scrap Traders", amount: 720, best: true },
                  { name: "Sharma Recycling", amount: 690, best: false },
                  { name: "Gupta Kabadiwala", amount: 640, best: false },
                ].map((b) => (
                  <div
                    key={b.name}
                    className={`flex items-center justify-between rounded-xl border bg-white px-4 py-3 ${
                      b.best ? "border-brand-400 ring-2 ring-brand-500/15" : "border-stone-200"
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-stone-800">{b.name}</p>
                      <p className="text-xs text-stone-500">Doorstep pickup · Today</p>
                    </div>
                    <div className="text-right">
                      <p className="text-base font-bold text-stone-900">{inr(b.amount)}</p>
                      {b.best && <p className="text-[11px] font-semibold text-brand-600">Best offer</p>}
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-between border-t border-stone-100 px-5 py-4">
                <span className="text-xs text-stone-500">12 kg newspaper + cardboard</span>
                <span className="chip bg-brand-600 text-white">Accept best</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section id="categories" className="mx-auto max-w-6xl px-5 py-16">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-stone-900 md:text-3xl">What we buy</h2>
            <p className="mt-2 text-sm text-stone-600">Everything that has a second life. If it&apos;s scrap, it&apos;s money.</p>
          </div>
          <Link href="/register" className="text-sm font-semibold text-brand-700 hover:text-brand-800">
            Post a listing →
          </Link>
        </div>
        <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {CATEGORIES.map((c) => (
            <div
              key={c.value}
              className="group rounded-2xl border border-stone-200 bg-white p-4 transition hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-md"
            >
              <div className="flex items-center justify-between">
                <span className="text-2xl">{c.emoji}</span>
                {rateMap.has(c.value) && (
                  <span className="text-xs font-semibold text-brand-700">
                    ₹{rateMap.get(c.value)}/kg
                  </span>
                )}
              </div>
              <p className="mt-3 text-sm font-semibold text-stone-800">{c.label}</p>
              <p className="mt-0.5 text-xs text-stone-500">{c.hint}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="border-y border-stone-200/70 bg-white">
        <div className="mx-auto max-w-6xl px-5 py-16">
          <h2 className="text-2xl font-bold tracking-tight text-stone-900 md:text-3xl">
            Three steps. Zero haggling on the street.
          </h2>
          <div className="mt-9 grid gap-5 md:grid-cols-3">
            {[
              {
                n: "01",
                title: "Post your scrap",
                body: "Add what it is, roughly how heavy it is, and a photo. Takes under a minute.",
                emoji: "📝",
              },
              {
                n: "02",
                title: "Compare bids",
                body: "Verified kabadiwalas in your city bid for it. You see every price side by side.",
                emoji: "💰",
              },
              {
                n: "03",
                title: "Get paid",
                body: "Accept the best bid, they collect from your door, you confirm — money hits your wallet.",
                emoji: "✅",
              },
            ].map((s) => (
              <div key={s.n} className="card relative p-6">
                <span className="absolute right-5 top-5 font-mono text-xs font-semibold text-stone-300">{s.n}</span>
                <span className="grid size-11 place-items-center rounded-xl bg-brand-50 text-xl">{s.emoji}</span>
                <h3 className="mt-4 text-base font-semibold text-stone-900">{s.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-stone-600">{s.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Rates */}
      <section id="rates" className="mx-auto max-w-6xl px-5 py-16">
        <div className="grid gap-8 md:grid-cols-[0.9fr_1.1fr] md:items-center">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-stone-900 md:text-3xl">
              Today&apos;s indicative rates
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-stone-600">
              These are the market rates kabadiwalas are working with right now. Your final price
              comes from the bids you receive — usually at or above this rate for sorted, clean scrap.
            </p>
            <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-sm text-amber-900">
              <strong className="font-semibold">Tip:</strong> separate paper, plastic and metal before
              the pickup. Mixed loads get priced at the lowest material.
            </div>
          </div>
          <div className="card overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-stone-200 bg-stone-50/80 text-left text-xs uppercase tracking-wide text-stone-500">
                  <th className="px-5 py-3 font-semibold">Material</th>
                  <th className="px-5 py-3 text-right font-semibold">Rate / kg</th>
                </tr>
              </thead>
              <tbody>
                {rates.map((r) => {
                  const meta = categoryMeta(r.category);
                  return (
                    <tr key={r.category} className="border-b border-stone-100 last:border-0">
                      <td className="px-5 py-3.5">
                        <span className="mr-2">{meta.emoji}</span>
                        <span className="font-medium text-stone-800">{meta.label}</span>
                      </td>
                      <td className="px-5 py-3.5 text-right font-semibold text-brand-700">
                        {inr(Number(r.rate_per_kg))}
                      </td>
                    </tr>
                  );
                })}
                {rates.length === 0 && (
                  <tr>
                    <td colSpan={2} className="px-5 py-8 text-center text-stone-500">
                      Rates are being updated.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-6xl px-5 pb-20">
        <div className="relative overflow-hidden rounded-3xl bg-brand-800 px-6 py-12 text-center md:px-16 md:py-16">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_80%_at_50%_0%,rgba(255,255,255,0.16),transparent)]"
          />
          <h2 className="relative text-2xl font-bold tracking-tight text-white md:text-4xl">
            Your junk is worth more than you think.
          </h2>
          <p className="relative mx-auto mt-3 max-w-xl text-sm text-brand-100 md:text-base">
            Join sellers earning from scrap they would have thrown away. Free to post, no pickup charges.
          </p>
          <div className="relative mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/register" className="btn bg-white px-6 py-3 text-[15px] text-brand-800 hover:bg-brand-50">
              Create a free account
            </Link>
            <Link
              href="/register?role=kabadiwala"
              className="btn border border-white/30 px-6 py-3 text-[15px] text-white hover:bg-white/10"
            >
              Register as kabadiwala
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-stone-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-5 py-8 sm:flex-row">
          <Logo />
          <p className="text-xs text-stone-500">
            © {new Date().getFullYear()} Kabadiwala. Recycling, made simple.
          </p>
        </div>
      </footer>
    </div>
  );
}

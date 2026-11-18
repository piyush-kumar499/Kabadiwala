import Link from "next/link";
import { cn } from "@/lib/format";

export function Logo({ className, href = "/" }: { className?: string; href?: string }) {
  return (
    <Link href={href} className={cn("group inline-flex items-center gap-2.5", className)}>
      <span className="grid size-9 place-items-center rounded-xl bg-brand-600 text-white shadow-sm transition group-hover:bg-brand-700">
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={1.8}>
          <path
            d="M7.5 8.5 5 11a4.24 4.24 0 0 0 6 6l2.5-2.5M16.5 15.5 19 13a4.24 4.24 0 0 0-6-6l-2.5 2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M14 4.5 19.5 10M10 19.5 4.5 14" strokeLinecap="round" />
        </svg>
      </span>
      <span className="text-[17px] font-bold tracking-tight text-stone-900">
        Kabadi<span className="text-brand-600">wala</span>
      </span>
    </Link>
  );
}

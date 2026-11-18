import Link from "next/link";
import { categoryMeta } from "@/lib/categories";
import { cn } from "@/lib/format";

export function CategoryTile({
  value,
  active,
  href,
  count,
}: {
  value: string;
  active?: boolean;
  href?: string;
  count?: number;
}) {
  const meta = categoryMeta(value);
  const body = (
    <>
      <span className="text-2xl leading-none">{meta.emoji}</span>
      <span className="text-sm font-semibold text-stone-800">{meta.label}</span>
      <span className="text-xs text-stone-500">
        {typeof count === "number" ? `${count} listing${count === 1 ? "" : "s"}` : meta.hint}
      </span>
    </>
  );

  const className = cn(
    "flex flex-col items-start gap-1.5 rounded-2xl border p-4 text-left transition",
    active
      ? "border-brand-500 bg-brand-50/70 ring-2 ring-brand-500/20"
      : "border-stone-200 bg-white hover:border-brand-300 hover:bg-brand-50/40",
  );

  if (href) {
    return (
      <Link href={href} className={className}>
        {body}
      </Link>
    );
  }
  return <div className={className}>{body}</div>;
}

export function EmptyState({
  emoji = "🗂️",
  title,
  description,
  action,
}: {
  emoji?: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="card flex flex-col items-center justify-center gap-2 px-6 py-14 text-center">
      <span className="text-3xl">{emoji}</span>
      <p className="font-semibold text-stone-800">{title}</p>
      {description && <p className="max-w-sm text-sm text-stone-500">{description}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

export function Avatar({ name, className }: { name: string; className?: string }) {
  const letters = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");
  return (
    <span
      className={cn(
        "grid size-9 shrink-0 place-items-center rounded-full bg-brand-100 text-xs font-bold text-brand-800",
        className,
      )}
    >
      {letters || "?"}
    </span>
  );
}

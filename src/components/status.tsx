import { BID_STATUS_LABEL, LISTING_STATUS_LABEL } from "@/lib/categories";
import { cn } from "@/lib/format";

const LISTING_STYLES: Record<string, string> = {
  open: "bg-brand-50 text-brand-700 ring-1 ring-brand-200",
  assigned: "bg-amber-50 text-amber-700 ring-1 ring-amber-200",
  completed: "bg-stone-100 text-stone-600 ring-1 ring-stone-200",
  cancelled: "bg-red-50 text-red-700 ring-1 ring-red-200",
};

const BID_STYLES: Record<string, string> = {
  pending: "bg-sky-50 text-sky-700 ring-1 ring-sky-200",
  accepted: "bg-brand-50 text-brand-700 ring-1 ring-brand-200",
  rejected: "bg-stone-100 text-stone-500 ring-1 ring-stone-200",
  withdrawn: "bg-stone-100 text-stone-500 ring-1 ring-stone-200",
};

export function ListingStatus({ status }: { status: string }) {
  return (
    <span className={cn("chip", LISTING_STYLES[status] ?? LISTING_STYLES.open)}>
      {LISTING_STATUS_LABEL[status] ?? status}
    </span>
  );
}

export function BidStatus({ status }: { status: string }) {
  return (
    <span className={cn("chip", BID_STYLES[status] ?? BID_STYLES.pending)}>
      {BID_STATUS_LABEL[status] ?? status}
    </span>
  );
}

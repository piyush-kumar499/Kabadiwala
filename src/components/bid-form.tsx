"use client";

import { useActionState } from "react";
import { placeBidAction } from "@/app/actions/bids";
import type { ActionState } from "@/app/actions/listings";
import { SubmitButton } from "@/components/submit-button";
import { inr } from "@/lib/format";

export function BidForm({
  listingId,
  weightKg,
  ratePerKg,
  disabled,
  disabledReason,
  existing,
}: {
  listingId: number;
  weightKg: number;
  ratePerKg: number;
  disabled?: boolean;
  disabledReason?: string;
  existing?: { amount: number; status: string } | null;
}) {
  const [state, formAction] = useActionState<ActionState, FormData>(placeBidAction, undefined);

  if (disabled) {
    return (
      <div className="rounded-xl border border-stone-200 bg-stone-50 p-4 text-sm text-stone-600">
        {disabledReason}
      </div>
    );
  }

  const suggested = Math.round(weightKg * ratePerKg);

  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="listing_id" value={listingId} />

      {state?.error && (
        <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>
      )}
      {state?.success && (
        <p className="rounded-xl border border-brand-200 bg-brand-50 px-3 py-2 text-sm text-brand-800">{state.success}</p>
      )}

      <div>
        <label htmlFor="amount" className="label">
          {existing ? "Update your bid (₹)" : "Your offer (₹)"}
        </label>
        <input
          id="amount"
          name="amount"
          type="number"
          min="1"
          step="1"
          required
          defaultValue={existing ? Math.round(existing.amount) : undefined}
          className="input text-lg font-semibold"
          placeholder={String(suggested)}
        />
        <p className="mt-1.5 text-xs text-stone-500">
          Market value at today&apos;s rate: <strong className="text-stone-700">{inr(suggested)}</strong>
          {existing && " · your current bid is shown above"}
        </p>
      </div>

      <div>
        <label htmlFor="message" className="label">
          Message to seller <span className="font-normal text-stone-400">optional</span>
        </label>
        <input id="message" name="message" maxLength={300} className="input" placeholder="I can collect today evening" />
      </div>

      <SubmitButton className="btn-primary w-full py-3" pendingText="Placing bid…">
        {existing ? "Update bid" : "Place bid"}
      </SubmitButton>
      <p className="text-xs leading-relaxed text-stone-500">
        Placing a bid is a commitment. Once the seller accepts, you must complete the pickup.
      </p>
    </form>
  );
}

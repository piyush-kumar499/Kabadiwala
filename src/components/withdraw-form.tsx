"use client";

import { useActionState } from "react";
import { requestWithdrawalAction } from "@/app/actions/wallet";
import type { ActionState } from "@/app/actions/listings";
import { SubmitButton } from "@/components/submit-button";
import { inr } from "@/lib/format";

export function WithdrawForm({ balance }: { balance: number }) {
  const [state, formAction] = useActionState<ActionState, FormData>(requestWithdrawalAction, undefined);

  if (balance < 100) {
    return (
      <p className="text-sm text-stone-500">
        Withdrawals open once your balance reaches {inr(100)}. You currently have{" "}
        <strong className="text-stone-700">{inr(balance)}</strong>.
      </p>
    );
  }

  return (
    <form action={formAction} className="space-y-3">
      {state?.error && (
        <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>
      )}
      {state?.success && (
        <p className="rounded-xl border border-brand-200 bg-brand-50 px-3 py-2 text-sm text-brand-800">{state.success}</p>
      )}

      <div>
        <label htmlFor="amount" className="label">Amount (₹)</label>
        <div className="relative">
          <input
            id="amount"
            name="amount"
            type="number"
            min="100"
            max={balance}
            step="1"
            required
            className="input pr-16"
            placeholder="1000"
          />
          <button
            type="button"
            onClick={() => {
              const el = document.getElementById("amount") as HTMLInputElement | null;
              if (el) el.value = String(Math.floor(balance));
            }}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg bg-stone-100 px-2 py-1 text-xs font-semibold text-stone-600 hover:bg-stone-200"
          >
            Max
          </button>
        </div>
        <p className="mt-1.5 text-xs text-stone-500">Available: {inr(balance)} · minimum ₹100</p>
      </div>

      <div>
        <label htmlFor="method" className="label">Payout method</label>
        <select id="method" name="method" className="input" defaultValue="upi">
          <option value="upi">UPI</option>
          <option value="bank">Bank transfer</option>
        </select>
      </div>

      <div>
        <label htmlFor="account" className="label">UPI ID or account number</label>
        <input id="account" name="account" required className="input" placeholder="name@upi" />
      </div>

      <SubmitButton className="btn-primary w-full" pendingText="Requesting…">
        Request withdrawal
      </SubmitButton>
    </form>
  );
}

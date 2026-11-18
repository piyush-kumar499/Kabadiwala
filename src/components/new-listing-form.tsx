"use client";

import { useActionState, useState } from "react";
import { createListingAction, type ActionState } from "@/app/actions/listings";
import { SubmitButton } from "@/components/submit-button";
import { ImagePicker } from "@/components/image-picker";
import { CATEGORIES, categoryMeta } from "@/lib/categories";
import { inr } from "@/lib/format";

type Rate = { category: string; rate_per_kg: number };

export function NewListingForm({
  rates,
  defaultCity,
  defaultAddress,
}: {
  rates: Rate[];
  defaultCity?: string | null;
  defaultAddress?: string | null;
}) {
  const [state, formAction] = useActionState<ActionState, FormData>(createListingAction, undefined);
  const [category, setCategory] = useState<string>("paper");
  const [weight, setWeight] = useState("");

  const rateMap = new Map(rates.map((r) => [r.category, Number(r.rate_per_kg)]));
  const rate = rateMap.get(category) ?? 0;
  const estimate = weight && Number(weight) > 0 ? Number(weight) * rate : 0;

  return (
    <form action={formAction} className="grid gap-5 lg:grid-cols-[1.35fr_0.65fr]">
      <div className="space-y-5">
        {state?.error && (
          <p className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
            {state.error}
          </p>
        )}

        <div className="card space-y-4 p-5">
          <div>
            <label htmlFor="title" className="label">What are you selling?</label>
            <input
              id="title"
              name="title"
              required
              maxLength={90}
              className="input"
              placeholder="e.g. 30 kg old newspaper and cardboard"
            />
          </div>

          <div>
            <span className="label">Material type</span>
            <input type="hidden" name="category" value={category} />
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {CATEGORIES.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  onClick={() => setCategory(c.value)}
                  className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-sm transition ${
                    category === c.value
                      ? "border-brand-500 bg-brand-50 font-semibold text-brand-800 ring-2 ring-brand-500/15"
                      : "border-stone-200 bg-white text-stone-700 hover:border-stone-300"
                  }`}
                >
                  <span>{c.emoji}</span>
                  <span className="truncate">{c.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="weight_kg" className="label">Approximate weight (kg)</label>
              <input
                id="weight_kg"
                name="weight_kg"
                type="number"
                min="0.1"
                step="0.1"
                required
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                className="input"
                placeholder="25"
              />
            </div>
            <div>
              <label htmlFor="expected_price" className="label">
                Expected price (₹) <span className="font-normal text-stone-400">optional</span>
              </label>
              <input
                id="expected_price"
                name="expected_price"
                type="number"
                min="0"
                step="1"
                className="input"
                placeholder={estimate ? String(Math.round(estimate)) : "Let buyers decide"}
              />
            </div>
          </div>

          <div>
            <label htmlFor="description" className="label">
              Details <span className="font-normal text-stone-400">optional</span>
            </label>
            <textarea
              id="description"
              name="description"
              rows={3}
              maxLength={600}
              className="input resize-y"
              placeholder="Condition, how it's packed, whether it's sorted…"
            />
          </div>

          <ImagePicker />
        </div>

        <div className="card space-y-4 p-5">
          <h2 className="font-semibold text-stone-900">Pickup details</h2>
          <div>
            <label htmlFor="address" className="label">Pickup address</label>
            <input
              id="address"
              name="address"
              required
              defaultValue={defaultAddress ?? ""}
              className="input"
              placeholder="House / flat, street, area"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="city" className="label">City</label>
              <input id="city" name="city" required defaultValue={defaultCity ?? ""} className="input" placeholder="Indore" />
            </div>
            <div>
              <label htmlFor="pincode" className="label">
                Pincode <span className="font-normal text-stone-400">optional</span>
              </label>
              <input id="pincode" name="pincode" inputMode="numeric" maxLength={6} className="input" placeholder="452010" />
            </div>
          </div>
          <div>
            <label htmlFor="pickup_notes" className="label">
              Notes for the kabadiwala <span className="font-normal text-stone-400">optional</span>
            </label>
            <input
              id="pickup_notes"
              name="pickup_notes"
              maxLength={300}
              className="input"
              placeholder="Gate code, best time to visit…"
            />
          </div>
        </div>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
        <div className="card p-5">
          <p className="text-xs font-medium uppercase tracking-wide text-stone-500">Live estimate</p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-brand-700">
            {estimate ? inr(estimate) : "—"}
          </p>
          <p className="mt-1 text-xs text-stone-500">
            {estimate
              ? `${weight} kg × ${inr(rate)}/kg market rate for ${categoryMeta(category).label.toLowerCase()}`
              : "Enter the weight to see an indicative value"}
          </p>
          <div className="mt-4 rounded-xl bg-stone-50 p-3 text-xs leading-relaxed text-stone-600">
            This is only a reference. Real kabadiwalas bid above or below depending on condition and
            quantity — you always choose.
          </div>
        </div>

        <SubmitButton className="btn-primary w-full py-3" pendingText="Posting…">
          Post listing
        </SubmitButton>
        <p className="px-1 text-xs leading-relaxed text-stone-500">
          Your exact address is only shown to the kabadiwala whose bid you accept.
        </p>
      </aside>
    </form>
  );
}

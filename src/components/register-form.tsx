"use client";

import { useActionState, useState } from "react";
import { registerAction, type AuthState } from "@/app/actions/auth";
import { SubmitButton } from "@/components/submit-button";
import { cn } from "@/lib/format";

export function RegisterForm({ defaultRole }: { defaultRole: "user" | "kabadiwala" }) {
  const [state, formAction] = useActionState<AuthState, FormData>(registerAction, undefined);
  const [role, setRole] = useState<"user" | "kabadiwala">(defaultRole);

  return (
    <form action={formAction} className="space-y-4">
      {state?.error && (
        <p className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
          {state.error}
        </p>
      )}

      <div>
        <span className="label">I want to</span>
        <div className="grid grid-cols-2 gap-2 rounded-xl bg-stone-100 p-1">
          {(
            [
              { value: "user", label: "Sell my scrap" },
              { value: "kabadiwala", label: "Buy scrap" },
            ] as const
          ).map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setRole(opt.value)}
              className={cn(
                "rounded-lg px-3 py-2 text-sm font-semibold transition",
                role === opt.value
                  ? "bg-white text-brand-700 shadow-sm"
                  : "text-stone-600 hover:text-stone-800",
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
        <input type="hidden" name="role" value={role} />
      </div>

      <div>
        <label htmlFor="name" className="label">Full name</label>
        <input id="name" name="name" required className="input" placeholder="Riya Sharma" autoComplete="name" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="email" className="label">Email</label>
          <input id="email" name="email" type="email" required className="input" placeholder="you@example.com" autoComplete="email" />
        </div>
        <div>
          <label htmlFor="phone" className="label">Mobile number</label>
          <input id="phone" name="phone" inputMode="numeric" pattern="[0-9]{10}" maxLength={10} required className="input" placeholder="9876543210" autoComplete="tel-national" />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="city" className="label">City</label>
          <input id="city" name="city" required className="input" placeholder="Indore" autoComplete="address-level2" />
        </div>
        <div>
          <label htmlFor="password" className="label">Password</label>
          <input id="password" name="password" type="password" required minLength={8} className="input" placeholder="At least 8 characters" autoComplete="new-password" />
        </div>
      </div>

      <div>
        <label htmlFor="confirm" className="label">Confirm password</label>
        <input id="confirm" name="confirm" type="password" required minLength={8} className="input" autoComplete="new-password" />
      </div>

      {role === "kabadiwala" ? (
        <div>
          <label htmlFor="shop_name" className="label">Shop / business name</label>
          <input id="shop_name" name="shop_name" required className="input" placeholder="Khan Scrap Traders" />
          <p className="mt-1.5 text-xs text-stone-500">
            Our team verifies new buyers before they can place bids.
          </p>
        </div>
      ) : (
        <div>
          <label htmlFor="address" className="label">
            Pickup address <span className="font-normal text-stone-400">(optional)</span>
          </label>
          <input id="address" name="address" className="input" placeholder="12, Vijay Nagar" autoComplete="street-address" />
        </div>
      )}

      <SubmitButton className="btn-primary w-full" pendingText="Creating account…">
        Create account
      </SubmitButton>

      <p className="text-xs leading-relaxed text-stone-500">
        By continuing you agree to keep the platform honest: descriptions must match the actual scrap,
        and pickups must be honoured once a bid is accepted.
      </p>
    </form>
  );
}

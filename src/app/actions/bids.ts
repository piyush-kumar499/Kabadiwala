"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db, one } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import type { ActionState } from "./listings";

const bidSchema = z.object({
  listing_id: z.coerce.number().int().positive(),
  amount: z.coerce.number().positive("Enter the amount you will pay").max(10_000_000),
  message: z.string().trim().max(300).optional(),
});

export async function placeBidAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Please log in again." };
  if (user.role !== "kabadiwala") {
    return { error: "Only verified kabadiwala accounts can place bids." };
  }

  const parsed = bidSchema.safeParse({
    listing_id: formData.get("listing_id"),
    amount: formData.get("amount"),
    message: formData.get("message") || undefined,
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the bid details." };
  }

  const { listing_id, amount, message } = parsed.data;

  const listing = await one<{ id: number; seller_id: number; status: string; weight_kg: number }>(
    "SELECT id, seller_id, status, weight_kg FROM listings WHERE id = ?",
    [listing_id],
  );
  if (!listing) return { error: "This listing no longer exists." };
  if (listing.seller_id === user.id) return { error: "You cannot bid on your own listing." };
  if (listing.status !== "open") return { error: "This listing is no longer accepting bids." };

  const existing = await one<{ id: number; status: string }>(
    "SELECT id, status FROM bids WHERE listing_id = ? AND buyer_id = ?",
    [listing_id, user.id],
  );

  if (existing && existing.status === "accepted") {
    return { error: "Your bid for this listing has already been accepted." };
  }

  if (existing) {
    await db.execute({
      sql: `UPDATE bids SET amount = ?, message = ?, status = 'pending', created_at = CURRENT_TIMESTAMP
            WHERE id = ?`,
      args: [amount, message || null, existing.id],
    });
  } else {
    await db.execute({
      sql: "INSERT INTO bids (listing_id, buyer_id, amount, message) VALUES (?, ?, ?, ?)",
      args: [listing_id, user.id, amount, message || null],
    });
  }

  revalidatePath(`/market/${listing_id}`);
  revalidatePath("/market");
  revalidatePath("/bids");
  return { success: existing ? "Your bid was updated." : "Bid placed. The seller will get in touch." };
}

export async function withdrawBidAction(formData: FormData): Promise<void> {
  const user = await getCurrentUser();
  if (!user) return;

  const bidId = Number(formData.get("bid_id"));
  if (!Number.isFinite(bidId)) return;

  await db.execute({
    sql: "UPDATE bids SET status = 'withdrawn' WHERE id = ? AND buyer_id = ? AND status = 'pending'",
    args: [bidId, user.id],
  });

  revalidatePath("/bids");
  revalidatePath("/market");
}

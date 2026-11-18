"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db, one } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { CATEGORIES } from "@/lib/categories";

export type ActionState = { error?: string; success?: string } | undefined;

const createSchema = z.object({
  title: z.string().trim().min(4, "Give your scrap a short title").max(90),
  category: z.enum(CATEGORIES.map((c) => c.value) as [string, ...string[]]),
  weight_kg: z.coerce.number().positive("Weight must be more than 0").max(50000),
  expected_price: z.coerce.number().min(0).max(10_000_000).optional(),
  description: z.string().trim().max(600).optional(),
  address: z.string().trim().min(6, "Add a pickup address").max(200),
  city: z.string().trim().min(2, "Add your city").max(60),
  pincode: z
    .string()
    .trim()
    .regex(/^[0-9]{6}$/, "Pincode must be 6 digits")
    .optional()
    .or(z.literal("").transform(() => undefined)),
  pickup_notes: z.string().trim().max(300).optional(),
  image: z.string().optional(),
});

export async function createListingAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Please log in again." };
  if (user.role !== "user") return { error: "Only seller accounts can post scrap listings." };

  const raw = Object.fromEntries(formData) as Record<string, string>;
  const parsed = createSchema.safeParse({
    ...raw,
    expected_price: raw.expected_price ? raw.expected_price : undefined,
    pincode: raw.pincode || undefined,
    image: raw.image || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Please check the form." };
  }

  const d = parsed.data;
  const image = d.image && d.image.startsWith("data:image/") ? d.image : null;

  const res = await db.execute({
    sql: `INSERT INTO listings
            (seller_id, title, category, description, weight_kg, expected_price,
             address, city, pincode, pickup_notes, image)
          VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
    args: [
      user.id,
      d.title,
      d.category,
      d.description || null,
      d.weight_kg,
      d.expected_price ?? null,
      d.address,
      d.city,
      d.pincode ?? null,
      d.pickup_notes || null,
      image,
    ],
  });

  revalidatePath("/my-listings");
  revalidatePath("/market");
  redirect(`/my-listings/${Number(res.lastInsertRowid)}`);
}

export async function cancelListingAction(formData: FormData): Promise<void> {
  const user = await getCurrentUser();
  if (!user) return;

  const listingId = Number(formData.get("listing_id"));
  if (!Number.isFinite(listingId)) return;

  const listing = await one<{ id: number; seller_id: number; status: string }>(
    "SELECT id, seller_id, status FROM listings WHERE id = ?",
    [listingId],
  );
  if (!listing || listing.seller_id !== user.id) return;
  if (listing.status === "completed") return;

  await db.batch(
    [
      { sql: "UPDATE listings SET status = 'cancelled' WHERE id = ?", args: [listingId] },
      {
        sql: "UPDATE bids SET status = 'rejected' WHERE listing_id = ? AND status IN ('pending','accepted')",
        args: [listingId],
      },
    ],
    "write",
  );

  revalidatePath("/my-listings");
  revalidatePath(`/my-listings/${listingId}`);
  revalidatePath("/market");
}

export async function acceptBidAction(formData: FormData): Promise<void> {
  const user = await getCurrentUser();
  if (!user) return;

  const listingId = Number(formData.get("listing_id"));
  const bidId = Number(formData.get("bid_id"));
  if (!Number.isFinite(listingId) || !Number.isFinite(bidId)) return;

  const listing = await one<{ id: number; seller_id: number; status: string }>(
    "SELECT id, seller_id, status FROM listings WHERE id = ?",
    [listingId],
  );
  if (!listing || listing.seller_id !== user.id || listing.status !== "open") return;

  const bid = await one<{ id: number; buyer_id: number; amount: number; status: string }>(
    "SELECT id, buyer_id, amount, status FROM bids WHERE id = ? AND listing_id = ?",
    [bidId, listingId],
  );
  if (!bid || bid.status !== "pending") return;

  await db.batch(
    [
      {
        sql: `UPDATE listings
              SET status = 'assigned', accepted_bid_id = ?, buyer_id = ?, agreed_amount = ?
              WHERE id = ? AND status = 'open'`,
        args: [bid.id, bid.buyer_id, bid.amount, listingId],
      },
      { sql: "UPDATE bids SET status = 'accepted' WHERE id = ?", args: [bid.id] },
      {
        sql: "UPDATE bids SET status = 'rejected' WHERE listing_id = ? AND id <> ? AND status = 'pending'",
        args: [listingId, bid.id],
      },
    ],
    "write",
  );

  revalidatePath(`/my-listings/${listingId}`);
  revalidatePath("/my-listings");
  revalidatePath("/market");
}

/** Seller confirms the kabadiwala collected the scrap → money lands in the wallet. */
export async function confirmPickupAction(formData: FormData): Promise<void> {
  const user = await getCurrentUser();
  if (!user) return;

  const listingId = Number(formData.get("listing_id"));
  if (!Number.isFinite(listingId)) return;

  const listing = await one<{
    id: number;
    seller_id: number;
    status: string;
    agreed_amount: number | null;
    buyer_id: number | null;
  }>("SELECT id, seller_id, status, agreed_amount, buyer_id FROM listings WHERE id = ?", [listingId]);

  if (!listing || listing.seller_id !== user.id || listing.status !== "assigned") return;
  if (!listing.agreed_amount) return;

  await db.batch(
    [
      {
        sql: "UPDATE listings SET status = 'completed', completed_at = CURRENT_TIMESTAMP WHERE id = ?",
        args: [listingId],
      },
      {
        sql: `INSERT INTO transactions (user_id, listing_id, kind, amount, status, note)
              VALUES (?, ?, 'sale', ?, 'completed', ?)`,
        args: [user.id, listingId, listing.agreed_amount, `Sale of listing #${listingId}`],
      },
    ],
    "write",
  );

  revalidatePath(`/my-listings/${listingId}`);
  revalidatePath("/my-listings");
  revalidatePath("/wallet");
  revalidatePath("/dashboard");
}

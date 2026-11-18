"use server";

import { revalidatePath } from "next/cache";
import { db, one } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") return null;
  return user;
}

export async function setVerifiedAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  if (!admin) return;

  const userId = Number(formData.get("user_id"));
  const verified = formData.get("verified") === "1" ? 1 : 0;
  if (!Number.isFinite(userId)) return;

  await db.execute({
    sql: "UPDATE users SET verified = ? WHERE id = ? AND role = 'kabadiwala'",
    args: [verified, userId],
  });

  revalidatePath("/admin/users");
  revalidatePath("/admin");
}

export async function resolveWithdrawalAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  if (!admin) return;

  const withdrawalId = Number(formData.get("withdrawal_id"));
  const decision = String(formData.get("decision"));
  if (!Number.isFinite(withdrawalId) || !["paid", "rejected"].includes(decision)) return;

  const wd = await one<{ id: number; user_id: number; amount: number; status: string }>(
    "SELECT id, user_id, amount, status FROM withdrawals WHERE id = ?",
    [withdrawalId],
  );
  if (!wd || wd.status !== "pending") return;

  if (decision === "paid") {
    await db.batch(
      [
        {
          sql: "UPDATE withdrawals SET status = 'paid', processed_at = CURRENT_TIMESTAMP WHERE id = ?",
          args: [withdrawalId],
        },
        {
          sql: `UPDATE transactions SET status = 'completed'
                WHERE withdrawal_id = ? AND kind = 'withdrawal'`,
          args: [withdrawalId],
        },
      ],
      "write",
    );
  } else {
    await db.batch(
      [
        {
          sql: "UPDATE withdrawals SET status = 'rejected', processed_at = CURRENT_TIMESTAMP WHERE id = ?",
          args: [withdrawalId],
        },
        {
          sql: `UPDATE transactions SET status = 'rejected'
                WHERE withdrawal_id = ? AND kind = 'withdrawal'`,
          args: [withdrawalId],
        },
      ],
      "write",
    );
  }

  revalidatePath("/admin");
  revalidatePath("/wallet");
}

export async function updateRateAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  if (!admin) return;

  const category = String(formData.get("category"));
  const rate = Number(formData.get("rate_per_kg"));
  if (!category || !Number.isFinite(rate) || rate < 0) return;

  await db.execute({
    sql: `INSERT INTO material_rates (category, rate_per_kg) VALUES (?, ?)
          ON CONFLICT(category) DO UPDATE SET rate_per_kg = excluded.rate_per_kg,
                                             updated_at = CURRENT_TIMESTAMP`,
    args: [category, rate],
  });

  revalidatePath("/admin");
  revalidatePath("/");
}

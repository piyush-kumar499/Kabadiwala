"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db, one } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import type { ActionState } from "./listings";

const withdrawalSchema = z.object({
  amount: z.coerce.number().positive("Enter an amount").max(500000),
  method: z.enum(["upi", "bank"]),
  account: z.string().trim().min(3, "Enter your UPI ID or account number").max(120),
});

export async function requestWithdrawalAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Please log in again." };

  const parsed = withdrawalSchema.safeParse({
    amount: formData.get("amount"),
    method: formData.get("method") ?? "upi",
    account: formData.get("account"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the details." };
  }

  const balanceRow = await one<{ balance: number }>(
    `SELECT COALESCE(SUM(amount), 0) AS balance
     FROM transactions
     WHERE user_id = ? AND status <> 'rejected'`,
    [user.id],
  );
  const balance = Number(balanceRow?.balance ?? 0);

  if (parsed.data.amount > balance) {
    return { error: `You can withdraw up to ₹${balance.toFixed(0)} right now.` };
  }
  if (parsed.data.amount < 100) {
    return { error: "Minimum withdrawal is ₹100." };
  }

  const wd = await db.execute({
    sql: "INSERT INTO withdrawals (user_id, amount, method, account) VALUES (?, ?, ?, ?)",
    args: [user.id, parsed.data.amount, parsed.data.method, parsed.data.account],
  });

  await db.execute({
    sql: `INSERT INTO transactions (user_id, withdrawal_id, kind, amount, status, note)
          VALUES (?, ?, 'withdrawal', ?, 'pending', ?)`,
    args: [
      user.id,
      Number(wd.lastInsertRowid),
      -parsed.data.amount,
      `Withdrawal request to ${parsed.data.account}`,
    ],
  });

  revalidatePath("/wallet");
  return { success: "Withdrawal requested. You'll be paid within 2 working days." };
}

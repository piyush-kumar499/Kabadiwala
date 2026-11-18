"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db, one } from "@/lib/db";
import { clearSessionCookie, hashPassword, setSessionCookie, verifyPassword } from "@/lib/auth";
import type { Role } from "@/lib/session";

export type AuthState = { error?: string; ok?: boolean } | undefined;

const registerSchema = z
  .object({
    name: z.string().trim().min(2, "Enter your full name").max(80),
    email: z.string().trim().toLowerCase().email("Enter a valid email address"),
    phone: z
      .string()
      .trim()
      .regex(/^[0-9]{10}$/, "Enter a 10-digit mobile number"),
    password: z.string().min(8, "Password must be at least 8 characters").max(72),
    confirm: z.string(),
    role: z.enum(["user", "kabadiwala"]),
    city: z.string().trim().min(2, "Enter your city").max(60),
    address: z.string().trim().max(200).optional(),
    shop_name: z.string().trim().max(80).optional(),
  })
  .refine((d) => d.password === d.confirm, {
    message: "Passwords do not match",
    path: ["confirm"],
  })
  .refine((d) => d.role !== "kabadiwala" || (d.shop_name?.length ?? 0) >= 2, {
    message: "Enter your shop or business name",
    path: ["shop_name"],
  });

export async function registerAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = registerSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    phone: formData.get("phone"),
    password: formData.get("password"),
    confirm: formData.get("confirm"),
    role: formData.get("role") ?? "user",
    city: formData.get("city"),
    address: formData.get("address") ?? undefined,
    shop_name: formData.get("shop_name") ?? undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Please check the form and try again." };
  }

  const data = parsed.data;
  const existing = await one<{ id: number }>("SELECT id FROM users WHERE email = ?", [data.email]);
  if (existing) {
    return { error: "An account with this email already exists. Try logging in instead." };
  }

  const passwordHash = await hashPassword(data.password);
  const result = await db.execute({
    sql: `INSERT INTO users (name, email, password_hash, phone, role, city, address, shop_name)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [
      data.name,
      data.email,
      passwordHash,
      data.phone,
      data.role,
      data.city,
      data.address || null,
      data.role === "kabadiwala" ? data.shop_name || null : null,
    ],
  });

  const userId = Number(result.lastInsertRowid);
  await setSessionCookie({
    uid: userId,
    role: data.role as Role,
    name: data.name,
    email: data.email,
  });

  redirect("/dashboard?welcome=1");
}

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  password: z.string().min(1, "Enter your password"),
});

export async function loginAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid details." };
  }

  const user = await one<{
    id: number;
    name: string;
    email: string;
    password_hash: string;
    role: Role;
  }>("SELECT id, name, email, password_hash, role FROM users WHERE email = ?", [parsed.data.email]);

  if (!user || !(await verifyPassword(parsed.data.password, user.password_hash))) {
    return { error: "Email or password is incorrect." };
  }

  await setSessionCookie({ uid: user.id, role: user.role, name: user.name, email: user.email });

  const next = String(formData.get("next") ?? "");
  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
  redirect(safeNext);
}

export async function logoutAction(): Promise<void> {
  await clearSessionCookie();
  revalidatePath("/", "layout");
  redirect("/");
}

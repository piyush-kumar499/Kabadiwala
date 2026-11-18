import type { Metadata } from "next";
import { AuthFooterLink, AuthShell } from "@/components/auth-shell";
import { RegisterForm } from "@/components/register-form";

export const metadata: Metadata = { title: "Create account" };

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string }>;
}) {
  const { role } = await searchParams;
  const defaultRole = role === "kabadiwala" ? "kabadiwala" : "user";

  return (
    <AuthShell
      title="Create your account"
      subtitle={
        defaultRole === "kabadiwala"
          ? "Register your scrap shop and start bidding on local listings."
          : "Start turning your scrap into cash in a few minutes."
      }
      footer={
        <>
          Already have an account? <AuthFooterLink href="/login" label="Log in" />
        </>
      }
    >
      <RegisterForm defaultRole={defaultRole} />
    </AuthShell>
  );
}

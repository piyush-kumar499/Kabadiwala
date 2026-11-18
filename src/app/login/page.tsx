import type { Metadata } from "next";
import { AuthFooterLink, AuthShell } from "@/components/auth-shell";
import { LoginForm } from "@/components/login-form";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Log in to track your listings, bids and wallet."
      footer={
        <>
          New here? <AuthFooterLink href="/register" label="Create an account" />
        </>
      }
    >
      <LoginForm next={next} />
    </AuthShell>
  );
}

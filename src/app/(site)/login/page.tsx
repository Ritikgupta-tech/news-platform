import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm, AuthLinks } from "@/components/auth/AuthForm";
import { safeNextPath } from "@/server/auth/http";
import { getCurrentUser } from "@/server/auth/current-user";

export const metadata: Metadata = {
  title: "Sign in",
  robots: { index: false },
  alternates: { canonical: "/login" },
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNextPath((await searchParams).next);
  if (await getCurrentUser()) redirect(next);
  return (
    <div className="auth-shell">
      <section className="auth" aria-labelledby="login-h">
        <span className="auth__eyebrow">Reader &amp; Subscriber Access</span>
        <h1 id="login-h">Sign in to E News</h1>
        <p className="muted">Access saved articles, reading history, and briefing preferences.</p>
        <AuthForm
          endpoint="/api/v1/auth/login"
          submitLabel="Sign in"
          redirectTo={next}
          fields={[
            { name: "email", label: "Email address", type: "email", autoComplete: "email" },
            { name: "password", label: "Password", type: "password", autoComplete: "current-password" },
          ]}
          footer={
            <AuthLinks
              links={[
                { href: "/forgot-password", label: "Forgot password?" },
                { href: "/register", label: "Create an account" },
              ]}
            />
          }
        />
        <p className="auth__footnote">
          Newsroom authors, editors, and administrators sign in here using their assigned staff credentials. Role permissions are enforced server-side.
        </p>
      </section>
    </div>
  );
}

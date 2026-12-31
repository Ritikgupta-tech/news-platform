import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm, AuthLinks } from "@/components/auth/AuthForm";
import { getCurrentUser } from "@/server/auth/current-user";

export const metadata: Metadata = {
  title: "Create account",
  robots: { index: false },
  alternates: { canonical: "/register" },
};

export default async function RegisterPage() {
  if (await getCurrentUser()) redirect("/");
  return (
    <div className="auth-shell">
      <section className="auth" aria-labelledby="register-h">
        <span className="auth__eyebrow">Reader Membership</span>
        <h1 id="register-h">Create your reader account</h1>
        <p className="muted">Save articles across devices, follow topics, and manage your reading history.</p>
        <AuthForm
          endpoint="/api/v1/auth/register"
          submitLabel="Create account"
          redirectTo="/"
          withTimezone
          fields={[
            { name: "name", label: "Full name", type: "text", autoComplete: "name" },
            { name: "email", label: "Email address", type: "email", autoComplete: "email" },
            {
              name: "password",
              label: "Password",
              type: "password",
              autoComplete: "new-password",
              hint: "At least 10 characters. A long passphrase works best.",
            },
          ]}
          footer={
            <>
              Already registered? <AuthLinks links={[{ href: "/login", label: "Sign in" }]} />
            </>
          }
        />
        <p className="auth__footnote">
          All new accounts receive standard reader access. You can export or permanently delete your account at any time in Profile &amp; Security.
        </p>
      </section>
    </div>
  );
}

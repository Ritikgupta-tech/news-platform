"use client";

import { useId, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";

type Status =
  | { kind: "idle" }
  | { kind: "submitting" }
  | { kind: "success"; message: string }
  | { kind: "error"; message: string };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Posts to POST /api/v1/newsletter/subscribe (double opt-in).
 * Architectural Obsidian broadsheet sheet with high-contrast controls.
 */
export function NewsletterCard({ endpoint = "/api/v1/newsletter/subscribe" }: { endpoint?: string }) {
  const id = useId();
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!EMAIL_RE.test(email.trim())) {
      return setStatus({ kind: "error", message: "Please enter a valid email address." });
    }
    if (!consent) {
      return setStatus({ kind: "error", message: "Please confirm you wish to receive the briefing." });
    }
    setStatus({ kind: "submitting" });
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), consent: true }),
      });
      const body = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
      if (res.ok) {
        setEmail("");
        setConsent(false);
        return setStatus({ kind: "success", message: "Check your inbox to confirm your double opt-in subscription." });
      }
      if (res.status === 409) {
        return setStatus({ kind: "error", message: "This email address is already subscribed." });
      }
      if (res.status === 422 || res.status === 400) {
        return setStatus({ kind: "error", message: body?.error?.message ?? "Please check your details and try again." });
      }
      return setStatus({ kind: "error", message: "Service temporarily unavailable. Please try again later." });
    } catch {
      setStatus({ kind: "error", message: "Network error. Please try again." });
    }
  }

  return (
    <section className="newsletter newsletter--executive" aria-labelledby={`${id}-h`}>
      <div className="newsletter__header">
        <div className="newsletter__copy">
          <span className="newsletter__eyebrow">The Morning Briefing</span>
          <h2 id={`${id}-h`}>Essential international reporting, condensed once each morning.</h2>
          <p>
            A concise editorial dispatch covering global affairs, economics, science, and culture. Double opt-in confirmation; unsubscribe anytime in one click.
          </p>
        </div>
      </div>

      <form onSubmit={onSubmit} noValidate className="newsletter__form">
        <div className="newsletter__row">
          <label htmlFor={`${id}-email`} className="visually-hidden">
            Email address
          </label>
          <div className="newsletter__input-wrap">
            <Icon name="mail" size={17} className="newsletter__input-icon" />
            <input
              id={`${id}-email`}
              type="email"
              inputMode="email"
              autoComplete="email"
              placeholder="name@organization.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-describedby={`${id}-status`}
            />
          </div>
          <Button type="submit" variant="primary" className="btn--gold-solid" disabled={status.kind === "submitting"}>
            {status.kind === "submitting" ? "Sending…" : "Subscribe Free"}
          </Button>
        </div>

        <label className="check">
          <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
          <span>I agree to receive The Morning Briefing by email and understand I can unsubscribe at any time.</span>
        </label>

        <p id={`${id}-status`} aria-live="polite" className={`form-status form-status--${status.kind}`}>
          {status.kind === "error" || status.kind === "success" ? status.message : ""}
        </p>
      </form>
    </section>
  );
}

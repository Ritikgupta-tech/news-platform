"use client";

import { useState } from "react";
import Link from "next/link";
import type { SessionUser } from "@/types/news";

interface Props {
  user: SessionUser | null;
}

interface Tier {
  id: string;
  name: string;
  tagline: string;
  monthlyPrice: number;
  annualPrice: number;
  featured?: boolean;
  features: string[];
  badge?: string;
  buttonLabel: string;
}

const TIERS: Tier[] = [
  {
    id: "standard",
    name: "Digital Standard",
    tagline: "Essential independent global reporting and daily editorial briefings.",
    monthlyPrice: 12,
    annualPrice: 120,
    features: [
      "Full digital access on web and mobile",
      "Daily Morning Briefing newsletter",
      "Saved stories and reading history sync",
      "Reader commentary participation",
      "Access to recent newsroom archive",
    ],
    buttonLabel: "Preview Digital Standard",
  },
  {
    id: "executive",
    name: "Executive All-Access",
    tagline: "In-depth reporting, focus reading controls, and ad-free presentation.",
    monthlyPrice: 28,
    annualPrice: 280,
    featured: true,
    badge: "Recommended Tier",
    features: [
      "Everything in Digital Standard",
      "Ad-free reading across every editorial desk",
      "Spoken article summary playback",
      "Planned access to expanded digital archives",
      "Priority desk newsletters and briefing editions",
      "Early access to new multimedia formats",
    ],
    buttonLabel: "Preview Executive All-Access",
  },
  {
    id: "institutional",
    name: "Institutional Newsroom",
    tagline: "Team access designed for research desks, universities, and organizations.",
    monthlyPrice: 85,
    annualPrice: 850,
    features: [
      "Planned team licensing for up to 10 seats",
      "Corporate reprint and syndication inquiries",
      "Dedicated editorial liaison contact",
      "Consolidated invoicing (upon billing activation)",
      "Custom organization access options",
      "Priority technical support channel",
    ],
    buttonLabel: "Preview Institutional Tier",
  },
];

// Dynamically calculate accurate savings percentage from actual pricing (120 vs 144 = 17%)
const ANNUAL_SAVINGS_PCT = Math.round(
  ((TIERS[0]!.monthlyPrice * 12 - TIERS[0]!.annualPrice) / (TIERS[0]!.monthlyPrice * 12)) * 100
);

export function SubscriptionPlans({ user }: Props) {
  const [billingCycle, setBillingCycle] = useState<"monthly" | "annual">("annual");
  const [selectedTier, setSelectedTier] = useState<string | null>(null);
  const [demoNotice, setDemoNotice] = useState<string | null>(null);

  const handleSelect = (tier: Tier) => {
    setSelectedTier(tier.id);
    setDemoNotice(
      `Preview only: ${tier.name} (${billingCycle === "annual" ? "Annual" : "Monthly"}). Live payment processing is not connected in this environment, so no order was placed and no payment method was charged.`
    );
  };

  return (
    <div className="subscription-container">
      {/* Honest Unconnected Billing Notice */}
      <div className="sandbox-alert-banner" role="status">
        <div className="sandbox-alert-badge">
          <span>Preview Environment · Payments Not Connected</span>
        </div>
        <p className="sandbox-alert-text">
          Subscription tiers below represent the planned membership structure. External payment processing (e.g., Stripe) is not connected in this build; no charges are processed and no paid entitlements are activated.
        </p>
      </div>

      {/* Billing Cycle Switcher */}
      <div className="billing-cycle-switch">
        <div className="switch-group" role="radiogroup" aria-label="Billing frequency">
          <button
            type="button"
            role="radio"
            aria-checked={billingCycle === "monthly"}
            className={`cycle-btn ${billingCycle === "monthly" ? "is-active" : ""}`}
            onClick={() => setBillingCycle("monthly")}
          >
            Monthly
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={billingCycle === "annual"}
            className={`cycle-btn ${billingCycle === "annual" ? "is-active" : ""}`}
            onClick={() => setBillingCycle("annual")}
          >
            Annual
            <span className="save-badge">SAVE {ANNUAL_SAVINGS_PCT}%</span>
          </button>
        </div>
      </div>

      {/* Tier Cards Grid */}
      <div className="subscription-tier-grid">
        {TIERS.map((tier) => {
          const annualTotal = tier.annualPrice;
          const monthlyEquivalent =
            billingCycle === "annual" ? (tier.annualPrice / 12).toFixed(tier.annualPrice % 12 === 0 ? 0 : 2) : String(tier.monthlyPrice);

          return (
            <div
              key={tier.id}
              className={`tier-card ${tier.featured ? "tier-card--featured" : ""} ${
                selectedTier === tier.id ? "tier-card--selected" : ""
              }`}
            >
              {tier.badge ? <div className="tier-card__crest">{tier.badge}</div> : null}

              <div className="tier-card__head">
                <h3 className="tier-card__title">{tier.name}</h3>
                <p className="tier-card__tagline">{tier.tagline}</p>
              </div>

              <div className="tier-card__pricing">
                <span className="tier-price__currency">$</span>
                <span className="tier-price__amount">{monthlyEquivalent}</span>
                <span className="tier-price__period">/ month</span>
              </div>
              <div className="tier-card__billing-detail">
                {billingCycle === "annual" ? (
                  <span>Billed annually at ${annualTotal}/year</span>
                ) : (
                  <span>Billed monthly, cancel anytime</span>
                )}
              </div>

              <hr className="tier-card__divider" />

              <div className="tier-card__features">
                <span className="features-headline">Included Privileges</span>
                <ul className="tier-features-list">
                  {tier.features.map((feature, idx) => (
                    <li key={idx} className="tier-feature-item">
                      <span className="check-icon" aria-hidden="true">✓</span>
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="tier-card__action">
                {user ? (
                  <button
                    type="button"
                    className={`btn btn--full ${tier.featured ? "btn--gold" : "btn--secondary"}`}
                    onClick={() => handleSelect(tier)}
                  >
                    {tier.buttonLabel}
                  </button>
                ) : (
                  <Link
                    href={`/register?plan=${tier.id}&billing=${billingCycle}`}
                    className={`btn btn--full ${tier.featured ? "btn--gold" : "btn--secondary"}`}
                  >
                    Create Free Reader Account
                  </Link>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {demoNotice ? (
        <div className="subscription-feedback-modal" role="status" aria-live="polite">
          <div className="feedback-content">
            <h4>Tier Preview Recorded Locally</h4>
            <p>{demoNotice}</p>
            <div className="feedback-actions">
              <Link href="/profile" className="btn btn--secondary btn--sm">
                View Account Profile
              </Link>
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={() => setDemoNotice(null)}
              >
                Dismiss
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

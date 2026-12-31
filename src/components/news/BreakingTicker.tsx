"use client";

import { useState } from "react";
import Link from "next/link";
import type { ArticleSummary } from "@/types/news";

/**
 * Infinite horizontal editorial breaking news ticker (CSS-owned motion).
 * - Renders ONLY real published articles with isBreaking === true (falls back to "Latest Dispatches"
 *   label when none are marked breaking — never fabricates breaking alerts or fake LIVE beacons).
 * - Supports pause on hover, pause on focus, manual Pause/Play toggle, and prefers-reduced-motion.
 */
export function BreakingTicker({ items }: { items: ArticleSummary[] }) {
  const [paused, setPaused] = useState(false);

  if (items.length === 0) return null;
  const hasBreaking = items.some((a) => a.isBreaking);
  // Duplicate once for seamless CSS marquee loop
  const trackItems = items.length >= 2 ? [...items, ...items] : items;

  return (
    <section
      className={`breaking-ticker ${paused ? "is-paused" : ""}`}
      aria-label={hasBreaking ? "Breaking dispatches" : "Latest dispatch headlines"}
    >
      <div className="breaking-ticker__badge">
        {hasBreaking ? <span className="breaking-beacon" aria-hidden="true" /> : null}
        <span>{hasBreaking ? "BREAKING" : "DISPATCH"}</span>
      </div>

      <div className="breaking-ticker__viewport">
        <div className={`breaking-ticker__track ${items.length < 2 ? "is-static" : ""}`}>
          {trackItems.map((item, idx) => (
            <span key={`${item.id}-${idx}`} className="breaking-ticker__item" aria-hidden={idx >= items.length}>
              <span className="breaking-ticker__cat">{item.category.name}</span>
              <Link
                href={`/news/${item.slug}`}
                tabIndex={idx >= items.length ? -1 : 0}
                className="breaking-ticker__link"
              >
                {item.title}
              </Link>
              <span className="breaking-ticker__sep" aria-hidden="true">◆</span>
            </span>
          ))}
        </div>
      </div>

      {items.length >= 2 ? (
        <button
          type="button"
          className="breaking-ticker__toggle"
          aria-pressed={paused}
          aria-label={paused ? "Resume headline ticker" : "Pause headline ticker"}
          onClick={() => setPaused((p) => !p)}
        >
          {paused ? "Play" : "Pause"}
        </button>
      ) : null}
    </section>
  );
}

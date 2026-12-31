"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { formatDate, formatRelative } from "@/lib/format";
import type { ArticleSummary } from "@/types/news";

interface ApiArticle {
  id: string;
  slug: string;
  title: string;
  publishedAt: string | null;
  category: { slug: string; name: string };
  author: { name: string };
  readingMinutes: number;
}

const FILTER_DESKS = [
  { id: "all", label: "All" },
  { id: "world", label: "World" },
  { id: "business", label: "Business" },
  { id: "technology", label: "Tech" },
];

/**
 * Interactive Chronological Dispatch Timeline.
 * - Initial SSR data from real database articles; Refresh queries GET /api/v1/articles?scope=public.
 * - Smooth Framer Motion fade-and-slide item transitions + CSS skeleton shimmer loading state.
 * - Honest labeling ("PUBLISHED FEED" — never pretends to be a WebSocket live blog).
 */
export function DispatchTimeline({ items: initialItems }: { items: ArticleSummary[] }) {
  const [items, setItems] = useState<ApiArticle[]>(() =>
    initialItems.slice(0, 6).map((a) => ({
      id: a.id,
      slug: a.slug,
      title: a.title,
      publishedAt: a.publishedAt,
      category: a.category,
      author: { name: a.author.name },
      readingMinutes: a.readingMinutes,
    }))
  );
  const [desk, setDesk] = useState("all");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refreshCount, setRefreshCount] = useState(0);

  const loadFeed = useCallback(async (targetDesk: string) => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        scope: "public",
        page: "1",
        pageSize: "6",
      });
      if (targetDesk !== "all") params.set("category", targetDesk);
      const res = await fetch(`/api/v1/articles?${params.toString()}`);
      if (!res.ok) throw new Error("fetch_failed");
      const json = (await res.json()) as { data?: ApiArticle[] };
      setItems(Array.isArray(json.data) ? json.data : []);
      setRefreshCount((c) => c + 1);
    } catch {
      setError("Could not refresh feed right now.");
    } finally {
      setLoading(false);
    }
  }, []);

  if (initialItems.length === 0 && items.length === 0 && !loading) return null;

  return (
    <section className="timeline-card" aria-labelledby="timeline-heading">
      <div className="timeline-card__head">
        <div>
          <span className="bento-kicker bento-kicker--blue">Chronological Feed</span>
          <h3 id="timeline-heading">Dispatch Timeline</h3>
        </div>
        <button
          type="button"
          className="timeline-refresh-btn"
          onClick={() => loadFeed(desk)}
          disabled={loading}
          aria-label="Refresh dispatch timeline"
        >
          {loading ? "Syncing…" : "Refresh"}
        </button>
      </div>

      <div className="timeline-filters" role="tablist" aria-label="Filter timeline by desk">
        {FILTER_DESKS.map((d) => (
          <button
            key={d.id}
            type="button"
            role="tab"
            aria-selected={desk === d.id}
            className={`timeline-chip ${desk === d.id ? "is-active" : ""}`}
            onClick={() => {
              setDesk(d.id);
              loadFeed(d.id);
            }}
          >
            {d.label}
          </button>
        ))}
      </div>

      {error ? (
        <p className="timeline-error" role="alert">{error}</p>
      ) : null}

      {loading ? (
        <div className="timeline-skeletons" aria-busy="true" aria-label="Loading latest dispatches">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="timeline-skel-row">
              <span className="shimmer shimmer--short" />
              <span className="shimmer shimmer--long" />
              <span className="shimmer shimmer--mid" />
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <p className="timeline-empty" role="status">
          No published dispatches found for this desk yet.
        </p>
      ) : (
        <ol className="timeline-list" aria-live="polite">
          <AnimatePresence mode="popLayout" initial={false}>
            {items.map((item, idx) => (
              <motion.li
                key={`${item.id}-${refreshCount}`}
                className="timeline-item"
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 8 }}
                transition={{ duration: 0.24, delay: idx * 0.04, ease: [0.22, 1, 0.36, 1] }}
              >
                <span className="timeline-item__dot" aria-hidden="true" />
                <div className="timeline-item__content">
                  <div className="timeline-item__meta">
                    {item.publishedAt ? (
                      <time dateTime={item.publishedAt} title={formatDate(item.publishedAt)}>
                        {formatRelative(item.publishedAt)}
                      </time>
                    ) : null}
                    <span aria-hidden="true">·</span>
                    <span className="timeline-item__cat">{item.category.name}</span>
                  </div>
                  <Link href={`/news/${item.slug}`} className="timeline-item__title">
                    {item.title}
                  </Link>
                  <span className="timeline-item__author">
                    {item.author.name} · {item.readingMinutes} min read
                  </span>
                </div>
              </motion.li>
            ))}
          </AnimatePresence>
        </ol>
      )}
    </section>
  );
}

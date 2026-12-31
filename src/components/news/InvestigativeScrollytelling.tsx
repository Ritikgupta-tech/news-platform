"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Icon } from "@/components/ui/Icon";
import { formatDate } from "@/lib/format";
import type { ArticleSummary } from "@/types/news";

gsap.registerPlugin(ScrollTrigger);

/**
 * Investigative Scrollytelling Showcase (GSAP + ScrollTrigger owned exclusively).
 * - Built strictly from real published database articles & real category counts.
 * - Sticky visual stage transitions across editorial chapters as the reader scrolls.
 * - Zero scroll hijacking; full static readable layout when prefers-reduced-motion is enabled.
 * - Strict gsap.context() scoping and full cleanup on unmount / React Strict Mode.
 */
export function InvestigativeScrollytelling({ articles }: { articles: ArticleSummary[] }) {
  const sectionRef = useRef<HTMLElement>(null);
  const [activeIdx, setActiveIdx] = useState(0);
  const chapters = useMemo(() => articles.slice(0, 4), [articles]);

  // Real category distribution calculated from actual provided articles (zero invented metrics)
  const deskMetrics = useMemo(() => {
    const counts = new Map<string, number>();
    for (const a of articles) {
      counts.set(a.category.name, (counts.get(a.category.name) ?? 0) + 1);
    }
    const max = Math.max(1, ...counts.values());
    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count, pct: Math.round((count / max) * 100) }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  }, [articles]);

  useEffect(() => {
    const root = sectionRef.current;
    if (!root || chapters.length < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = gsap.context(() => {
      // Chapter triggers update active visual stage smoothly (no pinning hijack!)
      const chapterEls = gsap.utils.toArray<HTMLElement>(".scrolly__chapter");
      chapterEls.forEach((el, idx) => {
        ScrollTrigger.create({
          trigger: el,
          start: "top 62%",
          end: "bottom 38%",
          onEnter: () => setActiveIdx(idx),
          onEnterBack: () => setActiveIdx(idx),
        });
      });

      // Animate real category bar fills once when chart enters view
      gsap.from(".scrolly-bar__fill", {
        scaleX: 0,
        transformOrigin: "left center",
        duration: 0.75,
        stagger: 0.08,
        ease: "power3.out",
        scrollTrigger: {
          trigger: ".scrolly__chart",
          start: "top 85%",
          once: true,
        },
      });
    }, root);

    return () => ctx.revert();
  }, [chapters.length]);

  if (chapters.length < 2) return null;
  const active = chapters[Math.min(activeIdx, chapters.length - 1)]!;

  return (
    <section ref={sectionRef} className="scrolly-section" aria-labelledby="scrolly-heading">
      <div className="neo-section-head">
        <div>
          <span className="neo-eyebrow">03 / Interactive Briefing</span>
          <h2 id="scrolly-heading">In-Depth Focus</h2>
        </div>
        <span className="scrolly-counter">
          Chapter {String(activeIdx + 1).padStart(2, "0")} / {String(chapters.length).padStart(2, "0")}
        </span>
      </div>

      <div className="scrolly">
        {/* Sticky Visual Stage */}
        <div className="scrolly__stage" aria-live="polite">
          <div className="scrolly__media">
            {active.image ? (
              <img
                key={active.id}
                src={active.image.url}
                alt={active.image.alt}
                loading="lazy"
                className="scrolly__img"
              />
            ) : (
              <div className="scrolly__img-empty" aria-hidden="true">E</div>
            )}
            <div className="scrolly__scrim" />
            <div className="scrolly__caption">
              <span className="cine-tag cine-tag--lime">{active.category.name}</span>
              <h3>{active.title}</h3>
              <Link href={`/news/${active.slug}`} className="scrolly__open">
                Open investigation <Icon name="arrowRight" size={14} />
              </Link>
            </div>
          </div>

          {/* Progress Rail */}
          <div className="scrolly__rail" role="tablist" aria-label="Story chapters">
            {chapters.map((ch, idx) => (
              <button
                key={ch.id}
                type="button"
                role="tab"
                aria-selected={idx === activeIdx}
                className={`scrolly__rail-btn ${idx === activeIdx ? "is-active" : ""}`}
                onClick={() => setActiveIdx(idx)}
              >
                <span className="scrolly__rail-num">{String(idx + 1).padStart(2, "0")}</span>
                <span className="scrolly__rail-label">{ch.category.name}</span>
              </button>
            ))}
          </div>

          {/* Real Feed Coverage Breakdown Chart */}
          {deskMetrics.length > 0 ? (
            <div className="scrolly__chart">
              <p className="scrolly-chart__title">Active Desk Coverage (Current Feed)</p>
              <ul className="scrolly-bars">
                {deskMetrics.map((m) => (
                  <li key={m.name}>
                    <div className="scrolly-bar__row">
                      <span>{m.name}</span>
                      <span className="scrolly-bar__val">{m.count} {m.count === 1 ? "story" : "stories"}</span>
                    </div>
                    <div className="scrolly-bar__track" aria-hidden="true">
                      <span className="scrolly-bar__fill" style={{ width: `${m.pct}%` }} />
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>

        {/* Scrolling Editorial Chapters */}
        <div className="scrolly__chapters">
          {chapters.map((ch, idx) => (
            <article
              key={ch.id}
              className={`scrolly__chapter ${idx === activeIdx ? "is-active" : ""}`}
              onClick={() => setActiveIdx(idx)}
            >
              <span className="scrolly__chapter-num">
                CHAPTER {String(idx + 1).padStart(2, "0")} · {ch.category.name.toUpperCase()}
              </span>
              <h3 className="scrolly__chapter-title">
                <Link href={`/news/${ch.slug}`}>{ch.title}</Link>
              </h3>
              <p className="scrolly__chapter-body">{ch.summary}</p>
              <div className="scrolly__chapter-meta">
                <span>{ch.author.name}</span>
                <span aria-hidden="true">·</span>
                <time dateTime={ch.publishedAt}>{formatDate(ch.publishedAt)}</time>
                <span aria-hidden="true">·</span>
                <span>{ch.readingMinutes} min read</span>
              </div>
              <Link href={`/news/${ch.slug}`} className="bento-wide__cta">
                Read Report <Icon name="arrowRight" size={14} />
              </Link>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { ArticleImage } from "./ArticleImage";
import { formatDate } from "@/lib/format";
import type { ArticleSummary } from "@/types/news";

interface Props {
  articles: ArticleSummary[];
  /** Auto-advance interval in ms. Default 8000ms for calm editorial reading. */
  autoPlayMs?: number;
}

export function HeroCarousel({ articles, autoPlayMs = 8000 }: Props) {
  const [index, setIndex] = useState(0);
  const [userPaused, setUserPaused] = useState(false);
  const [hoverPaused, setHoverPaused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [announce, setAnnounce] = useState(false);
  const touchX = useRef<number | null>(null);
  const count = articles.length;
  const paused = userPaused || hoverPaused;

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const update = () => setReduced(mq.matches);
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const go = useCallback(
    (n: number, manual = false) => {
      setIndex(((n % count) + count) % count);
      if (manual) setAnnounce(true);
    },
    [count]
  );

  useEffect(() => {
    if (!autoPlayMs || reduced || paused || count < 2) return;
    const t = window.setInterval(() => {
      setAnnounce(false);
      setIndex((i) => (i + 1) % count);
    }, autoPlayMs);
    return () => window.clearInterval(t);
  }, [autoPlayMs, reduced, paused, count]);

  if (count === 0) return null;
  const activeIdx = Math.min(index, count - 1);
  const a = articles[activeIdx]!;

  return (
    <section
      className="hero hero--editorial"
      aria-roledescription="carousel"
      aria-label="Lead editorial stories"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") {
          e.preventDefault();
          go(activeIdx + 1, true);
        } else if (e.key === "ArrowLeft") {
          e.preventDefault();
          go(activeIdx - 1, true);
        }
      }}
      onMouseEnter={() => setHoverPaused(true)}
      onMouseLeave={() => setHoverPaused(false)}
      onFocus={() => setHoverPaused(true)}
      onBlur={() => setHoverPaused(false)}
      onTouchStart={(e) => {
        touchX.current = e.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        const start = touchX.current;
        const end = e.changedTouches[0]?.clientX;
        touchX.current = null;
        if (start === null || end === undefined || Math.abs(end - start) < 48) return;
        go(activeIdx + (end < start ? 1 : -1), true);
      }}
    >
      <div
        className="hero__slide"
        key={a.id}
        role="group"
        aria-roledescription="slide"
        aria-label={`Story ${activeIdx + 1} of ${count}`}
      >
        <div className="hero__media">
          <Link href={`/news/${a.slug}`} tabIndex={-1} aria-hidden="true" className="hero__media-link">
            <ArticleImage image={a.image} ratio="16 / 10" eager sizes="(min-width: 1024px) 52vw, 100vw" />
            <div className="hero__scrim" aria-hidden="true" />
          </Link>
        </div>

        <div className="hero__text">
          <div className="hero__badges">
            <span className="cover-tag">Lead Story</span>
            {a.isBreaking ? <Badge tone="breaking">Breaking</Badge> : null}
            <Badge tone="gold">{a.category.name}</Badge>
          </div>

          <h1 className="hero__title">
            <Link href={`/news/${a.slug}`}>{a.title}</Link>
          </h1>

          <p className="hero__summary">{a.summary}</p>

          <div className="hero__meta-row">
            <span className="hero__author">
              <span className="avatar avatar--sm" aria-hidden="true">
                {a.author.name.slice(0, 1).toUpperCase()}
              </span>
              <span className="author-name">{a.author.name}</span>
            </span>
            <time dateTime={a.publishedAt} className="meta-date">
              {formatDate(a.publishedAt)}
            </time>
            <span className="meta__read">
              <Icon name="clock" size={13} />
              <span>{a.readingMinutes} min read</span>
            </span>
          </div>

          <div className="hero__cta">
            <ButtonLink href={`/news/${a.slug}`} className="btn--editorial-action">
              <span>Read Report</span>
              <Icon name="arrowRight" size={16} />
            </ButtonLink>
          </div>
        </div>
      </div>

      {count > 1 ? (
        <div className="hero__controls">
          <div className="hero__counter-group">
            <button
              type="button"
              className="hero-pause-btn"
              aria-label={userPaused ? "Play slideshow" : "Pause slideshow"}
              aria-pressed={userPaused}
              onClick={() => setUserPaused((p) => !p)}
            >
              {userPaused ? "Play" : "Pause"}
            </button>
            <span className="hero__counter" aria-hidden="true">
              <span className="hero__counter-current">{String(activeIdx + 1).padStart(2, "0")}</span>
              <span className="hero__counter-divider">/</span>
              <span className="hero__counter-total">{String(count).padStart(2, "0")}</span>
            </span>
          </div>

          <div className="hero__dots" role="group" aria-label="Choose lead story">
            {articles.map((s, i) => (
              <button
                key={s.id}
                type="button"
                className={`hero__dot ${i === activeIdx ? "is-active" : ""}`}
                aria-label={`Show story ${i + 1}: ${s.title}`}
                aria-current={i === activeIdx ? "true" : undefined}
                onClick={() => go(i, true)}
              />
            ))}
          </div>

          <div className="hero__arrows">
            <button
              type="button"
              className="icon-btn hero-nav-btn"
              aria-label="Previous story"
              onClick={() => go(activeIdx - 1, true)}
            >
              <Icon name="chevronLeft" size={16} />
            </button>
            <button
              type="button"
              className="icon-btn hero-nav-btn"
              aria-label="Next story"
              onClick={() => go(activeIdx + 1, true)}
            >
              <Icon name="chevronRight" size={16} />
            </button>
          </div>

          {!reduced ? (
            <div className="hero__progress-track" aria-hidden="true">
              <div
                key={`${activeIdx}-${userPaused}`}
                className={`hero__progress-bar ${paused ? "is-paused" : ""}`}
                style={{ animationDuration: `${autoPlayMs}ms` }}
              />
            </div>
          ) : null}
        </div>
      ) : null}

      <p className="visually-hidden" aria-live={announce ? "polite" : "off"}>
        Showing story {activeIdx + 1} of {count}: {a.title}
      </p>
    </section>
  );
}

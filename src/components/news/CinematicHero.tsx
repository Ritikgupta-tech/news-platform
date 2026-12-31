"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import { AnimatePresence, motion } from "framer-motion";
import { Icon } from "@/components/ui/Icon";
import { formatDate } from "@/lib/format";
import type { ArticleSummary } from "@/types/news";

interface Props {
  articles: ArticleSummary[];
  /** Optional licensed ambient hero video URL (poster-first fallback). Never fabricated. */
  ambientVideoUrl?: string;
  autoPlayMs?: number;
}

/**
 * Full-Screen Cinematic Hero Experience (TCS x The Verge polish).
 * - GSAP (scoped gsap.context): Kinetic headline, category, metadata & CTA stagger entrance.
 * - Framer Motion: Slide cross-fade & bottom floating glassmorphism story-switcher carousel.
 * - Poster-first ambient looping video when NEXT_PUBLIC_HERO_VIDEO_URL is configured.
 * - Full keyboard (Arrows), touch swipe, Pause/Play, and reduced-motion support.
 */
export function CinematicHero({ articles, ambientVideoUrl, autoPlayMs = 8000 }: Props) {
  const [index, setIndex] = useState(0);
  const [userPaused, setUserPaused] = useState(false);
  const [hoverPaused, setHoverPaused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [videoReady, setVideoReady] = useState(false);
  const heroRef = useRef<HTMLElement>(null);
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

  // GSAP scoped kinetic entrance choreography
  useEffect(() => {
    const root = heroRef.current;
    if (!root || reduced) return;
    const ctx = gsap.context(() => {
      gsap.from(".cine-hero__kicker", {
        y: 16,
        opacity: 0,
        duration: 0.55,
        ease: "power3.out",
      });
      gsap.from(".cine-hero__title", {
        y: 28,
        opacity: 0,
        duration: 0.72,
        delay: 0.08,
        ease: "power3.out",
      });
      gsap.from(".cine-hero__summary, .cine-hero__meta, .cine-hero__cta-row", {
        y: 18,
        opacity: 0,
        duration: 0.55,
        stagger: 0.07,
        delay: 0.16,
        ease: "power2.out",
      });
      gsap.from(".cine-dock", {
        y: 22,
        opacity: 0,
        duration: 0.65,
        delay: 0.24,
        ease: "power3.out",
      });
    }, root);
    return () => ctx.revert();
  }, [reduced]);

  const go = useCallback(
    (n: number) => setIndex(((n % count) + count) % count),
    [count]
  );

  useEffect(() => {
    if (!autoPlayMs || reduced || paused || count < 2) return;
    const t = window.setInterval(() => setIndex((i) => (i + 1) % count), autoPlayMs);
    return () => window.clearInterval(t);
  }, [autoPlayMs, reduced, paused, count]);

  if (count === 0) return null;
  const activeIdx = Math.min(index, count - 1);
  const a = articles[activeIdx]!;
  const switcherItems = articles.slice(0, 4);

  return (
    <section
      ref={heroRef}
      className="cine-hero"
      aria-roledescription="carousel"
      aria-label="Featured lead stories"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") {
          e.preventDefault();
          go(activeIdx + 1);
        } else if (e.key === "ArrowLeft") {
          e.preventDefault();
          go(activeIdx - 1);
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
        go(activeIdx + (end < start ? 1 : -1));
      }}
    >
      {/* Full-bleed Ambient Media Layer (Poster-first; video only if a real licensed URL is supplied) */}
      <div className="cine-hero__bg" aria-hidden="true">
        <AnimatePresence mode="wait">
          <motion.div
            key={a.id}
            className="cine-hero__bg-frame"
            initial={reduced ? false : { opacity: 0.25, scale: 1.04 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={reduced ? undefined : { opacity: 0.15 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          >
            {a.image ? (
              <img
                src={a.image.url}
                alt=""
                fetchPriority="high"
                loading="eager"
                decoding="sync"
                className="cine-hero__poster"
              />
            ) : null}
          </motion.div>
        </AnimatePresence>

        {ambientVideoUrl && !reduced ? (
          <video
            className={`cine-hero__video ${videoReady ? "is-ready" : ""}`}
            src={ambientVideoUrl}
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
            onCanPlay={() => setVideoReady(true)}
          />
        ) : null}

        <div className="cine-hero__scrim" />
        <div className="cine-hero__grid-overlay" />
      </div>

      {/* Main Content Stage + Bottom Floating Glassmorphism Story Switcher */}
      <div className="container cine-hero__stage">
        <div className="cine-hero__content">
          <div className="cine-hero__kicker">
            <span className="cine-tag cine-tag--lime">Cover Story</span>
            {a.isBreaking ? <span className="cine-tag cine-tag--red">Breaking</span> : null}
            <span className="cine-tag cine-tag--glass">{a.category.name}</span>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={a.id}
              initial={reduced ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? undefined : { opacity: 0, y: -10 }}
              transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
            >
              <h1 className="cine-hero__title">
                <Link href={`/news/${a.slug}`}>{a.title}</Link>
              </h1>
              <p className="cine-hero__summary">{a.summary}</p>
            </motion.div>
          </AnimatePresence>

          <div className="cine-hero__meta">
            <span className="cine-hero__author">{a.author.name}</span>
            <span className="cine-hero__dot" aria-hidden="true">/</span>
            <time dateTime={a.publishedAt}>{formatDate(a.publishedAt)}</time>
            <span className="cine-hero__dot" aria-hidden="true">/</span>
            <span>{a.readingMinutes} min read</span>
          </div>

          <div className="cine-hero__cta-row">
            <Link href={`/news/${a.slug}`} className="btn btn--lime">
              <span>Read Full Report</span>
              <Icon name="arrowRight" size={16} />
            </Link>
            <a href="#editorial-bento" className="btn cine-hero__secondary-btn">
              Explore Briefings
            </a>
          </div>
        </div>

        {/* Bottom Floating Glassmorphism Story Switcher Dock */}
        {count > 1 ? (
          <div className="cine-dock" role="group" aria-label="Lead story switcher">
            <div className="cine-dock__controls">
              <span className="cine-switcher__label">
                {String(activeIdx + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}
              </span>
              <div className="cine-switcher__btns">
                <button
                  type="button"
                  className="cine-ctrl-btn"
                  aria-label={userPaused ? "Play slideshow" : "Pause slideshow"}
                  aria-pressed={userPaused}
                  onClick={() => setUserPaused((p) => !p)}
                >
                  <Icon name={userPaused ? "play" : "pause"} size={13} />
                </button>
                <button
                  type="button"
                  className="cine-ctrl-btn"
                  aria-label="Previous story"
                  onClick={() => go(activeIdx - 1)}
                >
                  <Icon name="chevronLeft" size={15} />
                </button>
                <button
                  type="button"
                  className="cine-ctrl-btn"
                  aria-label="Next story"
                  onClick={() => go(activeIdx + 1)}
                >
                  <Icon name="chevronRight" size={15} />
                </button>
              </div>
            </div>

            <div className="cine-dock__track">
              {switcherItems.map((s, i) => {
                const selected = i === activeIdx;
                return (
                  <button
                    key={s.id}
                    type="button"
                    className={`cine-dock__card ${selected ? "is-active" : ""}`}
                    aria-current={selected ? "true" : undefined}
                    onClick={() => go(i)}
                  >
                    {s.image ? (
                      <img src={s.image.url} alt="" className="cine-switcher__thumb" loading="lazy" />
                    ) : (
                      <span className="cine-switcher__thumb cine-switcher__thumb--empty" aria-hidden="true" />
                    )}
                    <span className="cine-switcher__copy">
                      <span className="cine-switcher__cat">{s.category.name}</span>
                      <span className="cine-switcher__title">{s.title}</span>
                    </span>
                    {selected && !reduced ? (
                      <span
                        key={`${activeIdx}-${userPaused}`}
                        className={`cine-switcher__progress ${paused ? "is-paused" : ""}`}
                        style={{ animationDuration: `${autoPlayMs}ms` }}
                        aria-hidden="true"
                      />
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}

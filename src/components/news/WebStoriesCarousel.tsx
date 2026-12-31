"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Icon } from "@/components/ui/Icon";
import { formatRelative } from "@/lib/format";
import type { ArticleSummary } from "@/types/news";

/**
 * Vertical Web Stories Carousel + Full-Screen Framer Motion Story Viewer.
 * - Built from real published articles (zero fake metrics or stock video loops).
 * - Horizontal scroll-snap carousel, keyboard navigation (Arrows, Space, Escape),
 *   progress indicators, pause/resume, and captions.
 */
export function WebStoriesCarousel({ articles }: { articles: ArticleSummary[] }) {
  const [openIdx, setOpenIdx] = useState<number | null>(null);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const openerRef = useRef<HTMLButtonElement | null>(null);
  const stories = articles.slice(0, 6);
  const STORY_DURATION_MS = 6500;

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const update = () => setReduced(mq.matches);
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const closeViewer = useCallback(() => {
    setOpenIdx(null);
    setPaused(false);
    openerRef.current?.focus();
  }, []);

  const nextStory = useCallback(() => {
    setOpenIdx((idx) => {
      if (idx === null) return null;
      return idx + 1 < stories.length ? idx + 1 : null;
    });
  }, [stories.length]);

  const prevStory = useCallback(() => {
    setOpenIdx((idx) => {
      if (idx === null) return null;
      return Math.max(0, idx - 1);
    });
  }, []);

  useEffect(() => {
    if (openIdx === null) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeViewer();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        nextStory();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        prevStory();
      } else if (e.key === " ") {
        e.preventDefault();
        setPaused((p) => !p);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKey);
    };
  }, [openIdx, closeViewer, nextStory, prevStory]);

  useEffect(() => {
    if (openIdx === null || paused || reduced) return;
    const t = window.setTimeout(nextStory, STORY_DURATION_MS);
    return () => window.clearTimeout(t);
  }, [openIdx, paused, reduced, nextStory]);

  if (stories.length === 0) return null;
  const active = openIdx !== null ? stories[openIdx] : null;

  return (
    <section className="stories-section" aria-labelledby="stories-heading">
      <div className="neo-section-head">
        <div>
          <span className="neo-eyebrow">02 / Quick Stories</span>
          <h2 id="stories-heading">Visual Briefs</h2>
        </div>
        <span className="stories-hint">Tap to open full-screen reader</span>
      </div>

      <div className="stories-strip" role="list" aria-label="Visual story briefs">
        {stories.map((st, idx) => (
          <button
            key={st.id}
            type="button"
            role="listitem"
            className="story-tile"
            onClick={(e) => {
              openerRef.current = e.currentTarget;
              setOpenIdx(idx);
              setPaused(false);
            }}
            aria-label={`Open story brief: ${st.title}`}
          >
            {st.image ? (
              <img src={st.image.url} alt="" loading="lazy" decoding="async" className="story-tile__img" />
            ) : (
              <span className="story-tile__empty" aria-hidden="true">E</span>
            )}
            <span className="story-tile__scrim" aria-hidden="true" />
            <span className="story-tile__body">
              <span className="cine-tag cine-tag--lime">{st.category.name}</span>
              <span className="story-tile__title">{st.title}</span>
              <span className="story-tile__time">{formatRelative(st.publishedAt)}</span>
            </span>
          </button>
        ))}
      </div>

      {/* Full-Screen Framer Motion Story Viewer */}
      <AnimatePresence>
        {active && openIdx !== null ? (
          <motion.div
            className="story-viewer-backdrop"
            role="dialog"
            aria-modal="true"
            aria-label={`Story ${openIdx + 1} of ${stories.length}: ${active.title}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <motion.div
              className="story-viewer"
              initial={reduced ? false : { opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={reduced ? undefined : { opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            >
              {/* Progress Segments */}
              <div className="story-viewer__bars" aria-hidden="true">
                {stories.map((s, idx) => (
                  <span key={s.id} className="story-viewer__bar-track">
                    <span
                      key={`${idx}-${openIdx}-${paused}`}
                      className={`story-viewer__bar-fill ${
                        idx < openIdx ? "is-complete" : idx === openIdx ? "is-active" : ""
                      } ${paused ? "is-paused" : ""}`}
                      style={idx === openIdx && !reduced ? { animationDuration: `${STORY_DURATION_MS}ms` } : undefined}
                    />
                  </span>
                ))}
              </div>

              {/* Controls Bar */}
              <div className="story-viewer__top">
                <span className="cine-tag cine-tag--glass">{active.category.name}</span>
                <div className="story-viewer__actions">
                  <button
                    type="button"
                    className="cine-ctrl-btn"
                    aria-label={paused ? "Resume story" : "Pause story"}
                    aria-pressed={paused}
                    onClick={() => setPaused((p) => !p)}
                  >
                    <Icon name={paused ? "play" : "pause"} size={14} />
                  </button>
                  <button
                    type="button"
                    className="cine-ctrl-btn"
                    aria-label="Close story viewer"
                    onClick={closeViewer}
                  >
                    <Icon name="close" size={16} />
                  </button>
                </div>
              </div>

              {/* Visual Surface */}
              {active.image ? (
                <img src={active.image.url} alt={active.image.alt} className="story-viewer__img" />
              ) : null}
              <div className="story-viewer__scrim" aria-hidden="true" />

              {/* Left / Right Tap Navigation Zones */}
              <button
                type="button"
                className="story-viewer__zone story-viewer__zone--prev"
                aria-label="Previous story"
                onClick={prevStory}
                disabled={openIdx === 0}
              />
              <button
                type="button"
                className="story-viewer__zone story-viewer__zone--next"
                aria-label="Next story"
                onClick={nextStory}
              />

              {/* Caption & Action */}
              <div className="story-viewer__caption">
                <span className="story-viewer__meta">
                  {active.author.name} · {formatRelative(active.publishedAt)} · {active.readingMinutes} min read
                </span>
                <h3>{active.title}</h3>
                <p>{active.summary}</p>
                <Link href={`/news/${active.slug}`} className="btn btn--lime btn--sm" onClick={closeViewer}>
                  Read Full Article <Icon name="arrowRight" size={14} />
                </Link>
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </section>
  );
}

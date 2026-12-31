"use client";

import { useRef, useState, useEffect } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { motion } from "framer-motion";
import { Icon } from "@/components/ui/Icon";
import { formatRelative } from "@/lib/format";
import type { ArticleSummary, RankedArticle } from "@/types/news";

gsap.registerPlugin(ScrollTrigger);

interface Props {
  articles: ArticleSummary[];
  ranked: RankedArticle[];
  /** Optional map of articleId -> licensed preview video URL (muted hover playback). */
  previewVideos?: Record<string, string>;
}

/**
 * Selective 3D Tilt wrapper for featured Bento lead cell only.
 * Disabled automatically on touch devices and prefers-reduced-motion.
 */
function TiltCell({ children, className }: { children: React.ReactNode; className: string }) {
  const ref = useRef<HTMLElement>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const fine = window.matchMedia("(pointer: fine)").matches;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setEnabled(fine && !reduced);
  }, []);

  const onMove = (e: React.MouseEvent<HTMLElement>) => {
    if (!enabled || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    setTilt({ rx: -(py * 4), ry: px * 4 });
  };

  return (
    <motion.article
      ref={ref}
      className={className}
      onMouseMove={onMove}
      onMouseLeave={() => setTilt({ rx: 0, ry: 0 })}
      animate={enabled ? { rotateX: tilt.rx, rotateY: tilt.ry } : undefined}
      transition={{ type: "spring", stiffness: 260, damping: 26, mass: 0.5 }}
      style={enabled ? { transformPerspective: 1000, transformStyle: "preserve-3d" } : undefined}
    >
      {children}
    </motion.article>
  );
}

/** Hover-to-play muted preview video slot (pauses offscreen; lazy loaded). */
function PreviewMedia({
  imageUrl,
  videoUrl,
  className,
}: {
  imageUrl?: string;
  videoUrl?: string;
  className: string;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!videoUrl || !wrapRef.current || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting && videoRef.current) {
          videoRef.current.pause();
        }
      },
      { threshold: 0.05 }
    );
    observer.observe(wrapRef.current);
    return () => observer.disconnect();
  }, [videoUrl]);

  return (
    <div
      ref={wrapRef}
      className={className}
      onMouseEnter={() => {
        if (videoUrl && videoRef.current) {
          videoRef.current.play().catch(() => {});
        }
      }}
      onMouseLeave={() => {
        if (videoRef.current) {
          videoRef.current.pause();
          videoRef.current.currentTime = 0;
        }
      }}
    >
      {imageUrl ? <img src={imageUrl} alt="" loading="lazy" decoding="async" /> : null}
      {videoUrl ? (
        <video
          ref={videoRef}
          src={videoUrl}
          poster={imageUrl}
          muted
          loop
          playsInline
          preload="none"
          className="bento-preview-video"
        />
      ) : null}
    </div>
  );
}

/**
 * Asymmetric Editorial Bento Grid.
 * - GSAP ScrollTrigger subtle parallax image depth on lead media (desktop only, reduced-motion safe).
 * - Selective 3D tilt on lead feature + muted hover video preview slot when real videoUrl is provided.
 */
export function BentoGrid({ articles, ranked, previewVideos = {} }: Props) {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = sectionRef.current;
    if (!root) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!window.matchMedia("(min-width: 1024px)").matches) return;

    const ctx = gsap.context(() => {
      gsap.to(".bento-parallax-img", {
        yPercent: 8,
        ease: "none",
        scrollTrigger: {
          trigger: ".bento-card--lead",
          start: "top bottom",
          end: "bottom top",
          scrub: 0.6,
        },
      });
    }, root);

    return () => ctx.revert();
  }, []);

  if (articles.length === 0) return null;
  const lead = articles[0]!;
  const secondary = articles.slice(1, 3);
  const briefs = articles.slice(3, 6);
  const spotlight = articles[6];

  return (
    <section ref={sectionRef} id="editorial-bento" className="bento-section" aria-labelledby="bento-heading">
      <div className="neo-section-head">
        <div>
          <span className="neo-eyebrow">01 / Editorial Matrix</span>
          <h2 id="bento-heading">Curated Frontpage</h2>
        </div>
        <Link href="/news" className="neo-section-link">
          All Dispatches <Icon name="arrowRight" size={14} />
        </Link>
      </div>

      <div className="bento-grid">
        <TiltCell className="bento-card bento-card--lead">
          <Link href={`/news/${lead.slug}`} className="bento-card__media" tabIndex={-1} aria-hidden="true">
            {lead.image ? (
              <img src={lead.image.url} alt="" loading="lazy" decoding="async" className="bento-parallax-img" />
            ) : null}
            <div className="bento-card__scrim" />
          </Link>
          <div className="bento-card__overlay-body">
            <div className="bento-card__tags">
              <span className="cine-tag cine-tag--lime">Featured</span>
              <span className="cine-tag cine-tag--glass">{lead.category.name}</span>
            </div>
            <h3 className="bento-card__lead-title">
              <Link href={`/news/${lead.slug}`}>{lead.title}</Link>
            </h3>
            <p className="bento-card__summary">{lead.summary}</p>
            <div className="bento-meta">
              <span>{lead.author.name}</span>
              <span aria-hidden="true">·</span>
              <time dateTime={lead.publishedAt}>{formatRelative(lead.publishedAt)}</time>
              <span aria-hidden="true">·</span>
              <span>{lead.readingMinutes} min</span>
            </div>
          </div>
        </TiltCell>

        {secondary.map((item) => (
          <article key={item.id} className="bento-card bento-card--image">
            <Link href={`/news/${item.slug}`} tabIndex={-1} aria-hidden="true">
              <PreviewMedia
                imageUrl={item.image?.url}
                videoUrl={previewVideos[item.id]}
                className="bento-card__thumb"
              />
            </Link>
            <div className="bento-card__body">
              <span className="bento-kicker">{item.category.name}</span>
              <h3 className="bento-card__title">
                <Link href={`/news/${item.slug}`}>{item.title}</Link>
              </h3>
              <div className="bento-meta">
                <span>{item.author.name}</span>
                <span aria-hidden="true">·</span>
                <span>{item.readingMinutes} min</span>
              </div>
            </div>
          </article>
        ))}

        {briefs.length > 0 ? (
          <div className="bento-card bento-card--briefs">
            <div className="bento-card__head-row">
              <span className="bento-kicker bento-kicker--blue">Briefing Notes</span>
              <span className="bento-mono-tag">TEXT</span>
            </div>
            <ul className="bento-brief-list">
              {briefs.map((b) => (
                <li key={b.id}>
                  <span className="bento-brief-cat">{b.category.name}</span>
                  <Link href={`/news/${b.slug}`} className="bento-brief-title">
                    {b.title}
                  </Link>
                  <time dateTime={b.publishedAt} className="bento-brief-time">
                    {formatRelative(b.publishedAt)} · {b.readingMinutes} min
                  </time>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        <div className="bento-card bento-card--index">
          <div className="bento-card__head-row">
            <span className="bento-kicker bento-kicker--lime">Velocity Index</span>
            <Link href="/most-read" className="bento-index-more">View →</Link>
          </div>
          {ranked.length > 0 ? (
            <ol className="bento-rank-list">
              {ranked.slice(0, 4).map((r, i) => (
                <li key={r.id}>
                  <span className="bento-rank-num">{String(i + 1).padStart(2, "0")}</span>
                  <div className="bento-rank-copy">
                    <Link href={`/news/${r.slug}`}>{r.title}</Link>
                    {typeof r.views === "number" ? (
                      <span className="bento-rank-meta">
                        {r.views} {r.views === 1 ? "reader" : "readers"} · {r.category.name}
                      </span>
                    ) : (
                      <span className="bento-rank-meta">{r.category.name}</span>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <p className="bento-empty-note">
              Rankings populate automatically from verified readership signals.
            </p>
          )}
        </div>

        {spotlight ? (
          <article className="bento-card bento-card--wide">
            <div className="bento-wide__copy">
              <span className="bento-kicker">{spotlight.category.name} · Deep Focus</span>
              <h3 className="bento-card__title">
                <Link href={`/news/${spotlight.slug}`}>{spotlight.title}</Link>
              </h3>
              <p className="bento-card__summary">{spotlight.summary}</p>
              <Link href={`/news/${spotlight.slug}`} className="bento-wide__cta">
                Read Dispatch <Icon name="arrowRight" size={14} />
              </Link>
            </div>
            {spotlight.image ? (
              <Link href={`/news/${spotlight.slug}`} className="bento-wide__media" tabIndex={-1} aria-hidden="true">
                <img src={spotlight.image.url} alt="" loading="lazy" decoding="async" />
              </Link>
            ) : null}
          </article>
        ) : null}
      </div>
    </section>
  );
}

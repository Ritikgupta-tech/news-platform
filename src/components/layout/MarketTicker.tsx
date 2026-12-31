"use client";

import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import type { MarketDataResponse } from "@/server/market/market-service";

interface Props {
  initialData?: MarketDataResponse | null;
}

export function MarketTicker({ initialData }: Props) {
  const [data, setData] = useState<MarketDataResponse | null>(initialData ?? null);
  const [paused, setPaused] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  const infoRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let mounted = true;
    async function fetchIndices() {
      try {
        const res = await fetch("/api/v1/market-indices");
        if (res.ok) {
          const json = (await res.json()) as MarketDataResponse;
          if (mounted) setData(json);
        }
      } catch {
        // Keep current honest state
      }
    }

    if (!initialData) {
      fetchIndices();
    }

    // Only poll periodically when a real feed is configured
    if (initialData && !initialData.configured) return;
    const interval = window.setInterval(fetchIndices, 60_000);
    return () => {
      mounted = false;
      window.clearInterval(interval);
    };
  }, [initialData]);

  useEffect(() => {
    if (!showInfo) return;
    const onOutside = (e: MouseEvent) => {
      if (infoRef.current && !infoRef.current.contains(e.target as Node)) setShowInfo(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setShowInfo(false);
    };
    document.addEventListener("mousedown", onOutside);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      document.removeEventListener("keydown", onKey);
    };
  }, [showInfo]);

  // Honest unconfigured / unavailable state — NEVER display fabricated prices
  if (!data || !data.configured || data.indices.length === 0) {
    return (
      <div className="top-ticker-bar__editorial-links" aria-label="Edition quick links">
        <Link href="/news">Latest</Link>
        <span className="marquee-sep" aria-hidden="true">/</span>
        <Link href="/trending">Trending</Link>
        <span className="marquee-sep" aria-hidden="true">/</span>
        <Link href="/most-read">Most Read</Link>
        <span className="marquee-sep" aria-hidden="true">/</span>
        <Link href="/newsletter">Briefing</Link>
      </div>
    );
  }

  return (
    <div className="top-ticker-bar__market-wrap">
      <div
        className={`top-ticker-bar__marquee ${paused ? "is-paused" : ""}`}
        aria-label="Global market indices"
      >
        <div className="marquee-track">
          {data.indices.map((item, index) => {
            const dirLabel = item.direction === "up" ? "up" : item.direction === "down" ? "down" : "unchanged";
            const dirGlyph = item.direction === "up" ? "▲" : item.direction === "down" ? "▼" : "—";
            return (
              <span key={item.id} className="marquee-group">
                <span className="marquee-item">
                  <strong className="marquee-symbol">{item.symbol}</strong>
                  <span className="marquee-price">{item.price}</span>
                  <span className={`marquee-delta delta--${item.direction}`}>
                    <span aria-hidden="true">{dirGlyph}</span>
                    <span className="visually-hidden">{dirLabel}</span> {item.changePercent}
                  </span>
                </span>
                {index < data.indices.length - 1 ? (
                  <span className="marquee-sep" aria-hidden="true">·</span>
                ) : null}
              </span>
            );
          })}
        </div>
      </div>

      <button
        type="button"
        className="ticker-control-btn"
        onClick={() => setPaused((p) => !p)}
        aria-label={paused ? "Resume market ticker" : "Pause market ticker"}
        aria-pressed={paused}
      >
        {paused ? "Play" : "Pause"}
      </button>

      <div className="marquee-attribution-wrap" ref={infoRef}>
        <button
          type="button"
          className="marquee-attribution-btn"
          onClick={() => setShowInfo((prev) => !prev)}
          aria-label="Market data source and timestamp"
          aria-expanded={showInfo}
        >
          <span className="attribution-label">Source</span>
        </button>

        {showInfo ? (
          <div className="marquee-attribution-popover" role="dialog" aria-label="Market feed details">
            <div className="popover-title">Market Data Disclosure</div>
            <p className="popover-line">
              <strong>Source:</strong> {data.source}
            </p>
            {data.formattedTime ? (
              <p className="popover-line">
                <strong>Updated:</strong> {data.formattedTime}
              </p>
            ) : null}
            <p className="popover-line">
              <strong>Status:</strong> {data.marketStatus}
            </p>
            <div className="popover-disclaimer">{data.disclaimer}</div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

"use client";

import { useState, useMemo, useRef, useEffect } from "react";
import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { ArticleImage } from "./ArticleImage";
import { ArticleMeta } from "./ArticleMeta";
import type { ArticleSummary } from "@/types/news";

const DESK_TABS = [
  { id: "all", label: "All" },
  { id: "world", label: "World" },
  { id: "business", label: "Business" },
  { id: "technology", label: "Technology" },
  { id: "health", label: "Health" },
  { id: "sports", label: "Sports" },
  { id: "entertainment", label: "Culture" },
];

export function InteractiveFeed({ initialArticles }: { initialArticles: ArticleSummary[] }) {
  const [activeTab, setActiveTab] = useState("all");
  const tabsWrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = tabsWrapRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (el.scrollWidth > el.clientWidth && e.deltaY && !e.deltaX) {
        e.preventDefault();
        el.scrollLeft += e.deltaY * 0.85;
      }
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  const filtered = useMemo(() => {
    if (activeTab === "all") return initialArticles;
    if (activeTab === "entertainment") {
      return initialArticles.filter(
        (a) => a.category.slug === "entertainment" || a.category.slug === "lifestyle"
      );
    }
    return initialArticles.filter((a) => a.category.slug === activeTab);
  }, [activeTab, initialArticles]);

  const handleSelectTab = (id: string, e: React.MouseEvent<HTMLButtonElement>) => {
    setActiveTab(id);
    e.currentTarget.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
  };

  return (
    <div className="interactive-feed">
      <div ref={tabsWrapRef} className="desk-tabs-wrap" role="tablist" aria-label="Filter dispatches by desk">
        <div className="desk-tabs">
          {DESK_TABS.map((tab) => {
            const isCurrent = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={isCurrent}
                className={`desk-tab ${isCurrent ? "is-active" : ""}`}
                onClick={(e) => handleSelectTab(tab.id, e)}
              >
                <span>{tab.label}</span>
                {isCurrent ? <span className="desk-tab__indicator" aria-hidden="true" /> : null}
              </button>
            );
          })}
        </div>
      </div>

      <div className="feed feed--editorial" role="tabpanel" aria-live="polite">
        {filtered.length > 0 ? (
          filtered.map((article) => (
            <article key={article.id} className="row-card">
              <Link href={`/news/${article.slug}`} className="row-card__media" tabIndex={-1} aria-hidden="true">
                <ArticleImage image={article.image} ratio="16 / 10" sizes="(min-width: 640px) 260px, 100vw" />
              </Link>
              <div className="row-card__body">
                <div className="row-card__top">
                  <Badge tone={article.isBreaking ? "breaking" : "gold"}>
                    {article.category.name}
                  </Badge>
                  {article.isBreaking ? (
                    <span className="row-card__flag">Priority Dispatch</span>
                  ) : null}
                </div>
                <h3 className="row-card__title">
                  <Link href={`/news/${article.slug}`}>{article.title}</Link>
                </h3>
                <p className="row-card__summary">{article.summary}</p>
                <ArticleMeta article={article} />
              </div>
            </article>
          ))
        ) : (
          <div className="feed-empty">
            <p>No recent dispatches in this section on the frontpage yet.</p>
            <button
              type="button"
              className="btn btn--sm btn--secondary"
              onClick={() => setActiveTab("all")}
            >
              Show All Dispatches
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

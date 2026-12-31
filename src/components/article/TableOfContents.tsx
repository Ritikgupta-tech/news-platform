"use client";

import { useEffect, useState } from "react";
import type { TocItem } from "@/lib/toc";

/** Table of contents with lightweight IntersectionObserver scroll-spy highlight. */
export function TableOfContents({ items }: { items: TocItem[] }) {
  const [activeId, setActiveId] = useState<string>(items[0]?.id ?? "");

  useEffect(() => {
    if (!("IntersectionObserver" in window) || items.length === 0) return;
    const headings = items
      .map((i) => document.getElementById(i.id))
      .filter((el): el is HTMLElement => Boolean(el));
    if (headings.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting);
        if (visible.length > 0 && visible[0]?.target.id) {
          setActiveId(visible[0].target.id);
        }
      },
      { rootMargin: "-90px 0px -65% 0px", threshold: 0 }
    );
    headings.forEach((h) => observer.observe(h));
    return () => observer.disconnect();
  }, [items]);

  return (
    <nav className="toc" aria-label="Table of contents">
      <h2 className="toc__title">In this report</h2>
      <ol>
        {items.map((i) => (
          <li key={i.id} className={i.level === 3 ? "toc__sub" : ""}>
            <a
              href={`#${i.id}`}
              className={activeId === i.id ? "is-active" : undefined}
              aria-current={activeId === i.id ? "location" : undefined}
            >
              {i.text}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

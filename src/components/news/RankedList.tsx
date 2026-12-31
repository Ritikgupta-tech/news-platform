import Link from "next/link";
import { ArticleImage } from "./ArticleImage";
import { compactNumber } from "@/lib/format";
import { Icon } from "@/components/ui/Icon";
import type { RankedArticle } from "@/types/news";

/** Numbered broadsheet ledger list for Most Read / Velocity Index. */
export function RankedList({
  items,
  label,
  showThumb = true,
}: {
  items: RankedArticle[];
  label: string;
  showThumb?: boolean;
}) {
  return (
    <ol className={`ranked ${showThumb ? "" : "ranked--no-thumb"}`} aria-label={label}>
      {items.map((a, i) => (
        <li key={a.id} className="ranked__item">
          <span className={`ranked__pos ${i === 0 ? "ranked__pos--top" : ""}`} aria-hidden="true">
            {String(i + 1).padStart(2, "0")}
          </span>

          {showThumb ? (
            <div className="ranked__thumb">
              <ArticleImage image={a.image} ratio="1 / 1" />
            </div>
          ) : null}

          <div className="ranked__text">
            <span className="ranked__kicker">{a.category.name}</span>
            <Link href={`/news/${a.slug}`} className="ranked__title">
              {a.title}
            </Link>
            {typeof a.views === "number" ? (
              <span className="ranked__views">
                <Icon name="trending" size={12} className="ranked__icon" />
                <span>
                  {compactNumber(a.views)} {a.views === 1 ? "reader" : "readers"}
                </span>
              </span>
            ) : null}
          </div>
        </li>
      ))}
    </ol>
  );
}

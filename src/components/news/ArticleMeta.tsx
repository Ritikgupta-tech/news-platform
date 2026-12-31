import { Icon } from "@/components/ui/Icon";
import { formatRelative } from "@/lib/format";
import type { ArticleSummary } from "@/types/news";

export function ArticleMeta({
  article,
  now,
}: {
  article: Pick<ArticleSummary, "author" | "publishedAt" | "readingMinutes">;
  now?: Date;
}) {
  return (
    <p className="meta">
      <span className="meta__author">{article.author.name}</span>
      <span className="meta__sep" aria-hidden="true">·</span>
      <time className="meta__date" dateTime={article.publishedAt}>
        {formatRelative(article.publishedAt, now)}
      </time>
      <span className="meta__sep" aria-hidden="true">·</span>
      <span className="meta__read">
        <Icon name="clock" size={13} />
        <span>{article.readingMinutes} min read</span>
      </span>
    </p>
  );
}

import { BookmarkButton } from "@/components/reader/BookmarkButton";
import { ReadTracker } from "@/components/reader/ReadTracker";
import { CommentSection } from "@/components/article/CommentSection";
import { ViewTracker } from "@/components/reader/ViewTracker";
import { getAuthContext } from "@/server/auth/current-user";
import { getDeps } from "@/server/container";
import { isBookmarked } from "@/server/reader/bookmarks";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArticleCard } from "@/components/news/ArticleCard";
import { ArticleImage } from "@/components/news/ArticleImage";
import { Breadcrumbs } from "@/components/article/Breadcrumbs";
import { ReadingProgress } from "@/components/article/ReadingProgress";
import { ReaderToolbar } from "@/components/article/ReaderToolbar";
import { ShareButtons } from "@/components/article/ShareButtons";
import { ReportArticleButton } from "@/components/article/ReportArticleButton";
import { TableOfContents } from "@/components/article/TableOfContents";
import { AudioArticlePlayer } from "@/components/article/AudioArticlePlayer";
import { Badge } from "@/components/ui/Badge";
import { Icon } from "@/components/ui/Icon";
import { getContent } from "@/lib/content";
import { formatDate } from "@/lib/format";
import { absoluteUrl, breadcrumbJsonLd, jsonLdString, newsArticleJsonLd } from "@/lib/seo";
import { SITE_NAME, siteUrl } from "@/lib/site";
import { addHeadingIds, shouldShowToc } from "@/lib/toc";
import { settle } from "@/lib/safe";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const a = await getContent().getArticle(slug);
  if (!a) return { title: "Article not found", robots: { index: false } };
  const url = absoluteUrl(`/news/${a.slug}`, siteUrl());
  return {
    title: a.title,
    description: a.summary,
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      url,
      title: a.title,
      description: a.summary,
      siteName: SITE_NAME,
      publishedTime: a.publishedAt,
      modifiedTime: a.updatedAt,
      authors: [a.author.name],
      section: a.category.name,
      images: a.image ? [{ url: a.image.url, alt: a.image.alt }] : undefined,
    },
    twitter: { card: "summary_large_image", title: a.title, description: a.summary },
  };
}

async function readerState(
  articleId: string
): Promise<{ reader: { id: string; roles: readonly string[] } | null; saved: boolean }> {
  try {
    const reader = await getAuthContext();
    if (!reader) return { reader: null, saved: false };
    return { reader, saved: await isBookmarked(getDeps(), reader.id, articleId) };
  } catch {
    return { reader: null, saved: false };
  }
}

export default async function ArticlePage({ params }: Props) {
  const { slug } = await params;
  const repo = getContent();
  const article = await repo.getArticle(slug);
  if (!article) notFound();

  const [related, adjacent, moreByAuthor] = await Promise.all([
    settle("related", repo.listRelated(slug, 3), []),
    settle("adjacent", repo.getAdjacent(slug), { previous: null, next: null }),
    article.author.slug
      ? settle(
          "moreByAuthor",
          repo.listLatest({ page: 1, pageSize: 4, authorSlug: article.author.slug }),
          null
        )
      : Promise.resolve({ data: null, failed: false }),
  ]);

  const authorStories = (moreByAuthor.data?.items ?? [])
    .filter((item) => item.id !== article.id)
    .slice(0, 3);

  const { reader, saved } = await readerState(article.id);
  const { html, items: toc } = addHeadingIds(article.bodyHtml);
  const showToc = shouldShowToc(toc, article.readingMinutes);
  const base = siteUrl();
  const url = absoluteUrl(`/news/${article.slug}`, base);
  const updatedLater =
    new Date(article.updatedAt).getTime() - new Date(article.publishedAt).getTime() > 3_600_000;

  return (
    <>
      <ReadingProgress targetId="article-body" />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdString(newsArticleJsonLd(article, base, SITE_NAME)) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLdString(
            breadcrumbJsonLd(
              [
                { name: "Home", path: "/" },
                { name: article.category.name, path: `/category/${article.category.slug}` },
                { name: article.title, path: `/news/${article.slug}` },
              ],
              base
            )
          ),
        }}
      />

      <article
        id="article-root"
        className={`article ${showToc ? "article--toc" : ""}`}
        aria-labelledby="article-title"
      >
        <header className="article__head">
          <Breadcrumbs
            items={[
              { name: "Home", href: "/" },
              { name: article.category.name, href: `/category/${article.category.slug}` },
              { name: article.title },
            ]}
          />
          <div className="hero__badges">
            {article.isBreaking ? <Badge tone="breaking">Breaking</Badge> : null}
            <Badge tone="gold">{article.category.name}</Badge>
          </div>
          <h1 id="article-title" className="article__title">
            {article.title}
          </h1>
          {article.subtitle ? <p className="article__subtitle">{article.subtitle}</p> : null}
          <p className="meta article__byline">
            <span className="meta__author">
              By{" "}
              {article.author.slug ? (
                <Link href={`/authors/${article.author.slug}`}>{article.author.name}</Link>
              ) : (
                article.author.name
              )}
            </span>
            <span className="meta__sep" aria-hidden="true">·</span>
            <time className="meta__date" dateTime={article.publishedAt}>
              {formatDate(article.publishedAt)}
            </time>
            {updatedLater ? (
              <>
                <span className="meta__sep" aria-hidden="true">·</span>
                <span className="meta__date">
                  Updated <time dateTime={article.updatedAt}>{formatDate(article.updatedAt)}</time>
                </span>
              </>
            ) : null}
            <span className="meta__sep" aria-hidden="true">·</span>
            <span className="meta__read">
              <Icon name="clock" size={13} />
              <span>{article.readingMinutes} min read</span>
            </span>
          </p>
        </header>

        {article.image ? (
          <figure className="article__figure">
            <ArticleImage
              image={article.image}
              ratio="16 / 9"
              eager
              sizes="(min-width: 1024px) 1040px, 100vw"
            />
            {article.imageCaption || article.imageCredit ? (
              <figcaption>
                {article.imageCaption}
                {article.imageCaption && article.imageCredit ? " " : ""}
                {article.imageCredit ? (
                  <span className="credit">Credit: {article.imageCredit}</span>
                ) : null}
              </figcaption>
            ) : null}
          </figure>
        ) : null}

        <div className="article__layout">
          <div id="article-body" className="article__main">
            <div className="article__tools">
              <ShareButtons url={url} title={article.title} />
              <div className="article__tools-right">
                <BookmarkButton
                  articleId={article.id}
                  initial={saved}
                  signedIn={!!reader}
                  loginHref={`/login?next=${encodeURIComponent(`/news/${article.slug}`)}`}
                />
                <ReportArticleButton articleId={article.id} articleTitle={article.title} />
              </div>
            </div>

            <ReaderToolbar targetId="article-root" />

            <AudioArticlePlayer title={article.title} summary={article.summary} />

            <ViewTracker articleId={article.id} />
            {reader ? <ReadTracker articleId={article.id} /> : null}

            {/* bodyHtml is sanitized server-side on write; never render unsanitized HTML here. */}
            <div className="prose" dangerouslySetInnerHTML={{ __html: html }} />

            {article.source ? (
              <p className="muted source">
                Source:{" "}
                <a href={article.source.url} rel="noopener noreferrer nofollow" target="_blank">
                  {article.source.name}
                </a>
              </p>
            ) : null}

            {article.tags.length ? (
              <ul className="chips" aria-label="Article topics">
                {article.tags.map((t) => (
                  <li key={t.slug}>
                    <span className="chip">{t.name}</span>
                  </li>
                ))}
              </ul>
            ) : null}

            <aside className="author-box" aria-label="About the author">
              <span className="avatar avatar--lg" aria-hidden="true">
                {article.author.name.slice(0, 1).toUpperCase()}
              </span>
              <div className="author-box__body">
                <span className="author-box__eyebrow">Correspondent</span>
                <p className="author-box__name">
                  {article.author.slug ? (
                    <Link href={`/authors/${article.author.slug}`}>{article.author.name}</Link>
                  ) : (
                    article.author.name
                  )}
                </p>
                {article.author.bio ? <p className="muted">{article.author.bio}</p> : null}
                {article.author.slug ? (
                  <Link href={`/authors/${article.author.slug}`} className="author-box__link">
                    All reporting by {article.author.name} →
                  </Link>
                ) : null}
              </div>
            </aside>
          </div>

          {showToc ? (
            <aside className="article__aside">
              <TableOfContents items={toc} />
            </aside>
          ) : null}
        </div>
      </article>

      {authorStories.length > 0 ? (
        <section className="article-band" aria-labelledby="more-author-h">
          <div className="section-heading section-heading--luxury">
            <div>
              <span className="eyebrow-tag">By the Same Author</span>
              <h2 id="more-author-h">More from {article.author.name}</h2>
            </div>
            {article.author.slug ? (
              <Link href={`/authors/${article.author.slug}`} className="section-heading__link">
                Author archive →
              </Link>
            ) : null}
          </div>
          <ul className="author-more-list">
            {authorStories.map((st) => (
              <li key={st.id}>
                <span className="author-more-cat">{st.category.name}</span>
                <Link href={`/news/${st.slug}`} className="author-more-title">
                  {st.title}
                </Link>
                <time dateTime={st.publishedAt} className="author-more-date">
                  {formatDate(st.publishedAt)}
                </time>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <div className="article-comments-wrap">
        <CommentSection articleId={article.id} slug={article.slug} viewer={reader} />
      </div>

      <nav className="prev-next" aria-label="More articles">
        {adjacent.data.previous ? (
          <Link href={`/news/${adjacent.data.previous.slug}`} rel="prev">
            <small>← Previous</small>
            <span>{adjacent.data.previous.title}</span>
          </Link>
        ) : (
          <span />
        )}
        {adjacent.data.next ? (
          <Link href={`/news/${adjacent.data.next.slug}`} rel="next" className="prev-next__next">
            <small>Next →</small>
            <span>{adjacent.data.next.title}</span>
          </Link>
        ) : (
          <span />
        )}
      </nav>

      {related.data.length ? (
        <section className="article-band" aria-labelledby="rel">
          <div className="section-heading section-heading--luxury">
            <div>
              <span className="eyebrow-tag">Further Reading</span>
              <h2 id="rel">Related stories</h2>
            </div>
          </div>
          <div
            className={`card-grid ${
              related.data.length >= 3
                ? "card-grid--3"
                : related.data.length === 2
                  ? "card-grid--2"
                  : ""
            }`}
          >
            {related.data.map((a) => (
              <ArticleCard key={a.id} article={a} />
            ))}
          </div>
        </section>
      ) : null}
    </>
  );
}

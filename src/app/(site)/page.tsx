import Link from "next/link";
import { ButtonLink } from "@/components/ui/Button";
import { StateMessage } from "@/components/ui/StateMessage";
import { BreakingTicker } from "@/components/news/BreakingTicker";
import { CinematicHero } from "@/components/news/CinematicHero";
import { BentoGrid } from "@/components/news/BentoGrid";
import { WebStoriesCarousel } from "@/components/news/WebStoriesCarousel";
import { InvestigativeScrollytelling } from "@/components/news/InvestigativeScrollytelling";
import { CategoryShortcuts } from "@/components/news/CategoryShortcuts";
import { InteractiveFeed } from "@/components/news/InteractiveFeed";
import { DispatchTimeline } from "@/components/news/DispatchTimeline";
import { FloatingMiniPlayer } from "@/components/news/FloatingMiniPlayer";
import { NewsletterCard } from "@/components/news/NewsletterCard";
import { PromoBanner } from "@/components/news/PromoBanner";
import { CATEGORY_SHORTCUTS } from "@/config/navigation";
import { getContent } from "@/lib/content";
import { settle } from "@/lib/safe";
import { siteUrl } from "@/lib/site";
import { websiteJsonLd, newsOrganizationJsonLd, jsonLdString } from "@/lib/seo";

export default async function Home() {
  const base = siteUrl();
  const c = getContent();
  const [hero, featured, viewed, trending, latest, promo] = await Promise.all([
    settle("hero", c.listHero(5), []),
    settle("featured", c.listFeatured(4), []),
    settle("mostViewed", c.listMostViewed(5), []),
    settle("trending", c.listTrending(5), []),
    settle("latest", c.listLatest({ page: 1, pageSize: 12 }), null),
    settle("promo", c.getPromo(), null),
  ]);

  const allFailed = [hero, featured, viewed, trending, latest].every((r) => r.failed);
  const latestItems = latest.data?.items ?? [];
  const nothingPublished = !allFailed && hero.data.length === 0 && latestItems.length === 0;

  if (allFailed) {
    return (
      <StateMessage as="h1" kind="error" title="We couldn’t load the news right now">
        Please refresh in a moment.
      </StateMessage>
    );
  }
  if (nothingPublished) {
    return (
      <StateMessage as="h1" kind="empty" title="No stories published yet">
        Check back soon for the latest reporting.
      </StateMessage>
    );
  }

  // Prefer genuine breaking items; otherwise show latest dispatches clearly labeled "DISPATCH"
  const breakingOnly = [...hero.data, ...latestItems].filter(
    (a, idx, arr) => a.isBreaking && arr.findIndex((x) => x.id === a.id) === idx
  );
  const tickerItems = breakingOnly.length > 0 ? breakingOnly : latestItems.slice(0, 6);

  // Deduplicated pool for Bento, Web Stories, and Scrollytelling
  const uniquePool = [...featured.data, ...latestItems].filter(
    (a, idx, arr) => arr.findIndex((x) => x.id === a.id) === idx
  );
  const heroLead = hero.data[0] ?? uniquePool[0];
  const rankedForBento = trending.data.length > 0 ? trending.data : viewed.data;
  const ambientVideoUrl = process.env.NEXT_PUBLIC_HERO_VIDEO_URL?.trim() || undefined;

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(websiteJsonLd(base)) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(newsOrganizationJsonLd(base)) }} />
      {hero.data.length === 0 ? <h1 className="visually-hidden">E News: Lead Editorial Stories</h1> : null}

      {/* Full-Bleed Breaking / Dispatch Ticker */}
      <BreakingTicker items={tickerItems} />

      {/* Signature Experience 1: Full-Screen Cinematic Hero */}
      {hero.data.length > 0 ? (
        <CinematicHero articles={hero.data} ambientVideoUrl={ambientVideoUrl} autoPlayMs={8000} />
      ) : null}

      {/* Signature Experience 2: Asymmetric Editorial Bento Grid */}
      <BentoGrid articles={uniquePool} ranked={rankedForBento} />

      {/* Vertical Web Stories Carousel + Full-Screen Viewer */}
      <WebStoriesCarousel articles={latestItems} />

      {/* Signature Experience 3: GSAP + ScrollTrigger Investigative Scrollytelling */}
      <InvestigativeScrollytelling articles={uniquePool} />

      {/* Neo-Brutalist Editorial Desks Directory */}
      <section aria-labelledby="editorial-desks" className="desks-section">
        <h2 id="editorial-desks" className="visually-hidden">Editorial Desks</h2>
        <CategoryShortcuts items={CATEGORY_SHORTCUTS} />
      </section>

      {/* Primary Global Dispatches Feed + Dispatch Timeline + Audio Briefing */}
      <div className="home-content-grid">
        <section aria-labelledby="latest-dispatches" className="latest-feed-section">
          <div className="neo-section-head">
            <div>
              <span className="neo-eyebrow">04 / Newsroom Feed</span>
              <h2 id="latest-dispatches">Global Dispatches</h2>
            </div>
            <Link href="/news" className="neo-section-link">
              View archive →
            </Link>
          </div>

          {latest.failed ? (
            <StateMessage kind="error" title="Latest news is unavailable">
              Please try again shortly.
            </StateMessage>
          ) : (
            <>
              <InteractiveFeed initialArticles={latestItems} />
              {latest.data?.meta.hasNext ? (
                <div className="feed-actions">
                  <ButtonLink href="/news?page=2" variant="secondary" className="btn--luxury-loadmore">
                    <span>Explore More Dispatches</span>
                  </ButtonLink>
                </div>
              ) : null}
            </>
          )}
        </section>

        <aside className="trending-sidebar neo-sidebar" aria-label="Dispatch timeline and audio briefing">
          {heroLead ? <FloatingMiniPlayer article={heroLead} /> : null}
          <DispatchTimeline items={latestItems} />
        </aside>
      </div>

      {/* Newsletter Briefing Conversion Sheet */}
      <NewsletterCard />

      {/* Optional CMS Promotional Banner */}
      {promo.data ? <PromoBanner promo={promo.data} /> : null}
    </>
  );
}

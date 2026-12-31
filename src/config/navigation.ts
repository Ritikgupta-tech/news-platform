import type { IconName } from "@/components/ui/Icon";

export interface NavItem {
  label: string;
  href: string;
}

export const PRIMARY_NAV: NavItem[] = [
  { label: "Home", href: "/" },
  { label: "World", href: "/category/world" },
  { label: "Business", href: "/category/business" },
  { label: "Technology", href: "/category/technology" },
  { label: "Health", href: "/category/health" },
  { label: "Sports", href: "/category/sports" },
  { label: "Entertainment", href: "/category/entertainment" },
];

export interface CategoryShortcut {
  slug: string;
  name: string;
  icon: IconName;
  description: string;
}

export const CATEGORY_SHORTCUTS: CategoryShortcut[] = [
  {
    slug: "world",
    name: "World",
    icon: "globe",
    description: "Diplomacy, geopolitics & global treaties",
  },
  {
    slug: "business",
    name: "Business",
    icon: "briefcase",
    description: "Capital markets, policy & corporate shifts",
  },
  {
    slug: "technology",
    name: "Technology",
    icon: "cpu",
    description: "Computing, AI governance & infrastructure",
  },
  {
    slug: "health",
    name: "Health",
    icon: "heart",
    description: "Medicine, longevity & public science",
  },
  {
    slug: "sports",
    name: "Sports",
    icon: "trophy",
    description: "Global championships & athletics reporting",
  },
  {
    slug: "entertainment",
    name: "Entertainment",
    icon: "film",
    description: "Cinema, arts, architecture & culture",
  },
];

export const DISCOVERY_LINKS: NavItem[] = [
  { label: "Latest Dispatches", href: "/news" },
  { label: "Trending Now", href: "/trending" },
  { label: "Most Read", href: "/most-read" },
  { label: "The Briefing Newsletter", href: "/newsletter" },
  { label: "Subscriptions", href: "/subscribe" },
];

export const FOOTER_LINKS = {
  quick: [
    { label: "Latest Dispatches", href: "/news" },
    { label: "Trending Now", href: "/trending" },
    { label: "Most Read", href: "/most-read" },
    { label: "Subscriptions", href: "/subscribe" },
    { label: "Newsletter Briefing", href: "/newsletter" },
    { label: "RSS Feed", href: "/feed.xml" },
    { label: "About & Standards", href: "/about" },
    { label: "Newsroom Contact", href: "/contact" },
  ],
  legal: [
    { label: "Privacy Policy", href: "/privacy-policy" },
    { label: "Terms of Publication", href: "/terms" },
    { label: "Membership Tiers", href: "/subscribe" },
  ],
};

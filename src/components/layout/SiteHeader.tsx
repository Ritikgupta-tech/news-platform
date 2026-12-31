"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Icon } from "@/components/ui/Icon";
import { CATEGORY_SHORTCUTS, DISCOVERY_LINKS, PRIMARY_NAV } from "@/config/navigation";
import { formatRelative } from "@/lib/format";
import type { MarketDataResponse } from "@/server/market/market-service";
import type { NotificationItem, SessionUser } from "@/types/news";
import { useDismiss } from "./useDismiss";
import { MobileDrawer } from "./MobileDrawer";
import { MarketTicker } from "./MarketTicker";
import { useTheme } from "@/components/motion/ThemeProvider";
import { SearchModal } from "@/components/motion/SearchModal";
import { GlobalScrollProgress } from "@/components/motion/GlobalScrollProgress";

interface Props {
  brand?: string;
  user: SessionUser | null;
  notifications?: NotificationItem[];
  editionDate?: string;
  editionYear?: number;
  initialMarketData?: MarketDataResponse | null;
}

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

export function SiteHeader({
  brand = "E News",
  user,
  notifications = [],
  editionDate = "",
  editionYear,
  initialMarketData = null,
}: Props) {
  const pathname = usePathname() ?? "/";
  const { theme, toggleTheme } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [panel, setPanel] = useState<"none" | "notifications" | "account" | "desks">("none");

  const popRef = useRef<HTMLDivElement>(null);
  const desksRef = useRef<HTMLDivElement>(null);
  const menuBtnRef = useRef<HTMLButtonElement>(null);
  const searchTriggerRef = useRef<HTMLButtonElement>(null);

  const closePanel = useCallback(() => setPanel("none"), []);
  useDismiss(popRef, panel === "notifications" || panel === "account", closePanel);
  useDismiss(desksRef, panel === "desks", closePanel);

  // Subtle compact scroll state (single passive listener)
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Global Cmd+K / Ctrl+K shortcut opens Framer Motion Search Modal
  useEffect(() => {
    const onGlobalKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPanel("none");
        setMenuOpen(false);
        setSearchOpen((v) => !v);
      }
    };
    document.addEventListener("keydown", onGlobalKey);
    return () => document.removeEventListener("keydown", onGlobalKey);
  }, []);

  // Close transient UI on route navigation
  useEffect(() => {
    setMenuOpen(false);
    setPanel("none");
    setSearchOpen(false);
  }, [pathname]);

  const unread = notifications.filter((n) => !n.read).length;

  return (
    <header className={`site-header ${scrolled ? "is-scrolled" : ""}`}>
      <a href="#main" className="skip-link">
        Skip to content
      </a>

      {/* Top Edition Utility / Honest Market Feed Strip */}
      <div className="top-ticker-bar">
        <div className="container top-ticker-bar__inner">
          <div className="top-ticker-bar__edition">
            <span className="edition-rule-dot" aria-hidden="true" />
            <span className="top-ticker-bar__edition-tag">GLOBAL EDITION</span>
            {editionDate ? (
              <>
                <span className="top-ticker-bar__divider" aria-hidden="true">|</span>
                <span className="top-ticker-bar__date">{editionDate} UTC</span>
              </>
            ) : null}
          </div>

          <MarketTicker initialData={initialMarketData} />

          <div className="top-ticker-bar__live">
            <Link href="/about" className="edition-charter-link">
              Standards
            </Link>
          </div>
        </div>
      </div>

      {/* Main Glassmorphic Neo-Brutalist Navigation Bar */}
      <div className="container site-header__bar">
        <button
          ref={menuBtnRef}
          type="button"
          className="icon-btn site-header__menu-btn"
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={menuOpen}
          aria-controls="mobile-nav"
          onClick={() => setMenuOpen((v) => !v)}
        >
          <Icon name={menuOpen ? "close" : "menu"} />
        </button>

        <Link href="/" className="brand" aria-label={`${brand} home`}>
          <span className="brand__mark" aria-hidden="true">
            <span>E</span>
          </span>
          <span className="brand__titles">
            <span className="brand__name">NEWS</span>
            <span className="brand__tagline">INDEPENDENT MEDIA</span>
          </span>
        </Link>

        <nav className="primary-nav" aria-label="Primary">
          <ul>
            {PRIMARY_NAV.map((item) => {
              const active = isActive(pathname, item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="primary-nav__link"
                    aria-current={active ? "page" : undefined}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
            <li>
              <div className="popover-anchor" ref={desksRef}>
                <button
                  type="button"
                  className="primary-nav__link primary-nav__trigger"
                  aria-expanded={panel === "desks"}
                  aria-haspopup="menu"
                  aria-controls="desks-mega-menu"
                  onClick={() => setPanel((p) => (p === "desks" ? "none" : "desks"))}
                >
                  <span>Sections</span>
                  <Icon name="chevronDown" size={14} />
                </button>
                <AnimatePresence>
                  {panel === "desks" ? (
                    <motion.div
                      id="desks-mega-menu"
                      className="mega-menu"
                      role="region"
                      aria-label="All sections directory"
                      initial={{ opacity: 0, y: 8, scale: 0.99 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 6, scale: 0.99 }}
                      transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                    >
                      <div className="mega-menu__grid">
                        <div>
                          <p className="mega-menu__heading">Editorial Desks</p>
                          <ul className="mega-menu__desks">
                            {CATEGORY_SHORTCUTS.map((desk) => (
                              <li key={desk.slug}>
                                <Link href={`/category/${desk.slug}`} onClick={closePanel}>
                                  <span className="mega-menu__desk-name">{desk.name}</span>
                                  <span className="mega-menu__desk-desc">{desk.description}</span>
                                </Link>
                              </li>
                            ))}
                          </ul>
                        </div>
                        <div className="mega-menu__side">
                          <p className="mega-menu__heading">Journal</p>
                          <ul className="mega-menu__links">
                            {DISCOVERY_LINKS.map((l) => (
                              <li key={l.href}>
                                <Link href={l.href} onClick={closePanel}>
                                  {l.label}
                                </Link>
                              </li>
                            ))}
                            <li>
                              <Link href="/about" onClick={closePanel}>About &amp; Standards</Link>
                            </li>
                            <li>
                              <Link href="/contact" onClick={closePanel}>Contact Bureaus</Link>
                            </li>
                          </ul>
                        </div>
                      </div>
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </div>
            </li>
          </ul>
        </nav>

        <div className="site-header__actions" ref={popRef}>
          {/* Search Modal Trigger (Clean pill on desktop, icon on compact) */}
          <button
            ref={searchTriggerRef}
            type="button"
            className="search-trigger-btn"
            aria-label="Open search modal (Command+K)"
            aria-haspopup="dialog"
            onClick={() => setSearchOpen(true)}
          >
            <Icon name="search" size={16} />
            <span className="search-trigger-btn__text">Search</span>
            <kbd className="search-trigger-btn__kbd" aria-hidden="true">⌘K</kbd>
          </button>

          {/* Dark / Light Theme Toggle */}
          <button
            type="button"
            className="icon-btn theme-toggle-btn"
            aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
            title={theme === "dark" ? "Light theme" : "Dark theme"}
            onClick={toggleTheme}
          >
            <Icon name={theme === "dark" ? "sun" : "moon"} size={17} />
          </button>

          <Link
            href="/bookmarks"
            className="icon-btn header-bookmarks-btn"
            aria-label="Saved articles"
            title="Saved articles"
          >
            <Icon name="bookmark" size={17} />
          </Link>

          <div className="popover-anchor header-notif-anchor">
            <button
              type="button"
              className="icon-btn notifications-btn"
              aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}
              aria-expanded={panel === "notifications"}
              aria-haspopup="dialog"
              onClick={() => setPanel(panel === "notifications" ? "none" : "notifications")}
            >
              <Icon name="bell" size={17} />
              {unread > 0 ? <span className="notification-badge">{unread}</span> : null}
            </button>
            <AnimatePresence>
              {panel === "notifications" ? (
                <motion.div
                  className="popover popover--notifications"
                  role="dialog"
                  aria-label="Notifications"
                  initial={{ opacity: 0, y: 6, scale: 0.985 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 4, scale: 0.985 }}
                  transition={{ duration: 0.16 }}
                >
                  <div className="popover__head">
                    <strong>Dispatches &amp; Alerts</strong>
                    <span>{unread > 0 ? `${unread} unread` : "All caught up"}</span>
                  </div>
                  {user === null ? (
                    <p className="popover__empty">
                      <Link href="/login">Sign in</Link> to manage editorial alerts and updates.
                    </p>
                  ) : notifications.length === 0 ? (
                    <p className="popover__empty">No new notifications.</p>
                  ) : (
                    <ul className="popover__list">
                      {notifications.map((n) => (
                        <li key={n.id} className={n.read ? "" : "is-unread"}>
                          <Link href={n.href ?? "/notifications"}>{n.title}</Link>
                          <time dateTime={n.createdAt}>{formatRelative(n.createdAt)}</time>
                        </li>
                      ))}
                    </ul>
                  )}
                  <Link href="/notifications" className="popover__foot">
                    View all notifications
                  </Link>
                </motion.div>
              ) : null}
            </AnimatePresence>
          </div>

          <div className="popover-anchor">
            {user ? (
              <>
                <button
                  type="button"
                  className="avatar-btn"
                  aria-label="Account menu"
                  aria-expanded={panel === "account"}
                  aria-haspopup="menu"
                  onClick={() => setPanel(panel === "account" ? "none" : "account")}
                >
                  <span className="avatar" aria-hidden="true">
                    {user.name.slice(0, 1).toUpperCase()}
                  </span>
                  <Icon name="chevronDown" size={14} className="avatar-btn__caret" />
                </button>
                <AnimatePresence>
                  {panel === "account" ? (
                    <motion.div
                      className="popover popover--menu"
                      role="menu"
                      aria-label="Account"
                      initial={{ opacity: 0, y: 6, scale: 0.985 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 4, scale: 0.985 }}
                      transition={{ duration: 0.16 }}
                    >
                      <div className="popover__head">
                        <strong>{user.name}</strong>
                        <span>{user.email}</span>
                      </div>
                      <Link role="menuitem" href="/profile">Profile &amp; Security</Link>
                      <Link role="menuitem" href="/bookmarks">Saved Articles</Link>
                      <Link role="menuitem" href="/reading-history">Reading History</Link>
                      <Link role="menuitem" href="/preferences">Reading Preferences</Link>
                      {user.roles.some((r) => r === "AUTHOR" || r === "EDITOR" || r === "ADMIN") ? (
                        <Link role="menuitem" href="/author/dashboard">Author Studio</Link>
                      ) : null}
                      {user.roles.some((r) => r === "EDITOR" || r === "ADMIN") ? (
                        <Link role="menuitem" href="/admin/articles?scope=review">Review Queue</Link>
                      ) : null}
                      {user.roles.includes("ADMIN") ? (
                        <Link role="menuitem" href="/admin">Newsroom Console</Link>
                      ) : null}
                      <form action="/api/v1/auth/logout" method="post">
                        <button role="menuitem" type="submit" className="logout-btn">Sign out</button>
                      </form>
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </>
            ) : (
              <div className="auth-actions">
                <Link href="/login" className="btn btn--ghost btn--sm header-login-btn">
                  Log in
                </Link>
                <Link href="/subscribe" className="btn btn--lime btn--sm subscribe-btn">
                  Subscribe
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>

      <SearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        returnFocusRef={searchTriggerRef}
      />

      <MobileDrawer
        isOpen={menuOpen}
        onClose={() => {
          setMenuOpen(false);
          menuBtnRef.current?.focus();
        }}
        brand={brand}
        user={user}
        pathname={pathname}
        year={editionYear}
      />
      <GlobalScrollProgress />
    </header>
  );
}

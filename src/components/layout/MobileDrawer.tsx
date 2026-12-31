"use client";

import Link from "next/link";
import { useEffect, useState, useRef } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/ui/Icon";
import { PRIMARY_NAV, DISCOVERY_LINKS } from "@/config/navigation";
import { useTheme } from "@/components/motion/ThemeProvider";
import type { SessionUser } from "@/types/news";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  brand?: string;
  user: SessionUser | null;
  pathname: string;
  year?: number;
}

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

export function MobileDrawer({ isOpen, onClose, brand = "E News", user, pathname, year }: Props) {
  const { theme, toggleTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const panelRef = useRef<HTMLElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Lock body scroll, trap keyboard focus inside dialog, and handle Escape
  useEffect(() => {
    if (!isOpen) return;
    const originalOverflow = document.body.style.overflow;
    const originalTouchAction = document.body.style.touchAction;
    document.body.style.overflow = "hidden";
    document.body.style.touchAction = "none";

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === "Tab" && panelRef.current) {
        const focusable = panelRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) return;
        const first = focusable[0]!;
        const last = focusable[focusable.length - 1]!;
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener("keydown", onKeyDown);
    const focusTimer = window.setTimeout(() => closeBtnRef.current?.focus(), 30);

    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = originalOverflow;
      document.body.style.touchAction = originalTouchAction;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen, onClose]);

  if (!mounted || !isOpen) return null;

  const content = (
    <div
      id="mobile-nav"
      className="mobile-drawer-portal"
      role="dialog"
      aria-modal="true"
      aria-label="Site navigation"
    >
      <div className="mobile-drawer__backdrop" onClick={onClose} aria-hidden="true" />

      <aside ref={panelRef} className="mobile-drawer__panel">
        <div className="mobile-drawer__header">
          <Link href="/" className="brand" onClick={onClose}>
            <span className="brand__mark" aria-hidden="true">
              <span>E</span>
            </span>
            <span className="brand__titles">
              <span className="brand__name">NEWS</span>
              <span className="brand__tagline">GLOBAL EDITION</span>
            </span>
          </Link>
          <button
            type="button"
            ref={closeBtnRef}
            className="icon-btn mobile-drawer__close"
            aria-label="Close navigation menu"
            onClick={onClose}
          >
            <Icon name="close" size={20} />
          </button>
        </div>

        <div className="mobile-drawer__search">
          <form
            action="/search"
            method="get"
            role="search"
            onSubmit={(e) => {
              if (!searchQuery.trim()) e.preventDefault();
              else onClose();
            }}
          >
            <label htmlFor="drawer-search-input" className="visually-hidden">
              Search stories
            </label>
            <Icon name="search" size={16} className="drawer-search__icon" />
            <input
              id="drawer-search-input"
              type="search"
              name="q"
              placeholder="Search dispatches…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              autoComplete="off"
              minLength={2}
            />
          </form>
        </div>

        <div className="mobile-drawer__section">
          <span className="mobile-drawer__label">EDITORIAL DESKS</span>
          <nav aria-label="Mobile Desks" className="mobile-drawer__nav">
            <ul>
              {PRIMARY_NAV.map((item) => {
                const active = isActive(pathname, item.href);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className={`mobile-drawer__link ${active ? "is-active" : ""}`}
                      aria-current={active ? "page" : undefined}
                      onClick={onClose}
                    >
                      <span className="drawer-link__text">{item.label}</span>
                      {active ? (
                        <span className="drawer-link__active-badge">CURRENT</span>
                      ) : (
                        <Icon name="chevronRight" size={16} className="drawer-link__arrow" />
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>

        <div className="mobile-drawer__section">
          <span className="mobile-drawer__label">DISCOVERY</span>
          <ul className="mobile-drawer__compact-links">
            {DISCOVERY_LINKS.slice(0, 4).map((l) => (
              <li key={l.href}>
                <Link href={l.href} onClick={onClose}>
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="mobile-drawer__section">
          <span className="mobile-drawer__label">READER SERVICES</span>
          <div className="mobile-drawer__quick-grid">
            <Link href="/bookmarks" className="mobile-drawer__quick-card" onClick={onClose}>
              <Icon name="bookmark" size={17} />
              <span>Saved</span>
            </Link>
            <Link href="/reading-history" className="mobile-drawer__quick-card" onClick={onClose}>
              <Icon name="clock" size={17} />
              <span>History</span>
            </Link>
            <Link href="/preferences" className="mobile-drawer__quick-card" onClick={onClose}>
              <Icon name="settings" size={17} />
              <span>Preferences</span>
            </Link>
            <Link href="/notifications" className="mobile-drawer__quick-card" onClick={onClose}>
              <Icon name="bell" size={17} />
              <span>Alerts</span>
            </Link>
          </div>
          <button
            type="button"
            className="mobile-drawer__theme-btn"
            onClick={toggleTheme}
            aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
          >
            <Icon name={theme === "dark" ? "sun" : "moon"} size={16} />
            <span>{theme === "dark" ? "Switch to Light Theme" : "Switch to Dark Theme"}</span>
          </button>
        </div>

        <div className="mobile-drawer__section mobile-drawer__account">
          {user ? (
            <div className="drawer-user-card">
              <div className="drawer-user-card__info">
                <span className="avatar avatar--sm" aria-hidden="true">
                  {user.name.slice(0, 1).toUpperCase()}
                </span>
                <div className="drawer-user-card__meta">
                  <strong>{user.name}</strong>
                  <span>{user.email}</span>
                </div>
              </div>
              <div className="drawer-user-card__actions">
                <Link href="/profile" className="btn btn--secondary btn--sm btn--full" onClick={onClose}>
                  Account &amp; Security
                </Link>
                {user.roles.some((r) => r === "AUTHOR" || r === "EDITOR" || r === "ADMIN") ? (
                  <Link href="/author/dashboard" className="btn btn--ghost btn--sm btn--full" onClick={onClose}>
                    Author Studio
                  </Link>
                ) : null}
                {user.roles.some((r) => r === "EDITOR" || r === "ADMIN") ? (
                  <Link href="/admin/articles?scope=review" className="btn btn--ghost btn--sm btn--full" onClick={onClose}>
                    Review Queue
                  </Link>
                ) : null}
                {user.roles.includes("ADMIN") ? (
                  <Link href="/admin" className="btn btn--ghost btn--sm btn--full" onClick={onClose}>
                    Newsroom Console
                  </Link>
                ) : null}
                <form action="/api/v1/auth/logout" method="post">
                  <button type="submit" className="drawer-logout-btn">
                    Sign out
                  </button>
                </form>
              </div>
            </div>
          ) : (
            <div className="drawer-cta-card">
              <div className="drawer-cta-card__head">
                <strong>The Independent Journal</strong>
              </div>
              <p>Sign in to save articles, sync reading history, and manage briefing preferences.</p>
              <div className="drawer-cta-card__buttons">
                <Link href="/subscribe" className="btn btn--gold btn--full" onClick={onClose}>
                  View Subscriptions
                </Link>
                <Link href="/login" className="btn btn--ghost btn--full drawer-signin-btn" onClick={onClose}>
                  Subscriber Sign In
                </Link>
              </div>
            </div>
          )}
        </div>

        <div className="mobile-drawer__footer">
          <div className="drawer-footer__edition">
            <span>GLOBAL ENGLISH EDITION</span>
          </div>
          <div className="drawer-footer__links">
            <Link href="/about" onClick={onClose}>About</Link>
            <span className="drawer-footer__sep" aria-hidden="true">·</span>
            <Link href="/contact" onClick={onClose}>Contact</Link>
            <span className="drawer-footer__sep" aria-hidden="true">·</span>
            <Link href="/privacy-policy" onClick={onClose}>Privacy</Link>
            <span className="drawer-footer__sep" aria-hidden="true">·</span>
            <Link href="/terms" onClick={onClose}>Terms</Link>
          </div>
          <p className="drawer-footer__copy">
            &copy; {year ?? new Date().getUTCFullYear()} {brand}. All rights reserved.
          </p>
        </div>
      </aside>
    </div>
  );

  return createPortal(content, document.body);
}

"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Icon } from "@/components/ui/Icon";
import { CATEGORY_SHORTCUTS } from "@/config/navigation";

interface SearchResult {
  id: string;
  title: string;
  slug: string;
  summary?: string;
  category: { name: string };
}

interface Props {
  open: boolean;
  onClose: () => void;
  returnFocusRef?: React.RefObject<HTMLButtonElement | null>;
}

/**
 * Accessible Search Modal owned exclusively by Framer Motion.
 * Fetches REAL matches from /api/v1/search — zero fabricated results.
 */
export function SearchModal({ open, onClose, returnFocusRef }: Props) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeIdx, setActiveIdx] = useState(-1);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const t = window.setTimeout(() => inputRef.current?.focus(), 40);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === "Tab" && dialogRef.current) {
        const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (!focusable.length) return;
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

    return () => {
      window.clearTimeout(t);
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKeyDown);
      returnFocusRef?.current?.focus();
    };
  }, [open, onClose, returnFocusRef]);

  useEffect(() => {
    if (!open) return;
    const q = query.trim();
    if (q.length < 2) {
      setResults([]);
      setLoading(false);
      setError(null);
      setActiveIdx(-1);
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    setError(null);
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(`/api/v1/search?q=${encodeURIComponent(q)}&pageSize=6`, {
          signal: controller.signal,
        });
        if (!res.ok) {
          setError("Search service temporarily unavailable. Please try again.");
          setResults([]);
        } else {
          const json = (await res.json()) as { data?: SearchResult[] };
          const rows = Array.isArray(json.data) ? json.data : [];
          setResults(rows);
          setActiveIdx(rows.length > 0 ? 0 : -1);
        }
      } catch (err) {
        if ((err as { name?: string })?.name !== "AbortError") {
          setError("Network error while searching. Please try again.");
          setResults([]);
        }
      } finally {
        setLoading(false);
      }
    }, 220);

    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [query, open]);

  const handleInputKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown" && results.length > 0) {
      e.preventDefault();
      setActiveIdx((i) => (i + 1) % results.length);
    } else if (e.key === "ArrowUp" && results.length > 0) {
      e.preventDefault();
      setActiveIdx((i) => (i <= 0 ? results.length - 1 : i - 1));
    } else if (e.key === "Enter") {
      if (activeIdx >= 0 && results[activeIdx]) {
        e.preventDefault();
        onClose();
        router.push(`/news/${results[activeIdx]!.slug}`);
      } else if (query.trim().length >= 2) {
        e.preventDefault();
        onClose();
        router.push(`/search?q=${encodeURIComponent(query.trim())}`);
      }
    }
  };

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          className="search-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-label="Search E News"
            className="search-modal"
            initial={{ opacity: 0, y: -14, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.985 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="search-modal__bar">
              <Icon name="search" size={18} className="search-modal__icon" />
              <label htmlFor="modal-search-input" className="visually-hidden">
                Search stories and topics
              </label>
              <input
                ref={inputRef}
                id="modal-search-input"
                type="search"
                role="combobox"
                aria-expanded={results.length > 0}
                aria-controls="modal-search-results"
                aria-autocomplete="list"
                placeholder="Search dispatches, topics, or correspondents…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={handleInputKey}
                autoComplete="off"
                maxLength={120}
              />
              <button
                type="button"
                className="search-modal__close"
                aria-label="Close search"
                onClick={onClose}
              >
                ESC
              </button>
            </div>

            <div className="search-modal__body">
              {loading ? (
                <div className="search-modal__state" role="status" aria-live="polite">
                  <span className="search-spinner" aria-hidden="true" />
                  <span>Searching newsroom archive…</span>
                </div>
              ) : error ? (
                <p className="search-modal__error" role="alert">
                  {error}
                </p>
              ) : query.trim().length < 2 ? (
                <div className="search-modal__explore">
                  <span className="search-modal__label">Explore Desks</span>
                  <div className="search-modal__chips">
                    {CATEGORY_SHORTCUTS.map((c) => (
                      <Link
                        key={c.slug}
                        href={`/category/${c.slug}`}
                        className="search-modal__chip"
                        onClick={onClose}
                      >
                        {c.name}
                      </Link>
                    ))}
                  </div>
                </div>
              ) : results.length === 0 ? (
                <p className="search-modal__state" role="status">
                  No stories matched &ldquo;{query.trim()}&rdquo;. Try another keyword.
                </p>
              ) : (
                <>
                  <ul id="modal-search-results" role="listbox" className="search-modal__list">
                    {results.map((r, idx) => (
                      <li
                        key={r.id}
                        role="option"
                        aria-selected={idx === activeIdx}
                        className={idx === activeIdx ? "is-active" : undefined}
                      >
                        <Link href={`/news/${r.slug}`} onClick={onClose}>
                          <span className="search-modal__cat">{r.category.name}</span>
                          <span className="search-modal__title">{r.title}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                  <Link
                    href={`/search?q=${encodeURIComponent(query.trim())}`}
                    className="search-modal__all"
                    onClick={onClose}
                  >
                    View all results for &ldquo;{query.trim()}&rdquo; →
                  </Link>
                </>
              )}
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

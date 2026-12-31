"use client";

import { useEffect, useState } from "react";

type TextSize = "sm" | "md" | "lg";

const SIZE_LABELS: { id: TextSize; label: string; glyph: string }[] = [
  { id: "sm", label: "Compact text size", glyph: "A-" },
  { id: "md", label: "Default text size", glyph: "A" },
  { id: "lg", label: "Large text size", glyph: "A+" },
];

/** Accessible article reading controls: text scale + focus reading mode. */
export function ReaderToolbar({ targetId = "article-root" }: { targetId?: string }) {
  const [textSize, setTextSize] = useState<TextSize>("md");
  const [focusMode, setFocusMode] = useState(false);

  useEffect(() => {
    try {
      const savedSize = window.localStorage.getItem("enews_text_size") as TextSize | null;
      if (savedSize === "sm" || savedSize === "md" || savedSize === "lg") {
        setTextSize(savedSize);
      }
      if (window.localStorage.getItem("enews_focus_mode") === "1") {
        setFocusMode(true);
      }
    } catch {
      // Ignore storage access errors in restricted contexts
    }
  }, []);

  useEffect(() => {
    const el = document.getElementById(targetId);
    if (!el) return;
    el.dataset.textSize = textSize;
    el.dataset.focusMode = focusMode ? "true" : "false";
    document.body.classList.toggle("is-reading-focus", focusMode);
    try {
      window.localStorage.setItem("enews_text_size", textSize);
      window.localStorage.setItem("enews_focus_mode", focusMode ? "1" : "0");
    } catch {
      // Ignore storage errors
    }
    return () => {
      document.body.classList.remove("is-reading-focus");
    };
  }, [textSize, focusMode, targetId]);

  return (
    <div className="reader-toolbar" role="group" aria-label="Reading display settings">
      <div className="reader-toolbar__group" role="group" aria-label="Text size">
        <span className="reader-toolbar__label">Text</span>
        {SIZE_LABELS.map((s) => (
          <button
            key={s.id}
            type="button"
            className={`reader-size-btn ${textSize === s.id ? "is-active" : ""}`}
            aria-pressed={textSize === s.id}
            aria-label={s.label}
            onClick={() => setTextSize(s.id)}
          >
            {s.glyph}
          </button>
        ))}
      </div>
      <button
        type="button"
        className={`reader-focus-btn ${focusMode ? "is-active" : ""}`}
        aria-pressed={focusMode}
        onClick={() => setFocusMode((f) => !f)}
      >
        {focusMode ? "Exit Focus Mode" : "Focus Mode"}
      </button>
    </div>
  );
}

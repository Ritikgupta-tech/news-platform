"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Icon } from "@/components/ui/Icon";
import type { ArticleSummary } from "@/types/news";

interface Props {
  article: ArticleSummary;
  /** Optional licensed video URL; when absent, plays an honest browser SpeechSynthesis summary. */
  videoUrl?: string;
}

/**
 * In-Page Audio / Media Briefing Card with Docking Floating Mini-Player (Framer Motion).
 * - Docks cleanly to the bottom-right viewport when the user scrolls away while playing or pinned.
 * - Clearly distinguishes an in-page floating player from native browser Picture-in-Picture
 *   (uses requestPictureInPicture only when supported on a real <video> element and user-initiated).
 * - Never fabricates a live broadcast or fake video stream.
 */
export function FloatingMiniPlayer({ article, videoUrl }: Props) {
  const anchorRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [docked, setDocked] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [canNativePip, setCanNativePip] = useState(false);

  useEffect(() => {
    setCanNativePip(Boolean(videoUrl && typeof document !== "undefined" && document.pictureInPictureEnabled));
  }, [videoUrl]);

  // Dock mini-player only when anchor scrolls out of view while active
  useEffect(() => {
    const el = anchorRef.current;
    if (!el || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        setDocked(!entry.isIntersecting && playing && !dismissed);
      },
      { threshold: 0.05 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [playing, dismissed]);

  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const togglePlay = useCallback(() => {
    setDismissed(false);
    setNote(null);

    if (videoUrl && videoRef.current) {
      if (playing) {
        videoRef.current.pause();
        setPlaying(false);
      } else {
        videoRef.current.play().then(() => setPlaying(true)).catch(() => {
          setNote("Unable to start video playback.");
        });
      }
      return;
    }

    // Honest browser SpeechSynthesis headline brief when no video asset exists
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setNote("Browser speech synthesis is unavailable.");
      return;
    }
    if (playing) {
      window.speechSynthesis.cancel();
      setPlaying(false);
      setDocked(false);
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(`${article.title}. ${article.summary}`);
    utterance.onend = () => {
      setPlaying(false);
      setDocked(false);
    };
    utterance.onerror = () => {
      setPlaying(false);
      setDocked(false);
      setNote("Audio brief interrupted.");
    };
    window.speechSynthesis.speak(utterance);
    setPlaying(true);
  }, [article.title, article.summary, playing, videoUrl]);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    if (videoRef.current) videoRef.current.muted = next;
  };

  const openNativePip = async () => {
    if (videoRef.current && typeof videoRef.current.requestPictureInPicture === "function") {
      try {
        await videoRef.current.requestPictureInPicture();
      } catch {
        setNote("Picture-in-Picture unavailable in this browser.");
      }
    }
  };

  const closeDock = () => {
    setDismissed(true);
    setDocked(false);
    if (videoRef.current) videoRef.current.pause();
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setPlaying(false);
  };

  return (
    <>
      <div ref={anchorRef} className="media-brief-card" role="region" aria-label="Audio briefing player">
        <div className="media-brief-card__left">
          <span className="media-brief-card__icon" aria-hidden="true">
            <Icon name="headphones" size={18} />
          </span>
          <div className="media-brief-card__copy">
            <span className="bento-kicker bento-kicker--lime">
              {videoUrl ? "Video Dispatch" : "Spoken Headline Brief · Browser Speech"}
            </span>
            <p className="media-brief-card__title">{article.title}</p>
            {!videoUrl ? (
              <p className="media-brief-card__note">
                Reads the headline and summary via your browser. No live broadcast stream is connected.
              </p>
            ) : null}
          </div>
        </div>

        {videoUrl ? (
          <video
            ref={videoRef}
            src={videoUrl}
            poster={article.image?.url}
            muted={muted}
            playsInline
            preload="none"
            className="media-brief-card__video"
          />
        ) : null}

        <div className="media-brief-card__actions">
          <button
            type="button"
            className={`btn btn--sm ${playing ? "btn--lime" : "btn--secondary"}`}
            aria-pressed={playing}
            onClick={togglePlay}
          >
            <Icon name={playing ? "pause" : "play"} size={14} />
            <span>{playing ? "Pause" : "Listen"}</span>
          </button>
          {videoUrl ? (
            <button type="button" className="icon-btn" onClick={toggleMute} aria-label={muted ? "Unmute" : "Mute"}>
              <Icon name={muted ? "volumeOff" : "volume"} size={16} />
            </button>
          ) : null}
          {canNativePip ? (
            <button type="button" className="icon-btn" onClick={openNativePip} aria-label="Native Picture-in-Picture">
              <Icon name="expand" size={15} />
            </button>
          ) : null}
        </div>
        {note ? <p className="media-brief-card__status" role="status">{note}</p> : null}
      </div>

      {/* Floating In-Page Docked Player (distinct from browser native PiP) */}
      <AnimatePresence>
        {docked ? (
          <motion.div
            className="mini-player"
            role="region"
            aria-label="Floating media mini-player"
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="mini-player__body">
              <span className="bento-kicker bento-kicker--lime">
                {videoUrl ? "Video Mini-Player" : "Audio Brief Playing"}
              </span>
              <Link href={`/news/${article.slug}`} className="mini-player__title">
                {article.title}
              </Link>
            </div>
            <div className="mini-player__controls">
              <button type="button" className="cine-ctrl-btn" aria-label={playing ? "Pause" : "Play"} onClick={togglePlay}>
                <Icon name={playing ? "pause" : "play"} size={13} />
              </button>
              {videoUrl ? (
                <button type="button" className="cine-ctrl-btn" aria-label={muted ? "Unmute" : "Mute"} onClick={toggleMute}>
                  <Icon name={muted ? "volumeOff" : "volume"} size={13} />
                </button>
              ) : null}
              <Link href={`/news/${article.slug}`} className="cine-ctrl-btn" aria-label="Expand story">
                <Icon name="expand" size={13} />
              </Link>
              <button type="button" className="cine-ctrl-btn" aria-label="Close mini-player" onClick={closeDock}>
                <Icon name="close" size={14} />
              </button>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}

"use client";

import { useCallback, useEffect, useRef, useState } from "react";

interface Props {
  title: string;
  summary: string;
}

/**
 * Honest Browser Speech Summary Player.
 * Clearly discloses that it synthesizes the headline and executive summary using the
 * browser's built-in SpeechSynthesis engine (not a studio narration of the full article).
 */
export function AudioArticlePlayer({ title, summary }: Props) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [rate, setRate] = useState<1 | 1.25 | 1.5>(1);
  const [progress, setProgress] = useState(0);
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const speakWithRate = useCallback(
    (targetRate: 1 | 1.25 | 1.5) => {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        setStatusNote("Speech synthesis is not supported in this browser.");
        return;
      }
      setStatusNote(null);
      window.speechSynthesis.cancel();

      const narrationText = `${title}. ${summary}`;
      const utterance = new SpeechSynthesisUtterance(narrationText);
      utterance.rate = targetRate;
      utteranceRef.current = utterance;

      const voices = window.speechSynthesis.getVoices();
      const englishVoice =
        voices.find((v) => v.lang.startsWith("en") && !v.name.includes("Google")) ||
        voices.find((v) => v.lang.startsWith("en"));
      if (englishVoice) utterance.voice = englishVoice;

      utterance.onboundary = (e) => {
        if (narrationText.length > 0) {
          setProgress(Math.min(100, Math.round((e.charIndex / narrationText.length) * 100)));
        }
      };
      utterance.onend = () => {
        setIsPlaying(false);
        setProgress(100);
        setStatusNote("Summary finished.");
      };
      utterance.onerror = () => {
        setIsPlaying(false);
        setProgress(0);
        setStatusNote("Audio playback was interrupted or unavailable.");
      };

      window.speechSynthesis.speak(utterance);
      setIsPlaying(true);
      setProgress(6);
    },
    [title, summary]
  );

  const togglePlay = () => {
    if (isPlaying) {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
      setIsPlaying(false);
      setProgress(0);
      setStatusNote(null);
      return;
    }
    speakWithRate(rate);
  };

  const cycleSpeed = () => {
    const nextRate: 1 | 1.25 | 1.5 = rate === 1 ? 1.25 : rate === 1.25 ? 1.5 : 1;
    setRate(nextRate);
    if (isPlaying) {
      speakWithRate(nextRate);
    }
  };

  const wordCount = `${title} ${summary}`.trim().split(/\s+/).filter(Boolean).length;
  const estSeconds = Math.max(10, Math.round((wordCount / 150) * 60));

  return (
    <div className="audio-article-player" role="region" aria-label="Audio summary player">
      <div className="audio-player__inner">
        <div className="audio-player__crest">
          <span className="audio-player__badge">Spoken Summary</span>
          <span className="audio-player__meta">Browser speech · ~{estSeconds} sec brief</span>
        </div>

        <div className="audio-player__controls">
          <button
            type="button"
            className={`audio-player__play-btn ${isPlaying ? "is-playing" : ""}`}
            onClick={togglePlay}
            aria-label={isPlaying ? "Stop audio summary" : "Play spoken summary"}
            aria-pressed={isPlaying}
          >
            <span aria-hidden="true">{isPlaying ? "■" : "▶"}</span>
            <span>{isPlaying ? "Stop Summary" : "Listen to Summary"}</span>
          </button>

          <div className="audio-player__info">
            <span className="audio-player__title">
              Reads the headline and editorial summary aloud
            </span>
            <div className="audio-player__progress-track" aria-hidden="true">
              <div
                className="audio-player__progress-fill"
                style={{ width: `${isPlaying ? Math.max(progress, 6) : progress}%` }}
              />
            </div>
          </div>

          <div className="audio-player__actions">
            {isPlaying ? (
              <div className="audio-bars" aria-hidden="true">
                <span className="bar" />
                <span className="bar" />
                <span className="bar" />
              </div>
            ) : null}

            <button
              type="button"
              className="audio-player__speed-btn"
              onClick={cycleSpeed}
              aria-label={`Playback speed ${rate}x. Click to change.`}
            >
              {rate}×
            </button>
          </div>
        </div>

        {statusNote ? (
          <p className="audio-player__status" role="status" aria-live="polite">
            {statusNote}
          </p>
        ) : null}
      </div>
    </div>
  );
}

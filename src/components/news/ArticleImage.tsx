"use client";

import { useState } from "react";
import type { ArticleImage as Img } from "@/types/news";

/** Fixed aspect-ratio image frame with crisp LCP priority, smooth load transition, and graceful fallback. */
export function ArticleImage({
  image,
  ratio = "16 / 10",
  eager = false,
  sizes,
}: {
  image: Img | null;
  ratio?: string;
  eager?: boolean;
  sizes?: string;
}) {
  const [hasError, setHasError] = useState(false);
  const [loaded, setLoaded] = useState(eager);

  return (
    <div className="img-frame" style={{ aspectRatio: ratio }}>
      {image && !hasError ? (
        <img
          src={image.url}
          alt={image.alt}
          width={image.width}
          height={image.height}
          loading={eager ? "eager" : "lazy"}
          decoding={eager ? "sync" : "async"}
          fetchPriority={eager ? "high" : undefined}
          sizes={sizes}
          className={loaded ? "is-loaded" : "is-loading"}
          onLoad={() => setLoaded(true)}
          onError={() => setHasError(true)}
        />
      ) : (
        <div className="img-frame__empty" role="img" aria-label={image?.alt || "Editorial image unavailable"}>
          <span className="img-frame__fallback-mark" aria-hidden="true">E</span>
          <span className="img-frame__fallback-brand">The Independent Journal</span>
        </div>
      )}
    </div>
  );
}

"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

/**
 * Single coordinated smooth-scrolling owner (Lenis + GSAP ScrollTrigger sync).
 * - Automatically bypassed on reduced-motion devices and CMS (/admin, /author) routes.
 * - Preserves native anchor link navigation via lenis.scrollTo.
 * - Zero duplicate RAF loops: driven solely by gsap.ticker.
 * - Full StrictMode-safe cleanup on unmount or route change.
 */
export function SmoothScrollProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? "/";

  useEffect(() => {
    // Keep native scrolling inside CMS/author editors and for reduced-motion users
    const isCms = pathname.startsWith("/admin") || pathname.startsWith("/author");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (isCms || reduced) {
      ScrollTrigger.refresh();
      return;
    }

    const lenis = new Lenis({
      duration: 0.95,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.5,
    });

    const onScroll = () => ScrollTrigger.update();
    lenis.on("scroll", onScroll);

    const onTick = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(onTick);
    gsap.ticker.lagSmoothing(0);

    // Coordinate same-page anchor links through Lenis
    const onAnchorClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const anchor = target?.closest('a[href^="#"]') as HTMLAnchorElement | null;
      if (!anchor) return;
      const id = anchor.getAttribute("href");
      if (!id || id === "#") return;
      const el = document.querySelector(id);
      if (el) {
        e.preventDefault();
        lenis.scrollTo(el as HTMLElement, { offset: -84 });
      }
    };
    document.addEventListener("click", onAnchorClick);

    const onResize = () => ScrollTrigger.refresh();
    window.addEventListener("resize", onResize, { passive: true });

    return () => {
      window.removeEventListener("resize", onResize);
      document.removeEventListener("click", onAnchorClick);
      gsap.ticker.remove(onTick);
      lenis.off("scroll", onScroll);
      lenis.destroy();
    };
  }, [pathname]);

  return <>{children}</>;
}

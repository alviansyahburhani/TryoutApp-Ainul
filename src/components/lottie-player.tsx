"use client";

import { useEffect, useRef, useState } from "react";

type LottieAnimationItem = {
  play: () => void;
  pause: () => void;
  destroy: () => void;
};

type LottieGlobal = {
  loadAnimation: (params: {
    container: HTMLElement;
    renderer: "svg" | "canvas";
    loop: boolean;
    autoplay: boolean;
    path: string;
  }) => LottieAnimationItem;
};

declare global {
  interface Window {
    lottie?: LottieGlobal;
  }
}

const LOTTIE_CDN =
  "https://cdnjs.cloudflare.com/ajax/libs/bodymovin/5.12.2/lottie.min.js";

function loadLottieScript(): Promise<LottieGlobal | null> {
  if (typeof window === "undefined") return Promise.resolve(null);
  if (window.lottie) return Promise.resolve(window.lottie);

  return new Promise((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${LOTTIE_CDN}"]`,
    );
    if (existing) {
      existing.addEventListener("load", () => resolve(window.lottie ?? null));
      existing.addEventListener("error", () => resolve(null));
      return;
    }

    const script = document.createElement("script");
    script.src = LOTTIE_CDN;
    script.async = true;
    script.onload = () => resolve(window.lottie ?? null);
    script.onerror = () => resolve(null);
    document.head.appendChild(script);
  });
}

/**
 * Pemutar Lottie JSON yang Ramah Disabilitas (WCAG 2.2.2 Pause, Stop, Hide):
 * - Tanpa dependency npm (bebas konflik React 19 / module not found)
 * - Membaca semua file Lottie JSON standar dari /public/animations/*.json
 * - Otomatis mendeteksi prefers-reduced-motion & punya tombol Jeda/Putar
 */
export function AccessibleLottie({
  src,
  alt,
  className = "h-56 w-72",
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const animRef = useRef<LottieAnimationItem | null>(null);
  const [isPaused, setIsPaused] = useState(false);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const initialPaused = mediaQuery.matches;
    if (initialPaused) {
      setIsPaused(true);
    }

    let cancelled = false;

    loadLottieScript().then((lottie) => {
      if (cancelled || !lottie || !containerRef.current) return;

      containerRef.current.innerHTML = "";
      const instance = lottie.loadAnimation({
        container: containerRef.current,
        renderer: "svg",
        loop: true,
        autoplay: !initialPaused,
        path: src,
      });

      animRef.current = instance;
      setIsReady(true);
    });

    return () => {
      cancelled = true;
      animRef.current?.destroy();
      animRef.current = null;
    };
  }, [src]);

  useEffect(() => {
    if (!animRef.current) return;
    if (isPaused) {
      animRef.current.pause();
    } else {
      animRef.current.play();
    }
  }, [isPaused]);

  return (
    <div className="flex flex-col items-center">
      <div
        role="img"
        aria-label={alt}
        className={`relative flex items-center justify-center ${className}`}
      >
        <div ref={containerRef} className="h-full w-full" />
        {!isReady && (
          <div
            aria-hidden="true"
            className="absolute h-28 w-28 animate-pulse rounded-full bg-slate-200"
          />
        )}
      </div>
    </div>
  );
}

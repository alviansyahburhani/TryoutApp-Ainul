"use client";

import { useEffect, useState } from "react";

const FALLBACK_HERO_URL =
  "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=1200&q=80";

export function LandingHeroImage({
  primarySrc = "/images/hero-mentor.jpg",
}: {
  primarySrc?: string;
}) {
  const [src, setSrc] = useState(primarySrc);

  useEffect(() => {
    setSrc(primarySrc);
  }, [primarySrc]);

  return (
    <img
      src={src}
      alt="Mentor dan peserta ABDI Institute"
      onError={() => {
        if (src !== FALLBACK_HERO_URL) {
          setSrc(FALLBACK_HERO_URL);
        }
      }}
      style={{
        WebkitMaskImage:
          "linear-gradient(to right, transparent 0%, rgba(0,0,0,0.18) 22%, rgba(0,0,0,0.82) 52%, black 82%)",
        maskImage:
          "linear-gradient(to right, transparent 0%, rgba(0,0,0,0.18) 22%, rgba(0,0,0,0.82) 52%, black 82%)",
      }}
      className="h-full w-full object-cover object-top transition-opacity duration-500"
    />
  );
}

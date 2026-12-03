"use client";

import { useEffect, useState } from "react";

export function LandingHeroImage({
  primarySrc = "",
}: {
  primarySrc?: string;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  useEffect(() => {
    setFailedSrc(null);
  }, [primarySrc]);

  const cleanSrc = primarySrc.trim();
  if (!cleanSrc || failedSrc === cleanSrc) {
    return null;
  }

  return (
    <img
      src={cleanSrc}
      alt="Visual utama ABDI Institute"
      onError={() => setFailedSrc(cleanSrc)}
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

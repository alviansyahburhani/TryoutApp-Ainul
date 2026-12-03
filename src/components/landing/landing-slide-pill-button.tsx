"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import gsap from "gsap";

export function LandingSlidePillButton({
  href,
  label,
  size = "sm",
  dataGsap,
  className = "",
}: {
  href: string;
  label: string;
  size?: "sm" | "lg";
  dataGsap?: string;
  className?: string;
}) {
  const router = useRouter();
  const outerRef = useRef<HTMLAnchorElement>(null);
  const pillRef = useRef<HTMLSpanElement>(null);
  const iconRef = useRef<HTMLSpanElement>(null);
  const [animating, setAnimating] = useState(false);

  // Prefetch halaman tujuan agar perpindahan halaman setelah animasi geser terasa instan
  useEffect(() => {
    router.prefetch(href);
  }, [href, router]);

  // Pastikan posisi tombol kembali ke kiri bila pengguna kembali menggunakan tombol Back browser
  useEffect(() => {
    function resetPositions() {
      setAnimating(false);
      if (pillRef.current) gsap.set(pillRef.current, { x: 0 });
      if (iconRef.current) gsap.set(iconRef.current, { x: 0, opacity: 1 });
      if (outerRef.current) gsap.set(outerRef.current, { scale: 1 });
    }
    window.addEventListener("pageshow", resetPositions);
    return () => window.removeEventListener("pageshow", resetPositions);
  }, []);

  function handleClick(e: MouseEvent<HTMLAnchorElement>) {
    // Biarkan klik tengah / Ctrl+Klik / Cmd+Klik membuka tab baru secara normal
    if (
      e.button !== 0 ||
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      e.altKey
    ) {
      return;
    }

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) {
      return;
    }

    e.preventDefault();
    if (animating) return;

    const pillEl = pillRef.current;
    const iconEl = iconRef.current;
    const outerEl = outerRef.current;

    if (!pillEl || !iconEl || !outerEl) {
      router.push(href);
      return;
    }

    setAnimating(true);

    const pillShiftRight = iconEl.offsetWidth;
    const iconShiftLeft = -pillEl.offsetWidth;

    const tl = gsap.timeline({
      onComplete: () => {
        router.push(href);
      },
    });

    tl.to(
      outerEl,
      {
        scale: 0.97,
        duration: 0.1,
        ease: "power2.out",
      },
      0,
    )
      .to(
        outerEl,
        {
          scale: 1,
          duration: 0.24,
          ease: "power2.out",
        },
        0.1,
      )
      .to(
        pillEl,
        {
          x: pillShiftRight,
          duration: 0.34,
          ease: "back.out(1.2)",
        },
        0,
      )
      .to(
        iconEl,
        {
          x: iconShiftLeft,
          duration: 0.34,
          ease: "power3.inOut",
        },
        0,
      );
  }

  const isLarge = size === "lg";

  return (
    <Link
      ref={outerRef}
      href={href}
      data-gsap={dataGsap}
      onClick={handleClick}
      className={`group relative items-center overflow-hidden rounded-full bg-[linear-gradient(135deg,#F3D77D_0%,#D7AE46_52%,#B88928_100%)] select-none transition-all hover:brightness-105 ${
        isLarge
          ? "inline-flex p-[3.5px] shadow-[0_10px_28px_rgba(215,174,70,0.38)]"
          : "inline-flex p-[3px] shadow-[0_6px_18px_rgba(215,174,70,0.32)]"
      } ${className}`}
    >
      <span
        ref={pillRef}
        className={`relative z-10 rounded-full bg-[#072c4d] font-extrabold text-white will-change-transform transition-colors group-hover:bg-[#04182b] ${
          isLarge ? "px-6 py-2.5 text-xs sm:text-sm" : "px-4 py-1.5 text-xs"
        }`}
      >
        {label}
      </span>

      <span
        ref={iconRef}
        aria-hidden="true"
        className={`relative z-0 flex items-center justify-center text-[#04182b] will-change-transform ${
          isLarge ? "px-3.5" : "px-2.5"
        }`}
      >
        <svg
          className={`transition-transform duration-200 ${
            !animating ? "group-hover:translate-x-0.5" : ""
          } ${isLarge ? "h-4 w-4" : "h-3.5 w-3.5"}`}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="m6 17 5-5-5-5" />
          <path d="m13 17 5-5-5-5" />
        </svg>
      </span>
    </Link>
  );
}

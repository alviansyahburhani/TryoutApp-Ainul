"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { DashboardUserSummary } from "@/components/dashboard-shell";
import { AccountStatusPopover } from "@/components/dashboard/account-status-popover";

export function DashboardTopbar({
  user,
  mobileOpen,
  onToggleMobile,
}: {
  user: DashboardUserSummary;
  mobileOpen: boolean;
  onToggleMobile: () => void;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [searchText, setSearchText] = useState("");
  const [filterOpen, setFilterOpen] = useState(false);
  const [searchScope, setSearchScope] = useState<"modules" | "tryouts">(
    "modules",
  );
  const [selectedCategory, setSelectedCategory] = useState<string>("SEMUA");
  const filterWrapRef = useRef<HTMLDivElement>(null);

  const availableCategories =
    searchScope === "tryouts"
      ? (user.tryoutCategories ?? ["TWK", "TIU", "TKP", "SKD"])
      : (user.moduleCategories ?? ["TWK", "TIU", "TKP", "SKD"]);

  // Sinkronkan scope otomatis saat berpindah halaman Modul <-> Tryout
  useEffect(() => {
    if (pathname?.startsWith("/dashboard/tryouts")) {
      setSearchScope("tryouts");
    } else if (pathname?.startsWith("/dashboard/modules")) {
      setSearchScope("modules");
    }
  }, [pathname]);

  // Tutup dropdown filter saat klik di luar
  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (
        filterWrapRef.current &&
        !filterWrapRef.current.contains(e.target as Node)
      ) {
        setFilterOpen(false);
      }
    }
    if (filterOpen) {
      document.addEventListener("mousedown", handleOutsideClick);
    }
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [filterOpen]);

  function navigateWithFilter(
    scope: "modules" | "tryouts",
    category: string,
    rawQuery: string,
  ) {
    const targetBase =
      scope === "tryouts" ? "/dashboard/tryouts" : "/dashboard/modules";
    const trimmed = rawQuery.trim();
    const effectiveQuery =
      category !== "SEMUA" && !trimmed ? category : trimmed;

    router.push(
      effectiveQuery
        ? `${targetBase}?q=${encodeURIComponent(effectiveQuery)}`
        : targetBase,
    );
  }

  function handleSearchSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFilterOpen(false);
    navigateWithFilter(searchScope, selectedCategory, searchText);
  }

  function handleSelectScope(nextScope: "modules" | "tryouts") {
    setSearchScope(nextScope);
    setSelectedCategory("SEMUA");
    navigateWithFilter(nextScope, "SEMUA", searchText);
  }

  function handleSelectCategory(cat: string) {
    setSelectedCategory(cat);
    setFilterOpen(false);
    if (cat === "SEMUA") {
      setSearchText("");
      navigateWithFilter(searchScope, "SEMUA", "");
    } else {
      setSearchText(cat);
      navigateWithFilter(searchScope, cat, cat);
    }
  }

  const hasActiveFilter = selectedCategory !== "SEMUA";

  return (
    <header className="sticky top-0 z-30 flex h-20 items-center justify-between bg-[#f8fafc] px-4 sm:px-6">
      {/* Kiri: Tombol Menu Mobile + Brand Logo */}
      <div className="flex items-center gap-3 lg:w-64">
        <button
          type="button"
          onClick={onToggleMobile}
          aria-label={mobileOpen ? "Tutup menu navigasi" : "Buka menu navigasi"}
          aria-expanded={mobileOpen}
          className="cursor-pointer rounded-xl p-2 text-slate-700 hover:bg-slate-200/70 lg:hidden"
        >
          <svg
            className="h-6 w-6"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <line x1="3" y1="6" x2="21" y2="6" />
            <line x1="3" y1="12" x2="21" y2="12" />
            <line x1="3" y1="18" x2="21" y2="18" />
          </svg>
        </button>

        <Link
          href="/dashboard"
          className="flex items-center gap-2.5 text-xl font-extrabold text-[#08355c]"
        >
          <span
            aria-hidden="true"
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#08355c] text-sm font-extrabold text-white shadow-sm"
          >
            TA
          </span>
          <span>Tryout App</span>
        </Link>
      </div>

      {/* Tengah: Minimalist Search Bar + Sleek Filter Icon */}
      <form
        onSubmit={handleSearchSubmit}
        role="search"
        className="hidden max-w-md flex-1 px-4 md:block"
      >
        <label htmlFor="dashboard-search" className="sr-only">
          Cari modul atau tryout
        </label>
        <div className="relative flex h-11 items-center gap-2.5 rounded-full border border-slate-200/80 bg-white pr-1.5 pl-4 shadow-2xs transition focus-within:border-[#0c4f82] focus-within:ring-3 focus-within:ring-[#0c4f82]/12">
          <svg
            className="h-4 w-4 shrink-0 text-slate-400"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>

          <input
            id="dashboard-search"
            type="search"
            value={searchText}
            onChange={(e) => {
              setSearchText(e.target.value);
              if (!e.target.value.trim()) {
                setSelectedCategory("SEMUA");
              }
            }}
            placeholder={
              searchScope === "tryouts"
                ? "Cari simulasi tryout..."
                : "Cari modul materi..."
            }
            className="h-full w-full bg-transparent text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none"
          />

          {/* Tombol Ikon Filter Minimalis */}
          <div ref={filterWrapRef} className="relative shrink-0">
            <button
              type="button"
              onClick={() => setFilterOpen((prev) => !prev)}
              aria-expanded={filterOpen}
              aria-label="Filter pencarian"
              title="Filter"
              className={`relative flex h-8 w-8 cursor-pointer items-center justify-center rounded-full transition ${
                filterOpen || hasActiveFilter
                  ? "bg-[#072c4d] text-white"
                  : "text-slate-500 hover:bg-slate-100 hover:text-slate-800"
              }`}
            >
              {/* Ikon Sliders Minimalis Modern */}
              <svg
                className="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <line x1="4" y1="6" x2="20" y2="6" />
                <line x1="4" y1="12" x2="20" y2="12" />
                <line x1="4" y1="18" x2="20" y2="18" />
                <circle cx="9" cy="6" r="2" fill="currentColor" />
                <circle cx="15" cy="12" r="2" fill="currentColor" />
                <circle cx="10" cy="18" r="2" fill="currentColor" />
              </svg>

              {hasActiveFilter && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-white bg-[#f04e18]"
                />
              )}
            </button>

            {/* Popover Minimalist Modern */}
            {filterOpen && (
              <div
                role="dialog"
                aria-label="Filter pencarian"
                className="absolute top-11 right-0 z-50 w-64 rounded-2xl border border-slate-200/80 bg-white/95 p-3 shadow-[0_12px_36px_-8px_rgba(7,44,77,0.18)] backdrop-blur-md"
              >
                {/* Segmented Pill Switch: Module vs Tryout */}
                <div className="grid grid-cols-2 rounded-xl bg-slate-100 p-1">
                  <button
                    type="button"
                    onClick={() => handleSelectScope("modules")}
                    className={`cursor-pointer rounded-lg py-1.5 text-[11px] font-bold transition ${
                      searchScope === "modules"
                        ? "bg-white text-[#072c4d] shadow-2xs"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    Module
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectScope("tryouts")}
                    className={`cursor-pointer rounded-lg py-1.5 text-[11px] font-bold transition ${
                      searchScope === "tryouts"
                        ? "bg-white text-[#072c4d] shadow-2xs"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    Tryout
                  </button>
                </div>

                {/* Daftar Kategori Bersih (Pills) */}
                <div className="mt-3">
                  <div className="mb-1.5 flex items-center justify-between px-0.5">
                    <span className="text-[10px] font-semibold text-slate-400">
                      Kategori
                    </span>
                    {hasActiveFilter && (
                      <button
                        type="button"
                        onClick={() => handleSelectCategory("SEMUA")}
                        className="cursor-pointer text-[10px] font-semibold text-slate-400 transition hover:text-[#f04e18]"
                      >
                        Reset
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {["SEMUA", ...availableCategories].map((cat) => {
                      const active = selectedCategory === cat;
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => handleSelectCategory(cat)}
                          className={`cursor-pointer rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                            active
                              ? "bg-[#072c4d] text-white"
                              : "bg-slate-100/80 text-slate-600 hover:bg-slate-200/70 hover:text-slate-900"
                          }`}
                        >
                          {cat === "SEMUA" ? "Semua" : cat}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </form>

      {/* Kanan: Ikon Aksi + Popover Welcome, User */}
      <div className="flex items-center gap-2 sm:gap-3">
        <Link
          href="/dashboard/billing"
          aria-label="Status Billing dan Pembayaran"
          className="relative flex h-10 w-10 items-center justify-center rounded-full text-slate-600 transition hover:bg-slate-200/70 hover:text-[#08355c]"
        >
          <svg
            className="h-5 w-5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
            <path d="M13.73 21a2 2 0 0 1-3.46 0" />
          </svg>
          {user.role === "ADMIN" && user.pendingOrdersCount > 0 && (
            <span className="absolute top-1.5 right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#f04e18] px-1 text-[10px] font-bold text-white">
              {user.pendingOrdersCount}
            </span>
          )}
        </Link>

        <Link
          href="/dashboard/chat"
          aria-label="Buka Chat Bantuan"
          className="relative flex h-10 w-10 items-center justify-center rounded-full text-slate-600 transition hover:bg-slate-200/70 hover:text-[#08355c]"
        >
          <svg
            className="h-5 w-5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <circle cx="12" cy="12" r="10" />
            <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
            <line x1="12" y1="17" x2="12.01" y2="17" />
          </svg>
        </Link>

        <AccountStatusPopover user={user} />
      </div>
    </header>
  );
}
